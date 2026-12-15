// The rules of a task's model edits (Remove Floating Pieces, Flatten, Fill Holes, Remove Object) on WebODM's
// textured model, as plain functions over typed arrays: the same code makes the editor's preview in the browser and,
// in WebODM's worker, the model Update the Model writes (meshApply.mjs, through Node). A plain ES module with no
// imports, so both load it as it is.
//
// A model is WebODM's GLB as it reads: pieces (one per texture), each with positions (x, y, z in the task's local
// frame, z up), uvs and triangle indices. The pieces share no vertices, and a piece repeats a vertex along its
// texture's seams, so the surface is found by welding positions: weld() gives every corner a surface vertex.

export const WELD = 0.001;  // metres: corners closer than this are one vertex of the surface

// The pieces' corners welded into surface vertices: {vertexOf: Int32Array per piece (its corner's surface vertex),
// count (surface vertices), faces: Int32Array of 3 surface vertices per triangle, pieceOf / localOf: Int32Array per
// triangle (its piece and its number there), positions: Float64Array of the surface vertices}
export function weld(pieces, tolerance = WELD){
    const cells = new Map();
    const positions = [];
    const vertexOf = [];
    let count = 0;
    for (const piece of pieces){
        const p = piece.positions, n = p.length / 3;
        const ids = new Int32Array(n);
        for (let i = 0; i < n; i++){
            const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2];
            const key = Math.round(x / tolerance) + "," + Math.round(y / tolerance) + "," + Math.round(z / tolerance);
            let id = cells.get(key);
            if (id === undefined){
                id = count++;
                cells.set(key, id);
                positions.push(x, y, z);
            }
            ids[i] = id;
        }
        vertexOf.push(ids);
    }
    let total = 0;
    for (const piece of pieces) total += piece.indices.length / 3;
    const faces = new Int32Array(total * 3), pieceOf = new Int32Array(total), localOf = new Int32Array(total);
    let f = 0;
    pieces.forEach((piece, k) => {
        const idx = piece.indices, ids = vertexOf[k];
        for (let t = 0; t < idx.length / 3; t++, f++){
            faces[3 * f] = ids[idx[3 * t]];
            faces[3 * f + 1] = ids[idx[3 * t + 1]];
            faces[3 * f + 2] = ids[idx[3 * t + 2]];
            pieceOf[f] = k;
            localOf[f] = t;
        }
    });
    return {vertexOf, count, faces, pieceOf, localOf, positions: Float64Array.from(positions)};
}

// The surface's edges that only one kept triangle has (its open edges: the holes' and the model's outer rim), as
// pairs of surface vertices in the direction their triangle goes, with that triangle: [a, b, triangle]. kept:
// Uint8Array per triangle (null: all)
export function openEdges(faces, count, kept){
    const keys = [];
    const n = faces.length / 3;
    for (let f = 0; f < n; f++){
        if (kept && !kept[f]) continue;
        for (let k = 0; k < 3; k++){
            const a = faces[3 * f + k], b = faces[3 * f + (k + 1) % 3];
            if (a === b) continue;
            keys.push(a < b ? a * count + b : b * count + a);
        }
    }
    const sorted = Float64Array.from(keys).sort();
    const single = new Set();
    for (let i = 0; i < sorted.length; i++){
        if ((i === 0 || sorted[i - 1] !== sorted[i]) && (i === sorted.length - 1 || sorted[i + 1] !== sorted[i])) single.add(sorted[i]);
    }
    const edges = [];
    for (let f = 0; f < n; f++){
        if (kept && !kept[f]) continue;
        for (let k = 0; k < 3; k++){
            const a = faces[3 * f + k], b = faces[3 * f + (k + 1) % 3];
            if (a !== b && single.has(a < b ? a * count + b : b * count + a)) edges.push([a, b, f]);
        }
    }
    return edges;
}

// Open edges chained into loops of surface vertices, each turned the way most of its edges go (a mesh's triangles
// do not always all turn the same way). A rim that touches itself at a vertex (pinched) gives a loop on each side of
// it; edges that close no loop are dropped.
export function loops(edges){
    const ends = new Map(), forward = new Map();
    edges.forEach(([a, b], i) => {
        for (const v of [a, b]){
            if (!ends.has(v)) ends.set(v, []);
            ends.get(v).push(i);
        }
        if (!forward.has(a)) forward.set(a, new Set());
        forward.get(a).add(b);
    });
    const used = new Uint8Array(edges.length);
    const nextFrom = v => {
        const list = ends.get(v);
        while (list && list.length){
            const e = list.pop();
            if (!used[e]) return e;
        }
        return -1;
    };
    const out = [];
    const emit = ring => {
        let along = 0;
        for (let i = 0; i < ring.length; i++){
            const next = forward.get(ring[i]);
            if (next && next.has(ring[(i + 1) % ring.length])) along++;
        }
        out.push(2 * along >= ring.length ? ring : ring.reverse());
    };
    for (let i = 0; i < edges.length; i++){
        if (used[i]) continue;
        // A walk along unused edges: each time it comes back to a vertex on it, the loop since is cut off; at a
        // dead end it steps back
        const path = [edges[i][0]], at = new Map([[edges[i][0], 0]]);
        let e = i;
        for (;;){
            if (e < 0){
                if (path.length <= 1) break;
                at.delete(path.pop());
                e = nextFrom(path[path.length - 1]);
                continue;
            }
            used[e] = 1;
            const here = path[path.length - 1], [a, b] = edges[e], w = a === here ? b : a;
            const s = at.get(w);
            if (s !== undefined){
                const ring = path.slice(s);
                for (let k = s + 1; k < path.length; k++) at.delete(path[k]);
                path.length = s + 1;
                if (ring.length >= 3) emit(ring);
            } else {
                at.set(w, path.length);
                path.push(w);
            }
            e = nextFrom(path[path.length - 1]);
        }
    }
    return out;
}

// The triangles in connected pieces of surface (sharing a vertex): Int32Array of a piece number per triangle, and
// each piece's triangle count. kept: as openEdges
export function components(faces, count, kept){
    const parent = new Int32Array(count);
    for (let i = 0; i < count; i++) parent[i] = i;
    const find = i => {
        while (parent[i] !== i){
            parent[i] = parent[parent[i]];
            i = parent[i];
        }
        return i;
    };
    const n = faces.length / 3;
    for (let f = 0; f < n; f++){
        if (kept && !kept[f]) continue;
        const a = find(faces[3 * f]), b = find(faces[3 * f + 1]), c = find(faces[3 * f + 2]);
        parent[b] = a;
        parent[find(c)] = a;
    }
    const label = new Int32Array(n).fill(-1);
    const numbers = new Map();
    const sizes = [];
    for (let f = 0; f < n; f++){
        if (kept && !kept[f]) continue;
        const root = find(faces[3 * f]);
        let id = numbers.get(root);
        if (id === undefined){
            id = sizes.length;
            numbers.set(root, id);
            sizes.push(0);
        }
        label[f] = id;
        sizes[id]++;
    }
    return {label, sizes};
}

// A model's edits, kept in the task's local frame as the splats' are (edits.py, meshes.py):
//   {op: "delete", ...shape}   a Box, Polygon, Lasso or Brush shape of editShapes.js, with its keep (a Brush removes,
//                              or with restore puts back what the edits before it removed): on the triangles' centres
//   {op: "object", ...shape}   Remove Object, a Polygon or a Lasso: the object marked (the triangles whose centres the
//                              shape covers, nearest the view: removeObject) removed down to the surface it stands
//                              on, and the holes that leaves filled
//   {op: "move", ...shape, offset: [x, y, z], scale: [x, y, z], soft: metres}
//                              the vertices of the triangles the shape covers scaled about their middle and moved;
//                              those within soft metres of them moved part of the way (less the farther), so the
//                              surface stretches instead of tearing
//   {type: "straighten", points: [[x, y, z], ...], strength, reach, soft, lift: [start, end]}
//                              a broken edge traced by points made straight between its first and last (each raised
//                              by its lift, metres: the straight line turns about the other end): each place
//                              on the traced line moved to the place as far along the straight one, and the kept
//                              surface's vertices within reach metres of it moved as its nearest place, past reach
//                              less and less, to nothing at reach + soft; strength (0 to 1) of the way
//   {type: "paint", op, strokes: [{points: [[x, y, z], ...], radius: metres, view: [x, y, z]}], ...}
//                              the surface brush: each stroke covers the triangles whose centres are within radius
//                              of its path and that face view (toward where it was painted from: never the back
//                              of the model); op is one of PAINT_OPS: "delete" and "restore" (remove, or put back
//                              what the edits before removed), "smooth" (passes a stroke), "flatten", "raise"
//                              (amount metres a stroke along the covered surface's normal, fading to nothing at the
//                              radius; less than 0 lowers), "fill" (the holes whose whole rim the strokes cover,
//                              textured from beside them) and "clone" (source and target [x, y, z], normal at the
//                              target, feather: what the strokes cover textured from the surface at the offset from
//                              target to source, the holes under them filled with it; after all the edits) and
//                              "object" (Remove Object: what the strokes paint over and what stands on it there,
//                              removed down to the surface it stands on: paintedObject, removeObject)
//   {type: "floating", size}   the pieces of surface of fewer than size triangles, all but the largest
//   {type: "holes", size}      Fill Holes: every hole of at most size edges filled
// A hole is a loop of open edges that goes round as a hole's do, not as a piece's outer rim (holes); a fill is triangles
// between its rim's vertices (fillHole), coloured from around the rim (fillColours, fillAtlas). The edits apply in
// the list's order: a fill's triangles close their hole for the edits after it.
export const OPS = ["delete", "object", "move"];  // the shapes' ops
export const MAX_FLOATING = 100000;  // triangles: the largest size Remove Floating Pieces takes
export const MAX_HOLE = 5000;  // edges: no hole longer is filled

// The triangles' centres from the surface's vertices, as three arrays (the shapes' tests take them so)
export function centres(faces, positions){
    const n = faces.length / 3;
    const xs = new Float64Array(n), ys = new Float64Array(n), zs = new Float64Array(n);
    for (let f = 0; f < n; f++){
        const a = 3 * faces[3 * f], b = 3 * faces[3 * f + 1], c = 3 * faces[3 * f + 2];
        xs[f] = (positions[a] + positions[b] + positions[c]) / 3;
        ys[f] = (positions[a + 1] + positions[b + 1] + positions[c + 1]) / 3;
        zs[f] = (positions[a + 2] + positions[b + 2] + positions[c + 2]) / 3;
    }
    return {xs, ys, zs};
}

// The plane through points that fits them best (least squares): {point: their mean, normal}, or null for fewer than
// 3 or points along a line. points: the surface's vertices, by number in positions
export function fitPlane(positions, vertices){
    const n = vertices.length;
    if (n < 3) return null;
    let cx = 0, cy = 0, cz = 0;
    for (const v of vertices){
        cx += positions[3 * v];
        cy += positions[3 * v + 1];
        cz += positions[3 * v + 2];
    }
    cx /= n;
    cy /= n;
    cz /= n;
    // Their covariance; the normal is its eigenvector of the smallest eigenvalue (Jacobi's rotations)
    const a = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const v of vertices){
        const d = [positions[3 * v] - cx, positions[3 * v + 1] - cy, positions[3 * v + 2] - cz];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) a[i][j] += d[i] * d[j];
    }
    const vectors = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let sweep = 0; sweep < 50; sweep++){
        const off = Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2]);
        if (off < 1e-15) break;
        for (const [p, q] of [[0, 1], [0, 2], [1, 2]]){
            if (Math.abs(a[p][q]) < 1e-18) continue;
            const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
            const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
            const c = 1 / Math.sqrt(t * t + 1), s = t * c;
            for (let k = 0; k < 3; k++){
                const akp = a[k][p], akq = a[k][q];
                a[k][p] = c * akp - s * akq;
                a[k][q] = s * akp + c * akq;
            }
            for (let k = 0; k < 3; k++){
                const apk = a[p][k], aqk = a[q][k];
                a[p][k] = c * apk - s * aqk;
                a[q][k] = s * apk + c * aqk;
            }
            for (let k = 0; k < 3; k++){
                const vkp = vectors[k][p], vkq = vectors[k][q];
                vectors[k][p] = c * vkp - s * vkq;
                vectors[k][q] = s * vkp + c * vkq;
            }
        }
    }
    const values = [a[0][0], a[1][1], a[2][2]];
    const sorted = [0, 1, 2].sort((i, j) => values[i] - values[j]);
    if (values[sorted[1]] <= 1e-12 * Math.max(1, values[sorted[2]])) return null;  // along a line
    const i = sorted[0];
    let normal = [vectors[0][i], vectors[1][i], vectors[2][i]];
    if (normal[2] < 0) normal = normal.map(x => -x);  // up, for a level surface
    return {point: [cx, cy, cz], normal};
}

// A selection's triangles flattened: their vertices but those on the selection's rim moved onto the plane fitted to
// the rim (to the selection's own vertices without a rim), along its normal, in positions
function flatten(surface, kept, selected, positions){
    const { count } = surface;
    const { inside, outside } = sides(surface, kept, selected);
    const rim = [], moved = [];
    for (let v = 0; v < count; v++){
        if (!inside[v]) continue;
        if (outside[v]) rim.push(v);
        else moved.push(v);
    }
    const plane = fitPlane(positions, rim.length >= 3 ? rim : moved);
    if (!plane) return 0;
    const [px, py, pz] = plane.point, [nx, ny, nz] = plane.normal;
    for (const v of moved){
        const d = (positions[3 * v] - px) * nx + (positions[3 * v + 1] - py) * ny + (positions[3 * v + 2] - pz) * nz;
        positions[3 * v] -= d * nx;
        positions[3 * v + 1] -= d * ny;
        positions[3 * v + 2] -= d * nz;
    }
    return moved.length;
}

// A polygon's triangles by ear clipping: xs, ys its corners in order; triangles as corner numbers, each going the
// polygon's way round. A polygon that crosses itself still gets triangles (the corner that is no ear clipped anyway).
export function earClip(xs, ys){
    const n = xs.length;
    let area = 0;
    for (let i = 0; i < n; i++){
        const j = (i + 1) % n;
        area += xs[i] * ys[j] - xs[j] * ys[i];
    }
    const sign = area < 0 ? -1 : 1;
    const left = Array.from({length: n}, (_v, i) => i);
    const out = [];
    const cross = (a, b, c) => ((xs[b] - xs[a]) * (ys[c] - ys[a]) - (ys[b] - ys[a]) * (xs[c] - xs[a])) * sign;
    let i = 0, misses = 0;
    while (left.length > 3){
        const m = left.length;
        i %= m;
        const a = left[(i + m - 1) % m], b = left[i], c = left[(i + 1) % m];
        let ear = cross(a, b, c) > 0;
        for (let k = 0; ear && k < m; k++){
            const p = left[k];
            if (p === a || p === b || p === c) continue;
            if (cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0) ear = false;
        }
        if (ear || misses >= m){
            out.push(a, b, c);
            left.splice(i, 1);
            misses = 0;
        } else {
            i++;
            misses++;
        }
    }
    out.push(left[0], left[1], left[2]);
    return out;
}

// The pieces of the kept triangles joined across the edges they share (not at a vertex only, as components joins
// them): a function from a triangle to its piece's first triangle
function edgePieces(faces, count, kept){
    const parent = new Int32Array(kept.length);
    for (let f = 0; f < parent.length; f++) parent[f] = f;
    const find = f => {
        while (parent[f] !== f){
            parent[f] = parent[parent[f]];
            f = parent[f];
        }
        return f;
    };
    const first = new Map();
    for (let f = 0; f < kept.length; f++){
        if (!kept[f]) continue;
        for (let k = 0; k < 3; k++){
            const a = faces[3 * f + k], b = faces[3 * f + (k + 1) % 3];
            if (a === b) continue;
            const key = a < b ? a * count + b : b * count + a;
            const g = first.get(key);
            if (g === undefined) first.set(key, f);
            else parent[find(f)] = find(g);
        }
    }
    return find;
}

// A hole's fill: its rim (surface vertices, in the direction its open edges go) the other way round, as the
// triangles beside it go, and triangles between them, made on the rim's plane. null for a rim along a line.
export function fillHole(positions, rim, normal = null){
    const ring = Int32Array.from(rim).reverse();
    const plane = normal ? viewPlane(positions, ring, normal) : fitPlane(positions, ring);
    if (!plane) return null;
    const [nx, ny, nz] = plane.normal;
    // Two directions across the plane
    const ux0 = Math.abs(nx) < 0.9 ? 1 : 0, uy0 = ux0 ? 0 : 1;
    let ux = uy0 * nz, uy = -ux0 * nz, uz = ux0 * ny - uy0 * nx;
    const length = Math.hypot(ux, uy, uz);
    ux /= length;
    uy /= length;
    uz /= length;
    const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
    const xs = new Float64Array(ring.length), ys = new Float64Array(ring.length);
    ring.forEach((v, i) => {
        const dx = positions[3 * v] - plane.point[0], dy = positions[3 * v + 1] - plane.point[1], dz = positions[3 * v + 2] - plane.point[2];
        xs[i] = dx * ux + dy * uy + dz * uz;
        ys[i] = dx * vx + dy * vy + dz * vz;
    });
    let mx = 0, my = 0;
    for (let i = 0; i < xs.length; i++){
        mx += xs[i] / xs.length;
        my += ys[i] / xs.length;
    }
    let radius = 0;
    for (let i = 0; i < xs.length; i++) radius = Math.max(radius, Math.hypot(xs[i] - mx, ys[i] - my));
    return {ring, triangles: Int32Array.from(earClip(xs, ys)), xs, ys, radius, plane};
}

// The plane through a ring's vertices across a view (normal: the view, a unit vector): a hole seen closed only from
// that view is laid out as it is seen
function viewPlane(positions, ring, normal){
    const point = [0, 0, 0];
    for (const v of ring) for (let i = 0; i < 3; i++) point[i] += positions[3 * v + i] / ring.length;
    return {point, normal};
}

