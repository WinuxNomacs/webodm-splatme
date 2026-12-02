"""
Cropping a trained model to the boundary its task was processed with: the GeoJSON of the task's "boundary"
option, to which the processing already cut the point cloud, the mesh and the orthophoto. The training sees the
photos whole, so some of its gaussians end up outside; those are left out of the model the task shows.
"""
import json

import numpy as np
from app import splats
from app.geoutils import geom_transform, get_rtc_offset

ROWS = 1 << 20  # gaussians read at a time
PLY_TYPES = {
    "char": "i1", "uchar": "u1", "short": "<i2", "ushort": "<u2", "int": "<i4", "uint": "<u4", "float": "<f4",
    "double": "<f8", "int8": "i1", "uint8": "u1", "int16": "<i2", "uint16": "<u2", "int32": "<i4",
    "uint32": "<u4", "float32": "<f4", "float64": "<f8",
}  # fmt: skip


def polygons(geojson):
    """The polygons of a GeoJSON value of any kind, each as GeoJSON."""
    if not isinstance(geojson, dict):
        return []
    kind = geojson.get("type")
    if kind == "FeatureCollection":
        return [p for feature in geojson.get("features") or [] for p in polygons(feature)]
    if kind == "Feature":
        return polygons(geojson.get("geometry"))
    if kind == "GeometryCollection":
        return [p for geometry in geojson.get("geometries") or [] for p in polygons(geometry)]
    if kind == "MultiPolygon":
        return [{"type": "Polygon", "coordinates": rings} for rings in geojson.get("coordinates") or []]
    return [geojson] if kind == "Polygon" else []


def boundary(task):
    """
    The task's boundary as polygons, each a list of rings of (x, y) (its outline, then its holes) in the trained
    model's coordinates (the task's projection, less the offset WebODM's export takes off). Empty when the task
    was processed without one or has no projection.
    """
    value = next((o.get("value") for o in task.options or [] if o.get("name") == "boundary"), None)
    if not value or (task.epsg is None and task.wkt is None):
        return []
    try:
        geojson = json.loads(value) if isinstance(value, str) else value
        offset_x, offset_y = get_rtc_offset(task)
        srs = task.epsg if task.epsg is not None else task.wkt
        shapes = []
        for polygon in polygons(geojson):
            rings = []
            for ring in polygon.get("coordinates") or []:
                points = geom_transform({"type": "Polygon", "coordinates": [ring]}, srs)
                if len(points) < 3:
                    if not rings:
                        break  # no outline: nothing of this polygon
                    continue
                rings.append([(x - offset_x, y - offset_y) for x, y in points])
            if rings:
                shapes.append(rings)
        return shapes
    except Exception:  # noqa: BLE001 (a boundary that cannot be read or projected crops nothing)
        return []


def inside(x, y, shapes):
    """Which of the points are inside one of the polygons (inside its outline, not in one of its holes)."""
    result = np.zeros(len(x), dtype=bool)
    for rings in shapes:
        # Crossings of all the polygon's rings: an odd number is inside the outline and outside its holes
        within = np.zeros(len(x), dtype=bool)
        for ring in rings:
            xj, yj = ring[-1]
            for xi, yi in ring:
                if yi != yj:
                    within ^= ((yi > y) != (yj > y)) & (x < (xj - xi) * (y - yi) / (yj - yi) + xi)
                xj, yj = xi, yi
        result |= within
    return result


def within(rings):
    """A crop_ply rule: the gaussians inside the polygons (boundary's)."""
    return lambda rows, _first: inside(rows["x"].astype(np.float64), rows["y"].astype(np.float64), rings)


def read_ply(source, with_header=False):
    """The trainer's .ply's gaussians, mapped from the file (a numpy record array, a field per property); with its header's bytes too."""
    with open(source, "rb") as f:
        count, props = splats.parse_ply_header(f)
        start = f.tell()
        f.seek(0)
        header = f.read(start)
    record = np.dtype([(name, PLY_TYPES[kind]) for name, kind in props])
    data = np.memmap(source, dtype=record, mode="r", offset=start, shape=(count,))
    return (data, header) if with_header else data


def crop_ply(source, dest, keep_rows, change=None, extra=None):
    """
    Writes the trainer's .ply with only the gaussians keep_rows keeps: a function of a chunk of its rows (a numpy
    record array, a field per property) and the number of the chunk's first row, that answers which of them stay;
    change, when given, changes the kept rows of each chunk (a copy) before they are written. extra: a function of
    the rows (the whole .ply, mapped) answering rows to add after them (of the same fields, changed too), or None.
    Answers (kept, all), kept counting the added rows; nothing is written when it keeps none of them and adds none,
    or all of them with no change and none added.
    """
    data, header = read_ply(source, with_header=True)
    count = len(data)
    keep = np.zeros(count, dtype=bool)
    for first in range(0, count, ROWS):
        rows = data[first : first + ROWS]
        keep[first : first + ROWS] = keep_rows(rows, first)
    added = extra(data) if extra else None
    if added is not None and not len(added):
        added = None
    kept = int(keep.sum()) + (len(added) if added is not None else 0)
    if kept == 0 or (kept == count and change is None and added is None):
        return kept, count
    old = b"element vertex %d" % count
    if header.count(old) != 1:
        raise ValueError("Unsupported PLY header")
    with open(dest, "wb") as f:
        f.write(header.replace(old, b"element vertex %d" % kept))
        for first in range(0, count, ROWS):
            rows = data[first : first + ROWS][keep[first : first + ROWS]]  # a copy: the source is not changed
            if change:
                change(rows)
            f.write(rows.tobytes())
        if added is not None:
            added = np.asarray(added, dtype=data.dtype)  # a copy of the same fields
            if change:
                change(added)
            f.write(added.tobytes())
    return kept, count