// The holes of the kept surface and the fills so far: [{rim: surface vertices}]. A loop of open edges is a hole when
// it turns clockwise around the surface beside it (seen from the side its triangles face), as a hole's edges go; a
// piece's outer rim turns the other way.
// near (optional, a Uint8Array per vertex): only the holes whose rim is all near vertices, found from the edges
// between them (the same holes there as without it, without going over every edge of the model); and a loop there
// is a hole whichever way it turns when the surface beside it goes on past the near vertices (a piece's outer rim
// encloses the piece: one whose rim is all near lies there too). Real holes are often long and thin, chains of
// specks joined by slits, their rims so crumpled that they turn as an outer rim does. small (metres): a loop no
// wider is a hole whichever way it turns (where a rim pinches at a vertex, the loops it is cut into do not always
// turn as a hole's do). nearList (optional): the near vertices, so that only the triangles at them are looked at,
// in the same order, rather than every triangle of the model
function holes(surface, kept, fills, positions, near = null, small = 0, nearList = null){
    const { faces, count } = surface;
    let all = faces, keep = kept;
    const extra = fills.reduce((sum, fill) => sum + fill.triangles.length, 0);
    if (near && nearList){
        // The kept triangles with a near corner, then the fills' triangles with one, as below but no others
        const at = facesAt(surface, nearList).filter(f => kept[f]), taken = [];
        for (const fill of fills) for (let t = 0; t < fill.triangles.length; t += 3){
            const a = fill.ring[fill.triangles[t]], b = fill.ring[fill.triangles[t + 1]], c = fill.ring[fill.triangles[t + 2]];
            if (near[a] || near[b] || near[c]) taken.push(a, b, c);
        }
        all = new Int32Array(3 * at.length + taken.length);
        at.forEach((f, i) => all.set(faces.subarray(3 * f, 3 * f + 3), 3 * i));
        all.set(taken, 3 * at.length);
        keep = new Uint8Array(all.length / 3).fill(1);
    } else if (extra){
        all = new Int32Array(faces.length + extra);
        all.set(faces);
        keep = new Uint8Array(all.length / 3).fill(1);
        keep.set(kept);
        let at = faces.length;
        for (const fill of fills) for (const t of fill.triangles) all[at++] = fill.ring[t];
    }
    if (near && !nearList){
        const touching = new Uint8Array(all.length / 3);
        for (let f = 0; f < touching.length; f++) touching[f] = keep[f] && (near[all[3 * f]] || near[all[3 * f + 1]] || near[all[3 * f + 2]]) ? 1 : 0;
        keep = touching;
    }
    let edges = openEdges(all, count, keep);
    if (near) edges = edges.filter(([a, b]) => near[a] && near[b]);
    // With near: which pieces of the surface there go on past it (have a triangle with a corner not near). Pieces
    // here are joined across shared edges: a flap touching the surface at a vertex only is a piece of its own, and
    // its outer rim keeps the winding test
    let piece = null, beyond = null;
    if (near){
        piece = edgePieces(all, count, keep);
        beyond = new Uint8Array(keep.length);
        for (let f = 0; f < keep.length; f++){
            if (keep[f] && !(near[all[3 * f]] && near[all[3 * f + 1]] && near[all[3 * f + 2]])) beyond[piece(f)] = 1;
        }
    }
    const faceOf = new Map();
    for (const [a, b, f] of edges){
        faceOf.set(a * count + b, f);
        faceOf.set(b * count + a, f);
    }
    const p = positions;
    // A loop at most small metres across (its box's diagonal)
    const within = rim => {
        if (!small) return false;
        const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
        for (const v of rim) for (let i = 0; i < 3; i++){
            lo[i] = Math.min(lo[i], p[3 * v + i]);
            hi[i] = Math.max(hi[i], p[3 * v + i]);
        }
        return Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) <= small;
    };
    return loops(edges).filter(rim => {
        if (within(rim)) return true;
        if (beyond && beyond[piece(faceOf.get(rim[0] * count + rim[1]))]) return true;
        // The loop's vector area, and the normals of the triangles along it (by their area)
        let ax = 0, ay = 0, az = 0, nx = 0, ny = 0, nz = 0;
        const o = 3 * rim[0];
        for (let i = 0; i < rim.length; i++){
            const a = rim[i], b = rim[(i + 1) % rim.length];
            const x1 = p[3 * a] - p[o], y1 = p[3 * a + 1] - p[o + 1], z1 = p[3 * a + 2] - p[o + 2];
            const x2 = p[3 * b] - p[o], y2 = p[3 * b + 1] - p[o + 1], z2 = p[3 * b + 2] - p[o + 2];
            ax += y1 * z2 - z1 * y2;
            ay += z1 * x2 - x1 * z2;
            az += x1 * y2 - y1 * x2;
            const f = faceOf.get(a * count + b);
            if (f === undefined) continue;
            const i0 = 3 * all[3 * f], i1 = 3 * all[3 * f + 1], i2 = 3 * all[3 * f + 2];
            const ux = p[i1] - p[i0], uy = p[i1 + 1] - p[i0 + 1], uz = p[i1 + 2] - p[i0 + 2];
            const vx = p[i2] - p[i0], vy = p[i2 + 1] - p[i0 + 1], vz = p[i2 + 2] - p[i0 + 2];
            nx += uy * vz - uz * vy;
            ny += uz * vx - ux * vz;
            nz += ux * vy - uy * vx;
        }
        return ax * nx + ay * ny + az * nz < 0;
    }).map(rim => ({rim}));
}

// The triangles with a corner among the vertices given, in order
function facesAt(surface, vertices){
    const { start, list } = vertexFaces(surface), found = new Set();
    for (const v of vertices) for (let i = start[v]; i < start[v + 1]; i++) found.add(list[i]);
    return Int32Array.from(found).sort();
}

// The triangles at each vertex of a surface: {start, list}, vertex v's in list[start[v]] to list[start[v + 1]]. Made
// once a surface
const vertexFacesMade = new WeakMap();
function vertexFaces(surface){
    if (!vertexFacesMade.has(surface)){
        const { faces, count } = surface, start = new Int32Array(count + 1);
        for (let i = 0; i < faces.length; i++) start[faces[i] + 1]++;
        for (let v = 0; v < count; v++) start[v + 1] += start[v];
        const at = start.slice(0, count), list = new Int32Array(faces.length);
        for (let i = 0; i < faces.length; i++) list[at[faces[i]]++] = (i / 3) | 0;
        vertexFacesMade.set(surface, {start, list});
    }
    return vertexFacesMade.get(surface);
}

// Whether a point is under a stroke seen along its view (z, a unit vector): within its radius of its path across
// the view, and within depth of it along the view
function underStroke(stroke, z, depth, q){
    const r = stroke.radius;
    for (const [a, b] of strokeSegments(stroke)){
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [q[0] - a[0], q[1] - a[1], q[2] - a[2]];
        if (Math.abs(w[0]) > r + depth + Math.abs(d[0]) || Math.abs(w[1]) > r + depth + Math.abs(d[1]) || Math.abs(w[2]) > r + depth + Math.abs(d[2])) continue;
        const dz = d[0] * z[0] + d[1] * z[1] + d[2] * z[2], wz = w[0] * z[0] + w[1] * z[1] + w[2] * z[2];
        const dd = [d[0] - dz * z[0], d[1] - dz * z[1], d[2] - dz * z[2]], ww = [w[0] - wz * z[0], w[1] - wz * z[1], w[2] - wz * z[2]];
        const l2 = dd[0] * dd[0] + dd[1] * dd[1] + dd[2] * dd[2];
        const t = l2 ? Math.min(1, Math.max(0, (ww[0] * dd[0] + ww[1] * dd[1] + ww[2] * dd[2]) / l2)) : 0;
        if (Math.hypot(ww[0] - t * dd[0], ww[1] - t * dd[1], ww[2] - t * dd[2]) <= r && Math.abs(wz - t * dz) <= depth) return true;
    }
    return false;
}

// The holes under the strokes closed only as seen from them: [{rim, normal}]. Where a hole's rim runs on past the
// paint (down a wall, or on as a seam under other surface) it closes no loop there, yet seen along a stroke's view it
// comes back to itself: two of its vertices PAINT_NECK or less apart across the view, farther apart along it. The
// stretch between them, closed across that neck, is a hole when what it encloses is mostly not covered by a triangle
// facing the view. The rims are followed from the painted vertices along the open edges while they stay under a
// stroke seen along its view (within PAINT_DEPTH, or two radii, along it). covered: the triangles the strokes cover
function neckHoles(surface, state, painted, strokes, covered){
    const { faces, count } = surface, { kept, positions: p, fills } = state;
    const { start, list } = vertexFaces(surface);
    // The fills' triangles at each of their vertices
    const fillAt = new Map();
    for (const fill of fills){
        for (let t = 0; t < fill.triangles.length; t += 3){
            const tri = [fill.ring[fill.triangles[t]], fill.ring[fill.triangles[t + 1]], fill.ring[fill.triangles[t + 2]]];
            for (const v of tri){
                if (!fillAt.has(v)) fillAt.set(v, []);
                fillAt.get(v).push(tri);
            }
        }
    }
    // The triangles at a vertex (corners in order), and its open edges [a, b] (as their one triangle goes)
    const trianglesAt = v => {
        const out = [];
        for (let i = start[v]; i < start[v + 1]; i++){
            const f = list[i];
            if (kept[f]) out.push([faces[3 * f], faces[3 * f + 1], faces[3 * f + 2]]);
        }
        return out.concat(fillAt.get(v) || []);
    };
    const openAt = v => {
        const uses = new Map(), dir = new Map();
        for (const t of trianglesAt(v)){
            const k = t.indexOf(v), next = t[(k + 1) % 3], prev = t[(k + 2) % 3];
            if (next === v || prev === v) continue;
            uses.set(next, (uses.get(next) || 0) + 1);
            uses.set(prev, (uses.get(prev) || 0) + 1);
            dir.set(next, [v, next]);
            dir.set(prev, [prev, v]);
        }
        const out = [];
        for (const [w, n] of uses) if (n === 1) out.push(dir.get(w));
        return out;
    };
    const views = strokes.map(stroke => {
        const length = Math.hypot(...stroke.view);
        return length ? stroke.view.map(t => t / length) : null;
    });
    const under = v => painted[v] || strokes.some((stroke, i) => views[i] &&
        underStroke(stroke, views[i], Math.max(PAINT_DEPTH, 2 * stroke.radius), [p[3 * v], p[3 * v + 1], p[3 * v + 2]]));
    // The rims followed out from the painted vertices
    const underOf = new Map();  // vertex: true if under
    const isUnder = v => {
        if (!underOf.has(v)) underOf.set(v, under(v));
        return underOf.get(v);
    };
    const edges = [], seenEdge = new Set(), queue = [];
    for (let v = 0; v < count; v++) if (painted[v]) queue.push(v);
    const visited = new Uint8Array(count);
    while (queue.length){
        const v = queue.pop();
        if (visited[v]) continue;
        visited[v] = 1;
        for (const [a, b] of openAt(v)){
            const w = a === v ? b : a;
            if (!isUnder(w)) continue;
            const key = a < b ? a * count + b : b * count + a;
            if (!seenEdge.has(key)){
                seenEdge.add(key);
                edges.push([a, b]);
            }
            if (!visited[w]) queue.push(w);
        }
    }
    if (!edges.length) return [];
    // The open edges as chains of vertices: from the ends first, then round what is left
    const next = new Map();
    edges.forEach(([a, b], i) => {
        for (const v of [a, b]){
            if (!next.has(v)) next.set(v, []);
            next.get(v).push(i);
        }
    });
    const used = new Uint8Array(edges.length), chains = [];
    const walk = from => {
        const chain = [from];
        for (let v = from;;){
            const e = next.get(v).find(i => !used[i]);
            if (e === undefined) break;
            used[e] = 1;
            v = edges[e][0] === v ? edges[e][1] : edges[e][0];
            chain.push(v);
        }
        if (chain.length >= 4) chains.push(chain);
    };
    for (const [v, at] of next) if (at.length === 1) walk(v);
    for (const [v, at] of next) if (at.some(i => !used[i])) walk(v);
    if (!chains.length) return [];
    // The triangles that may cover what a stretch encloses: those the strokes cover, those at the rims, the fills'
    const near = new Set(covered);
    const extra = [];
    for (const chain of chains) for (const v of chain){
        for (let i = start[v]; i < start[v + 1]; i++) if (kept[list[i]]) near.add(list[i]);
        for (const t of fillAt.get(v) || []) extra.push(t);
    }
    const triangles = [...near].map(f => [faces[3 * f], faces[3 * f + 1], faces[3 * f + 2]]).concat(extra);
    const out = [], taken = new Uint8Array(count), done = [];
    views.forEach(z => {
        if (!z || done.some(w => w[0] * z[0] + w[1] * z[1] + w[2] * z[2] > 0.99)) return;
        done.push(z);
        const { u: ax, v: ay } = planeFrame(z);
        const x = v => p[3 * v] * ax[0] + p[3 * v + 1] * ax[1] + p[3 * v + 2] * ax[2];
        const y = v => p[3 * v] * ay[0] + p[3 * v + 1] * ay[1] + p[3 * v + 2] * ay[2];
        // The triangles facing the view, across it: corners and box
        const seen = [];
        for (const [a, b, c] of triangles){
            const t = [x(a), y(a), x(b), y(b), x(c), y(c)];
            if ((t[2] - t[0]) * (t[5] - t[1]) - (t[4] - t[0]) * (t[3] - t[1]) <= 0) continue;  // faces away
            seen.push([t, Math.min(t[0], t[2], t[4]), Math.max(t[0], t[2], t[4]), Math.min(t[1], t[3], t[5]), Math.max(t[1], t[3], t[5])]);
        }
        for (const chain of chains){
            const m = chain.length, xs = chain.map(x), ys = chain.map(y);
            // The necks: for each vertex, the farthest one along the chain within PAINT_NECK across the view
            const necks = [];
            for (let i = 0; i < m; i++){
                for (let j = m - 1; j >= i + 3; j--){
                    if (Math.hypot(xs[j] - xs[i], ys[j] - ys[i]) <= PAINT_NECK){
                        necks.push([i, j]);
                        break;
                    }
                }
            }
            // The longest stretches first, each a hole if it encloses mostly nothing seen; none overlaps one taken
            necks.sort((s, t) => (t[1] - t[0]) - (s[1] - s[0]));
            let tried = 0;
            for (const [i, j] of necks){
                if (tried >= NECK_TRIES) break;
                const rim = chain.slice(i, j + 1);
                if (rim.some(v => taken[v])) continue;
                tried++;
                const rx = xs.slice(i, j + 1), ry = ys.slice(i, j + 1);
                const lo = [Math.min(...rx), Math.min(...ry)], hi = [Math.max(...rx), Math.max(...ry)];
                const here = seen.filter(([, x0, x1, y0, y1]) => x1 >= lo[0] && x0 <= hi[0] && y1 >= lo[1] && y0 <= hi[1]).map(s => s[0]);
                const inside = (px, py) => here.some(t =>
                    (t[2] - t[0]) * (py - t[1]) - (t[3] - t[1]) * (px - t[0]) >= 0 &&
                    (t[4] - t[2]) * (py - t[3]) - (t[5] - t[3]) * (px - t[2]) >= 0 &&
                    (t[0] - t[4]) * (py - t[5]) - (t[1] - t[5]) * (px - t[4]) >= 0);
                const ears = earClip(rx, ry);
                let area = 0, open = 0;
                for (let k = 0; k < ears.length; k += 3){
                    const [a, b, c] = [ears[k], ears[k + 1], ears[k + 2]];
                    const piece = Math.abs((rx[b] - rx[a]) * (ry[c] - ry[a]) - (rx[c] - rx[a]) * (ry[b] - ry[a])) / 2;
                    area += piece;
                    if (!inside((rx[a] + rx[b] + rx[c]) / 3, (ry[a] + ry[b] + ry[c]) / 3)) open += piece;
                }
                if (!area || open < area / 2) continue;
                for (const v of rim) taken[v] = 1;
                out.push({rim, normal: z});
            }
        }
    });
    return out;
}

function unit(v){
    const length = Math.hypot(...v);
    return length ? v.map(t => t / length) : [0, 0, 1];
}

// Remove Object's mark for a brush: the kept triangles under its strokes seen along their views (their centres
// within the radius across, within OBJECT_DEPTH along), reached across shared corners from those the strokes
// cover: what the strokes paint over and what stands on it or holds it there, not something apart in front or behind
function paintedObject(surface, state, strokes){
    const { faces } = surface, { kept, positions: p, n } = state;
    const { start, list } = vertexFaces(surface);
    const views = strokes.map(stroke => unit(stroke.view));
    const under = f => {
        const a = 3 * faces[3 * f], b = 3 * faces[3 * f + 1], c = 3 * faces[3 * f + 2];
        const centre = [0, 1, 2].map(i => (p[a + i] + p[b + i] + p[c + i]) / 3);
        return strokes.some((stroke, i) => underStroke(stroke, views[i], OBJECT_DEPTH, centre));
    };
    const marked = new Uint8Array(n), looked = new Uint8Array(n), queue = [];
    for (const stroke of strokes){
        for (const f of strokeFaces(surface, state, stroke)){
            if (!kept[f] || marked[f]) continue;
            marked[f] = looked[f] = 1;
            queue.push(f);
        }
    }
    while (queue.length){
        const f = queue.pop();
        for (let k = 0; k < 3; k++){
            const v = faces[3 * f + k];
            for (let i = start[v]; i < start[v + 1]; i++){
                const g = list[i];
                if (looked[g] || !kept[g]) continue;
                looked[g] = 1;
                if (under(g)){
                    marked[g] = 1;
                    queue.push(g);
                }
            }
        }
    }
    return marked;
}

// Remove Object on the marked triangles: for each piece of them (joined at corners), the surface it stands on is
// fitted to a band of the triangles round it (OBJECT_BAND rings, more while too few; the farthest from it dropped
// and fitted again, as the object's own triangles left out of the mark are), facing the side the piece is on
// (toward, a unit vector toward the view, when that is even). What the piece has above that surface, or on it within
// OBJECT_ABOVE (or three times the band's spread, at most OBJECT_BELOW), is removed: the object and the surface under
// its foot, where its colours often are too. What is below is kept. Then the holes that leaves are filled, laid out
// across the fitted surface, textured from around them
function removeObject(surface, state, marked, toward, fill){
    const { faces, count } = surface, { kept, positions: p, n } = state;
    const { start, list } = vertexFaces(surface);
    const parts = components(faces, count, marked);
    const members = parts.sizes.map(() => []);
    for (let f = 0; f < n; f++) if (parts.label[f] >= 0) members[parts.label[f]].push(f);
    const before = state.fills.length;
    for (const piece of members){
        // The band: rings of kept unmarked triangles out from the piece's corners
        const inBand = new Set(), seenFace = new Set();
        let frontier = [...new Set(piece.flatMap(f => [faces[3 * f], faces[3 * f + 1], faces[3 * f + 2]]))];
        for (let ring = 0; frontier.length && (ring < OBJECT_BAND || (inBand.size < OBJECT_BAND_LEAST && ring < 4 * OBJECT_BAND)); ring++){
            const next = [];
            for (const v of frontier){
                for (let i = start[v]; i < start[v + 1]; i++){
                    const g = list[i];
                    if (!kept[g] || marked[g] || seenFace.has(g)) continue;
                    seenFace.add(g);
                    for (let k = 0; k < 3; k++){
                        const w = faces[3 * g + k];
                        if (!inBand.has(w)){
                            inBand.add(w);
                            next.push(w);
                        }
                    }
                }
            }
            frontier = next;
        }
        let points = [...inBand], plane = fitPlane(p, points), spread = 0;
        for (let pass = 0; pass < 3 && plane; pass++){
            const off = points.map(v => Math.abs((p[3 * v] - plane.point[0]) * plane.normal[0] + (p[3 * v + 1] - plane.point[1]) * plane.normal[1] + (p[3 * v + 2] - plane.point[2]) * plane.normal[2]));
            spread = off.slice().sort((a, b) => a - b)[Math.floor(off.length / 2)];
            const near = points.filter((v, i) => off[i] <= Math.max(2.5 * spread, OBJECT_ABOVE / 2));
            if (near.length < 3 || near.length === points.length) break;
            points = near;
            plane = fitPlane(p, points) || plane;
        }
        let normal = null, above = () => true;
        if (plane){
            normal = plane.normal;
            const o = plane.point;
            const height = f => {
                const a = 3 * faces[3 * f], b = 3 * faces[3 * f + 1], c = 3 * faces[3 * f + 2];
                let h = 0;
                for (let i = 0; i < 3; i++) h += ((p[a + i] + p[b + i] + p[c + i]) / 3 - o[i]) * normal[i];
                return h;
            };
            // Facing the object: the side of the surface the marked triangles are on, on the whole (the view's side
            // when they are about even: seen from the side, the view lies along the surface and cannot tell)
            const side = piece.reduce((sum, f) => sum + height(f), 0) / piece.length;
            const flip = Math.abs(side) > OBJECT_SIDE ? side < 0 : normal[0] * toward[0] + normal[1] * toward[1] + normal[2] * toward[2] < 0;
            if (flip) normal = normal.map(t => -t);
            const tolerance = Math.max(OBJECT_ABOVE, Math.min(OBJECT_BELOW, 3 * spread));
            above = f => height(f) > -tolerance;
        }
        const touched = new Uint8Array(count), corners = [];
        let removed = 0;
        for (const f of piece){
            if (!above(f)) continue;
            kept[f] = 0;
            removed++;
            for (let k = 0; k < 3; k++){
                const v = faces[3 * f + k];
                if (!touched[v]) corners.push(v);
                touched[v] = 1;
            }
        }
        if (removed) fill(objectHoles(surface, state, touched, corners, normal || unit(toward)));
    }
    for (let i = before; i < state.fills.length; i++) state.fillDetail[i] = true;
}

// The holes Remove Object leaves where it removed (touched: the removed triangles' corners), each {rim, normal}: the
// loops of open edges there when they close all the open edges it made; otherwise (its rim runs on into the
// model's other open edges, as a crumpled surface's seams do) one hole round the whole footprint, through the
// outermost corners left round it in each direction from its middle, across the fitted surface (normal)
function objectHoles(surface, state, touched, touchedList, normal){
    const { faces, count } = surface, { kept, positions: p, fills } = state;
    const found = holes(surface, kept, fills, p, touched, 0, touchedList);
    const onLoop = new Set(found.flatMap(hole => hole.rim));
    // The open edges made there that no loop closes: of the kept triangles with a corner there (only those looked at,
    // in order)
    const at = facesAt(surface, touchedList).filter(f => kept[f]);
    const near = new Int32Array(3 * at.length);
    at.forEach((f, i) => near.set(faces.subarray(3 * f, 3 * f + 3), 3 * i));
    const loose = openEdges(near, count, null).filter(([a, b]) => touched[a] && touched[b] && !(onLoop.has(a) && onLoop.has(b)));
    if (loose.length <= OBJECT_LOOSE) return found.map(hole => ({...hole, normal}));
    // The corners left round the footprint (of a kept triangle), across the fitted surface from their middle
    const rim = [];
    for (let i = 0; i < near.length; i++) if (touched[near[i]]) rim.push(near[i]);
    const corners = [...new Set(rim)];
    if (corners.length < 3) return [];
    const { u, v } = planeFrame(normal);
    const xs = corners.map(c => p[3 * c] * u[0] + p[3 * c + 1] * u[1] + p[3 * c + 2] * u[2]);
    const ys = corners.map(c => p[3 * c] * v[0] + p[3 * c + 1] * v[1] + p[3 * c + 2] * v[2]);
    const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
    // The farthest in each of the sectors round the middle, clockwise seen from the surface's front (as a hole's rim goes)
    const sectors = Math.max(8, Math.min(OBJECT_SECTORS, corners.length)), far = new Array(sectors).fill(-1), reach = new Array(sectors).fill(-1);
    corners.forEach((c, i) => {
        const angle = Math.atan2(ys[i] - my, xs[i] - mx), d = Math.hypot(xs[i] - mx, ys[i] - my);
        const k = Math.min(sectors - 1, Math.floor((angle + Math.PI) / (2 * Math.PI) * sectors));
        if (d > reach[k]){
            reach[k] = d;
            far[k] = i;
        }
    });
    const ring = far.filter(i => i >= 0).reverse().map(i => corners[i]);
    return ring.length >= 3 ? [{rim: ring, normal}] : [];
}

// The vertices of the kept triangles selected (a Uint8Array per vertex), and of the kept ones not selected
function sides(surface, kept, selected){
    const { faces, count } = surface;
    const inside = new Uint8Array(count), outside = new Uint8Array(count);
    for (let f = 0; f < faces.length / 3; f++){
        if (!kept[f]) continue;
        const mark = selected[f] ? inside : outside;
        mark[faces[3 * f]] = mark[faces[3 * f + 1]] = mark[faces[3 * f + 2]] = 1;
    }
    return {inside, outside};
}

// Move: the selection's vertices scaled about their middle and moved, those within the soft edge part of the way;
// the vertices moved
function move(surface, kept, selected, positions, edit){
    const { inside, outside } = sides(surface, kept, selected);
    const count = surface.count, p = positions;
    const list = [];
    let cx = 0, cy = 0, cz = 0;
    for (let v = 0; v < count; v++){
        if (!inside[v]) continue;
        list.push(v);
        cx += p[3 * v];
        cy += p[3 * v + 1];
        cz += p[3 * v + 2];
    }
    if (!list.length) return 0;
    cx /= list.length;
    cy /= list.length;
    cz /= list.length;
    const [ox, oy, oz] = edit.offset, [sx, sy, sz] = edit.scale, soft = edit.soft;
    const target = v => [cx + (p[3 * v] - cx) * sx + ox, cy + (p[3 * v + 1] - cy) * sy + oy, cz + (p[3 * v + 2] - cz) * sz + oz];
    // The soft edge: each vertex outside within soft of one inside, weighted by how near; the inside's as they were
    const weights = new Map();
    if (soft > 0){
        // Only the vertices within soft of the selection's bounds can be within soft of it
        const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
        for (const v of list) for (let i = 0; i < 3; i++){
            lo[i] = Math.min(lo[i], p[3 * v + i] - soft);
            hi[i] = Math.max(hi[i], p[3 * v + i] + soft);
        }
        // The selection's vertices in columns along its thinnest axis. Each vertex outside looks at them nearest
        // first, passing over those that cannot hold a vertex nearer than the nearest found, so the distance is
        // exact: either the rings of columns round it (one k away is at least k - 1 cells away), or, when there are
        // fewer columns than the rings would look at, each column by the least distance it can be (its square
        // across, its vertices' span along)
        const axis = [0, 1, 2].reduce((a, b) => hi[b] - lo[b] < hi[a] - lo[a] ? b : a, 2);
        const [a, b] = [0, 1, 2].filter(i => i !== axis);
        const cell = Math.max(soft / 16, 0.25);
        const byKey = new Map();
        for (const v of list){
            const i = Math.floor(p[3 * v + a] / cell), j = Math.floor(p[3 * v + b] / cell), k = columnKey(i, j);
            let column = byKey.get(k);
            if (!column) byKey.set(k, column = {i, j, low: Infinity, high: -Infinity, members: []});
            column.members.push(v);
            column.low = Math.min(column.low, p[3 * v + axis]);
            column.high = Math.max(column.high, p[3 * v + axis]);
        }
        const columns = [...byKey.values()], bounds = new Float64Array(columns.length);
        const rings = Math.ceil(soft / cell) + 1, byRings = columns.length > (2 * rings + 1) ** 2;
        const gap = (t, from, to) => t < from ? from - t : t > to ? t - to : 0;
        for (let v = 0; v < count; v++){
            if (inside[v] || !outside[v]) continue;
            const x = p[3 * v], y = p[3 * v + 1], z = p[3 * v + 2];
            if (x < lo[0] || x > hi[0] || y < lo[1] || y > hi[1] || z < lo[2] || z > hi[2]) continue;
            const ta = p[3 * v + a], tb = p[3 * v + b], tz = p[3 * v + axis];
            let best = soft * soft, first = -1;
            const lookAt = column => {
                for (const u of column.members){
                    const d = (p[3 * u] - x) ** 2 + (p[3 * u + 1] - y) ** 2 + (p[3 * u + 2] - z) ** 2;
                    if (d < best) best = d;
                }
            };
            if (byRings){
                const ga = Math.floor(ta / cell), gb = Math.floor(tb / cell);
                const ring = (i, j) => {
                    const column = byKey.get(columnKey(ga + i, gb + j));
                    if (column) lookAt(column);
                };
                ring(0, 0);
                for (let k = 1; k <= rings && ((k - 1) * cell) ** 2 < best; k++){
                    for (let i = -k; i <= k; i++){
                        ring(i, -k);
                        ring(i, k);
                    }
                    for (let j = -k + 1; j < k; j++){
                        ring(-k, j);
                        ring(k, j);
                    }
                }
            } else for (let c = 0; c < columns.length; c++){
                const column = columns[c];
                const bound = gap(ta, column.i * cell, (column.i + 1) * cell) ** 2 + gap(tb, column.j * cell, (column.j + 1) * cell) ** 2 +
                    gap(tz, column.low, column.high) ** 2;
                bounds[c] = bound;
                if (bound < best && (first < 0 || bound < bounds[first])) first = c;
            }
            if (first >= 0){
                lookAt(columns[first]);
                for (let c = 0; c < columns.length; c++) if (c !== first && bounds[c] < best) lookAt(columns[c]);
            }
            if (best < soft * soft){
                const t = 1 - Math.sqrt(best) / soft;
                weights.set(v, t * t * (3 - 2 * t));
            }
        }
    }
    const moves = [];
    for (const v of list) moves.push([v, 1]);
    for (const [v, w] of weights) moves.push([v, w]);
    const out = moves.map(([v, w]) => {
        const t = target(v);
        return [v, p[3 * v] + (t[0] - p[3 * v]) * w, p[3 * v + 1] + (t[1] - p[3 * v + 1]) * w, p[3 * v + 2] + (t[2] - p[3 * v + 2]) * w];
    });
    let moved = 0;
    for (const [v, x, y, z] of out){
        if (x === p[3 * v] && y === p[3 * v + 1] && z === p[3 * v + 2]) continue;  // a step back to nothing moves none
        p[3 * v] = x;
        p[3 * v + 1] = y;
        p[3 * v + 2] = z;
        moved++;
    }
    return moved;
}

// Smooth: the selection's vertices but its rim moved halfway toward their neighbours' middle, passes times; the
// vertices moved
function smooth(surface, kept, selected, positions, passes){
    const { faces, count } = surface;
    const { inside, outside } = sides(surface, kept, selected);
    const free = new Uint8Array(count);
    let moved = 0;
    for (let v = 0; v < count; v++){
        if (inside[v] && !outside[v]){
            free[v] = 1;
            moved++;
        }
    }
    if (!moved) return 0;
    // Each free vertex's neighbours, along the kept triangles' edges (CSR)
    const start = new Int32Array(count + 1);
    const n = faces.length / 3;
    for (let f = 0; f < n; f++){
        if (!kept[f]) continue;
        for (let k = 0; k < 3; k++){
            const a = faces[3 * f + k];
            if (free[a]) start[a + 1] += 2;
        }
    }
    for (let v = 0; v < count; v++) start[v + 1] += start[v];
    const next = start.slice(0, count), around = new Int32Array(start[count]);
    for (let f = 0; f < n; f++){
        if (!kept[f]) continue;
        for (let k = 0; k < 3; k++){
            const a = faces[3 * f + k];
            if (!free[a]) continue;
            around[next[a]++] = faces[3 * f + (k + 1) % 3];
            around[next[a]++] = faces[3 * f + (k + 2) % 3];
        }
    }
    const list = [];
    for (let v = 0; v < count; v++) if (free[v]) list.push(v);
    const fresh = new Float64Array(list.length * 3);
    for (let pass = 0; pass < passes; pass++){
        list.forEach((v, i) => {
            let x = 0, y = 0, z = 0;
            const m = start[v + 1] - start[v];
            for (let j = start[v]; j < start[v + 1]; j++){
                const u = around[j];
                x += positions[3 * u];
                y += positions[3 * u + 1];
                z += positions[3 * u + 2];
            }
            fresh[3 * i] = (positions[3 * v] + x / m) / 2;
            fresh[3 * i + 1] = (positions[3 * v + 1] + y / m) / 2;
            fresh[3 * i + 2] = (positions[3 * v + 2] + z / m) / 2;
        });
        list.forEach((v, i) => {
            positions[3 * v] = fresh[3 * i];
            positions[3 * v + 1] = fresh[3 * i + 1];
            positions[3 * v + 2] = fresh[3 * i + 2];
        });
    }
    return moved;
}

// Straighten: the kept surface's vertices within reach of the line pulled toward it, less the farther; the vertices
// moved
function straighten(surface, kept, positions, edit){
    const used = new Uint8Array(surface.count), { faces } = surface;
    for (let f = 0; f < kept.length; f++) if (kept[f]) used[faces[3 * f]] = used[faces[3 * f + 1]] = used[faces[3 * f + 2]] = 1;
    const { points, strength, reach } = edit, soft = edit.soft || 0, far = reach + soft;
    // The traced line's length up to each point, and the straight line between its ends
    const along = [0];
    for (let i = 1; i < points.length; i++) along.push(along[i - 1] + Math.hypot(...[0, 1, 2].map(k => points[i][k] - points[i - 1][k])));
    const total = along[along.length - 1], lift = edit.lift || [0, 0];
    const a = [points[0][0], points[0][1], points[0][2] + lift[0]];
    const b = [points[points.length - 1][0], points[points.length - 1][1], points[points.length - 1][2] + lift[1]];
    if (!total || !strength) return 0;
    // How far the place t of the way along piece k of the traced line moves: to as far along the straight line
    const shift = (k, t) => {
        const s = (along[k] + t * (along[k + 1] - along[k])) / total;
        return [0, 1, 2].map(i => a[i] + s * (b[i] - a[i]) - (points[k][i] + t * (points[k + 1][i] - points[k][i])));
    };
    const lo = [0, 1, 2].map(i => Math.min(...points.map(p => p[i])) - far), hi = [0, 1, 2].map(i => Math.max(...points.map(p => p[i])) + far);
    let moved = 0;
    for (let v = 0; v < surface.count; v++){
        if (!used[v]) continue;
        const q = [positions[3 * v], positions[3 * v + 1], positions[3 * v + 2]];
        if (q.some((x, i) => x < lo[i] || x > hi[i])) continue;
        // The nearest place on the traced line
        let best = Infinity, bk = 0, bt = 0;
        for (let k = 0; k + 1 < points.length; k++){
            const p = points[k], d = [0, 1, 2].map(i => points[k + 1][i] - p[i]);
            const length2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
            const t = length2 ? Math.min(1, Math.max(0, ((q[0] - p[0]) * d[0] + (q[1] - p[1]) * d[1] + (q[2] - p[2]) * d[2]) / length2)) : 0;
            const e = Math.hypot(q[0] - p[0] - t * d[0], q[1] - p[1] - t * d[1], q[2] - p[2] - t * d[2]);
            if (e < best){
                best = e;
                bk = k;
                bt = t;
            }
        }
        if (best >= far) continue;
        const s = best <= reach ? 1 : 1 - (best - reach) / soft, w = strength * s * s * (3 - 2 * s);
        const m = shift(bk, bt);
        if (!w || Math.hypot(...m) < 1e-9) continue;
        for (let i = 0; i < 3; i++) positions[3 * v + i] += m[i] * w;
        moved++;
    }
    return moved;
}

// The edits on the surface: {kept: Uint8Array per triangle, positions: the surface's vertices after them (a copy),
// removed: triangles taken out, floating: of them, those Remove Floating Pieces took, flattened: vertices moved,
// fills: the holes filled, as fillHole gives them, added: their triangles, moved: vertices Flatten, Move and Smooth
// moved}. applyShape: editShapes.js's,
// given so this module imports nothing.
export function applyEdits(surface, edits, applyShape){
    const state = startEdits(surface);
    for (const edit of edits) applyEdit(surface, state, edit, applyShape);
    return finishEdits(surface, state);
}

// The surface brush (paint edits)
export const PAINT_OPS = ["delete", "restore", "fill", "clone", "smooth", "flatten", "raise", "object"];
const PAINT_CELL = 0.25;  // metres: the cells the triangles are found through, by where their centres were
const PAINT_FAR = 2;  // metres: past this, the vertices moved too far for the grid, which is made again where they are

// The triangles by where their centres are, in columns PAINT_CELL wide along the axis the model is thinnest along
// (its up, for a scene): a stroke looks only at the columns it crosses, not at empty cells above and below the
// surface. {cells, axis, u, v (the other two axes), lo, hi (the centres' bounds)}
function cellsOf(at){
    const all = [at.xs, at.ys, at.zs], n = at.xs.length;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < 3; i++) for (let f = 0; f < n; f++){
        if (all[i][f] < lo[i]) lo[i] = all[i][f];
        if (all[i][f] > hi[i]) hi[i] = all[i][f];
    }
    const axis = [0, 1, 2].reduce((a, b) => hi[b] - lo[b] < hi[a] - lo[a] ? b : a, 2);
    const [u, v] = [0, 1, 2].filter(i => i !== axis);
    const lists = new Map();
    for (let f = 0; f < n; f++){
        const key = columnKey(Math.floor(all[u][f] / PAINT_CELL), Math.floor(all[v][f] / PAINT_CELL));
        let list = lists.get(key);
        if (!list) lists.set(key, list = []);
        list.push(f);
    }
    const cells = new Map();
    for (const [key, list] of lists) cells.set(key, Int32Array.from(list));
    return {cells, axis, u, v, lo, hi};
}
function columnKey(i, j){
    return i > -GRID_SPAN && i < GRID_SPAN && j > -GRID_SPAN && j < GRID_SPAN ? (i + GRID_SPAN) * 2 * GRID_SPAN + j + GRID_SPAN : i + "," + j;
}
// The grid of the surface's triangles before any edit: made once a surface
const paintGrids = new WeakMap();
function paintGrid(surface){
    if (!paintGrids.has(surface)) paintGrids.set(surface, cellsOf(centres(surface.faces, surface.positions)));
    return paintGrids.get(surface);
}
// The grid the state's triangles are found through: made again where they are once they moved more than PAINT_FAR
function gridOf(surface, state){
    return state.grid ? state.grid.cells : paintGrid(surface);
}
// The part of segment a-b within the box lo-hi (widened by reach), or null (Liang-Barsky)
function clipSegment(a, b, lo, hi, reach){
    let t0 = 0, t1 = 1;
    for (let i = 0; i < 3; i++){
        const d = b[i] - a[i], low = lo[i] - reach, high = hi[i] + reach;
        if (d === 0){
            if (a[i] < low || a[i] > high) return null;
            continue;
        }
        let ta = (low - a[i]) / d, tb = (high - a[i]) / d;
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta);
        t1 = Math.min(t1, tb);
        if (t0 > t1) return null;
    }
    const at = t => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
    return [at(t0), at(t1)];
}
// The triangles in the columns within reach of segment a-b (and maybe a few more), each given to visit, perhaps more
// than once. The segment is cut to the grid's bounds first, then walked in pieces no longer than reach, so a long
// one looks at the columns along it rather than at its whole box.
function nearSegment(grid, a, b, reach, visit){
    const part = clipSegment(a, b, grid.lo, grid.hi, reach);
    if (!part) return;
    const [p, q] = part, { u, v, cells } = grid;
    const length = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const pieces = Math.max(1, Math.ceil(length / Math.max(reach, 4 * PAINT_CELL)));
    for (let k = 0; k < pieces; k++){
        const s = k / pieces, t = (k + 1) / pieces;
        const su = p[u] + s * (q[u] - p[u]), tu = p[u] + t * (q[u] - p[u]);
        const sv = p[v] + s * (q[v] - p[v]), tv = p[v] + t * (q[v] - p[v]);
        const i0 = Math.floor((Math.min(su, tu) - reach) / PAINT_CELL), i1 = Math.floor((Math.max(su, tu) + reach) / PAINT_CELL);
        const j0 = Math.floor((Math.min(sv, tv) - reach) / PAINT_CELL), j1 = Math.floor((Math.max(sv, tv) + reach) / PAINT_CELL);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++){
            const list = cells.get(columnKey(i, j));
            if (list) for (const f of list) visit(f);
        }
    }
}

// The squared distance from a point to a segment
function segment2(px, py, pz, a, b){
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const length2 = dx * dx + dy * dy + dz * dz;
    const t = length2 ? Math.min(1, Math.max(0, ((px - a[0]) * dx + (py - a[1]) * dy + (pz - a[2]) * dz) / length2)) : 0;
    const x = a[0] + t * dx - px, y = a[1] + t * dy - py, z = a[2] + t * dz - pz;
    return x * x + y * y + z * z;
}
// A stroke's path as segments (a dab: one point, a segment of no length)
function strokeSegments(stroke){
    const p = stroke.points;
    if (p.length === 1) return [[p[0], p[0]]];
    const out = [];
    for (let i = 1; i < p.length; i++) out.push([p[i - 1], p[i]]);
    return out;
}
// The squared distance from a point to a stroke's path
function stroke2(stroke, x, y, z){
    let best = Infinity;
    for (const [a, b] of strokeSegments(stroke)) best = Math.min(best, segment2(x, y, z, a, b));
    return best;
}

// The triangles a stroke covers: their centres (where they are now) within its radius of its path, facing its view.
// near (optional, a Uint8Array per vertex): the vertices within its radius of its path marked too, whichever way
// their triangles face
export function strokeFaces(surface, state, stroke, near = null){
    const { faces } = surface, p = state.positions, r = stroke.radius, n = faces.length / 3;
    const done = new Uint8Array(n), out = [];
    const [vx, vy, vz] = stroke.view;
    // A triangle within the radius of the segment a-b (of the whole path when null) and facing the view is taken; one
    // farther may yet be within the radius of another segment, which looks at it again
    const consider = (f, a, b) => {
        if (done[f]) return;
        const t = 3 * faces[3 * f], u = 3 * faces[3 * f + 1], w = 3 * faces[3 * f + 2];
        const far2 = (x, y, z) => a ? segment2(x, y, z, a, b) : stroke2(stroke, x, y, z);
        if (near) for (const k of [t, u, w]) if (!near[k / 3] && far2(p[k], p[k + 1], p[k + 2]) <= r * r) near[k / 3] = 1;
        const cx = (p[t] + p[u] + p[w]) / 3, cy = (p[t + 1] + p[u + 1] + p[w + 1]) / 3, cz = (p[t + 2] + p[u + 2] + p[w + 2]) / 3;
        if (far2(cx, cy, cz) > r * r) return;
        done[f] = 1;
        // Not looked at again: its corners within the radius of any other segment are marked now
        if (near && a) for (const k of [t, u, w]) if (!near[k / 3] && stroke2(stroke, p[k], p[k + 1], p[k + 2]) <= r * r) near[k / 3] = 1;
        const ux = p[u] - p[t], uy = p[u + 1] - p[t + 1], uz = p[u + 2] - p[t + 2];
        const wx = p[w] - p[t], wy = p[w + 1] - p[t + 1], wz = p[w + 2] - p[t + 2];
        if ((uy * wz - uz * wy) * vx + (uz * wx - ux * wz) * vy + (ux * wy - uy * wx) * vz <= 0) return;  // faces away
        out.push(f);
    };
    if (state.shift > PAINT_FAR){
        for (let f = 0; f < n; f++) consider(f, null, null);
    } else {
        const grid = gridOf(surface, state), reach = r + state.shift + (near ? PAINT_CELL : 0);
        for (const [a, b] of strokeSegments(stroke)) nearSegment(grid, a, b, reach, f => consider(f, a, b));
    }
    return Int32Array.from(out).sort();
}

// The paint grid as faceGrid's near(point, reach, visit), its cells widened by how far the vertices moved; null (all
// the triangles looked at) once they moved too far for it
function sourceGrid(surface, state){
    if (state.shift > PAINT_FAR) return null;
    const grid = gridOf(surface, state);
    return {
        near(point, reach, visit){
            nearSegment(grid, point, point, reach + state.shift, visit);
        }
    };
}

// After vertices moved: the centres are made again when next needed, and how far any vertex now is from where it was
function movedNow(surface, state){
    state.at = null;
    const p = state.positions, q = state.grid ? state.grid.base : surface.positions;
    let most = 0;
    for (let i = 0; i < p.length; i += 3) most = Math.max(most, (p[i] - q[i]) ** 2 + (p[i + 1] - q[i + 1]) ** 2 + (p[i + 2] - q[i + 2]) ** 2);
    state.shift = Math.sqrt(most);
    if (state.shift > PAINT_FAR){
        // Too far for the grid: one made where the triangles are now (never changed after, so copies may share it)
        state.at = centres(surface.faces, p);
        state.grid = {cells: cellsOf(state.at), base: p.slice()};
        state.shift = 0;
    }
}

// Raise (or lower): the stroke's triangles' vertices moved amount along their mean normal (facing the view), the
// most on the path, fading to nothing at the radius; the vertices moved
function raise(surface, state, stroke, covered, amount){
    const { faces } = surface, p = state.positions, r = stroke.radius;
    let nx = 0, ny = 0, nz = 0;
    const vertices = new Set();
    for (const f of covered){
        const a = 3 * faces[3 * f], b = 3 * faces[3 * f + 1], c = 3 * faces[3 * f + 2];
        const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
        const wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2];
        nx += uy * wz - uz * wy;
        ny += uz * wx - ux * wz;
        nz += ux * wy - uy * wx;
        for (let k = 0; k < 3; k++) vertices.add(faces[3 * f + k]);
    }
    const length = Math.hypot(nx, ny, nz);
    if (!length) return 0;
    const [vx, vy, vz] = stroke.view, sign = nx * vx + ny * vy + nz * vz < 0 ? -1 : 1;
    nx *= sign / length;
    ny *= sign / length;
    nz *= sign / length;
    let moved = 0;
    for (const v of vertices){
        const d = Math.sqrt(stroke2(stroke, p[3 * v], p[3 * v + 1], p[3 * v + 2]));
        if (d >= r) continue;
        const t = 1 - d / r, w = amount * t * t * (3 - 2 * t);
        p[3 * v] += nx * w;
        p[3 * v + 1] += ny * w;
        p[3 * v + 2] += nz * w;
        moved++;
    }
    return moved;
}

export const PAINT_PASSES = 3;  // Smooth's passes a stroke, unless the edit gives its own
export const CLONE_FEATHER = 0.02;  // metres: the clone brush's blend at its edge, unless the edit gives its own
const PAINT_SPECK = 0.5;  // metres: a loop under the paint this wide or less is filled whichever way it turns (holes)
const OBJECT_DEPTH = 5;  // metres: how far along the view Remove Object reaches past what is nearest (the object's height)
const OBJECT_LAYER = 1;  // metres: a piece a shape marks whose top is farther below the nearest is not the object
const OBJECT_BAND = 3;  // rings of triangles round a marked object that the surface it stands on is fitted to
const OBJECT_BAND_LEAST = 12;  // corners: fewer in the band, and it grows (up to four times OBJECT_BAND rings)
const OBJECT_ABOVE = 0.05;  // metres: what lies above the fitted surface, or less than this below it, is removed
const OBJECT_BELOW = 0.2;  // metres: the most below the fitted surface what is removed may lie, however rough the band
const OBJECT_SIDE = 0.01;  // metres: the marked triangles' mean height off the surface that tells which side the object is on
const OBJECT_LOOSE = 2;  // open edges Remove Object made that no loop closes: more, and one hole round its footprint
const OBJECT_SECTORS = 64;  // directions round a footprint its hole's rim takes a corner in (at most)
const PAINT_NECK = 0.05;  // metres: a rim this close to itself across the view closes a hole seen from there (neckHoles)
const PAINT_DEPTH = 1;  // metres: how far along the view a rim may go and still be under the paint (neckHoles)
const NECK_TRIES = 20;  // necks looked at per chain of open edges and view, the longest stretches first
const CLONE_PIECE = 3;  // brush radii: the side of the cubes a Clone stroke is cut into, each a clone of its own
const CLONE_PIECES = [0.5, 4];  // metres: those cubes' side, at least and at most

// A paint edit on the state: each stroke's triangles removed, put back, smoothed, flattened or raised; or, for
// fill and clone, all the strokes' triangles and the holes they cover. fill(holes): applyEdit's.
function paint(surface, state, edit, fill){
    const { kept, positions, n } = state;
    if (edit.op === "object"){
        const toward = [0, 0, 0];
        for (const stroke of edit.strokes){
            const length = Math.hypot(...stroke.view) || 1;
            for (let i = 0; i < 3; i++) toward[i] += stroke.view[i] / length;
        }
        removeObject(surface, state, paintedObject(surface, state, edit.strokes), unit(toward), fill);
        return;
    }
    const op = edit.op, union = new Uint8Array(n), strokeFaceLists = [];
    const painted = op === "fill" || op === "clone" ? new Uint8Array(surface.count) : null;  // within the radius
    for (const stroke of edit.strokes){
        const covered = strokeFaces(surface, state, stroke, painted);
        strokeFaceLists.push(covered);
        if (op === "delete" || op === "restore"){
            for (const f of covered) kept[f] = op === "restore" ? 1 : 0;
        } else if (op === "smooth" || op === "flatten" || op === "raise"){
            const mask = new Uint8Array(n);
            for (const f of covered) mask[f] = 1;
            const count = op === "smooth" ? smooth(surface, kept, mask, positions, edit.passes || PAINT_PASSES) :
                op === "flatten" ? flatten(surface, kept, mask, positions) : raise(surface, state, stroke, covered, edit.amount);
            if (count){
                if (op === "flatten") state.flattened += count;
                state.moved += count;
                movedNow(surface, state);
            }
        } else for (const f of covered) union[f] = 1;
    }
    if (op !== "fill" && op !== "clone") return;
    // The holes whose whole rim is within the strokes' radius and that a triangle the strokes cover (one facing them)
    // borders: around a hole the surface is often crumpled, its far side's triangles facing away, yet the hole is
    // under the paint (and one with no triangle facing the strokes is behind the surface, not under the paint).
    // Small loops are holes whichever way they turn (holes's small): a speck under the brush is filled; so is a long
    // thin hole in surface that goes on past the paint (holes's near)
    const touched = new Uint8Array(surface.count);
    for (let f = 0; f < n; f++) if (union[f]) for (let k = 0; k < 3; k++) touched[surface.faces[3 * f + k]] = 1;
    const small = Math.min(PAINT_SPECK, ...edit.strokes.map(stroke => stroke.radius));
    const before = state.fills.length;
    fill(holes(surface, kept, state.fills, positions, painted, small).filter(hole => hole.rim.every(v => painted[v]) && hole.rim.some(v => touched[v])));
    // And those closed only as seen from the strokes (a rim that runs on past the paint)
    fill(neckHoles(surface, state, painted, edit.strokes, strokeFaceLists.flatMap(list => Array.from(list))).filter(hole => hole.rim.some(v => touched[v])));
    for (let i = before; i < state.fills.length; i++) state.fillDetail[i] = true;
    if (op === "fill") return;
    // Clone: clones of the surface at the offset from target to source, each over a piece of a stroke (a cube of
    // CLONE_PIECE radii), its patch's middle at the piece's middle and that much off at the source, all in the frame
    // of the source picked: the pieces' textures are one texture where they meet, each is made once, and a long
    // stroke's patches and textures stay as small as the brush (one clone for a whole stroke would need a patch as
    // wide as the stroke is long)
    const offset = [0, 1, 2].map(i => edit.source[i] - edit.target[i]);
    const picked = cloneSource(surface, positions, kept, {source: edit.source, patch: 1});
    if (!picked) return;
    const at = centres(surface.faces, positions);
    const feather = edit.feather === undefined ? CLONE_FEATHER : edit.feather;
    const strokeClones = [];
    edit.strokes.forEach((stroke, k) => {
        const side = Math.min(CLONE_PIECES[1], Math.max(CLONE_PIECES[0], CLONE_PIECE * stroke.radius));
        const pieces = new Map();
        for (const f of strokeFaceLists[k]){
            const key = Math.floor(at.xs[f] / side) + "," + Math.floor(at.ys[f] / side) + "," + Math.floor(at.zs[f] / side);
            if (!pieces.has(key)) pieces.set(key, []);
            pieces.get(key).push(f);
        }
        for (const list of pieces.values()){
            const faces = Int32Array.from(list);
            const middle = [at.xs, at.ys, at.zs].map(xs => faces.reduce((sum, f) => sum + xs[f], 0) / faces.length);
            let far = 0;
            for (const f of faces){
                for (let c = 0; c < 3; c++){
                    const v = 3 * surface.faces[3 * f + c];
                    far = Math.max(far, Math.hypot(positions[v] - middle[0], positions[v + 1] - middle[1], positions[v + 2] - middle[2]));
                }
            }
            const clone = {op: "clone", source: middle.map((x, i) => x + offset[i]), sourceNormal: picked.normal,
                patch: Math.min(20, Math.max(0.1, 2 * far + 0.1)), feather, spin: 0, anchor: middle, normal: edit.normal};
            state.clones.push([clone, faces]);
            strokeClones.push({clone, vertices: new Set(Array.from(faces, f => [surface.faces[3 * f], surface.faces[3 * f + 1], surface.faces[3 * f + 2]]).flat())});
        }
    });
    // Each fill under the strokes takes the clone of the last piece over all its rim (or over most of it)
    for (let i = 0; i < state.fills.length; i++){
        const ring = state.fills[i].ring;
        if (i < before && !ring.every(v => painted[v])) continue;
        let best = null, most = 0;
        for (const made of strokeClones){
            if (!made) continue;
            const count = ring.filter(v => made.vertices.has(v)).length;
            if (count >= most){
                best = made.clone;
                most = count;
            }
        }
        if (best) state.fillClone[i] = best;
    }
}

// Clone Patch: a source selected on the screen (a rectangle, circle or polygon, with its view and a depth) copied, its
// triangles and their texture as they are, to places on the surface; each copy filling the holes under it (fill) or
// taking the place of the surface under it (replace). The edit: {type: "clonepatch", source: {shape, ring: [[x, y],
// ...] (rectangle, polygon: the screen's -1 to 1) or centre [x, y] and radius (circle: in units of half the screen's
// height, x scaled by aspect), aspect, view (the camera's view-projection matrix, 16 numbers, column-major), camera
// {position, target}, depth (metres behind the surface)}, copies: [{at [x, y, z] (the surface where it goes), normal
// (that surface's, facing the view), turn (degrees about the normal, counter-clockwise), raise (metres along it),
// mode: "fill" | "replace"}]}
export const PATCH_RESOLUTION = 256;  // cells across the longer side of the source's box on the screen: its z-buffer
export const PATCH_FRONT = 0.05;  // metres behind the nearest surface that still count as its face (the plane fitted)
export const MAX_PATCH_TRIANGLES = 200000;  // a source with more copies nothing
export const MAX_COPIES = 50;  // copies an edit places
export const PATCH_CELL = 0.02;  // metres: the cells a copy's footprint is found in, on its plane, at the least
const PATCH_CELLS = 200;  // a copy's cells from where it goes to its farthest corner, at the most (larger cells past it)
export const PATCH_BAND = 0.3;  // metres off a copy's heights (along its normal) the surface under it is looked for
export const PATCH_FEATHER = 0.05;  // metres: the blend of Fill's texture at its edge

// Where a point is on a source's screen: [x, y, w] (w its distance along the view), or null behind the camera
function onSourceScreen(m, x, y, z){
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (w <= 0) return null;
    return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w];
}
// Whether a screen point is inside a source's shape
function inSource(source, x, y){
    if (source.shape === "circle"){
        const dx = (x - source.centre[0]) * source.aspect, dy = y - source.centre[1];
        return dx * dx + dy * dy <= source.radius * source.radius;
    }
    const ring = source.ring;
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++){
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
}
// A source's box on the screen: [x0, y0, x1, y1]
function sourceBox(source){
    if (source.shape === "circle"){
        const rx = source.radius / source.aspect, r = source.radius;
        return [source.centre[0] - rx, source.centre[1] - r, source.centre[0] + rx, source.centre[1] + r];
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of source.ring){
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
    }
    return [x0, y0, x1, y1];
}

// A source's triangles: the kept ones whose centres are inside its shape on its screen and no farther behind the
// surface there than its depth, the surface being the nearest kept triangle at that place on the screen (a z-buffer
// of the triangles over the shape's box, PATCH_RESOLUTION cells across, drawn as the GPU would). {faces (Int32Array),
// front (Int32Array: of them, those within PATCH_FRONT of the surface: its face)}, or null when none
export function patchSelection(surface, positions, kept, source){
    const { faces } = surface, n = faces.length / 3, m = source.view;
    const [bx0, by0, bx1, by1] = sourceBox(source);
    const size = Math.max(bx1 - bx0, by1 - by0, 1e-9) / PATCH_RESOLUTION;
    const nx = Math.ceil((bx1 - bx0) / size) + 1, ny = Math.ceil((by1 - by0) / size) + 1;
    const depthAt = new Float32Array(nx * ny).fill(Infinity);
    const sx = [0, 0, 0], sy = [0, 0, 0], sw = [0, 0, 0];
    for (let f = 0; f < n; f++){
        if (!kept[f]) continue;
        let behind = false, lo = Infinity, hi = -Infinity, lo2 = Infinity, hi2 = -Infinity;
        for (let k = 0; k < 3; k++){
            const v = 3 * faces[3 * f + k], q = onSourceScreen(m, positions[v], positions[v + 1], positions[v + 2]);
            if (!q){
                behind = true;
                break;
            }
            sx[k] = (q[0] - bx0) / size;
            sy[k] = (q[1] - by0) / size;
            sw[k] = q[2];
            lo = Math.min(lo, sx[k]);
            hi = Math.max(hi, sx[k]);
            lo2 = Math.min(lo2, sy[k]);
            hi2 = Math.max(hi2, sy[k]);
        }
        if (behind || hi < 0 || lo > nx - 1 || hi2 < 0 || lo2 > ny - 1) continue;
        const i0 = Math.max(0, Math.ceil(lo - 0.5)), i1 = Math.min(nx - 1, Math.floor(hi + 0.5));
        const j0 = Math.max(0, Math.ceil(lo2 - 0.5)), j1 = Math.min(ny - 1, Math.floor(hi2 + 0.5));
        const area = (sx[1] - sx[0]) * (sy[2] - sy[0]) - (sx[2] - sx[0]) * (sy[1] - sy[0]);
        if ((i0 >= i1 && j0 >= j1) || Math.abs(area) < 1e-12){
            // Smaller than a cell (or edge on): its nearest corner marks the cells its box touches
            const w = Math.min(sw[0], sw[1], sw[2]);
            for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (w < depthAt[j * nx + i]) depthAt[j * nx + i] = w;
            continue;
        }
        for (let j = j0; j <= j1; j++){
            for (let i = i0; i <= i1; i++){
                const a = ((sx[1] - i) * (sy[2] - j) - (sx[2] - i) * (sy[1] - j)) / area;
                const b = ((sx[2] - i) * (sy[0] - j) - (sx[0] - i) * (sy[2] - j)) / area;
                const c = 1 - a - b;
                if (a < -1e-6 || b < -1e-6 || c < -1e-6) continue;
                const w = 1 / (a / sw[0] + b / sw[1] + c / sw[2]);  // as the view draws it (perspective-correct)
                if (w < depthAt[j * nx + i]) depthAt[j * nx + i] = w;
            }
        }
    }
    const chosen = [], front = [];
    const depth = Math.max(0, source.depth || 0);
    for (let f = 0; f < n; f++){
        if (!kept[f]) continue;
        const a = 3 * faces[3 * f], b = 3 * faces[3 * f + 1], c = 3 * faces[3 * f + 2];
        const q = onSourceScreen(m, (positions[a] + positions[b] + positions[c]) / 3, (positions[a + 1] + positions[b + 1] + positions[c + 1]) / 3,
            (positions[a + 2] + positions[b + 2] + positions[c + 2]) / 3);
        if (!q || q[0] < bx0 || q[0] > bx1 || q[1] < by0 || q[1] > by1 || !inSource(source, q[0], q[1])) continue;
        const nearest = depthAt[Math.round((q[1] - by0) / size) * nx + Math.round((q[0] - bx0) / size)];
        if (q[2] > nearest + depth + PATCH_FRONT) continue;
        chosen.push(f);
        if (q[2] <= nearest + PATCH_FRONT) front.push(f);
    }
    if (!chosen.length) return null;
    return {faces: Int32Array.from(chosen), front: Int32Array.from(front)};
}

// A source's plane: fitted to its face, facing its camera: {point, normal, u, v (planeFrame's), bottom (metres along
// the normal from the plane to its lowest corner, 0 or less)}, or null
export function patchPlane(surface, positions, selection, source){
    const { faces } = surface;
    const frontVertices = new Set();
    for (const f of selection.front.length >= 2 ? selection.front : selection.faces) for (let k = 0; k < 3; k++) frontVertices.add(faces[3 * f + k]);
    const plane = fitPlane(positions, [...frontVertices]);
    if (!plane) return null;
    let normal = plane.normal;
    const camera = source.camera;
    if (camera){
        const toward = [0, 1, 2].map(i => camera.position[i] - plane.point[i]);
        if (normal[0] * toward[0] + normal[1] * toward[1] + normal[2] * toward[2] < 0) normal = normal.map(x => -x);
    }
    let bottom = 0;
    for (const f of selection.faces){
        for (let k = 0; k < 3; k++){
            const v = 3 * faces[3 * f + k];
            bottom = Math.min(bottom, (positions[v] - plane.point[0]) * normal[0] + (positions[v + 1] - plane.point[1]) * normal[1] + (positions[v + 2] - plane.point[2]) * normal[2]);
        }
    }
    return {point: plane.point, normal, ...planeFrame(normal), bottom};
}

// A copy's place for a source point: the point's place on the source's plane (across, up it, off it) put the same
// way on the copy's plane about where it goes, turned by its turn (as Clone Texture's patch turns, so Fill's texture
// meets the copy's own), raised along its normal. base: where on the source's plane the copy's place is (its face's
// point for Fill, at its bottom for Replace, so an object stands on the surface where it goes)
export function copyTransform(plane, copy){
    const m = copyMatrix(plane, copy);
    return (x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
}
// copyTransform as a 4 by 4 matrix (16 numbers, column-major, as three.js's Matrix4 takes them), for the view to move
// a copy's preview with
export function copyMatrix(plane, copy){
    const normal = unit(copy.normal), frame = planeFrame(normal);
    const turn = (copy.turn || 0) * Math.PI / 180, cs = Math.cos(turn), sn = Math.sin(turn);
    const base = copy.mode === "replace" ? plane.point.map((x, i) => x + plane.bottom * plane.normal[i]) : plane.point;
    // A source direction d goes to (cs s1 - sn s2) u' + (sn s1 + cs s2) v' + h n', with s1, s2, h its parts along
    // the source's u, v and normal: the matrix's columns are where the axes x, y and z go
    const column = axis => [0, 1, 2].map(i => {
        const s1 = plane.u[axis], s2 = plane.v[axis], h = plane.normal[axis];
        return (cs * s1 - sn * s2) * frame.u[i] + (sn * s1 + cs * s2) * frame.v[i] + h * normal[i];
    });
    const cx = column(0), cy = column(1), cz = column(2);
    const raise = copy.raise || 0;
    const t = [0, 1, 2].map(i => copy.at[i] + raise * normal[i] - (cx[i] * base[0] + cy[i] * base[1] + cz[i] * base[2]));
    return [cx[0], cx[1], cx[2], 0, cy[0], cy[1], cy[2], 0, cz[0], cz[1], cz[2], 0, t[0], t[1], t[2], 1];
}

// The cells of a copy's plane (cell metres a side, about where it goes, along its frame's u and v): a cell is a
// number; its place on the plane, in cells, from a point
const cellOf = (i, j) => (i + 32768) * 65536 + (j + 32768);
function planeCells(at, frame, normal, cell){
    return (x, y, z) => {
        const d = [x - at[0], y - at[1], z - at[2]];
        return [(d[0] * frame.u[0] + d[1] * frame.u[1] + d[2] * frame.u[2]) / cell, (d[0] * frame.v[0] + d[1] * frame.v[1] + d[2] * frame.v[2]) / cell,
            d[0] * normal[0] + d[1] * normal[1] + d[2] * normal[2]];
    };
}
// The cells whose middles a triangle covers (its corners in cells: [[i, j], ...]): with a surface's other triangles,
// exactly the cells it covers, holes left open
function insideCells(q, add){
    const i0 = Math.floor(Math.min(q[0][0], q[1][0], q[2][0])), i1 = Math.floor(Math.max(q[0][0], q[1][0], q[2][0]));
    const j0 = Math.floor(Math.min(q[0][1], q[1][1], q[2][1])), j1 = Math.floor(Math.max(q[0][1], q[1][1], q[2][1]));
    rasterise([q[0][0] - i0, q[0][1] - j0], [q[1][0] - i0, q[1][1] - j0], [q[2][0] - i0, q[2][1] - j0], i1 - i0 + 1, j1 - j0 + 1,
        (x, y) => add(cellOf(x + i0, y + j0)));
}
// The cells a triangle touches: those inside it, its corners' and its middle's
function touchedCells(q, add){
    insideCells(q, add);
    add(cellOf(Math.floor((q[0][0] + q[1][0] + q[2][0]) / 3), Math.floor((q[0][1] + q[1][1] + q[2][1]) / 3)));
    for (const p of q) add(cellOf(Math.floor(p[0]), Math.floor(p[1])));
}
// A corner's cell, the corner taken a hair toward its triangle's middle (m), so a corner on a cell's edge counts
// in the cell its triangle is in
const cornerCell = (p, m) => cellOf(Math.floor(p[0] + (m[0] - p[0]) * 1e-6), Math.floor(p[1] + (m[1] - p[1]) * 1e-6));

// A Clone Patch edit on the state: its source's triangles found (as the surface is at this point of the list),
// then each copy placed, filling or replacing as its mode says
function clonePatch(surface, state, edit){
    const { kept, positions } = state;
    const selection = patchSelection(surface, positions, kept, edit.source);
    if (!selection || selection.faces.length > MAX_PATCH_TRIANGLES) return;
    const plane = patchPlane(surface, positions, selection, edit.source);
    if (!plane) return;
    const { faces } = surface;
    const count = selection.faces.length;
    for (const copy of edit.copies.slice(0, MAX_COPIES)){
        const move = copyTransform(plane, copy);
        const copyPositions = new Float64Array(count * 9);
        let reach = 0;
        selection.faces.forEach((f, t) => {
            for (let k = 0; k < 3; k++){
                const v = 3 * faces[3 * f + k], q = move(positions[v], positions[v + 1], positions[v + 2]);
                copyPositions.set(q, 9 * t + 3 * k);
                reach = Math.max(reach, Math.hypot(q[0] - copy.at[0], q[1] - copy.at[1], q[2] - copy.at[2]));
            }
        });
        const normal = unit(copy.normal), frame = planeFrame(normal);
        const local = planeCells(copy.at, frame, normal, Math.max(PATCH_CELL, reach / PATCH_CELLS));
        // The copy seen along its normal: the cells it covers, its triangles' corners in cells, its heights
        const covers = new Set(), copyCorners = [];
        let lo = Infinity, hi = -Infinity;
        for (let t = 0; t < count; t++){
            const q = [0, 1, 2].map(k => local(copyPositions[9 * t + 3 * k], copyPositions[9 * t + 3 * k + 1], copyPositions[9 * t + 3 * k + 2]));
            for (const c of q){
                lo = Math.min(lo, c[2]);
                hi = Math.max(hi, c[2]);
            }
            copyCorners.push(q);
            insideCells(q, cell => covers.add(cell));
        }
        // The surface it goes on: for Replace, all within its heights (an object takes the place of what is there
        // to its full height); for Fill, only the surface where it goes (what lies deeper, seen through a hole,
        // neither covers the hole nor takes the copy's texture)
        const raise = copy.raise || 0;
        const [bandLo, bandHi] = copy.mode === "replace" ? [lo - PATCH_BAND, hi + PATCH_BAND] :
            [Math.min(0, raise) - PATCH_BAND, Math.max(0, raise) + PATCH_BAND];
        const near = [], seen = new Uint8Array(state.n);
        nearSegment(gridOf(surface, state), copy.at, copy.at, reach + PATCH_BAND + state.shift, f => {
            if (seen[f] || !kept[f]) return;
            seen[f] = 1;
            const q = [0, 1, 2].map(k => {
                const v = 3 * faces[3 * f + k];
                return local(positions[v], positions[v + 1], positions[v + 2]);
            });
            const h = (q[0][2] + q[1][2] + q[2][2]) / 3;
            if (h >= bandLo && h <= bandHi) near.push([f, q]);
        });
        const keepCopy = new Uint8Array(count).fill(1);
        const retexture = [];
        if (copy.mode === "replace"){
            // The surface wholly under the copy removed; what it only partly covers kept, with the copy's texture
            // where the copy overlaps it, so no gap opens round the copy
            for (const [f, q] of near){
                const m = [(q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3];
                const middle = covers.has(cellOf(Math.floor(m[0]), Math.floor(m[1])));
                const whole = middle && q.every(c => covers.has(cornerCell(c, m)));
                if (whole) kept[f] = 0;
                else if (middle || q.some(c => covers.has(cornerCell(c, m)))) retexture.push(f);
            }
        } else {
            // Fill: the copy's triangles only where it is over a hole (and a cell round it, so it overlaps the hole's
            // rim rather than leaving a crack), the surface under the rest retextured from the source
            const surfaceCells = new Set();
            for (const [, q] of near) insideCells(q, cell => surfaceCells.add(cell));
            const nearHole = new Set();
            for (const cell of covers){
                if (surfaceCells.has(cell)) continue;
                for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) nearHole.add(cell + di * 65536 + dj);
            }
            for (let t = 0; t < count; t++){
                let over = false;
                touchedCells(copyCorners[t], cell => { over = over || nearHole.has(cell); });
                if (!over) keepCopy[t] = 0;
            }
            for (const [f, q] of near){
                const m = [(q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3];
                if (covers.has(cellOf(Math.floor(m[0]), Math.floor(m[1])))) retexture.push(f);
            }
        }
        if (retexture.length){
            const patch = Math.min(20, Math.max(0.1, 2 * reach + 0.1));
            state.clones.push([{op: "clone", source: plane.point, sourceNormal: plane.normal, patch, feather: PATCH_FEATHER,
                spin: copy.turn || 0, anchor: copy.at, normal}, Int32Array.from(retexture)]);
        }
        state.copies.push({faces: selection.faces, positions: copyPositions, kept: keepCopy, placed: keepCopy.slice()});
    }
}

// The copies' triangles a later edit removes or puts back (a shape, the brush's Remove and Restore): the others
// (moving, smoothing) leave copies as they are. Put back is only what the copy placed: a Fill leaves out what would
// lie on the surface already there. The brush takes what faces its view, as on the surface (strokeFaces).
function editCopies(state, edit, applyShape){
    for (const copy of state.copies){
        const count = copy.faces.length, p = copy.positions;
        const xs = new Float64Array(count), ys = new Float64Array(count), zs = new Float64Array(count);
        for (let t = 0; t < count; t++){
            xs[t] = (p[9 * t] + p[9 * t + 3] + p[9 * t + 6]) / 3;
            ys[t] = (p[9 * t + 1] + p[9 * t + 4] + p[9 * t + 7]) / 3;
            zs[t] = (p[9 * t + 2] + p[9 * t + 5] + p[9 * t + 8]) / 3;
        }
        if (edit.type === "paint"){
            for (const stroke of edit.strokes){
                const r2 = stroke.radius * stroke.radius, [vx, vy, vz] = stroke.view;
                for (let t = 0; t < count; t++){
                    if (stroke2(stroke, xs[t], ys[t], zs[t]) > r2) continue;
                    const i = 9 * t;
                    const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2];
                    const wx = p[i + 6] - p[i], wy = p[i + 7] - p[i + 1], wz = p[i + 8] - p[i + 2];
                    if ((uy * wz - uz * wy) * vx + (uz * wx - ux * wz) * vy + (ux * wy - uy * wx) * vz <= 0) continue;  // faces away
                    copy.kept[t] = edit.op === "restore" ? 1 : 0;
                }
            }
        } else applyShape(xs, ys, zs, edit, copy.kept, null);
        for (let t = 0; t < count; t++) if (!copy.placed[t]) copy.kept[t] = 0;
    }
}

// The copies as each piece draws them: [{piece, positions (Float32Array), uvs (Float32Array or null), indices}], the
// kept triangles of every copy whose source triangles are that piece's, with their own uvs (a copy keeps its texture)
export function copyPieces(pieces, surface, copies){
    const lists = pieces.map(() => []);
    for (const copy of copies){
        for (let t = 0; t < copy.faces.length; t++) if (copy.kept[t]) lists[surface.pieceOf[copy.faces[t]]].push([copy, t]);
    }
    const out = [];
    lists.forEach((list, k) => {
        if (!list.length) return;
        const piece = pieces[k], positions = new Float32Array(list.length * 9), uvs = piece.uvs ? new Float32Array(list.length * 6) : null;
        const indices = new Uint32Array(list.length * 3);
        list.forEach(([copy, t], j) => {
            const local = surface.localOf[copy.faces[t]];
            for (let c = 0; c < 3; c++){
                for (let i = 0; i < 3; i++) positions[9 * j + 3 * c + i] = copy.positions[9 * t + 3 * c + i];
                if (uvs){
                    const corner = piece.indices[3 * local + c];
                    uvs[6 * j + 2 * c] = piece.uvs[2 * corner];
                    uvs[6 * j + 2 * c + 1] = piece.uvs[2 * corner + 1];
                }
                indices[3 * j + c] = 3 * j + c;
            }
        });
        out.push({piece: k, positions, uvs, indices});
    });
    return out;
}

// applyEdits a step at a time, so that a caller can keep the state between edits (createPreview): the state before
// any edit, one edit applied to it, and the result. copyEdits: a state to go on from without changing this one.
export function startEdits(surface){
    const n = surface.faces.length / 3;
    return {
        n, kept: new Uint8Array(n).fill(1), positions: Float64Array.from(surface.positions),
        at: null,  // the triangles' centres, made again when the vertices move (never changed in place)
        floating: 0, flattened: 0, moved: 0,
        fills: [], fillClone: [],  // the holes filled, and the Clone brush's clone each one takes its texture from (or none)
        fillDetail: [],  // whether a fill is textured from beside it whatever its size (the brush's)
        shift: 0,  // metres: the most any vertex has moved from where the grid has it (how far a triangle's centre can
                   // be from where the grid has it)
        grid: null,  // the grid made again after the vertices moved far ({cells, base: the positions it was made from}),
                     // or the surface's own (paintGrid)
        clones: [],  // [edit, the triangles it covered (Int32Array)]
        copies: [],  // Clone Patch's: [{faces: its source triangles, positions: 9 a triangle, kept: Uint8Array per triangle}]
    };
}
export function copyEdits(state){
    return {...state, kept: state.kept.slice(), positions: state.positions.slice(), fills: state.fills.slice(),
        fillClone: state.fillClone.slice(), fillDetail: state.fillDetail.slice(), clones: state.clones.slice(),
        copies: state.copies.map(copy => ({...copy, kept: copy.kept.slice()}))};
}
export function applyEdit(surface, state, edit, applyShape){
    const { n, kept, positions, fills } = state;
    const centresNow = () => (state.at = state.at || centres(surface.faces, positions));
    // The triangles a shape covers: what removing it would take out (a shape that keeps its inside: the rest)
    const coveredBy = shape => {
        const at = centresNow();
        const covered = applyShape(at.xs, at.ys, at.zs, {...shape, restore: false}, new Uint8Array(n).fill(1), null);
        for (let f = 0; f < n; f++) covered[f] = covered[f] ? 0 : 1;
        return covered;
    };
    const fill = chosen => {
        for (const hole of chosen){
            if (hole.rim.length > MAX_HOLE) continue;
            const made = fillHole(positions, hole.rim, hole.normal);
            if (made){
                fills.push(made);
                state.fillClone.push(null);
                state.fillDetail.push(false);
            }
        }
    };
    // A shape or the brush's Remove or Restore acts on the copies Clone Patch placed before it, as on the surface
    if (state.copies.length && (edit.op === "delete" || (edit.type === "paint" && (edit.op === "delete" || edit.op === "restore")))){
        editCopies(state, edit, applyShape);
    }
    if (edit.type === "clonepatch"){
        clonePatch(surface, state, edit);
    } else if (edit.type === "paint"){
        paint(surface, state, edit, fill);
    } else if (edit.op === "object"){
        // The object toward the view: up for a polygon (seen from above), toward the camera for a lasso; of what the
        // shape covers (through to the back), the triangles within OBJECT_DEPTH of what is nearest the view
        const covered = coveredBy(edit), at = centresNow();
        const camera = edit.camera;
        const toward = edit.type === "lasso" && camera ? unit(camera.position.map((x, i) => x - camera.target[i])) : [0, 0, 1];
        const height = f => at.xs[f] * toward[0] + at.ys[f] * toward[1] + at.zs[f] * toward[2];
        let front = -Infinity;
        for (let f = 0; f < n; f++) if (kept[f] && covered[f]) front = Math.max(front, height(f));
        const marked = new Uint8Array(n);
        for (let f = 0; f < n; f++) if (kept[f] && covered[f] && height(f) >= front - OBJECT_DEPTH) marked[f] = 1;
        // Only the pieces of it whose top is within OBJECT_LAYER of the nearest: not a surface under it apart from it
        const parts = components(surface.faces, surface.count, marked), tops = parts.sizes.map(() => -Infinity);
        for (let f = 0; f < n; f++) if (parts.label[f] >= 0) tops[parts.label[f]] = Math.max(tops[parts.label[f]], height(f));
        for (let f = 0; f < n; f++) if (parts.label[f] >= 0 && tops[parts.label[f]] < front - OBJECT_LAYER) marked[f] = 0;
        removeObject(surface, state, marked, toward, fill);
    } else if (edit.type === "holes"){
        fill(holes(surface, kept, fills, positions).filter(hole => hole.rim.length <= edit.size));
    } else if (edit.op === "delete"){
        const at = centresNow();
        applyShape(at.xs, at.ys, at.zs, edit, kept, null);
    } else if (edit.op === "move" || edit.type === "straighten"){
        const count = edit.op === "move" ? move(surface, kept, coveredBy(edit), positions, edit) : straighten(surface, kept, positions, edit);
        if (count){
            state.moved += count;
            movedNow(surface, state);
        }
    } else if (edit.type === "floating"){
        const parts = components(surface.faces, surface.count, kept);
        let largest = -1;
        parts.sizes.forEach((size, i) => { if (largest < 0 || size > parts.sizes[largest]) largest = i; });
        for (let f = 0; f < n; f++){
            const label = parts.label[f];
            if (label >= 0 && label !== largest && parts.sizes[label] < edit.size){
                kept[f] = 0;
                state.floating++;
            }
        }
    }
    if (fills.length && edit.op !== "move" && edit.type !== "straighten") dropLooseFills(surface, state);
}

// The fills an edit took the surface round from: one with a rim corner that has neither a kept triangle nor
// another fill left goes too (so a fill does not stay behind as a patch in the air, and the hole can be filled
// again), until none is left so. By corners, not edges: a fill's rim can cut across the surface (Remove Object's
// round a footprint, the brush's closed as seen from the stroke)
function dropLooseFills(surface, state){
    const { kept } = state, { start, list } = vertexFaces(surface);
    const onSurface = v => {
        for (let i = start[v]; i < start[v + 1]; i++) if (kept[list[i]]) return true;
        return false;
    };
    // How many fills have each corner, so that a fill against another is held by it
    const users = new Map();
    const use = (fill, step) => { for (const v of fill.ring) users.set(v, (users.get(v) || 0) + step); };
    for (const fill of state.fills) use(fill, 1);
    const alive = state.fills.map(() => true);
    let changed = true;
    while (changed){
        changed = false;
        state.fills.forEach((fill, i) => {
            if (!alive[i]) return;
            if (fill.ring.every(v => users.get(v) > 1 || onSurface(v))) return;
            alive[i] = false;
            use(fill, -1);
            changed = true;
        });
    }
    if (alive.every(Boolean)) return;
    for (const name of ["fills", "fillClone", "fillDetail"]){
        const left = state[name].filter((_x, i) => alive[i]);
        state[name].length = 0;
        state[name].push(...left);
    }
}

export function finishEdits(surface, state){
    const { n, kept, positions } = state;
    let removed = 0;
    for (let f = 0; f < n; f++) if (!kept[f]) removed++;
    // A clone whose source has no surface left near it (as cloneSource finds it, after all the edits) is left out:
    // its triangles keep their own texture, and its fills are textured from beside them
    const sourced = new Map(), grid = sourceGrid(surface, state);
    const found = edit => {
        const key = edit.source.join(",") + "|" + edit.patch;
        if (!sourced.has(key)) sourced.set(key, !!cloneSource(surface, positions, kept, edit, grid));
        return sourced.get(key);
    };
    const fills = state.fills.map((made, i) => state.fillClone[i] && found(state.fillClone[i]) ? {...made, clone: state.fillClone[i]} :
        state.fillDetail[i] || state.fillClone[i] ? {...made, detail: true} : made);
    const added = fills.reduce((sum, f) => sum + f.triangles.length / 3, 0);
    // Clone Texture: each kept triangle goes to the last clone covering it
    const clones = state.clones.filter(([edit]) => found(edit));
    const cloneOf = new Int32Array(n).fill(-1);
    clones.forEach(([, faces], k) => { for (const f of faces) if (kept[f]) cloneOf[f] = k; });
    const cloned = clones.map(([edit, faces], k) => ({edit, faces: faces.filter(f => cloneOf[f] === k)})).filter(c => c.faces.length);
    const clonedCount = cloned.reduce((sum, c) => sum + c.faces.length, 0);
    // The triangles near a point (for the texture cache's keys: cloneParts), through the grid as it is now
    const now = gridOf(surface, state), shift = state.shift;
    const near = state.shift > PAINT_FAR ? null : (point, reach, visit) => nearSegment(now, point, point, reach + shift, visit);
    const copies = state.copies.filter(copy => copy.kept.some(Boolean));
    const copied = copies.reduce((sum, copy) => sum + copy.kept.reduce((s, k) => s + k, 0), 0);
    return {kept, positions, removed, floating: state.floating, flattened: state.flattened, fills, added, moved: state.moved,
        clones: cloned, cloneOf, cloned: clonedCount, near, copies, copied};
}

// The edits' result kept between calls, for a view that shows them as they change: preview(edits) answers
// applyEdits(surface, edits, applyShape)'s result, working from the state before the first edit that differs from
// the last call's (most changes are to the last edit). The states before a few recent changes are kept.
export const PREVIEW_STATES = 4;
export function createPreview(surface, applyShape){
    let keys = [];
    const states = new Map([[0, startEdits(surface)]]);  // the state before edit i (its own: never changed)
    return edits => {
        const next = edits.map(edit => JSON.stringify(edit));
        let first = 0;
        while (first < keys.length && first < next.length && keys[first] === next[first]) first++;
        for (const i of [...states.keys()]) if (i > first) states.delete(i);
        const from = Math.max(...[...states.keys()].filter(i => i <= first));
        const state = copyEdits(states.get(from));
        for (let i = from; i < edits.length; i++){
            if (i === first && i > from){
                states.set(i, copyEdits(state));
                // At most PREVIEW_STATES besides the start: the oldest go
                const kept = [...states.keys()].filter(k => k > 0).sort((a, b) => a - b);
                while (kept.length > PREVIEW_STATES) states.delete(kept.shift());
            }
            applyEdit(surface, state, edits[i], applyShape);
        }
        keys = next;
        return finishEdits(surface, state);
    };
}

// The model's pieces after the edits, to draw or to write: for each piece its kept triangles, with the surface's
// vertices after the edits for its corners (a vertex moved moves every corner welded to it) and its own uvs, the
// corners no kept triangle uses left out: [{piece: its number, positions: Float32Array, uvs: Float32Array or null,
// indices: Uint32Array}]
export function editedPieces(pieces, surface, result){
    const made = new Map((result.copies && result.copies.length ? copyPieces(pieces, surface, result.copies) : []).map(c => [c.piece, c]));
    const triangles = pieces.map(() => []);
    for (let f = 0; f < result.kept.length; f++){
        if (result.kept[f] && !(result.cloneOf && result.cloneOf[f] >= 0)) triangles[surface.pieceOf[f]].push(surface.localOf[f]);
    }
    return pieces.map((piece, k) => {
        const idx = piece.indices, ids = surface.vertexOf[k];
        const corners = piece.positions.length / 3;
        const newIndex = new Int32Array(corners).fill(-1);
        let used = 0;
        const indices = new Uint32Array(triangles[k].length * 3);
        triangles[k].forEach((t, j) => {
            for (let c = 0; c < 3; c++){
                const corner = idx[3 * t + c];
                if (newIndex[corner] < 0) newIndex[corner] = used++;
                indices[3 * j + c] = newIndex[corner];
            }
        });
        const positions = new Float32Array(used * 3), uvs = piece.uvs ? new Float32Array(used * 2) : null;
        for (let corner = 0; corner < corners; corner++){
            const i = newIndex[corner];
            if (i < 0) continue;
            const v = 3 * ids[corner];
            positions[3 * i] = result.positions[v];
            positions[3 * i + 1] = result.positions[v + 1];
            positions[3 * i + 2] = result.positions[v + 2];
            if (uvs){
                uvs[2 * i] = piece.uvs[2 * corner];
                uvs[2 * i + 1] = piece.uvs[2 * corner + 1];
            }
        }
        return {piece: k, positions, uvs, indices};
    }).map(edited => withCopies(edited, made.get(edited.piece)));
}
// A piece's triangles with its copies' after them (copyPieces'), or as they are
function withCopies(edited, copies){
    if (!copies) return edited;
    const corners = edited.positions.length / 3;
    const positions = new Float32Array(edited.positions.length + copies.positions.length);
    positions.set(edited.positions);
    positions.set(copies.positions, edited.positions.length);
    let uvs = null;
    if (edited.uvs){
        uvs = new Float32Array(edited.uvs.length + copies.uvs.length);
        uvs.set(edited.uvs);
        uvs.set(copies.uvs, edited.uvs.length);
    }
    const indices = new Uint32Array(edited.indices.length + copies.indices.length);
    indices.set(edited.indices);
    for (let i = 0; i < copies.indices.length; i++) indices[edited.indices.length + i] = copies.indices[i] + corners;
    return {...edited, positions, uvs, indices};
}

// Each fill's colours: an [r, g, b] (0 to 255) for each vertex of its rim, the model's texture there, from a corner
// of a triangle at that vertex. sample(piece, u, v): the colour of a piece's texture at u, v (glTF's: v down).
// The first triangle at each vertex, and the vertex's corner in it: made once a surface (they depend only on its
// triangles)
const firstCorners = new WeakMap();
function cornersOf(surface){
    if (!firstCorners.has(surface)){
        const cornerOf = new Int32Array(surface.count).fill(-1), faceOf = new Int32Array(surface.count);
        const { faces } = surface;
        for (let f = 0; f < faces.length / 3; f++){
            for (let k = 0; k < 3; k++){
                const v = faces[3 * f + k];
                if (cornerOf[v] < 0){
                    faceOf[v] = f;
                    cornerOf[v] = k;
                }
            }
        }
        firstCorners.set(surface, {cornerOf, faceOf});
    }
    return firstCorners.get(surface);
}
export function fillColours(surface, pieces, fills, sample){
    if (!fills.length) return [];
    const { cornerOf, faceOf } = cornersOf(surface);
    return fills.map(fill => {
        const out = new Float32Array(fill.ring.length * 3);
        fill.ring.forEach((v, i) => {
            const f = faceOf[v], piece = surface.pieceOf[f], local = surface.localOf[f];
            const corner = pieces[piece].indices[3 * local + cornerOf[v]], uvs = pieces[piece].uvs;
            const colour = uvs ? sample(piece, uvs[2 * corner], uvs[2 * corner + 1]) : [128, 128, 128];
            out[3 * i] = colour[0];
            out[3 * i + 1] = colour[1];
            out[3 * i + 2] = colour[2];
        });
        return out;
    });
}

// A texture's colour at u, v: rgba (size by size, rows from the top, as glTF's v) at the nearest texel
export function sampleImage(rgba, size, u, v){
    const wrap = t => t - Math.floor(t);
    const x = Math.min(size - 1, Math.floor(wrap(u) * size)), y = Math.min(size - 1, Math.floor(wrap(v) * size));
    const i = 4 * (y * size + x);
    return [rgba[i], rgba[i + 1], rgba[i + 2]];
}

export const FILL_TEXEL = 0.02;  // metres a texel of the fills' texture covers
export const FILL_CELL = [4, 256];  // texels: the fewest and most across one fill's patch
export const FILL_WIDTH = 2048;  // texels: the fills' texture's width (its height as its patches need)
const FILL_PAD = 2;
const FILL_SAMPLES = 64;  // rim colours blended for each texel, at most

// The fills as one more piece for the model, with a texture made for it: each fill a patch, its rim's colours
// blended across it (inverse distance). {piece: {positions, uvs, indices}, width, height, rgba} or null with no fill.
export function fillAtlas(fills, colours, positions){
    if (!fills.length) return null;
    // Each fill's patch, its size from its extent on its plane
    const cells = fills.map(fill => {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let i = 0; i < fill.xs.length; i++){
            x0 = Math.min(x0, fill.xs[i]);
            x1 = Math.max(x1, fill.xs[i]);
            y0 = Math.min(y0, fill.ys[i]);
            y1 = Math.max(y1, fill.ys[i]);
        }
        const fit = t => Math.max(FILL_CELL[0], Math.min(FILL_CELL[1], Math.ceil(t / FILL_TEXEL)));
        return {x0, y0, sx: Math.max(x1 - x0, 1e-6), sy: Math.max(y1 - y0, 1e-6), w: fit(x1 - x0), h: fit(y1 - y0)};
    });
    // Shelves, the tallest patches first
    const order = cells.map((_c, i) => i).sort((a, b) => cells[b].h - cells[a].h);
    let x = 0, y = 0, shelf = 0;
    for (const i of order){
        const c = cells[i], w = c.w + 2 * FILL_PAD, h = c.h + 2 * FILL_PAD;
        if (x + w > FILL_WIDTH){
            x = 0;
            y += shelf;
            shelf = 0;
        }
        c.left = x + FILL_PAD;
        c.top = y + FILL_PAD;
        x += w;
        shelf = Math.max(shelf, h);
    }
    const width = FILL_WIDTH, height = y + shelf;
    const rgba = new Uint8ClampedArray(width * height * 4);
    let corners = 0, triangles = 0;
    for (const fill of fills){
        corners += fill.ring.length;
        triangles += fill.triangles.length;
    }
    const piecePositions = new Float32Array(corners * 3), uvs = new Float32Array(corners * 2), indices = new Uint32Array(triangles);
    let base = 0, t = 0;
    fills.forEach((fill, k) => {
        const c = cells[k], colour = colours[k], m = fill.ring.length;
        const step = Math.max(1, Math.floor(m / FILL_SAMPLES));
        const samples = [];
        for (let i = 0; i < m; i += step) samples.push(i);
        // A rim vertex's place in the patch, in texels
        const px = i => c.left + (fill.xs[i] - c.x0) / c.sx * c.w, py = i => c.top + (fill.ys[i] - c.y0) / c.sy * c.h;
        for (let ty = -FILL_PAD; ty < c.h + FILL_PAD; ty++){
            for (let tx = -FILL_PAD; tx < c.w + FILL_PAD; tx++){
                const cx = c.left + tx + 0.5, cy = c.top + ty + 0.5;
                let r = 0, g = 0, b = 0, weights = 0;
                for (const i of samples){
                    const d2 = (px(i) - cx) ** 2 + (py(i) - cy) ** 2;
                    const w = 1 / (d2 + 0.25);
                    r += colour[3 * i] * w;
                    g += colour[3 * i + 1] * w;
                    b += colour[3 * i + 2] * w;
                    weights += w;
                }
                const at = 4 * ((c.top + ty) * width + c.left + tx);
                rgba[at] = r / weights;
                rgba[at + 1] = g / weights;
                rgba[at + 2] = b / weights;
                rgba[at + 3] = 255;
            }
        }
        for (let i = 0; i < m; i++){
            const v = 3 * fill.ring[i];
            piecePositions[3 * (base + i)] = positions[v];
            piecePositions[3 * (base + i) + 1] = positions[v + 1];
            piecePositions[3 * (base + i) + 2] = positions[v + 2];
            uvs[2 * (base + i)] = px(i) / width;
            uvs[2 * (base + i) + 1] = py(i) / height;
        }
        for (const corner of fill.triangles) indices[t++] = base + corner;
        base += m;
    });
    return {piece: {positions: piecePositions, uvs, indices}, width, height, rgba};
}

// A plane's two directions across it: v the most upward (north for a level plane), u across, so that u, v and the
// normal turn as x, y and z do
export function planeFrame(normal){
    const [nx, ny, nz] = normal;
    let vx = -nz * nx, vy = -nz * ny, vz = 1 - nz * nz;  // up, less its part along the normal
    let length = Math.hypot(vx, vy, vz);
    if (length < 0.1){
        vx = -ny * nx;
        vy = 1 - ny * ny;
        vz = -ny * nz;
        length = Math.hypot(vx, vy, vz);
    }
    const v = [vx / length, vy / length, vz / length];
    const u = [v[1] * nz - v[2] * ny, v[2] * nx - v[0] * nz, v[0] * ny - v[1] * nx];
    return {u, v};
}

// A clone's square on its plane about its anchor (the Clone brush's): the normal, and the square's sides' directions
// (a, b), its turn as renderPart turns the patch, so that the patch's square lands on it
export function cloneAxes(normal, spin){
    const length = Math.hypot(...normal) || 1, n = normal.map(x => x / length);
    const { u, v } = planeFrame(n);
    const turn = spin * Math.PI / 180, c = Math.cos(turn), s = Math.sin(turn);
    return {n, a: [0, 1, 2].map(i => c * u[i] + s * v[i]), b: [0, 1, 2].map(i => s * u[i] - c * v[i])};
}

// Clone Texture's source: the kept triangles whose centres are within the patch's reach of source, the plane of their
// vertices through source, its frame and the patch's half width; null where no triangle is near
export function cloneSource(surface, positions, kept, edit, grid = null){
    const { faces } = surface, [sx, sy, sz] = edit.source, half = edit.patch / 2, reach2 = 2 * half * half;
    const near = [], vertices = new Set();
    const consider = f => {
        if (!kept[f]) return;
        const a = 3 * faces[3 * f], b = 3 * faces[3 * f + 1], c = 3 * faces[3 * f + 2];
        const cx = (positions[a] + positions[b] + positions[c]) / 3 - sx;
        const cy = (positions[a + 1] + positions[b + 1] + positions[c + 1]) / 3 - sy;
        const cz = (positions[a + 2] + positions[b + 2] + positions[c + 2]) / 3 - sz;
        if (cx * cx + cy * cy + cz * cz > reach2) return;
        near.push(f);
        for (let k = 0; k < 3; k++) vertices.add(faces[3 * f + k]);
    };
    if (grid) grid.near(edit.source, Math.sqrt(reach2), consider);
    else for (let f = 0; f < faces.length / 3; f++) consider(f);
    const plane = fitPlane(positions, [...vertices]);
    if (!plane) return null;
    // A clone brush's strokes share the frame of the source the brush picked, so their textures meet without a seam
    const normal = edit.sourceNormal || plane.normal;
    return {faces: near, point: edit.source, normal, ...planeFrame(normal), half};
}

const GRID_SPAN = 65536;  // cells: a grid's cells this far from the origin a side are keyed by number

// The kept triangles' centres in cells, to find those near a point quickly: near(point, reach, visit) visits each
// triangle whose centre may be within reach
export function faceGrid(surface, positions, kept, cell, bounds = null){
    const cells = new Map(), { faces } = surface;
    // A cell's key: a number while its place fits in 17 bits a side (cells within 65,536 of the origin), else text
    const key = (x, y, z) => x > -GRID_SPAN && x < GRID_SPAN && y > -GRID_SPAN && y < GRID_SPAN && z > -GRID_SPAN && z < GRID_SPAN ?
        ((x + GRID_SPAN) * 2 * GRID_SPAN + y + GRID_SPAN) * 2 * GRID_SPAN + z + GRID_SPAN : x + "," + y + "," + z;
    for (let f = 0; f < faces.length / 3; f++){
        if (!kept[f]) continue;
        const a = 3 * faces[3 * f], b = 3 * faces[3 * f + 1], c = 3 * faces[3 * f + 2];
        // bounds ([[x, y, z], [x, y, z]]): only the triangles with a corner inside (those near where it is asked)
        if (bounds && !inBounds(bounds, positions, a) && !inBounds(bounds, positions, b) && !inBounds(bounds, positions, c)) continue;
        const k = key(Math.floor((positions[a] + positions[b] + positions[c]) / 3 / cell),
            Math.floor((positions[a + 1] + positions[b + 1] + positions[c + 1]) / 3 / cell),
            Math.floor((positions[a + 2] + positions[b + 2] + positions[c + 2]) / 3 / cell));
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(f);
    }
    return {
        near(point, reach, visit){
            const lo = point.map(t => Math.floor((t - reach) / cell)), hi = point.map(t => Math.floor((t + reach) / cell));
            for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++){
                const list = cells.get(key(x, y, z));
                if (list) for (const f of list) visit(f);
            }
        }
    };
}

export const FILL_DETAIL = 0.1;  // metres: a fill this wide or wider (from its middle) is textured from beside it

// A fill's source beside it: of four patches as wide as the fill, one fill-width away along its plane's
// directions, the one with the most surface facing as the fill does ({edit, source}: cloneSource's); null when none
// has any
function fillSource(surface, positions, kept, fill, grid){
    const n = fill.plane.normal, { u, v } = planeFrame(n), r = fill.radius;
    let mx = 0, my = 0, mz = 0;
    for (const vtx of fill.ring){
        mx += positions[3 * vtx] / fill.ring.length;
        my += positions[3 * vtx + 1] / fill.ring.length;
        mz += positions[3 * vtx + 2] / fill.ring.length;
    }
    let best = null, bestScore = 0;
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){
        const point = [0, 1, 2].map(i => [mx, my, mz][i] + 2 * r * (du * u[i] + dv * v[i]));
        const edit = {source: point, patch: 2 * r};
        const source = cloneSource(surface, positions, kept, edit, grid);
        if (!source) continue;
        const facing = source.normal[0] * n[0] + source.normal[1] * n[1] + source.normal[2] * n[2];
        const score = source.faces.length * facing * facing;
        if (score > bestScore){
            bestScore = score;
            best = {edit, source};
        }
    }
    return best;
}

function inBounds([lo, hi], positions, i){
    return positions[i] >= lo[0] && positions[i] <= hi[0] && positions[i + 1] >= lo[1] && positions[i + 1] <= hi[1] &&
        positions[i + 2] >= lo[2] && positions[i + 2] <= hi[2];
}

// The fills drawn with the smooth blend (fillAtlas) and those textured from beside them (cloneAtlas)
export function splitFills(fills){
    const detailed = f => f.radius >= FILL_DETAIL || !!f.clone || !!f.detail;  // a Clone brush's fills take its texture; the brush's are all textured
    return {smooth: fills.filter(f => !detailed(f)), detailed: fills.filter(detailed)};
}

export const CLONE_TEXEL = 0.01;  // metres a texel of a source patch covers
const MAX_PATCH = 1024;  // texels across a source patch
const MAX_CELL = 2048;  // texels across one clone's part of the texture
export const CLONE_WIDTH = 4096;  // texels: the clones' texture's width, at least
export const MAX_TEXTURE = 16384;  // texels a side: the most a texture made can have (what many GPUs show at most)

// Where each piece's texture is read by the clones: {piece: [u0, v0, u1, v1]}, for the caller to load those parts
// Grows regions ({piece: [u0, v0, u1, v1]}) to take in triangle f's texture
function takeRegion(surface, pieces, regions, f){
    const k = surface.pieceOf[f], uvs = pieces[k].uvs;
    if (!uvs) return;
    const r = regions.get(k) || [Infinity, Infinity, -Infinity, -Infinity];
    for (let c = 0; c < 3; c++){
        const corner = pieces[k].indices[3 * surface.localOf[f] + c];
        r[0] = Math.min(r[0], uvs[2 * corner]);
        r[1] = Math.min(r[1], uvs[2 * corner + 1]);
        r[2] = Math.max(r[2], uvs[2 * corner]);
        r[3] = Math.max(r[3], uvs[2 * corner + 1]);
    }
    regions.set(k, r);
}

export function cloneRegions(surface, pieces, result){
    const regions = new Map();
    const take = f => takeRegion(surface, pieces, regions, f);
    const sourceOf = clonesSources(surface, result);
    for (const clone of result.clones){
        for (const f of clone.faces) take(f);
        const source = sourceOf(clone.edit);
        if (source) for (const f of source.faces) take(f);
    }
    const detailed = splitFills(result.fills).detailed;
    if (detailed.length){
        const grid = faceGrid(surface, result.positions, result.kept, 0.5);
        const faceOf = firstFaces(surface);
        for (const fill of detailed){
            for (const vtx of fill.ring) take(faceOf[vtx]);
            const source = fill.clone ? sourceOf(fill.clone) : fillSource(surface, result.positions, result.kept, fill, grid)?.source;
            if (source) for (const f of source.faces) take(f);
        }
    }
    return regions;
}

// The clones' sources, each found once however many clones share it (the Clone brush's strokes of one size do)
function clonesSources(surface, result){
    const found = new Map();
    let grid = null;
    return edit => {
        const key = edit.source.join(",") + "|" + edit.patch + "|" + (edit.sourceNormal || "");
        if (!found.has(key)){
            if (!grid && result.clones.length > 1) grid = faceGrid(surface, result.positions, result.kept, 0.5);
            found.set(key, cloneSource(surface, result.positions, result.kept, edit, grid));
        }
        return found.get(key);
    };
}

// A triangle at each surface vertex (the first that has it)
function firstFaces(surface){
    return cornersOf(surface).faceOf;
}

// Fills a triangle's texels: for each texel centre inside a, b, c (texel coordinates), visit(x, y, wa, wb, wc)
function rasterise(a, b, c, width, height, visit){
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (!area) return;
    for (let y = y0; y <= y1; y++){
        for (let x = x0; x <= x1; x++){
            const px = x + 0.5, py = y + 0.5;
            const wa = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area;
            const wb = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area;
            const wc = 1 - wa - wb;
            if (wa >= -1e-9 && wb >= -1e-9 && wc >= -1e-9) visit(x, y, wa, wb, wc);
        }
    }
}

// A face's corner uv: [u, v]
function cornerUv(surface, pieces, f, c){
    const k = surface.pieceOf[f], corner = pieces[k].indices[3 * surface.localOf[f] + c], uvs = pieces[k].uvs;
    return uvs ? [uvs[2 * corner], uvs[2 * corner + 1]] : [0, 0];
}

// A face's texture colour at weights of its corners, its corners' uvs read once: (wa, wb, wc) => colour
function faceSampler(surface, pieces, f, sample){
    const a = cornerUv(surface, pieces, f, 0), b = cornerUv(surface, pieces, f, 1), c = cornerUv(surface, pieces, f, 2), k = surface.pieceOf[f];
    return (wa, wb, wc) => sample(k, a[0] * wa + b[0] * wb + c[0] * wc, a[1] * wa + b[1] * wb + c[1] * wc);
}

// A source patch: the source triangles drawn flat on its plane, size texels square; texels no triangle covers
// take their neighbours' colours. {rgba: Float32Array of r, g, b, size, texel}
function sourcePatch(surface, pieces, positions, source, sample){
    const texel = Math.max(CLONE_TEXEL, 2 * source.half / MAX_PATCH);
    const size = Math.max(2, Math.ceil(2 * source.half / texel));
    const rgb = new Float32Array(size * size * 3), have = new Uint8Array(size * size);
    const { u, v, point } = source;
    const at = vtx => {
        const dx = positions[3 * vtx] - point[0], dy = positions[3 * vtx + 1] - point[1], dz = positions[3 * vtx + 2] - point[2];
        return [(dx * u[0] + dy * u[1] + dz * u[2]) / texel + size / 2, size / 2 - (dx * v[0] + dy * v[1] + dz * v[2]) / texel];
    };
    for (const f of source.faces){
        const { faces } = surface, colourAt = faceSampler(surface, pieces, f, sample);
        rasterise(at(faces[3 * f]), at(faces[3 * f + 1]), at(faces[3 * f + 2]), size, size, (x, y, wa, wb, wc) => {
            const colour = colourAt(wa, wb, wc);
            const i = y * size + x;
            rgb[3 * i] = colour[0];
            rgb[3 * i + 1] = colour[1];
            rgb[3 * i + 2] = colour[2];
            have[i] = 1;
        });
    }
    fillGaps(rgb, have, size, size);
    return {rgb, size, texel};
}

// Texels not had take the mean of had neighbours, pass after pass; any left, the mean of all
function fillGaps(rgb, have, width, height){
    let missing = 0, mean = [0, 0, 0], had = 0;
    for (let i = 0; i < width * height; i++){
        if (have[i]){
            for (let c = 0; c < 3; c++) mean[c] += rgb[3 * i + c];
            had++;
        } else missing++;
    }
    mean = had ? mean.map(x => x / had) : [128, 128, 128];
    // Each pass takes the texels beside those had before it (a layer), each the mean of those had neighbours
    const beside = (i, visit) => {
        const x = i % width, y = (i - x) / width;
        if (x + 1 < width) visit(i + 1);
        if (x > 0) visit(i - 1);
        if (y + 1 < height) visit(i + width);
        if (y > 0) visit(i - width);
    };
    const queued = new Uint8Array(width * height);
    let layer = [];
    if (missing && had){
        for (let i = 0; i < width * height; i++){
            if (have[i]) continue;
            beside(i, j => { if (have[j] && !queued[i]){ queued[i] = 1; layer.push(i); } });
        }
    }
    for (let pass = 0; pass < 64 && layer.length; pass++){
        for (const i of layer){
            let r = 0, g = 0, b = 0, m = 0;
            beside(i, j => {
                if (!have[j]) return;
                r += rgb[3 * j];
                g += rgb[3 * j + 1];
                b += rgb[3 * j + 2];
                m++;
            });
            rgb[3 * i] = r / m;
            rgb[3 * i + 1] = g / m;
            rgb[3 * i + 2] = b / m;
        }
        for (const i of layer) have[i] = 1;
        const next = [];
        for (const i of layer) beside(i, j => { if (!have[j] && !queued[j]){ queued[j] = 1; next.push(j); } });
        layer = next;
    }
    for (let i = 0; i < width * height; i++){
        if (have[i]) continue;
        rgb[3 * i] = mean[0];
        rgb[3 * i + 1] = mean[1];
        rgb[3 * i + 2] = mean[2];
    }
}

// A texel's place in a patch of size repeated mirrored
function mirrored(t, size){
    const m = ((t % (2 * size)) + 2 * size) % (2 * size);
    return m < size ? m : 2 * size - 1 - m;
}

// The patch's colour at a texel position, repeated mirrored (no seam where copies meet), bilinear
function patchColour(patch, x, y){
    const { size, rgb } = patch;
    const fx = x - 0.5, fy = y - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const xa = mirrored(x0, size), xb = mirrored(x0 + 1, size), ya = mirrored(y0, size) * size, yb = mirrored(y0 + 1, size) * size;
    const i00 = 3 * (ya + xa), i10 = 3 * (ya + xb), i01 = 3 * (yb + xa), i11 = 3 * (yb + xb);
    const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
    return [0, 1, 2].map(c => 0 + rgb[i00 + c] * w00 + rgb[i10 + c] * w10 + rgb[i01 + c] * w01 + rgb[i11 + c] * w11);
}

// Each texel's distance (in texels) to the nearest texel outside the mask (chamfer, 3-4)
function distances(mask, width, height){
    const d = new Float32Array(width * height);
    const big = 1e9;
    for (let i = 0; i < d.length; i++) d[i] = mask[i] ? big : 0;
    const at = (x, y) => (x < 0 || y < 0 || x >= width || y >= height) ? 0 : d[y * width + x];
    for (let y = 0; y < height; y++){
        for (let x = 0; x < width; x++){
            const i = y * width + x;
            if (!d[i]) continue;
            d[i] = Math.min(d[i], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4);
        }
    }
    for (let y = height - 1; y >= 0; y--){
        for (let x = width - 1; x >= 0; x--){
            const i = y * width + x;
            if (!d[i]) continue;
            d[i] = Math.min(d[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4);
        }
    }
    for (let i = 0; i < d.length; i++) d[i] /= 3;
    return d;
}

// The clones as one more piece for the model, with a texture made for it: each clone's triangles flat on their plane,
// textured with its source patch repeated and blended into their own texture near their edge. sample(piece, u, v):
// a piece's texture's colour (full size) where cloneRegions said. {piece, width, height, rgba} or null with none.
// cache (a Map, optional): each clone's and fill's part kept by what makes it (its settings, its triangles and where
// their corners are), so that a part is made again only when one of those changed; parts no longer needed leave it.
export function cloneAtlas(surface, pieces, result, sample, cache = null){
    return packParts(cloneParts(surface, pieces, result, sample, cache), result.positions);
}

// cloneAtlas in two steps: each clone's and wide fill's part ({key, centre: [x, y, z] of its corners, and what
// renderPart makes}), then parts packed into one texture (packParts), so that a caller can pack them in groups
export function cloneParts(surface, pieces, result, sample, cache = null){
    const parts = [], used = new Set();
    const cached = (key, make) => {
        if (!cache) return make();
        used.add(key);
        if (!cache.has(key)) cache.set(key, make());
        return cache.get(key);
    };
    const sourceOf = clonesSources(surface, result), patches = new Map();
    for (const clone of result.clones){
        const triangles = Array.from(clone.faces, f => [surface.faces[3 * f], surface.faces[3 * f + 1], surface.faces[3 * f + 2]]);
        const samplers = [];
        const own = (t, wa, wb, wc) => (samplers[t] = samplers[t] || faceSampler(surface, pieces, clone.faces[t], sample))(wa, wb, wc);
        // Its source is part of what makes it: an edit before it can remove or move the surface there
        const source = cache ? sourceOf(clone.edit) : null;
        const key = "c" + JSON.stringify(clone.edit) + partKey(clone.faces, triangles, result.positions) +
            (source ? partKey(source.faces, Array.from(source.faces, f => [surface.faces[3 * f], surface.faces[3 * f + 1], surface.faces[3 * f + 2]]), result.positions) : "");
        const part = cached(key, () => {
            const found = source || sourceOf(clone.edit);
            return found && renderPart(surface, pieces, result.positions, triangles, own, found, clone.edit, sample, patches);
        });
        if (part) parts.push({...part, key, centre: partCentre(part.triangles, result.positions)});
    }
    // The fills wide enough: textured from beside them, blended from their rim's colours at the edge. With a cache, a
    // fill's part is kept while its rim, and the surface its source is looked for in, are as they were
    const detailed = splitFills(result.fills).detailed;
    let grid = null;
    const fillParts = detailed.map(fill => {
        const triangles = [];
        for (let t = 0; t < fill.triangles.length; t += 3) triangles.push([fill.ring[fill.triangles[t]], fill.ring[fill.triangles[t + 1]], fill.ring[fill.triangles[t + 2]]]);
        const beside = cache && !fill.clone ? surroundKey(surface, result, fill) : "";
        return {fill, triangles, key: "f" + JSON.stringify(fill.clone || null) + partKey(fill.ring, triangles, result.positions) + beside};
    });
    // The rims' colours of the fills whose parts are to be made, read together (each read goes over the whole model)
    const making = fillParts.filter(({key}) => !cache || !cache.has(key));
    // The grid their sources are found through: only around them (fillSource looks two widths away, a width across)
    const near = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (const { fill } of making){
        for (const v of fill.ring) for (let i = 0; i < 3; i++){
            near[0][i] = Math.min(near[0][i], result.positions[3 * v + i] - 4 * fill.radius - 0.5);
            near[1][i] = Math.max(near[1][i], result.positions[3 * v + i] + 4 * fill.radius + 0.5);
        }
    }
    const rimColours = new Map(fillColours(surface, pieces, making.map(m => m.fill), sample).map((c, i) => [making[i].fill, c]));
    for (const { fill, triangles, key } of fillParts){
        const part = cached(key, () => {
            grid = grid || faceGrid(surface, result.positions, result.kept, 0.5, near);
            // With no surface to copy beside it, its rim's colours alone (as a narrower fill's), never left undrawn
            const source = fill.clone ? sourceOf(fill.clone) : fillSource(surface, result.positions, result.kept, fill, grid)?.source;
            const colours = rimColours.get(fill);
            // Its own colour: the rim's colours blended by distance, as fillAtlas's
            const step = Math.max(1, Math.floor(fill.ring.length / FILL_SAMPLES));
            const rim = [];
            for (let i = 0; i < fill.ring.length; i += step) rim.push(i);
            const p = result.positions;
            const own = (t, wa, wb, wc) => {
                const [a, b, c] = triangles[t];
                const x = p[3 * a] * wa + p[3 * b] * wb + p[3 * c] * wc, y = p[3 * a + 1] * wa + p[3 * b + 1] * wb + p[3 * c + 1] * wc;
                const z = p[3 * a + 2] * wa + p[3 * b + 2] * wb + p[3 * c + 2] * wc;
                let r = 0, g = 0, bl = 0, weights = 0;
                for (const i of rim){
                    const vtx = fill.ring[i];
                    const w = 1 / ((p[3 * vtx] - x) ** 2 + (p[3 * vtx + 1] - y) ** 2 + (p[3 * vtx + 2] - z) ** 2 + 1e-6);
                    r += colours[3 * i] * w;
                    g += colours[3 * i + 1] * w;
                    bl += colours[3 * i + 2] * w;
                    weights += w;
                }
                return [r / weights, g / weights, bl / weights];
            };
            // A Clone brush's fill: in line with its clone's texture around it, no blend
            const settings = !source ? {feather: Infinity, spin: 0} : fill.clone ? {...fill.clone, feather: 0} : {feather: fill.radius / 2, spin: 0};
            return renderPart(surface, pieces, result.positions, triangles, own, source, settings, sample, patches);
        });
        if (part) parts.push({...part, key, centre: partCentre(part.triangles, result.positions)});
    }
    if (cache) for (const key of [...cache.keys()]) if (!used.has(key)) cache.delete(key);
    return parts;
}

// Parts packed on shelves in one texture (about square, MAX_TEXTURE a side at most): {piece: their triangles with uvs into it, width,
// height, rgba}, or null with none
export function packParts(parts, resultPositions){
    if (!parts.length) return null;
    // Shelves, the tallest first, in a texture about as tall as it is wide (CLONE_WIDTH wide at least)
    const order = parts.map((_p, i) => i).sort((a, b) => parts[b].h - parts[a].h);
    let area = 0, widest = 0;
    for (const part of parts){
        area += part.w * part.h;
        widest = Math.max(widest, part.w);
    }
    const across = Math.min(MAX_TEXTURE, Math.max(CLONE_WIDTH, widest, Math.ceil(Math.sqrt(area * 1.2))));
    let x = 0, y = 0, shelf = 0, right = 0;
    for (const i of order){
        const part = parts[i];
        if (x + part.w > across){
            x = 0;
            y += shelf;
            shelf = 0;
        }
        part.left = x;
        part.top = y;
        x += part.w;
        right = Math.max(right, x);
        shelf = Math.max(shelf, part.h);
    }
    const width = right, height = y + shelf;
    if (height > MAX_TEXTURE){
        throw new Error("The Clone brush, Clone Patch's copies and the wide fills cover too much of the model for one texture (" + MAX_TEXTURE.toLocaleString("en-US") +
            " texels a side): clone less of it, or fill fewer wide holes.");
    }
    const rgba = new Uint8ClampedArray(width * height * 4);
    let count = 0;
    for (const part of parts){
        count += part.triangles.length;
        for (let row = 0; row < part.h; row++) rgba.set(part.rgba.subarray(4 * row * part.w, 4 * (row + 1) * part.w), 4 * ((part.top + row) * width + part.left));
    }
    const positions = new Float32Array(count * 9), uvs = new Float32Array(count * 6), indices = new Uint32Array(count * 3);
    let corner = 0;
    for (const part of parts){
        for (const triangle of part.triangles){
            for (const vtx of triangle){
                const q = part.at.get(vtx);
                positions.set([resultPositions[3 * vtx], resultPositions[3 * vtx + 1], resultPositions[3 * vtx + 2]], 3 * corner);
                uvs[2 * corner] = (part.left + part.tx(q)) / width;
                uvs[2 * corner + 1] = (part.top + part.ty(q)) / height;
                indices[corner] = corner;
                corner++;
            }
        }
    }
    return {piece: {positions, uvs, indices}, width, height, rgba};
}

// The middle of a part's corners
function partCentre(triangles, positions){
    const c = [0, 0, 0];
    let count = 0;
    for (const t of triangles) for (const v of t){
        c[0] += positions[3 * v];
        c[1] += positions[3 * v + 1];
        c[2] += positions[3 * v + 2];
        count++;
    }
    return c.map(x => x / Math.max(1, count));
}

// The kept surface a fill's source is looked for in (fillSource: patches a width across, two widths from its
// middle), as partKey's text; all of it when the result cannot find what is near
function surroundKey(surface, result, fill){
    const p = result.positions, ring = fill.ring, middle = [0, 0, 0];
    for (const v of ring) for (let i = 0; i < 3; i++) middle[i] += p[3 * v + i] / ring.length;
    let far = 0;
    for (const v of ring) far = Math.max(far, Math.hypot(p[3 * v] - middle[0], p[3 * v + 1] - middle[1], p[3 * v + 2] - middle[2]));
    const reach = Math.max(far, 2 * fill.radius + fill.radius * Math.SQRT2) + 0.01, found = [];
    const { faces } = surface;
    const take = f => {
        if (!result.kept[f]) return;
        const a = 3 * faces[3 * f], b = 3 * faces[3 * f + 1], c = 3 * faces[3 * f + 2];
        const d = Math.hypot((p[a] + p[b] + p[c]) / 3 - middle[0], (p[a + 1] + p[b + 1] + p[c + 1]) / 3 - middle[1], (p[a + 2] + p[b + 2] + p[c + 2]) / 3 - middle[2]);
        if (d <= reach) found.push(f);
    };
    if (result.near) result.near(middle, reach, take);
    else for (let f = 0; f < faces.length / 3; f++) take(f);
    const ids = Int32Array.from(new Set(found)).sort();
    return partKey(ids, Array.from(ids, f => [faces[3 * f], faces[3 * f + 1], faces[3 * f + 2]]), p);
}

// What a part is made from, as text: its triangles' numbers and where their corners are
function partKey(ids, triangles, positions){
    let sx = 0, sy = 0, sz = 0, sq = 0;
    for (const t of triangles) for (const v of t){
        sx += positions[3 * v];
        sy += positions[3 * v + 1];
        sz += positions[3 * v + 2];
        sq += positions[3 * v] * positions[3 * v + 1] + positions[3 * v + 2] * positions[3 * v + 2];
    }
    let h = 0;
    for (const id of ids) h = (Math.imul(h, 31) + id) | 0;
    return "|" + ids.length + ":" + h + ":" + [sx, sy, sz, sq].join(",");
}

// One part of the clones' texture: triangles (surface vertex triples) flat on their plane, each texel the source
// patch repeated (turned by settings.spin), blended into own(triangle, weights) over settings.feather from the edge
function renderPart(surface, pieces, p, triangles, own, source, settings, sample, patches = null){
    // No source: a patch of nothing, all of it own's (settings.feather Infinity)
    let patch = source ? patches && patches.get(source) : {rgb: new Float32Array(12), size: 2, texel: CLONE_TEXEL};
    if (!patch){
        patch = sourcePatch(surface, pieces, p, source, sample);
        if (patches) patches.set(source, patch);
    }
    const vertices = new Set();
    for (const t of triangles) for (const vtx of t) vertices.add(vtx);
    // An anchored clone's frame is its own, about its anchor (where the patch's middle goes); another's, its
    // triangles' plane
    const anchor = settings.anchor;
    const plane = anchor ? {point: anchor, normal: cloneAxes(settings.normal, 0).n} : fitPlane(p, [...vertices]);
    if (!plane) return null;
    const { u, v } = planeFrame(plane.normal);
    const o = plane.point;
    const at = new Map();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const vtx of vertices){
        const dx = p[3 * vtx] - o[0], dy = p[3 * vtx + 1] - o[1], dz = p[3 * vtx + 2] - o[2];
        const q = [dx * u[0] + dy * u[1] + dz * u[2], dx * v[0] + dy * v[1] + dz * v[2]];
        at.set(vtx, q);
        x0 = Math.min(x0, q[0]);
        x1 = Math.max(x1, q[0]);
        y0 = Math.min(y0, q[1]);
        y1 = Math.max(y1, q[1]);
    }
    const texel = Math.max(patch.texel, (x1 - x0) / MAX_CELL, (y1 - y0) / MAX_CELL);
    const w = Math.max(1, Math.ceil((x1 - x0) / texel)) + 4, h = Math.max(1, Math.ceil((y1 - y0) / texel)) + 4;
    // Texel position of a plane point: 2 texels of margin, rows downward (v up)
    const tx = q => (q[0] - x0) / texel + 2, ty = q => (y1 - q[1]) / texel + 2;
    // Each texel's triangle (the last drawn there) and its weights; own's colour is worked out only where it shows
    const mine = new Float32Array(w * h * 3), mask = new Uint8Array(w * h);
    const which = new Int32Array(w * h), weights = new Float64Array(w * h * 2);
    triangles.forEach((triangle, t) => {
        const corners = triangle.map(vtx => at.get(vtx)).map(q => [tx(q), ty(q)]);
        rasterise(corners[0], corners[1], corners[2], w, h, (x, y, wa, wb) => {
            const i = y * w + x;
            which[i] = t;
            weights[2 * i] = wa;
            weights[2 * i + 1] = wb;
            mask[i] = 1;
        });
    });
    const ownAt = i => mine.set(own(which[i], weights[2 * i], weights[2 * i + 1], 1 - weights[2 * i] - weights[2 * i + 1]), 3 * i);
    if (!source){
        // The patch of nothing: the mean of own's colours, for the texels around the triangles
        const mean = [0, 0, 0];
        let count = 0;
        for (let i = 0; i < mask.length; i++) if (mask[i]) ownAt(i);
        for (let i = 0; i < mask.length; i++) if (mask[i]){
            for (let c = 0; c < 3; c++) mean[c] += mine[3 * i + c];
            count++;
        }
        for (let i = 0; i < 4; i++) for (let c = 0; c < 3; c++) patch.rgb[3 * i + c] = count ? mean[c] / count : 128;
    }
    const near = distances(mask, w, h);
    const spin = (settings.spin || 0) * Math.PI / 180, cs = Math.cos(spin), sn = Math.sin(spin);
    const scale = texel / patch.texel;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++){
        for (let x = 0; x < w; x++){
            const i = y * w + x;
            // The texel's place on the plane in patch texels, turned by spin
            const px = anchor ? (x0 + (x + 0.5 - 2) * texel) / patch.texel : (x + 0.5 - 2) * scale;
            const py = anchor ? ((y + 0.5 - 2) * texel - y1) / patch.texel : (y + 0.5 - 2) * scale;
            const colour = patchColour(patch, cs * px - sn * py + patch.size / 2, sn * px + cs * py + patch.size / 2);
            const feather = settings.feather > 0 ? Math.min(1, near[i] * texel / settings.feather) : 1;
            const blend = mask[i] ? feather : 1;
            if (blend < 1 && source) ownAt(i);
            for (let c = 0; c < 3; c++) rgba[4 * i + c] = colour[c] * blend + mine[3 * i + c] * (1 - blend);
            rgba[4 * i + 3] = 255;
        }
    }
    return {triangles, w, h, rgba, at, tx, ty};
}

// A texture region as loaded for sample(): rgba of the texels [x0, x0 + w) by [y0, y0 + h) of a width by height
// texture. The colour at u, v, bilinear, clamped to the region.
export function sampleRegion(region, u, v){
    const { rgba, x0, y0, w, h, width, height } = region;
    const fx = u * width - 0.5 - x0, fy = v * height - 0.5 - y0;
    const cx = t => Math.min(w - 1, Math.max(0, t)), cy = t => Math.min(h - 1, Math.max(0, t));
    const xa = Math.floor(fx), ya = Math.floor(fy), tx = fx - xa, ty = fy - ya;
    const out = [0, 0, 0];
    for (const [dx, dy, wt] of [[0, 0, (1 - tx) * (1 - ty)], [1, 0, tx * (1 - ty)], [0, 1, (1 - tx) * ty], [1, 1, tx * ty]]){
        const i = 4 * (cy(ya + dy) * w + cx(xa + dx));
        out[0] += rgba[i] * wt;
        out[1] += rgba[i + 1] * wt;
        out[2] += rgba[i + 2] * wt;
    }
    return out;
}

// A region's texels for a texture of width by height: [u0, v0, u1, v1] grown by a texel, as whole texels
export function regionRect(r, width, height){
    const x0 = Math.max(0, Math.floor(r[0] * width) - 2), y0 = Math.max(0, Math.floor(r[1] * height) - 2);
    const x1 = Math.min(width, Math.ceil(r[2] * width) + 2), y1 = Math.min(height, Math.ceil(r[3] * height) + 2);
    return {x0, y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0)};
}
