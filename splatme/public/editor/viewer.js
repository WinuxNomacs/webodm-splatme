// The Edit Splats page's 3D view (templates/editor.html): the task's trained model loaded whole by Spark, the edits
// drawn over it, and the splats they remove hidden, by the same rule Apply cuts with (editShapes.js). A plain ES
// module that the browser loads through the page's import map: three.js and Spark are vendored in public/vendor,
// not built by webpack. The panel (Editor.jsx) drives it.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { SparkRenderer, SplatMesh, PackedSplats, utils } from "@sparkjsdev/spark";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { keepMask, boundaryMask, framing, round, strokeRing, brushStroke, colourEdit, colourMatrix, plyPositions, BRUSH_SIZES,
    splatCopies, copyPlace, copyBox, sourceHeight, MAX_SPLAT_COPIES, MAX_TASK_COPIES, MAX_COPY_RAISE } from "../editShapes.js";
import { cloneSource, copyMatrix, MAX_COPIES } from "../meshEdits.js";
import { SNAP_PIXELS, pixelWidth } from "../measure.js";


const DRACO_DECODER = "/plugins/splatme/vendor/draco/";  // three.js's own, vendored (WebODM's is too old for it)

const CLICK_PIXELS = 5;  // a press that moves less than this is a click, not a turn of the view
const CORNER_PIXELS = 10;  // a click this close to the first corner closes the polygon
const LINE_LEAST = 3;  // points Straighten's traced line needs
const STROKE_PIXELS = 3;  // a lasso's corners at least this far apart
const PICK_PIXELS = 12;  // how far from the pointer a double click finds a splat to centre on
const BOX_SHADE = 0.35;  // how much a picked box's colour shades what it covers
const DOUBLE_CLICK_MS = 500;  // a click this soon after the last, about where it was, is a double click's second
const BRUSH_STEP = 1.25;  // the [ and ] keys' change of the brush's size

export const PAINT_RADII = [0.02, 5];  // metres: the surface brush's radius, smallest and largest (meshes.py's within)
const PAINT_STEP = 1.25;  // the wheel's and the [ and ] keys' change of the surface brush's radius
const PAINT_SPACING = 0.3;  // of the radius: how far the pointer moves before a stroke takes another point
const PAINT_POINTS = 1000;
const LOAD_WAIT = 5 * 60 * 1000;  // ms the model's worker may take to read the model
const PAINT_JUMP = 4;  // radii: a jump of the surface under the pointer farther than this ends the stroke, and another starts
const PAINT_JUMP_LEAST = 0.5;  // metres: but a jump this short never does
const PAINT_PATH_PIXELS = 4;  // pixels between the looks at the surface along a pointer move that went far along it
const PAINT_PATH_STEPS = 32;  // such looks in one move, at most
const round4 = x => Math.round(x * 10000) / 10000;  // to a tenth of a millimetre
const PATCH_DEPTH = 0.3;  // metres: Clone Patch's depth at first
const PATCH_DEPTHS = [0.01, 50];  // metres: its least and most (meshes.py's MAX_DEPTH)
const PATCH_STEP = 1.25;  // the wheel's and the arrow keys' change of the depth
const PATCH_DRAG = 1.02;  // the depth's change for each pixel its control is dragged
const PATCH_TURN = 15;  // degrees a copy turns for each notch of the wheel
const PATCH_RAISE = 0.05;  // metres a copy goes up or down for each press of Up or Down
const PATCH_REACH = 41;  // pixels: a copy placed over a hole goes on the surface nearest the pointer within this square
const PICK_LAYER = 1;  // the layer of the model's meshes (its pieces, fills and clones): what picking draws
const PICK_SIZE = 7;  // pixels: the square about the pointer picking draws  // a stroke's points, at most (meshes.py's MAX_BRUSH_POINTS over all strokes)

// A colour of WebODM's theme (theme.css), read from an element given one of its classes: no colour is set here
// The file at url, whole, telling onProgress({loaded, total}) as it comes
async function fetchBytes(url, onProgress, signal = null, gone = "The trained model is gone, or you may not edit it."){
    const res = await fetch(url, {credentials: "same-origin", signal});
    if (!res.ok) throw new Error(res.status === 404 ? gone : "The request failed (" + res.status + ").");
    const total = parseInt(res.headers.get("Content-Length") || "0", 10) || 0;
    const reader = res.body.getReader();
    let bytes = new Uint8Array(total || 1 << 20), loaded = 0;
    for (;;){
        const { done, value } = await reader.read();
        if (done) break;
        if (loaded + value.length > bytes.length){  // no length given, or a wrong one: grown
            const more = new Uint8Array(Math.max(bytes.length * 2, loaded + value.length));
            more.set(bytes.subarray(0, loaded));
            bytes = more;
        }
        bytes.set(value, loaded);
        loaded += value.length;
        if (onProgress) onProgress({loaded, total});
    }
    return loaded === bytes.length ? bytes : bytes.slice(0, loaded);
}

function themeColor(container, className, property){
    const probe = document.createElement("span");
    probe.className = className;
    probe.style.display = "none";
    container.appendChild(probe);
    const value = getComputedStyle(probe)[property];
    container.removeChild(probe);
    return new THREE.Color(value && value !== "rgba(0, 0, 0, 0)" ? value : getComputedStyle(container).color);
}

function lineMaterial(color){
    // Over the splats, always: they are drawn without depth for the lines to hide behind
    return new THREE.LineBasicMaterial({color, depthTest: false, transparent: true});
}

// handlers: onBoxChange(index, box) while a box is dragged, onPolygon(ring) when one is closed, onCorners(count)
// while one is drawn, onLasso({ring, view, camera}) when a lasso is drawn, onLassoEnd() when lasso drawing stops,
// onBrushStroke({stroke, view, aspect, camera}) for each brush stroke, onBrushSize(pixels) when a key changes the
// brush's size, onBrushEnd() when painting stops, onPaintStroke(stroke, normal, continued), onPaintSource(source, normal),
// onPaintRadius(radius) and onPaintEnd() for the 3D model's surface brush, onModelBusy(busy) when the model's edits
// start and stop being worked out, onModelMasked(removed, floating) when the textured model's edits have been shown
// (triangles), and for Straighten's traced line onLinePoints(count) as it is traced, onLine(points) when it is
// finished, onLineEnd() when tracing stops and onLineChange(index, points) when a point is dragged; for Measure,
// snap(pick) (a promise of {point, snapped}: the pick {hit, origin, direction, radius} moved onto the point cloud),
// onMeasurePoints(points) as they are clicked, onMeasure(kind, points) when a measurement is finished and
// onMeasureEnd() when measuring stops; for Clone Patch on the splats, onClones(list) when the edits shown change
// ({index, splats, inBox, copies, added}: each Clone Patch's edit, its source's splats (inBox: all its box holds), its copies and the splats they
// show), onSplatCopies(index, copies, full) when a click places a copy (full: "edit" when MAX_SPLAT_COPIES were placed already, "task" when the task has MAX_TASK_COPIES),
// onCopyTurn(turn, raise) and onCopyingEnd() when placing stops
export function createViewer(container, handlers){
    const colors = {
        keep: themeColor(container, "theme-background-success", "backgroundColor"),
        remove: themeColor(container, "theme-background-failed", "backgroundColor"),
    };
    const renderer = new THREE.WebGLRenderer({antialias: false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    // Reading each new shader's log waits for it to compile: skipped (the shaders are three.js's own)
    renderer.debug.checkShaderErrors = false;
    container.appendChild(renderer.domElement);
    const canvas = renderer.domElement;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 10000);
    camera.up.set(0, 0, 1);
    const controls = new OrbitControls(camera, canvas);
    scene.add(new SparkRenderer({renderer}));
    const shapes = new THREE.Group();
    shapes.renderOrder = 10;
    scene.add(shapes);
    const transform = new TransformControls(camera, canvas);
    transform.setSpace("local");
    scene.add(transform.getHelper());

    let mesh = null, xs, ys, zs, opacity, shown, keep, base = null, frame = null, floaters = null;
    // Clone Patch on the splats: each copy shown as a mesh of its source's splats, placed as the copy, the splats
    // the edits below remove hidden ({index, source, meshes: [{mesh, packed}]} for each Clone Patch); the clones
    // keepMask last found; and placing copies: {index, mode, turn, raise, at: the splat under the pointer, ghost}
    let copyViews = [], clonesShown = [], copying = null;
    // The task's textured model, when this view shows it instead of splats: {group, meshes, pieces, surface, kept}
    let model = null;
    let loadingWorker = null;  // the model's worker while it loads, before model has it
    const stopped = new AbortController();  // aborted when the view is closed (dispose)
    // Closing the view while it loads stops the download and the worker, and adds nothing to the scene
    const closed = () => {
        if (stopped.signal.aborted) throw new Error("The view was closed.");
    };
    let rgb = null, colourShown = "";  // the splats' colours as trained; the Colour Adjust shown ("": none)
    let edits = [], selected = -1, handles = [], maskQueued = false;
    let drawing = null;  // {corners: [[x, y]], line}
    let placing = null;  // Straighten's line being traced: {points: its points so far (Vector3), object, skip}
    let dragging = null;  // an end of the picked edit's Straighten line being dragged: {end: 0 or 1}
    let lasso = null;  // {points: [[x, y] in pixels], down}
    let brush = null;  // {size: pixels across, points: [[x, y] in pixels], down, at: [x, y] the pointer, or null}
    // The surface brush (the 3D model's Brush): {op, radius, source (Clone's, or null: the next click picks it),
    // stroke: {points, view} while painting, at: the hit under the pointer, cursor: its circle, trail: the stroke drawn}
    let paint = null;
    // Measure: the measurement being clicked, {kind, least, points: [{point, snapped}], chain: the snaps in order,
    // object}; and the finished ones, drawn until setMeasurements changes them
    let measuring = null;
    const measured = new THREE.Group();
    measured.renderOrder = 12;
    scene.add(measured);
    // The lasso's stroke, drawn on a flat canvas over the view
    const overlay = document.createElement("canvas");
    overlay.style.cssText = "position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; display: none;";
    container.appendChild(overlay);

    // Clone Patch on the textured model: its source drawn on the screen (a rectangle or circle dragged, a polygon
    // clicked), the view holding still; its depth set (the double arrows beside it, or the wheel), the triangles it
    // takes lit; then copies placed: the source's triangles follow the pointer on the surface, a click drops one, the
    // wheel turns it, the Up and Down keys raise and lower it. {phase: "draw" | "depth" | "place", shape, down, start,
    // end, corners (the polygon's, in pixels), at (the pointer, pixels), source, depth, seq, answer (the worker's:
    // plane, count), highlight, preview (groups), copies, turn, raise, mode, hit, before (the edits before its own)}
    let patch = null;
    const depthControl = document.createElement("div");
    depthControl.className = "btn btn-sm btn-default splatme-editor-depth";  // a button's look, the theme's colours
    depthControl.setAttribute("role", "slider");
    depthControl.setAttribute("tabindex", "0");
    depthControl.style.cssText = "position: absolute; display: none; cursor: ns-resize; touch-action: none;";
    depthControl.innerHTML = '<i class="fa fa-arrows-alt-v fa-fw"></i> <span></span>';
    container.appendChild(depthControl);
    function startPatch(options){
        cancelMeasure();
        endPaint();
        cancelLine();
        endBrush();
        cancelPolygon();
        cancelLasso();
        endPatch(false);
        transform.detach();
        if (!model) return;
        patch = {phase: "draw", shape: options.shape || "rectangle", down: false, start: null, end: null, corners: [], at: null,
            source: null, depth: options.depth === undefined ? PATCH_DEPTH : options.depth, seq: 0, answer: null, highlight: null, preview: null,
            copies: [], turn: 0, raise: 0, mode: options.mode || "fill", hit: null, before: edits.slice()};
        if (options.edit){
            // Placing more copies of an edit's source: the edits before it are what it was drawn on
            patch.before = edits.slice(0, options.index);
            patch.source = options.edit.source;
            patch.depth = options.edit.source.depth;
            patch.shape = options.edit.source.shape;
            patch.copies = options.edit.copies.slice();
            askPatch();
            setPatchPhase("place");
            return;
        }
        setPatchPhase("draw");
    }
    function setPatchPhase(phase){
        patch.phase = phase;
        const drawing = phase !== "place";
        controls.enabled = !drawing;
        overlay.style.display = drawing ? "block" : "none";
        canvas.style.cursor = phase === "draw" ? "crosshair" : "";
        if (patch.highlight) patch.highlight.visible = phase !== "place";
        if (patch.preview) patch.preview.visible = false;
        drawPatch();
        if (handlers.onPatchPhase) handlers.onPatchPhase(phase);
    }
    function setPatchShape(shape){
        if (!patch || patch.phase === "place") return;
        patch.shape = shape;
        patch.corners = [];
        patch.start = patch.end = patch.source = null;
        clearPatchObjects();
        setPatchPhase("draw");
    }
    function setPatchDepth(depth){
        if (!patch) return;
        patch.depth = Math.min(PATCH_DEPTHS[1], Math.max(PATCH_DEPTHS[0], depth));
        if (patch.source){
            patch.source = {...patch.source, depth: round4(patch.depth)};
            patch.answer = null;  // the depth before's: no copy is placed from it
            if (handlers.onPatchSource) handlers.onPatchSource({count: null, tooMany: 0, error: null});
            askPatch();
        }
        drawPatch();
        if (handlers.onPatchDepth) handlers.onPatchDepth(patch.depth);
    }
    function setPatchMode(mode){
        if (!patch) return;
        patch.mode = mode;
        movePatchPreview();
    }
    // From the depth to placing copies: only once the source takes something
    function placePatch(){
        if (!patch || !patch.source || !patch.answer || !patch.answer.count || patch.answer.tooMany) return;
        setPatchPhase("place");
    }
    function endPatch(tell = true){
        if (!patch) return;
        clearPatchObjects();
        patch = null;
        controls.enabled = true;
        overlay.style.display = "none";
        depthControl.style.display = "none";
        canvas.style.cursor = "";
        if (tell && handlers.onPatchEnd) handlers.onPatchEnd();
    }
    function clearPatchObjects(){
        for (const name of ["highlight", "preview"]){
            const group = patch[name];
            if (!group) continue;
            scene.remove(group);
            group.traverse(o => {
                if (o.geometry) o.geometry.dispose();
                if (o.material && o.userData.own) o.material.dispose();
            });
            patch[name] = null;
        }
        patch.answer = null;
    }
    // The pixels of the view as the screen's -1 to 1
    function toScreen([px, py]){
        const rect = canvas.getBoundingClientRect();
        return [round4(px / rect.width * 2 - 1), round4(1 - py / rect.height * 2)];
    }
    // The source as drawn so far, with the camera now: a rectangle from start to end, a circle about start through
    // end, or the polygon's corners (and the pointer, while it is drawn); null while too small to take anything
    function patchSource(withPointer){
        const rect = canvas.getBoundingClientRect();
        camera.updateMatrixWorld();
        const view = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).toArray();
        const shot = {position: camera.position.toArray().map(round), target: controls.target.toArray().map(round)};
        const common = {aspect: round4(rect.width / rect.height), view, camera: shot, depth: round4(patch.depth)};
        if (patch.shape === "polygon"){
            const corners = withPointer && patch.at ? [...patch.corners, patch.at] : patch.corners;
            if (corners.length < 3) return null;
            return {shape: "polygon", ring: corners.map(toScreen), ...common};
        }
        if (!patch.start || !patch.end) return null;
        const [x0, y0] = patch.start, [x1, y1] = patch.end;
        if (patch.shape === "circle"){
            const radius = Math.hypot(x1 - x0, y1 - y0);
            if (radius < CLICK_PIXELS) return null;
            return {shape: "circle", centre: toScreen(patch.start), radius: round4(radius / (rect.height / 2)), ...common};
        }
        if (Math.abs(x1 - x0) < CLICK_PIXELS || Math.abs(y1 - y0) < CLICK_PIXELS) return null;
        return {shape: "rectangle", ring: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(toScreen), ...common};
    }
    // The worker asked for the source's triangles (the latest ask replaces one still waiting there)
    function askPatch(){
        if (!patch || !patch.source) return;
        if (!model.worker){
            if (handlers.onPatchSource) handlers.onPatchSource({count: 0, tooMany: 0, error: "The model's worker stopped: reload the page."});
            return;
        }
        patch.seq++;
        model.worker.postMessage({type: "patch", seq: patch.seq, edits: patch.before, source: patch.source});
    }
    function showPatch(answer){
        if (!patch || answer.seq !== patch.seq) return;
        clearPatchObjects();
        patch.answer = answer;
        if (answer.count && !answer.tooMany && answer.pieces){
            const lit = new THREE.MeshBasicMaterial({color: colors.keep, transparent: true, opacity: 0.45, side: THREE.DoubleSide,
                polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false});
            patch.highlight = new THREE.Group();
            patch.preview = new THREE.Group();
            patch.preview.matrixAutoUpdate = false;
            for (const piece of answer.pieces){
                const geometry = new THREE.BufferGeometry();
                geometry.setAttribute("position", new THREE.BufferAttribute(piece.positions, 3));
                if (piece.uvs) geometry.setAttribute("uv", new THREE.BufferAttribute(piece.uvs, 2));
                geometry.setIndex(new THREE.BufferAttribute(piece.indices, 1));
                const highlight = new THREE.Mesh(geometry, lit);
                highlight.userData.own = true;
                highlight.renderOrder = 9;
                patch.highlight.add(highlight);
                const source = model.meshes[piece.piece];
                patch.preview.add(new THREE.Mesh(geometry, source ? source.material : lit));
            }
            patch.highlight.visible = patch.phase !== "place";
            patch.preview.visible = false;
            scene.add(patch.highlight, patch.preview);
            movePatchPreview();
        }
        if (handlers.onPatchSource) handlers.onPatchSource({count: answer.count || 0, tooMany: answer.tooMany || 0, error: answer.error || null});
    }
    // The copy under the pointer: the preview moved where it would go
    function patchCopy(){
        if (!patch.hit) return null;
        return {at: patch.hit.point.toArray().map(round4), normal: patch.hit.normal.toArray().map(round4), turn: patch.turn, raise: round4(patch.raise), mode: patch.mode};
    }
    function movePatchPreview(){
        if (!patch || !patch.preview) return;
        const copy = patch.phase === "place" ? patchCopy() : null;
        if (!copy || !patch.answer || !patch.answer.plane){
            patch.preview.visible = false;
            return;
        }
        patch.preview.matrix.fromArray(copyMatrix(patch.answer.plane, copy));
        patch.preview.matrixWorldNeedsUpdate = true;
        patch.preview.visible = true;
    }
    function dropPatchCopy(){
        // A copy needs only where it goes: placing more of an edit's copies may start before its source's answer
        const copy = patchCopy();
        if (!copy || (patch.answer && (!patch.answer.count || patch.answer.tooMany || patch.answer.error))) return;
        if (patch.copies.length >= MAX_COPIES){
            if (handlers.onPatchCopies) handlers.onPatchCopies(patch.source, patch.copies, true);
            return;
        }
        patch.copies = [...patch.copies, copy];
        if (handlers.onPatchCopies) handlers.onPatchCopies(patch.source, patch.copies, false);
    }
    // The source's outline and the polygon's line to the pointer, on the flat canvas; the depth's control beside it
    function drawPatch(){
        const rect = canvas.getBoundingClientRect();
        overlay.width = rect.width;
        overlay.height = rect.height;
        const context = overlay.getContext("2d");
        context.clearRect(0, 0, overlay.width, overlay.height);
        depthControl.style.display = "none";
        if (!patch || patch.phase === "place") return;
        const color = "#" + colors.keep.getHexString();
        context.strokeStyle = color;
        context.fillStyle = color;
        context.lineWidth = 2;
        let box = null;
        context.beginPath();
        if (patch.shape === "polygon"){
            const corners = patch.phase === "draw" && patch.at ? [...patch.corners, patch.at] : patch.corners;
            corners.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
            if (patch.phase !== "draw") context.closePath();
            for (const [x, y] of patch.corners) context.fillRect(x - 3, y - 3, 6, 6);
            if (patch.corners.length) box = corners.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
        } else if (patch.start && patch.end){
            const [x0, y0] = patch.start, [x1, y1] = patch.end;
            if (patch.shape === "circle"){
                const r = Math.hypot(x1 - x0, y1 - y0);
                context.arc(x0, y0, r, 0, Math.PI * 2);
                box = [x0 - r, y0 - r, x0 + r, y0 + r];
            } else {
                context.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
                box = [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
            }
        }
        context.stroke();
        if (patch.shape !== "polygon" || patch.phase !== "draw"){
            context.globalAlpha = 0.15;
            context.fill();
            context.globalAlpha = 1;
        }
        if (box && patch.source && patch.phase === "depth"){
            depthControl.style.display = "block";
            depthControl.style.left = Math.min(rect.width - 90, Math.max(0, box[2] + 8)) + "px";
            depthControl.style.top = Math.min(rect.height - 30, Math.max(0, box[1])) + "px";
            depthControl.querySelector("span").textContent = depthText(patch.depth);
            depthControl.setAttribute("aria-valuenow", String(round4(patch.depth)));
            depthControl.title = "Depth: drag up or down, or turn the wheel";
        }
    }
    function depthText(depth){
        return depth < 1 ? Math.round(depth * 100) + " cm" : (Math.round(depth * 100) / 100) + " m";
    }
    // The depth's control dragged up (deeper) or down
    let depthDrag = null;
    depthControl.addEventListener("pointerdown", event => {
        if (!patch) return;
        event.preventDefault();
        event.stopPropagation();
        depthDrag = {y: event.clientY, depth: patch.depth};
        depthControl.setPointerCapture(event.pointerId);
    });
    depthControl.addEventListener("pointermove", event => {
        if (!depthDrag || !patch) return;
        setPatchDepth(Math.max(PATCH_DEPTHS[0], depthDrag.depth) * Math.pow(PATCH_DRAG, depthDrag.y - event.clientY));
    });
    depthControl.addEventListener("pointerup", () => { depthDrag = null; });
    depthControl.addEventListener("pointercancel", () => { depthDrag = null; });
    depthControl.addEventListener("keydown", event => {
        if (!patch || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
        event.preventDefault();
        event.stopPropagation();
        setPatchDepth(Math.max(PATCH_DEPTHS[0], patch.depth) * (event.key === "ArrowUp" ? PATCH_STEP : 1 / PATCH_STEP));
    });
    // The pointer on the view while Clone Patch is on: answers whether it took the event
    function onPatchDown(event){
        if (!patch || event.button !== 0) return false;
        if (patch.phase === "draw" && patch.shape !== "polygon"){
            patch.down = true;
            patch.start = patch.end = strokePoint(event);
            patch.source = null;
            clearPatchObjects();
            canvas.setPointerCapture(event.pointerId);
            drawPatch();
            return true;
        }
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.down = true;
        return true;
    }
    function onPatchMove(event){
        if (!patch) return false;
        if (patch.phase === "place"){
            const hit = gpuHit(event, PATCH_REACH);
            patch.hit = hit === undefined ? surfaceHitRay(event) : hit;
            movePatchPreview();
            return false;  // the view still turns
        }
        if (patch.phase !== "draw") return true;
        patch.at = strokePoint(event);
        if (patch.shape === "polygon"){
            drawPatch();
            return true;
        }
        if (!patch.down) return true;
        patch.end = patch.at;
        drawPatch();
        // The triangles it takes lit as it grows: asked again each frame at most, the worker answering the latest
        if (!patch.asking){
            patch.asking = true;
            requestAnimationFrame(() => {
                if (!patch) return;
                patch.asking = false;
                const source = patchSource(false);
                if (source){
                    patch.source = source;
                    askPatch();
                }
            });
        }
        return true;
    }
    function onPatchUp(event){
        if (!patch) return false;
        if (patch.phase === "draw" && patch.shape !== "polygon"){
            if (!patch.down) return true;
            patch.down = false;
            patch.end = strokePoint(event);
            patch.source = patchSource(false);
            if (!patch.source){
                patch.start = patch.end = null;
                drawPatch();
                return true;
            }
            askPatch();
            setPatchPhase("depth");
            return true;
        }
        const click = pointer.down && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) <= CLICK_PIXELS;
        pointer.down = false;
        if (!click || event.button !== 0) return true;
        if (patch.phase === "draw"){
            // A polygon's corner (a double click's second click, a pixel or two from the last, adds none)
            const at = strokePoint(event), last = patch.corners[patch.corners.length - 1];
            if (last && Math.hypot(at[0] - last[0], at[1] - last[1]) <= CLICK_PIXELS) return true;
            if (patch.corners.length >= 3 && Math.hypot(at[0] - patch.corners[0][0], at[1] - patch.corners[0][1]) <= CORNER_PIXELS){
                finishPatchPolygon();
                return true;
            }
            patch.corners.push(at);
            drawPatch();
            if (handlers.onPatchCorners) handlers.onPatchCorners(patch.corners.length);
            return true;
        }
        if (patch.phase === "place"){
            // Where it was clicked: a tap on a touch screen moves no pointer before it
            const hit = gpuHit(event, PATCH_REACH);
            patch.hit = hit === undefined ? surfaceHitRay(event) : hit;
            movePatchPreview();
            dropPatchCopy();
        }
        return true;
    }
    function finishPatchPolygon(){
        if (!patch || patch.shape !== "polygon" || patch.phase !== "draw" || patch.corners.length < 3) return;
        patch.source = patchSource(false);
        if (!patch.source) return;
        askPatch();
        setPatchPhase("depth");
    }
    function undoPatchCorner(){
        if (!patch || patch.phase !== "draw" || !patch.corners.length) return;
        patch.corners.pop();
        drawPatch();
        if (handlers.onPatchCorners) handlers.onPatchCorners(patch.corners.length);
    }
    // The surface under the pointer by a raycast (where the GPU pick is missing): {point, normal facing the view}
    function surfaceHitRay(event){
        const point = surfacePoint(event);
        if (!point) return null;
        return {point, normal: camera.position.clone().sub(point).normalize()};
    }
    // The wheel while Clone Patch is on: the depth while it is set, the copy's turn while placing (with Shift, the
    // view zooms). Answers whether it took the event
    function onPatchWheel(event){
        if (!patch || patch.phase === "draw") return false;
        const delta = event.deltaY || event.deltaX;
        if (!delta) return true;
        if (event.shiftKey && patch.phase === "place") return false;
        if (patch.phase === "depth") setPatchDepth(Math.max(PATCH_DEPTHS[0], patch.depth) * (delta < 0 ? PATCH_STEP : 1 / PATCH_STEP));
        else nudgeCopy(delta < 0 ? 1 : -1, 0);
        return true;
    }
    // The copy being placed (either tool's) turned by notches of PATCH_TURN (more: counter-clockwise) and raised by
    // steps of PATCH_RAISE, within MAX_COPY_RAISE (the server's limit): the wheel, Up and Down, or the panel's buttons
    function nudgeCopy(notches, steps){
        const placing = patch && patch.phase === "place" ? patch : copying;
        if (!placing) return;
        let turn = ((placing.turn + notches * PATCH_TURN) % 360 + 360) % 360;
        if (turn > 180) turn -= 360;
        placing.turn = turn;
        placing.raise = round4(Math.max(-MAX_COPY_RAISE, Math.min(MAX_COPY_RAISE, placing.raise + steps * PATCH_RAISE)));
        if (placing === patch){
            movePatchPreview();
            if (handlers.onPatchTurn) handlers.onPatchTurn(patch.turn, patch.raise);
        } else {
            moveGhost();
            if (handlers.onCopyTurn) handlers.onCopyTurn(copying.turn, copying.raise);
        }
    }
    function onPatchKey(event){
        if (!patch || (event.target.closest && event.target.closest("input, textarea, select"))) return;
        if (event.key === "Escape") endPatch();
        else if (event.key === "Enter"){
            if (patch.phase === "draw") finishPatchPolygon();
            else if (patch.phase === "depth") placePatch();
            else endPatch();
        } else if (event.key === "Backspace" && patch.phase === "draw"){
            event.preventDefault();
            undoPatchCorner();
        } else if ((event.key === "ArrowUp" || event.key === "ArrowDown") && patch.phase === "place"){
            event.preventDefault();
            nudgeCopy(0, event.key === "ArrowUp" ? 1 : -1);
        }
    }


    function resize(){
        const width = container.clientWidth, height = container.clientHeight;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    renderer.setAnimationLoop(() => {
        controls.update();
        renderer.render(scene, camera);
    });

    // The model's triangles each edit removes hidden, by meshEdits.js's rule (the one Update the Model runs), worked
    // out in the model's worker (modelWorker.js): the edits sent, and what comes back drawn (showModelResult)
    function applyModelMask(){
        if (!model.worker) return;
        // While Straighten's line is placed, the edit it is for is left out: what it hid can be clicked on
        const shown = placing && placing.skip >= 0 ? edits.filter((_e, i) => i !== placing.skip) : edits;
        model.seq++;
        model.worker.postMessage({type: "edits", seq: model.seq, edits: shown});
        if (!model.busy){
            model.busy = true;
            if (handlers.onModelBusy) handlers.onModelBusy(true);
        }
    }
    function showModelResult(result){
        const drawStart = performance.now();
        // Every answer is drawn, in order (the worker sends only what changed since its last one)
        model.shownSeq = result.seq;
        if (result.seq === model.seq && model.busy){
            model.busy = false;
            if (handlers.onModelBusy) handlers.onModelBusy(false);
        }
        model.kept = {kept: result.kept, positions: result.positions || model.surface.positions};
        model.counts = result.counts;
        if (result.corners){
            model.meshes.forEach((m, k) => {
                if (!result.corners[k]) return;  // as it was
                const attribute = m.geometry.attributes.position;
                attribute.array.set(result.corners[k]);
                attribute.needsUpdate = true;
                m.geometry.computeBoundingSphere();
                m.geometry.computeBoundingBox();
            });
        }
        model.fills = showAtlas(model.fills, result.fills);
        // Clone Patch's copies, drawn with their source's piece's texture (null: as before)
        if (result.copies){
            for (const m of model.copyMeshes){
                m.parent.remove(m);
                m.geometry.dispose();
            }
            model.copyMeshes = result.copies.map(c => {
                const geometry = new THREE.BufferGeometry();
                geometry.setAttribute("position", new THREE.BufferAttribute(c.positions, 3));
                if (c.uvs) geometry.setAttribute("uv", new THREE.BufferAttribute(c.uvs, 2));
                geometry.setIndex(new THREE.BufferAttribute(c.indices, 1));
                const m = new THREE.Mesh(geometry, model.meshes[c.piece].material);
                m.layers.enable(PICK_LAYER);
                model.meshes[0].parent.add(m);
                return m;
            });
        }
        // The clones' chunks: those changed drawn again, those no longer sent dropped
        const keep = new Set([...result.clones.kept, ...result.clones.changed.map(c => c.key)]);
        for (const [key, mesh] of model.clones) if (!keep.has(key)){
            showAtlas(mesh, null);
            model.clones.delete(key);
        }
        for (const { key, atlas } of result.clones.changed) model.clones.set(key, showAtlas(model.clones.get(key), atlas));
        if (selected >= 0 && edits[selected] && edits[selected].source) drawShapes();  // its source square follows the surface
        model.meshes.forEach((m, k) => {
            if (!result.indices[k]) return;  // as it was
            m.geometry.setIndex(new THREE.BufferAttribute(result.indices[k], 1));
            m.visible = result.indices[k].length > 0;
        });
        if (handlers.onModelMasked) handlers.onModelMasked(result.counts.removed, result.counts.floating);
        // A live check that sets window.__splatmeTiming to a list gets each answer's timings (ms) in it
        if (window.__splatmeTiming) window.__splatmeTiming.push({...result.timing, draw: Math.round(performance.now() - drawStart),
            chunks: result.clones.changed.map(c => c.atlas.width + "x" + c.atlas.height).join(" ")});
    }
    // An atlas from the worker (the fills or the clones) drawn in place of the one before: the new mesh, or null
    // The programs the fills' and clones' textures and the GPU pick draw with, started while the model loads (the
    // driver links them meanwhile): started on first use instead, they held up the page for a second or two in the
    // middle of the first stroke. Hidden meshes with those materials stay in the model, so the programs are kept.
    function warmUp(){
        const map = new THREE.DataTexture(new Uint8Array(4), 1, 1);
        map.colorSpace = THREE.SRGBColorSpace;
        map.needsUpdate = true;
        const geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3))
            .setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(6), 2));
        for (const material of [new THREE.MeshBasicMaterial({map, side: THREE.DoubleSide}), pick && pick.material]){
            if (!material) continue;
            const mesh = new THREE.Mesh(geometry, material);
            mesh.visible = false;
            model.group.add(mesh);
        }
        renderer.compile(scene, camera);
    }

    function showAtlas(before, atlas){
        if (before){
            before.parent.remove(before);
            before.geometry.dispose();
            before.material.map.dispose();
            before.material.dispose();
        }
        if (!atlas) return null;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(atlas.positions, 3));
        geometry.setAttribute("uv", new THREE.BufferAttribute(atlas.uvs, 2));
        geometry.setIndex(new THREE.BufferAttribute(atlas.indices, 1));
        const map = new THREE.DataTexture(new Uint8Array(atlas.rgba.buffer), atlas.width, atlas.height, THREE.RGBAFormat);
        map.colorSpace = THREE.SRGBColorSpace;
        map.magFilter = map.minFilter = THREE.LinearFilter;
        map.needsUpdate = true;
        const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({map, side: THREE.DoubleSide}));
        mesh.layers.enable(PICK_LAYER);
        model.meshes[0].parent.add(mesh);
        return mesh;
    }

    // A clone's source: a square on the surface's plane, its size across, about the point picked
    function sourceObject(edit){
        if (!model || !model.kept) return null;
        const source = cloneSource(model.surface, model.kept.positions, model.kept.kept, edit);
        if (!source) return null;
        const c = new THREE.Vector3(...source.point), u = new THREE.Vector3(...source.u).multiplyScalar(source.half);
        const v = new THREE.Vector3(...source.v).multiplyScalar(source.half);
        const corners = [c.clone().sub(u).sub(v), c.clone().add(u).sub(v), c.clone().add(u).add(v), c.clone().sub(u).add(v)];
        const object = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(corners), lineMaterial(colors.keep));
        object.renderOrder = 10;
        return object;
    }

    // The splats each edit removes hidden (opacity 0), the others as trained
    function applyMask(){
        maskQueued = false;
        if (model){
            applyModelMask();
            return;
        }
        if (!mesh) return;
        const clones = [];
        keepMask(xs, ys, zs, edits, keep, base, floaters, clones);
        clonesShown = clones;
        syncCopies(clones);
        const packed = mesh.packedSplats.packedArray, encoding = mesh.packedSplats.splatEncoding;
        let changed = false;
        for (let i = 0; i < keep.length; i++){
            if (keep[i] !== shown[i]){
                utils.setPackedSplatOpacity(packed, i, keep[i] ? opacity[i] : 0, encoding);
                shown[i] = keep[i];
                changed = true;
            }
        }
        if (recolour(packed, encoding)) changed = true;
        if (changed){
            mesh.packedSplats.needsUpdate = true;
            mesh.updateVersion();
        }
    }

    // The edits' Colour Adjust on the trained colours, when it changed: answers whether it did. The view's light
    // that changes with the angle stays as trained (Apply adjusts it too)
    function recolour(packed, encoding){
        const adjust = colourEdit(edits);
        const change = adjust ? colourMatrix(adjust) : null;
        const key = change ? JSON.stringify(change) : "";
        if (key === colourShown) return false;
        const { m, t } = change || {m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0]};
        for (let i = 0, j = 0; i < rgb.length / 3; i++, j += 3){
            const r = rgb[j], g = rgb[j + 1], b = rgb[j + 2];
            utils.setPackedSplatRgb(packed, i, m[0] * r + m[1] * g + m[2] * b + t[0], m[3] * r + m[4] * g + m[5] * b + t[1],
                m[6] * r + m[7] * g + m[8] * b + t[2], encoding);
        }
        colourShown = key;
        return true;
    }

    // A mesh of the model's splats numbered in source, their own SH included, as Spark packs them (its PackedSplats:
    // four words a splat, and two, four and four for its SH's three degrees)
    function sourcePacked(source){
        const from = mesh.packedSplats, m = source.length;
        const packed = new PackedSplats({splatEncoding: from.splatEncoding});
        const words = packed.ensureSplats(m);
        for (let p = 0; p < m; p++) words.set(from.packedArray.subarray(source[p] * 4, source[p] * 4 + 4), p * 4);
        [[1, "sh1", 2], [2, "sh2", 4], [3, "sh3", 4]].forEach(([level, name, stride]) => {
            const sh = from.extra && from.extra[name];
            if (!sh) return;
            const out = packed.ensureSplatsSh(level, m);
            for (let p = 0; p < m; p++) out.set(sh.subarray(source[p] * stride, source[p] * stride + stride), p * stride);
        });
        packed.numSplats = m;
        return packed;
    }
    function copyMesh(source){
        const packed = sourcePacked(source);
        const shown = new SplatMesh({packedSplats: packed, splatEncoding: mesh.packedSplats.splatEncoding});
        scene.add(shown);
        return {mesh: shown, packed};
    }
    function dropCopyMesh(item){
        scene.remove(item.mesh);
        item.mesh.dispose();
    }
    function placeCopy(item, edit, copy){
        const place = copyPlace(edit, copy);
        item.mesh.position.set(...place.offset);
        item.mesh.rotation.set(0, 0, place.turn);
        item.mesh.updateMatrixWorld();
    }
    // A copy's splats as the model's are shown: those keep leaves at their trained opacity, the colours adjusted
    function paintCopy(item, source, keep){
        const packed = item.packed.packedArray, encoding = item.packed.splatEncoding;
        const adjust = colourEdit(edits);
        const { m, t } = adjust ? colourMatrix(adjust) : {m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0]};
        for (let p = 0; p < source.length; p++){
            const i = source[p], j = 3 * i;
            utils.setPackedSplatOpacity(packed, p, keep && keep[p] ? opacity[i] : 0, encoding);
            const r = rgb[j], g = rgb[j + 1], b = rgb[j + 2];
            utils.setPackedSplatRgb(packed, p, m[0] * r + m[1] * g + m[2] * b + t[0], m[3] * r + m[4] * g + m[5] * b + t[1],
                m[6] * r + m[7] * g + m[8] * b + t[2], encoding);
        }
        item.packed.needsUpdate = true;
        item.mesh.updateVersion();
    }
    function sameNumbers(a, b){
        if (a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
        return true;
    }
    // The copies of the edits shown, as meshes: those of a Clone Patch whose source is unchanged kept and moved
    function syncCopies(clones){
        const found = splatCopies(xs, ys, zs, edits, clones, floaters);
        const next = [];
        for (const {index, source, copies} of found){
            const at = copyViews.findIndex(v => v.index === index && sameNumbers(v.source, source));
            const old = at >= 0 ? copyViews.splice(at, 1)[0] : null;
            const view = {index, source, meshes: []};
            copies.forEach(({copy, keep}, j) => {
                const item = old && old.meshes[j] ? old.meshes[j] : (source.length ? copyMesh(source) : null);
                if (!item) return;
                placeCopy(item, edits[index], copy);
                paintCopy(item, source, keep);
                item.keep = keep;
                view.meshes.push(item);
            });
            if (old) old.meshes.slice(view.meshes.length).forEach(dropCopyMesh);
            next.push(view);
        }
        for (const view of copyViews) view.meshes.forEach(dropCopyMesh);
        copyViews = next;
        if (handlers.onClones){
            handlers.onClones(found.map(({index, source, inBox, copies}) => ({index, splats: source.length, inBox, copies: copies.length,
                added: copies.reduce((sum, c) => sum + c.keep.reduce((a, b) => a + b, 0), 0)})));
        }
        if (copying) refreshGhost();
    }
    function repaintCopies(){
        for (const view of copyViews) for (const item of view.meshes) paintCopy(item, view.source, item.keep);
    }

    // Placing a Clone Patch's copies on the splats: a click puts one on the splat under the pointer, the wheel turns it,
    // Up and Down raise it; a ghost of the copy, and its box, follow the pointer
    function startCopying(options){
        endPatch(false);
        endCopying(false);
        if (!mesh || !edits[options.index] || edits[options.index].type !== "clonepatch") return;
        copying = {index: options.index, mode: options.mode || "add", turn: 0, raise: 0, at: null, ghost: null, box: null, queued: false};
        refreshGhost();
    }
    function endCopying(tell = true){
        if (!copying) return;
        if (copying.ghost) dropCopyMesh(copying.ghost);
        if (copying.box){
            clearGroup(copying.box);
            scene.remove(copying.box);
        }
        copying = null;
        if (tell && handlers.onCopyingEnd) handlers.onCopyingEnd();
    }
    function setCopyMode(mode){
        if (!copying) return;
        copying.mode = mode;
        moveGhost();
    }
    // The ghost: a mesh of the source's splats as the edits above leave them
    function refreshGhost(){
        const clone = clonesShown.find(c => c.index === copying.index);
        const source = clone ? clone.source : new Int32Array(0);
        if (copying.ghost && sameNumbers(copying.ghost.source, source)) return moveGhost();
        if (copying.ghost) dropCopyMesh(copying.ghost);
        copying.ghost = null;
        if (source.length){
            copying.ghost = {...copyMesh(source), source};
            paintCopy(copying.ghost, source, new Uint8Array(source.length).fill(1));
        }
        moveGhost();
    }
    function ghostCopy(){
        return copying && copying.at ? {position: copying.at.map(round4), turn: copying.turn, raise: round4(copying.raise), mode: copying.mode} : null;
    }
    function moveGhost(){
        if (!copying) return;
        const edit = edits[copying.index], copy = ghostCopy();
        if (copying.box){
            clearGroup(copying.box);
            scene.remove(copying.box);
            copying.box = null;
        }
        if (copying.ghost) copying.ghost.mesh.visible = !!copy;
        if (!copy || !edit) return;
        if (copying.ghost) placeCopy(copying.ghost, edit, copy);
        const box = copyBox(edit, copy);
        copying.box = new THREE.Group();
        const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
            lineMaterial(copy.mode === "replace" ? colors.remove : colors.keep));
        outline.renderOrder = 10;
        copying.box.add(outline);
        copying.box.position.set(...box.center);
        copying.box.scale.set(...box.size);
        copying.box.rotation.set(0, 0, box.turn * Math.PI / 180);
        scene.add(copying.box);
    }
    function onCopyingMove(event){
        copying.last = {clientX: event.clientX, clientY: event.clientY};
        if (copying.queued) return false;
        copying.queued = true;
        requestAnimationFrame(() => {
            if (!copying) return;
            copying.queued = false;
            const best = splatUnder(copying.last);
            copying.at = best >= 0 ? [xs[best], ys[best], zs[best]] : null;
            moveGhost();
        });
        return false;  // the view still turns under a drag
    }
    function onCopyingUp(event){
        const click = pointer.down && event.button === 0 && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) <= CLICK_PIXELS;
        pointer.down = false;
        if (!click) return true;
        const best = splatUnder(event);
        if (best >= 0) copying.at = [xs[best], ys[best], zs[best]];
        const copy = ghostCopy(), edit = edits[copying.index];
        if (!copy || !edit) return true;
        const all = edits.reduce((sum, e) => sum + (e.type === "clonepatch" ? e.copies.length : 0), 0);
        if (edit.copies.length >= MAX_SPLAT_COPIES || all >= MAX_TASK_COPIES){
            if (handlers.onSplatCopies) handlers.onSplatCopies(copying.index, edit.copies, edit.copies.length >= MAX_SPLAT_COPIES ? "edit" : "task");
            return true;
        }
        if (handlers.onSplatCopies) handlers.onSplatCopies(copying.index, [...edit.copies, copy], false);
        return true;
    }
    function onCopyingWheel(event){
        if (event.shiftKey) return false;
        const delta = event.deltaY || event.deltaX;
        if (!delta) return true;
        nudgeCopy(delta < 0 ? 1 : -1, 0);
        return true;
    }
    function onCopyingKey(event){
        if (!copying || (event.target.closest && event.target.closest("input, textarea, select"))) return;
        if (event.key === "Escape") endCopying();
        else if (event.key === "ArrowUp" || event.key === "ArrowDown"){
            event.preventDefault();
            nudgeCopy(0, event.key === "ArrowUp" ? 1 : -1);
        }
    }

    function queueMask(){
        if (maskQueued) return;
        maskQueued = true;
        requestAnimationFrame(applyMask);
    }

    function heights(){
        return frame ? [frame.min[2] - frame.size[2] * 0.25, frame.max[2] + frame.size[2] * 0.25] : [0, 1];
    }

    // A box: an outline of a unit cube in an object placed, sized and turned as the box, which the handles move
    function boxObject(edit){
        const object = new THREE.Object3D();
        const color = edit.keep ? colors.keep : colors.remove;
        object.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), lineMaterial(color)));
        // Its inside shaded in its colour, once over all it covers on screen (its front faces only, over everything)
        object.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({color, transparent: true, opacity: BOX_SHADE,
            depthTest: false, depthWrite: false, side: THREE.FrontSide})));
        object.position.set(...edit.center);
        object.scale.set(...edit.size);
        object.rotation.set(0, 0, edit.turn * Math.PI / 180);
        return object;
    }

    // A lasso: its ring where it meets the depth of the model's middle, seen from its view
    function lassoObject(edit){
        const view = new THREE.Matrix4().fromArray(edit.view);
        const back = view.clone().invert();
        const middle = frame ? new THREE.Vector3(...frame.center) : new THREE.Vector3();
        const depth = middle.applyMatrix4(view).z;
        const points = edit.ring.map(([x, y]) => new THREE.Vector3(x, y, depth).applyMatrix4(back));
        return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), lineMaterial(edit.keep ? colors.keep : colors.remove));
    }

    // A brush: each stroke's line where it meets the depth of the model's middle, seen from its view (a stroke of
    // one point: its circle)
    function brushObject(edit){
        const view = new THREE.Matrix4().fromArray(edit.view);
        const back = view.clone().invert();
        const middle = frame ? new THREE.Vector3(...frame.center) : new THREE.Vector3();
        const depth = middle.applyMatrix4(view).z;
        const group = new THREE.Group();
        for (const stroke of edit.strokes){
            let points = stroke.points;
            if (points.length === 1){
                const [x, y] = points[0];
                points = Array.from({length: 24}, (_v, k) => {
                    const a = k / 24 * Math.PI * 2;
                    return [x + Math.cos(a) * stroke.size / edit.aspect, y + Math.sin(a) * stroke.size];
                });
            }
            const line = points.map(([x, y]) => new THREE.Vector3(x, y, depth).applyMatrix4(back));
            const geometry = new THREE.BufferGeometry().setFromPoints(line);
            const color = edit.restore ? colors.keep : colors.remove;
            group.add(stroke.points.length === 1 ? new THREE.LineLoop(geometry, lineMaterial(color)) : new THREE.Line(geometry, lineMaterial(color)));
        }
        return group;
    }

    // A polygon: its ring drawn at the bottom and the top of the model, joined at each corner
    function polygonObject(edit){
        const [low, high] = heights();
        const points = [];
        edit.ring.forEach((p, i) => {
            const q = edit.ring[(i + 1) % edit.ring.length];
            points.push(p[0], p[1], low, q[0], q[1], low, p[0], p[1], high, q[0], q[1], high, p[0], p[1], low, p[0], p[1], high);
        });
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
        return new THREE.LineSegments(geometry, lineMaterial(edit.keep ? colors.keep : colors.remove));
    }

    function clearGroup(group){
        for (const child of [...group.children]){
            group.remove(child);
            child.traverse(o => {
                if (o.geometry) o.geometry.dispose();
                if (o.material) o.material.dispose();
            });
        }
    }

    // A Clone Patch on the splats, whose source is a box (the model's is an outline on the screen, with no handles)
    function splatSource(edit){
        return edit.type === "clonepatch" && !!edit.source && Array.isArray(edit.source.center);
    }
    function drawShapes(){
        transform.detach();
        clearGroup(shapes);
        handles = edits.map((edit, i) => {
            // Floaters, Colour Adjust and the model's whole-model edits have no shape: an empty group keeps the
            // handles numbered as the edits
            const object = edit.type === "box" ? boxObject(edit) : edit.type === "clonepatch" ? (splatSource(edit) ? boxObject({...edit.source, keep: true}) : new THREE.Group()) : edit.type === "lasso" ? lassoObject(edit) :
                edit.type === "brush" ? brushObject(edit) : edit.type === "polygon" ? polygonObject(edit) : new THREE.Group();
            // Only the edit picked in the list shows its shape: the others show only in what they hide
            object.visible = i === selected;
            object.renderOrder = 10;
            object.traverse(o => { o.renderOrder = 10; });
            shapes.add(object);
            return object;
        });
        // The picked edit's Straighten line, apart from its shape (a box's object is scaled and turned)
        const picked = selected >= 0 ? edits[selected] : null;
        if (picked && picked.points) shapes.add(lineObject(picked.points.map(p => new THREE.Vector3(...p)), picked.lift));
        if (picked && picked.type === "paint" && picked.source){
            // The Clone brush's good area: a square as wide as its first stroke
            const square = sourceObject({source: picked.source, patch: 2 * picked.strokes[0].radius});
            if (square) shapes.add(square);
        }
        if (selected >= 0 && edits[selected] && (edits[selected].type === "box" || splatSource(edits[selected]))) transform.attach(handles[selected]);
    }

    // Straighten's traced line through its points, each a dot, and dashed, the straight line it is moved onto (its
    // ends raised by lift: [start, end] metres)
    function lineObject(points, lift = [0, 0]){
        const group = new THREE.Group();
        group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), lineMaterial(colors.keep)));
        const dots = new THREE.Points(new THREE.BufferGeometry().setFromPoints(points),
            new THREE.PointsMaterial({color: colors.keep, size: 10, sizeAttenuation: false, depthTest: false, transparent: true}));
        group.add(dots);
        if (points.length >= 3){
            const ends = [points[0].clone(), points[points.length - 1].clone()];
            ends[0].z += lift[0];
            ends[1].z += lift[1];
            const straight = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ends),
                new THREE.LineDashedMaterial({color: colors.remove, dashSize: 0.1, gapSize: 0.06, depthTest: false, transparent: true}));
            straight.computeLineDistances();
            group.add(straight);
        }
        group.traverse(o => { o.renderOrder = 10; });
        return group;
    }

    // The model's surface under the pointer found on the GPU: the meshes on PICK_LAYER drawn, as their places in the
    // view's frame, into a PICK_SIZE square about the pointer, and read back. {point, normal} (normal from the places
    // either side of the pointer, facing the view), null off the model, or undefined where float targets are missing
    // (the raycast is used then). Much faster than a raycast over a model's hundreds of thousands of triangles.
    const pick = renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float") ? {
        target: new THREE.WebGLRenderTarget(PICK_SIZE, PICK_SIZE, {type: THREE.FloatType, format: THREE.RGBAFormat}),
        material: new THREE.ShaderMaterial({
            vertexShader: "varying vec3 place; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); place = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
            fragmentShader: "varying vec3 place; void main(){ gl_FragColor = vec4(place, 1.0); }",
            side: THREE.DoubleSide,
        }),
        camera: new THREE.PerspectiveCamera(),
        pixels: new Float32Array(PICK_SIZE * PICK_SIZE * 4),
    } : null;
    // reach: pixels; when the pointer is over a hole, the surface nearest it within that square instead (Clone Patch's
    // copies go over holes)
    function gpuHit(event, reach = 0){
        if (!pick) return undefined;
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left, y = event.clientY - rect.top, c = (PICK_SIZE - 1) / 2;
        // The square of the view `size` pixels a side about the pointer, drawn into the PICK_SIZE target
        const draw = size => {
            pick.camera.copy(camera);
            pick.camera.setViewOffset(rect.width, rect.height, x - size / 2, y - size / 2, size, size);
            pick.camera.layers.set(PICK_LAYER);
            const before = {target: renderer.getRenderTarget(), override: scene.overrideMaterial, alpha: renderer.getClearAlpha(), color: renderer.getClearColor(new THREE.Color())};
            scene.overrideMaterial = pick.material;
            renderer.setRenderTarget(pick.target);
            renderer.setClearColor(0x000000, 0);
            renderer.clear();
            renderer.render(scene, pick.camera);
            renderer.readRenderTargetPixels(pick.target, 0, 0, PICK_SIZE, PICK_SIZE, pick.pixels);
            renderer.setRenderTarget(before.target);
            renderer.setClearColor(before.color, before.alpha);
            scene.overrideMaterial = before.override;
        };
        // Rows from the bottom
        const at = (i, j) => {
            const k = 4 * ((PICK_SIZE - 1 - j) * PICK_SIZE + i);
            return pick.pixels[k + 3] > 0 ? new THREE.Vector3(pick.pixels[k], pick.pixels[k + 1], pick.pixels[k + 2]) : null;
        };
        draw(PICK_SIZE);
        let ci = c, cj = c, point = at(c, c);
        if (!point && reach > PICK_SIZE){
            draw(reach);
            let best = Infinity;
            for (let j = 0; j < PICK_SIZE; j++) for (let i = 0; i < PICK_SIZE; i++){
                const d = (i - c) ** 2 + (j - c) ** 2, found = d < best ? at(i, j) : null;
                if (found){
                    best = d;
                    [ci, cj, point] = [i, j, found];
                }
            }
        }
        if (!point) return null;
        const side = (a, b) => (a && b ? b.clone().sub(a) : a ? point.clone().sub(a) : b ? b.clone().sub(point) : null);
        const across = side(at(Math.max(0, ci - c), cj), at(Math.min(PICK_SIZE - 1, ci + c), cj));
        const down = side(at(ci, Math.max(0, cj - c)), at(ci, Math.min(PICK_SIZE - 1, cj + c)));
        let normal = across && down ? new THREE.Vector3().crossVectors(across, down) : null;
        const towards = camera.position.clone().sub(point);
        if (!normal || normal.lengthSq() === 0) normal = towards.clone();
        normal.normalize();
        if (normal.dot(towards) < 0) normal.negate();
        return {point, normal};
    }

    // The model's surface under the pointer (its fills included), or null
    function surfacePoint(event){
        if (!model) return null;
        const found = gpuHit(event);
        if (found !== undefined) return found && found.point;
        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(ndc, camera);
        const targets = model.meshes.filter(m => m.visible);
        if (model.fills) targets.push(model.fills);
        for (const mesh of model.clones.values()) targets.push(mesh);
        const hit = raycaster.intersectObjects(targets, false)[0];
        return hit ? hit.point.clone() : null;
    }

    // The surface under the pointer and its normal facing the view: {point, normal} (Vector3s), or null
    function surfaceHit(event){
        if (!model) return null;
        const found = gpuHit(event);
        if (found !== undefined) return found;
        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(ndc, camera);
        const targets = model.meshes.filter(m => m.visible);
        if (model.fills) targets.push(model.fills);
        for (const mesh of model.clones.values()) targets.push(mesh);
        const hit = raycaster.intersectObjects(targets, false)[0];
        if (!hit) return null;
        const normal = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : raycaster.ray.direction.clone().negate();
        if (normal.dot(raycaster.ray.direction) > 0) normal.negate();
        return {point: hit.point.clone(), normal};
    }
    // A circle of radius on the surface at a hit, lying on its plane
    function paintCircle(hit, radius, filled){
        const n = hit.normal, helper = Math.abs(n.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
        const u = new THREE.Vector3().crossVectors(n, helper).normalize(), v = new THREE.Vector3().crossVectors(n, u);
        const centre = hit.point.clone().add(n.clone().multiplyScalar(0.005)), points = [];
        for (let i = 0; i < 48; i++){
            const a = i / 48 * Math.PI * 2;
            points.push(centre.clone().add(u.clone().multiplyScalar(Math.cos(a) * radius)).add(v.clone().multiplyScalar(Math.sin(a) * radius)));
        }
        if (!filled){
            const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), lineMaterial(paint.op === "delete" || paint.op === "object" ? colors.remove : colors.keep));
            ring.renderOrder = 10;
            return ring;
        }
        const geometry = new THREE.BufferGeometry().setFromPoints([centre, ...points]);
        geometry.setIndex(points.flatMap((_p, i) => [0, i + 1, (i + 1) % points.length + 1]));
        const disc = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({color: colors.keep, transparent: true, opacity: 0.25, depthTest: false, side: THREE.DoubleSide}));
        disc.renderOrder = 9;
        return disc;
    }
    function drawPaintCursor(){
        if (paint.cursor){
            scene.remove(paint.cursor);
            paint.cursor.geometry.dispose();
            paint.cursor.material.dispose();
            paint.cursor = null;
        }
        if (!paint.at) return;
        paint.cursor = paintCircle(paint.at, paint.radius, false);
        scene.add(paint.cursor);
    }
    // Painting with the surface brush: left-dragging paints (a click: a dab), each letting go one stroke
    // (onPaintStroke); Alt+drag or the middle button turns the view, right-drag moves it; the wheel or [ and ] size
    // the brush, Shift+wheel zooms. Clone's first click picks its source (onPaintSource).
    function startPaint(op, radius, source){
        endPatch();
        if (!model) return;
        cancelMeasure();
        cancelLine();
        endBrush();
        cancelPolygon();
        cancelLasso();
        endPaint();
        transform.detach();
        paint = {op, radius, source: source || null, stroke: null, at: null, cursor: null, trail: new THREE.Group(), queued: false, last: null,
            touches: new Set(), gesture: false};
        scene.add(paint.trail);
        controls.mouseButtons = {LEFT: null, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: THREE.MOUSE.PAN};
        // On a touch screen one finger paints, and two turn and zoom the view
        controls.touches = {ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE};
        canvas.style.cursor = op === "clone" && !source ? "crosshair" : "none";
    }
    function setPaint(op, radius, source){
        if (!paint) return;
        paint.op = op;
        paint.radius = radius;
        paint.source = source || null;
        canvas.style.cursor = op === "clone" && !paint.source ? "crosshair" : "none";
        drawPaintCursor();
    }
    function endPaint(){
        if (!paint) return;
        paint.at = null;
        drawPaintCursor();
        clearGroup(paint.trail);
        scene.remove(paint.trail);
        paint = null;
        controls.mouseButtons = {LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN};
        controls.touches = {ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN};
        canvas.style.cursor = "";
        if (handlers.onPaintEnd) handlers.onPaintEnd();
    }
    function resizePaint(steps){
        const radius = Math.round(Math.min(PAINT_RADII[1], Math.max(PAINT_RADII[0], paint.radius * PAINT_STEP ** steps)) * 1000) / 1000;
        if (radius === paint.radius) return;
        paint.radius = radius;
        drawPaintCursor();
        if (handlers.onPaintRadius) handlers.onPaintRadius(radius);
    }
    // A point of the stroke being painted, when the pointer has moved far enough from the last
    function paintTo(hit, at){
        const far = Math.max(paint.radius * PAINT_JUMP, PAINT_JUMP_LEAST);
        const from = paint.stroke.screen, last = paint.stroke.points[paint.stroke.points.length - 1];
        if (from && hit.point.distanceTo(new THREE.Vector3(...last)) > far){
            // A long way along the surface in one frame: the surface under the pointer's path between, every few
            // pixels, so that the stroke follows it, and ends only where it truly jumps (off an edge to a surface far
            // behind, as from an eave to the ground), rather than painting a line through the air
            const pixels = Math.hypot(at.clientX - from.clientX, at.clientY - from.clientY);
            const steps = Math.min(PAINT_PATH_STEPS, Math.ceil(pixels / PAINT_PATH_PIXELS));
            for (let i = 1; i < steps; i++){
                const t = i / steps, between = {clientX: from.clientX + t * (at.clientX - from.clientX), clientY: from.clientY + t * (at.clientY - from.clientY)};
                const found = surfaceHit(between);
                if (found) paintPoint(found, between, far);
            }
        }
        paintPoint(hit, at, far);
    }
    // A point of the stroke, or the start of another where the surface jumped farther than far from the last
    function paintPoint(hit, at, far){
        const points = paint.stroke.points, last = points[points.length - 1];
        if (points.length >= PAINT_POINTS) return;
        const distance = Math.hypot(hit.point.x - last[0], hit.point.y - last[1], hit.point.z - last[2]);
        if (distance < paint.radius * PAINT_SPACING) return;
        if (distance > far){
            sendStroke();
            startStroke(hit, at, true);
            return;
        }
        points.push(hit.point.toArray().map(round4));
        paint.stroke.screen = at;
        paint.trail.add(paintCircle(hit, paint.radius, true));
    }
    // continued: the same drag's, after the surface jumped (one Undo with the stroke before it)
    function startStroke(hit, at, continued = false){
        const view = camera.position.clone().sub(hit.point).normalize();
        paint.stroke = {points: [hit.point.toArray().map(round4)], view: view.toArray().map(round4), normal: hit.normal.toArray().map(round4),
            screen: at ? {clientX: at.clientX, clientY: at.clientY} : null, continued};
        paint.trail.add(paintCircle(hit, paint.radius, true));
    }
    function sendStroke(){
        const stroke = paint.stroke;
        paint.stroke = null;
        clearGroup(paint.trail);
        if (handlers.onPaintStroke) handlers.onPaintStroke({points: stroke.points, radius: paint.radius, view: stroke.view}, stroke.normal, stroke.continued);
    }
    // A stroke given up: not sent (a second finger came down, the system took the touch over)
    function dropStroke(){
        paint.stroke = null;
        clearGroup(paint.trail);
    }
    function onPaintDown(event){
        if (event.pointerType === "touch"){
            // A second finger: the view's controls turn and zoom it, and the stroke the first began is dropped
            // until every finger is lifted
            paint.touches.add(event.pointerId);
            if (paint.touches.size > 1){
                dropStroke();
                paint.gesture = true;
            }
            if (paint.gesture) return true;
        }
        if (event.button !== 0 || event.altKey) return false;  // the view's controls turn or move it
        const hit = surfaceHit(event);
        if (!hit) return true;
        if (paint.op === "clone" && !paint.source){
            paint.source = hit.point.toArray().map(round4);
            canvas.style.cursor = "none";
            if (handlers.onPaintSource) handlers.onPaintSource(paint.source, hit.normal.toArray().map(round4));
            return true;
        }
        startStroke(hit, event);
        canvas.setPointerCapture(event.pointerId);
        return true;
    }
    function onPaintUp(event){
        if (event && event.pointerType === "touch"){
            paint.touches.delete(event.pointerId);
            if (paint.gesture){
                if (!paint.touches.size) paint.gesture = false;
                return;
            }
        }
        if (paint.stroke) sendStroke();
    }
    // Pointer moves while painting, at most once a frame: finding the surface under the pointer takes a while
    function onPaintMove(event){
        paint.last = {clientX: event.clientX, clientY: event.clientY};
        if (paint.queued) return;
        paint.queued = true;
        requestAnimationFrame(() => {
            if (!paint) return;
            paint.queued = false;
            const hit = surfaceHit(paint.last);
            paint.at = hit;
            if (hit && paint.stroke) paintTo(hit, paint.last);
            drawPaintCursor();
        });
    }

    // The wheel while painting: sizes the brush; with Shift, zooms the view (as the wheel does otherwise). Caught
    // before the view's controls see it.
    function onWheel(event){
        if (copying && onCopyingWheel(event)){
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        if (patch && onPatchWheel(event)){
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        if (!paint) return;
        event.preventDefault();
        event.stopPropagation();
        const delta = event.deltaY || event.deltaX;  // Shift turns some browsers' wheel sideways
        if (!delta) return;
        if (event.shiftKey){
            const offset = camera.position.clone().sub(controls.target).multiplyScalar(delta > 0 ? 1.1 : 1 / 1.1);
            camera.position.copy(controls.target).add(offset);
            controls.update();
        } else resizePaint(delta < 0 ? 1 : -1);
    }
    container.addEventListener("wheel", onWheel, {capture: true, passive: false});

    // Where the pointer is on the plane through a point that faces the view (for a line off the model)
    function facingPoint(event, through){
        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(ndc, camera);
        const normal = camera.getWorldDirection(new THREE.Vector3());
        return raycaster.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(normal, through), new THREE.Vector3());
    }

    // A point of the picked edit's traced line within reach of the pointer on screen: its index, or -1
    function linePointAt(event){
        const edit = selected >= 0 ? edits[selected] : null;
        if (!edit || !edit.points) return -1;
        const rect = canvas.getBoundingClientRect();
        camera.updateMatrixWorld();
        for (let i = 0; i < edit.points.length; i++){
            const p = new THREE.Vector3(...edit.points[i]).project(camera);
            const x = (p.x + 1) / 2 * rect.width, y = (1 - p.y) / 2 * rect.height;
            if (Math.hypot(x - (event.clientX - rect.left), y - (event.clientY - rect.top)) <= CORNER_PIXELS) return i;
        }
        return -1;
    }

    // Tracing Straighten's line: each click on the model adds a point (onLinePoints(count)), a line follows the
    // pointer from the last, and a double-click, Enter or finishLine ends it (onLine(points)) once it has
    // LINE_LEAST points; Backspace takes back the last point. The view still turns between clicks.
    // skip: the edit the line is for, left out of the view meanwhile
    function startLine(skip = -1){
        endPatch();
        cancelMeasure();
        endPaint();
        endBrush();
        cancelPolygon();
        cancelLasso();
        cancelLine();
        transform.detach();
        placing = {points: [], object: null, skip};
        if (handlers.onLinePoints) handlers.onLinePoints(0);
        canvas.style.cursor = "crosshair";
        if (skip >= 0) queueMask();
    }
    function cancelLine(){
        if (!placing) return;
        if (placing.object){
            scene.remove(placing.object);
            clearGroup(placing.object);
        }
        const skipped = placing.skip >= 0;
        placing = null;
        canvas.style.cursor = "";
        drawShapes();
        if (skipped) queueMask();
        if (handlers.onLineEnd) handlers.onLineEnd();
    }
    function drawPlacing(to){
        if (placing.object){
            scene.remove(placing.object);
            clearGroup(placing.object);
            placing.object = null;
        }
        const points = to ? [...placing.points, to] : placing.points;
        if (!points.length) return;
        placing.object = lineObject(points);
        scene.add(placing.object);
    }
    function placeLine(event){
        const point = surfacePoint(event);
        if (!point) return;
        const last = placing.points[placing.points.length - 1];
        if (last && last.distanceTo(point) < 0.01) return;  // the second click of a double-click
        placing.points.push(point);
        drawPlacing(null);
        if (handlers.onLinePoints) handlers.onLinePoints(placing.points.length);
    }
    function undoLinePoint(){
        if (!placing || !placing.points.length) return;
        placing.points.pop();
        drawPlacing(null);
        if (handlers.onLinePoints) handlers.onLinePoints(placing.points.length);
    }
    function finishLine(){
        if (!placing || placing.points.length < LINE_LEAST) return;
        const points = placing.points.map(v => v.toArray().map(round));
        cancelLine();
        if (handlers.onLine) handlers.onLine(points);
    }

    // Measure: each click on the model adds a point, picked on what is shown (the splats the edits leave, or the 3D
    // model's surface) and moved onto the task's point cloud by the server (snap); a double-click, Enter or
    // finishMeasure ends it once it has its least points (a Height ends at its second); Backspace takes back the last
    // point. The view still turns between clicks.
    function startMeasure(kind, least){
        endPatch();
        endPaint();
        endBrush();
        cancelPolygon();
        cancelLasso();
        cancelLine();
        cancelMeasure();
        transform.detach();
        measuring = {kind, least, points: [], chain: Promise.resolve(), object: null, finishing: false, lastClick: null};
        canvas.style.cursor = "crosshair";
        if (handlers.onMeasurePoints) handlers.onMeasurePoints([]);
    }
    function cancelMeasure(){
        if (!measuring) return;
        clearMeasuring();
        measuring = null;
        canvas.style.cursor = "";
        if (handlers.onMeasureEnd) handlers.onMeasureEnd();
    }
    function clearMeasuring(){
        if (!measuring.object) return;
        scene.remove(measuring.object);
        clearGroup(measuring.object);
        measuring.object = null;
    }
    // A measurement's points and the line through them (closed for an area or a volume): a point on the point cloud in
    // the keep colour, one on the splats or the model only in the remove colour
    function measureObject(kind, points){
        const group = new THREE.Group();
        const at = points.map(p => new THREE.Vector3(...p.point));
        if (at.length > 1){
            const geometry = new THREE.BufferGeometry().setFromPoints(at);
            group.add(kind === "area" || kind === "volume" ? new THREE.LineLoop(geometry, lineMaterial(colors.keep)) : new THREE.Line(geometry, lineMaterial(colors.keep)));
        }
        for (const snapped of [true, false]){
            const some = at.filter((_p, i) => !!points[i].snapped === snapped);
            if (!some.length) continue;
            group.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(some),
                new THREE.PointsMaterial({color: snapped ? colors.keep : colors.remove, size: 8, sizeAttenuation: false, depthTest: false, transparent: true})));
        }
        group.traverse(o => { o.renderOrder = 12; });
        return group;
    }
    function drawMeasuring(){
        clearMeasuring();
        measuring.object = measureObject(measuring.kind, measuring.points);
        scene.add(measuring.object);
    }
    // What is shown under the pointer: {hit, origin, direction, radius} (Vector3s; radius in metres), or null
    function measurePick(event){
        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        camera.updateMatrixWorld();
        raycaster.setFromCamera(ndc, camera);
        let hit = null;
        if (model) hit = surfacePoint(event);
        else if (mesh){
            // Spark's raycast meets the splats shown (those the edits hide have no opacity, and are passed through)
            const found = raycaster.intersectObject(mesh, false)[0];
            if (found) hit = found.point.clone();
            else {
                const index = splatUnder(event);
                if (index >= 0) hit = new THREE.Vector3(xs[index], ys[index], zs[index]);
            }
        }
        if (!hit) return null;
        const radius = pixelWidth(hit.distanceTo(camera.position), camera.fov, rect.height, SNAP_PIXELS);
        return {hit, origin: raycaster.ray.origin.clone(), direction: raycaster.ray.direction.clone(), radius};
    }
    function measureClick(event){
        // A double click's second click (or a double tap's, a pixel or two off) adds no point: it finishes
        const now = performance.now(), last = measuring.lastClick;
        measuring.lastClick = {x: event.clientX, y: event.clientY, at: now};
        if (last && now - last.at < DOUBLE_CLICK_MS && Math.hypot(event.clientX - last.x, event.clientY - last.y) <= CLICK_PIXELS * 2) return;
        const pick = measurePick(event);
        if (!pick) return;
        const state = measuring;
        const asked = handlers.snap ? handlers.snap(pick) : Promise.resolve({point: pick.hit.toArray(), snapped: false});
        // The points join in the order they were clicked, each once its snap answers (or fails: the pick stays)
        state.chain = state.chain.then(() => asked.catch(() => ({point: pick.hit.toArray(), snapped: false}))).then(found => {
            if (measuring !== state) return;
            const point = found.point.map(round4);
            state.points.push({point, snapped: !!found.snapped});
            drawMeasuring();
            if (handlers.onMeasurePoints) handlers.onMeasurePoints(state.points.slice());
            if (state.kind === "height" && state.points.length >= 2) finishMeasure();
        });
    }
    function undoMeasurePoint(){
        if (!measuring) return;
        const state = measuring;
        state.chain = state.chain.then(() => {
            if (measuring !== state || !state.points.length) return;
            state.points.pop();
            drawMeasuring();
            if (handlers.onMeasurePoints) handlers.onMeasurePoints(state.points.slice());
        });
    }
    // Ends the measurement once the clicks before it have their points
    function finishMeasure(){
        if (!measuring || measuring.finishing) return;
        const state = measuring;
        state.finishing = true;
        state.chain.then(() => {
            state.finishing = false;
            if (measuring !== state || state.points.length < state.least) return;
            const points = state.kind === "height" ? state.points.slice(0, 2) : state.points.slice();
            cancelMeasure();
            if (handlers.onMeasure) handlers.onMeasure(state.kind, points);
        });
    }
    function setMeasurements(list){
        clearGroup(measured);
        for (const m of list) measured.add(measureObject(m.kind, m.points));
    }

    // The dragged box back as an edit: its turn only about the vertical (the view's own ring may tilt it)
    transform.addEventListener("objectChange", () => {
        const object = transform.object;
        const index = handles.indexOf(object);
        if (index < 0) return;
        const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(object.quaternion);
        const turn = Math.atan2(axis.y, axis.x);
        object.rotation.set(0, 0, turn);
        const placed = {
            center: object.position.toArray().map(round),
            size: object.scale.toArray().map(v => Math.max(round(Math.abs(v)), 0.01)),
            turn: round(((turn * 180 / Math.PI) % 360 + 360) % 360)
        };
        // A Clone Patch's handles move its source (its copies' anchor kept, as when its fields are typed in)
        const box = edits[index].type === "clonepatch" ? {...edits[index], source: {...edits[index].source, ...placed}} : {...edits[index], ...placed};
        edits[index] = box;
        queueMask();
        if (handlers.onBoxChange) handlers.onBoxChange(index, box);
    });
    transform.addEventListener("dragging-changed", e => { controls.enabled = !e.value; });

    // Drawing a polygon: a click adds a corner where it meets the ground (a level plane through the model's middle)
    const pointer = {x: 0, y: 0, down: false};
    function groundPoint(event){
        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(ndc, camera);
        const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(frame ? frame.center[2] : 0));
        const hit = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
        return hit ? [round(hit.x), round(hit.y)] : null;
    }
    function screenOf(corner){
        const v = new THREE.Vector3(corner[0], corner[1], frame ? frame.center[2] : 0).project(camera);
        const rect = canvas.getBoundingClientRect();
        return [(v.x + 1) / 2 * rect.width + rect.left, (1 - v.y) / 2 * rect.height + rect.top];
    }
    function near(corner, event, pixels){
        const [x, y] = screenOf(corner);
        return Math.hypot(x - event.clientX, y - event.clientY) < pixels;
    }
    function drawDrawing(){
        if (drawing.line){
            shapes.remove(drawing.line);
            drawing.line.geometry.dispose();
            drawing.line.material.dispose();
        }
        // On the plane the clicks meet, so that it is under the pointer from any side
        const z = frame ? frame.center[2] : 0;
        const geometry = new THREE.BufferGeometry().setFromPoints(drawing.corners.map(p => new THREE.Vector3(p[0], p[1], z)));
        drawing.line = new THREE.Line(geometry, lineMaterial(colors.keep));
        drawing.line.renderOrder = 11;
        shapes.add(drawing.line);
        if (handlers.onCorners) handlers.onCorners(drawing.corners.length);
    }
    function drawStroke(){
        const rect = canvas.getBoundingClientRect();
        overlay.width = rect.width;
        overlay.height = rect.height;
        const context = overlay.getContext("2d");
        context.clearRect(0, 0, overlay.width, overlay.height);
        if (!lasso || lasso.points.length < 2) return;
        context.strokeStyle = "#" + colors.remove.getHexString();
        context.lineWidth = 2;
        context.beginPath();
        lasso.points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
        context.closePath();
        context.stroke();
    }
    // The brush's stroke as it is painted, and its circle under the pointer
    function drawBrush(){
        const rect = canvas.getBoundingClientRect();
        overlay.width = rect.width;
        overlay.height = rect.height;
        const context = overlay.getContext("2d");
        context.clearRect(0, 0, overlay.width, overlay.height);
        if (!brush) return;
        const color = "#" + (brush.restore ? colors.keep : colors.remove).getHexString();
        if (brush.points.length){
            context.globalAlpha = 0.4;
            context.strokeStyle = color;
            context.lineWidth = brush.size;
            context.lineCap = "round";
            context.lineJoin = "round";
            context.beginPath();
            brush.points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
            if (brush.points.length === 1) context.lineTo(brush.points[0][0] + 0.01, brush.points[0][1]);
            context.stroke();
            context.globalAlpha = 1;
        }
        if (brush.at){
            context.strokeStyle = color;
            context.lineWidth = 1.5;
            context.beginPath();
            context.arc(brush.at[0], brush.at[1], brush.size / 2, 0, Math.PI * 2);
            context.stroke();
        }
    }
    function endBrushStroke(){
        const rect = canvas.getBoundingClientRect();
        const stroke = brushStroke(brush.points, rect.width, rect.height, brush.size, Math.max(2, brush.size / 8));
        brush.points = [];
        brush.down = false;
        drawBrush();
        camera.updateMatrixWorld();
        const view = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).toArray();
        const shot = {position: camera.position.toArray().map(round), target: controls.target.toArray().map(round)};
        if (handlers.onBrushStroke) handlers.onBrushStroke({stroke, view, aspect: Math.round(rect.width / rect.height * 1e6) / 1e6, camera: shot});
    }
    function strokePoint(event){
        const rect = canvas.getBoundingClientRect();
        return [event.clientX - rect.left, event.clientY - rect.top];
    }
    function onPointerMove(event){
        if (copying && onCopyingMove(event)) return;
        if (patch && onPatchMove(event)) return;
        if (paint){
            onPaintMove(event);
            return;
        }
        if (placing && placing.points.length){
            drawPlacing(surfacePoint(event) || facingPoint(event, placing.points[placing.points.length - 1]));
            return;
        }
        if (dragging){
            const point = surfacePoint(event);
            if (!point) return;
            const edit = {...edits[selected], points: edits[selected].points.slice()};
            edit.points[dragging.point] = point.toArray().map(round);
            edits[selected] = edit;
            drawShapes();
            return;
        }
        if (brush){
            brush.at = strokePoint(event);
            if (brush.down) brush.points.push(brush.at);
            drawBrush();
            return;
        }
        if (!lasso || !lasso.down) return;
        lasso.points.push(strokePoint(event));
        drawStroke();
    }
    function endStroke(){
        const rect = canvas.getBoundingClientRect();
        const ring = strokeRing(lasso.points, rect.width, rect.height, STROKE_PIXELS);
        if (ring.length < 3){
            lasso.points = [];
            lasso.down = false;
            drawStroke();
            return;  // a click, not a loop: draw again
        }
        camera.updateMatrixWorld();
        const view = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).toArray();
        const shot = {position: camera.position.toArray().map(round), target: controls.target.toArray().map(round)};
        cancelLasso();
        if (handlers.onLasso) handlers.onLasso({ring, view, camera: shot});
    }
    // Alt+left turns the view while the surface brush is on: the controls are told before they see the press
    function onPaintAlt(event){
        if (paint && event.button === 0) controls.mouseButtons.LEFT = event.altKey ? THREE.MOUSE.ROTATE : null;
    }
    container.addEventListener("pointerdown", onPaintAlt, {capture: true});
    function onPointerDown(event){
        if (paint && onPaintDown(event)) return;
        if (patch && onPatchDown(event)) return;
        if (brush){
            brush.down = true;
            brush.at = strokePoint(event);
            brush.points = [brush.at];
            canvas.setPointerCapture(event.pointerId);
            drawBrush();
            return;
        }
        if (lasso){
            lasso.down = true;
            lasso.points = [strokePoint(event)];
            canvas.setPointerCapture(event.pointerId);
            return;
        }
        if (!placing && !drawing && !measuring){
            const point = linePointAt(event);
            if (point >= 0){
                dragging = {point};
                controls.enabled = false;
                canvas.setPointerCapture(event.pointerId);
                return;
            }
        }
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.down = true;
    }
    function onPointerUp(event){
        if (copying && onCopyingUp(event)) return;
        if (patch && onPatchUp(event)) return;
        if (paint){
            onPaintUp(event);
            return;
        }
        if (dragging){
            dragging = null;
            controls.enabled = true;
            queueMask();
            if (handlers.onLineChange) handlers.onLineChange(selected, edits[selected].points);
            return;
        }
        if (placing){
            const click = pointer.down && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) <= CLICK_PIXELS;
            pointer.down = false;
            if (click) placeLine(event);
            return;
        }
        if (measuring){
            const click = pointer.down && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) <= CLICK_PIXELS;
            pointer.down = false;
            if (click && event.button === 0) measureClick(event);
            return;
        }
        if (brush){
            if (brush.down) endBrushStroke();
            return;
        }
        if (lasso && lasso.down){
            endStroke();
            return;
        }
        if (!pointer.down || !drawing) return;
        pointer.down = false;
        if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > CLICK_PIXELS) return;  // the view turned
        const corners = drawing.corners;
        if (corners.length >= 3 && near(corners[0], event, CORNER_PIXELS)){
            finishPolygon();
            return;
        }
        if (corners.length && near(corners[corners.length - 1], event, CLICK_PIXELS)) return;  // a double click's second
        const point = groundPoint(event);
        if (!point) return;
        corners.push(point);
        drawDrawing();
    }
    // A touch the system took over (a gesture, a call): the stroke is dropped
    function onPointerCancel(event){
        if (paint){
            paint.touches.delete(event.pointerId);
            if (!paint.touches.size) paint.gesture = false;
            if (paint.stroke) dropStroke();
            return;
        }
        if (dragging){  // a point of a Straighten line: left where it was dragged to
            dragging = null;
            controls.enabled = true;
            queueMask();
            if (handlers.onLineChange) handlers.onLineChange(selected, edits[selected].points);
            return;
        }
        if (brush && brush.down){
            brush.down = false;
            brush.points = [];
            drawBrush();
        } else if (lasso && lasso.down){
            lasso.down = false;
            lasso.points = [];
            drawStroke();
        }
        pointer.down = false;
    }
    function onDoubleClick(event){
        if (patch){
            if (patch.phase === "draw") finishPatchPolygon();
            return;
        }
        if (placing){
            finishLine();
            return;
        }
        if (measuring){
            finishMeasure();
            return;
        }
        if (drawing){
            if (drawing.corners.length >= 3) finishPolygon();
            return;
        }
        if (!lasso && !brush && !paint) centreOn(event);
    }
    // A double click with no tool: the view moves (not turns) so that the nearest splat shown under the pointer is
    // its centre, which it then turns about
    function centreOn(event){
        if (model){
            centreOnModel(event);
            return;
        }
        const best = splatUnder(event);
        if (best < 0) return;
        const point = new THREE.Vector3(xs[best], ys[best], zs[best]);
        camera.position.add(point.clone().sub(controls.target));
        controls.target.copy(point);
        controls.update();
    }
    // The nearest splat shown within PICK_PIXELS of the pointer on screen: its number, or -1
    function splatUnder(event){
        if (!mesh || !shown) return -1;
        const rect = canvas.getBoundingClientRect();
        const px = event.clientX - rect.left, py = event.clientY - rect.top;
        camera.updateMatrixWorld();
        const e = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
        const reach = PICK_PIXELS * PICK_PIXELS;
        let best = -1, bestDepth = Infinity;
        for (let i = 0; i < shown.length; i++){
            if (!shown[i]) continue;
            const x = xs[i], y = ys[i], z = zs[i];
            const w = e[3] * x + e[7] * y + e[11] * z + e[15];
            if (w <= 0 || w >= bestDepth) continue;
            const sx = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w + 1) / 2 * rect.width - px;
            const sy = (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w) / 2 * rect.height - py;
            if (sx * sx + sy * sy > reach) continue;
            best = i;
            bestDepth = w;
        }
        return best;
    }
    // The same for the textured model: the surface under the pointer
    // What is in the middle of the view: {point (the model's surface, or the splat, there; the orbit's centre when
    // there is none), span (the view's height at that distance, in metres)}
    function viewCentre(){
        const rect = canvas.getBoundingClientRect();
        const middle = {clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2};
        let point = null;
        if (model){
            const found = surfacePoint(middle);
            if (found) point = found.clone();
        } else {
            const best = splatUnder(middle);
            if (best >= 0) point = new THREE.Vector3(xs[best], ys[best], zs[best]);
        }
        if (!point) point = controls.target.clone();
        const distance = Math.max(camera.position.distanceTo(point), camera.near);
        return {point: point.toArray(), span: 2 * distance * Math.tan(camera.fov * Math.PI / 360)};
    }
    function centreOnModel(event){
        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(ndc, camera);
        const hit = raycaster.intersectObjects(model.meshes.filter(m => m.visible), false)[0];
        if (!hit) return;
        camera.position.add(hit.point.clone().sub(controls.target));
        controls.target.copy(hit.point);
        controls.update();
    }
    function onPointerLeave(){
        if (paint && !paint.stroke){
            paint.at = null;
            drawPaintCursor();
        }
        if (brush && !brush.down){
            brush.at = null;
            drawBrush();
        }
    }
    function onKey(event){
        onPatchKey(event);
        onCopyingKey(event);
        if (measuring && !(event.target.closest && event.target.closest("input, textarea, select"))){
            if (event.key === "Escape") cancelMeasure();
            else if (event.key === "Enter") finishMeasure();
            else if (event.key === "Backspace"){
                event.preventDefault();
                undoMeasurePoint();
            }
        }
        if (placing && !(event.target.closest && event.target.closest("input, textarea, select"))){
            if (event.key === "Escape") cancelLine();
            else if (event.key === "Enter") finishLine();
            else if (event.key === "Backspace"){
                event.preventDefault();
                undoLinePoint();
            }
        }
        if (paint && !(event.target.closest && event.target.closest("input, textarea, select"))){
            if (event.key === "Escape") endPaint();
            else if (event.key === "[" || event.key === "]") resizePaint(event.key === "]" ? 1 : -1);
        }
        if (lasso && event.key === "Escape") cancelLasso();
        if (brush){
            if (event.key === "Escape") endBrush();
            else if (event.key === "[" || event.key === "]"){
                const size = Math.round(Math.min(Math.max(brush.size * (event.key === "]" ? BRUSH_STEP : 1 / BRUSH_STEP), BRUSH_SIZES[0]), BRUSH_SIZES[1]));
                setBrushSize(size);
                if (handlers.onBrushSize) handlers.onBrushSize(size);
            }
        }
        if (!drawing) return;
        if (event.key === "Escape"){
            cancelPolygon();
            if (handlers.onCorners) handlers.onCorners(null);  // as Cancel does
        } else if (event.key === "Enter") finishPolygon();
    }
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("dblclick", onDoubleClick);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("keydown", onKey);

    // Drawing a lasso: the view holds still while the pointer draws around what to cut, and letting go closes it
    function startLasso(){
        endPatch();
        cancelMeasure();
        endPaint();
        cancelLine();
        endBrush();
        cancelPolygon();
        cancelLasso();
        transform.detach();
        controls.enabled = false;
        lasso = {points: [], down: false};
        overlay.style.display = "block";
        drawStroke();
    }
    function cancelLasso(){
        if (!lasso) return;
        lasso = null;
        controls.enabled = true;
        overlay.style.display = "none";
        drawShapes();
        if (handlers.onLassoEnd) handlers.onLassoEnd();
    }
    // Painting with the brush: the view holds still while strokes are painted, each letting go one stroke, until
    // endBrush (Done or Escape)
    function startBrush(size, restore){
        endPatch();
        cancelMeasure();
        endPaint();
        cancelLine();
        cancelPolygon();
        cancelLasso();
        endBrush();
        transform.detach();
        controls.enabled = false;
        brush = {size, restore: !!restore, points: [], down: false, at: null};
        overlay.style.display = "block";
        canvas.style.cursor = "crosshair";
        drawBrush();
    }
    function setBrushSize(size){
        if (!brush) return;
        brush.size = size;
        drawBrush();
    }
    // The Brush between removing and restoring (the Restore Brush): only the cursor's colour changes here
    function setBrushRestore(restore){
        if (!brush) return;
        brush.restore = !!restore;
        drawBrush();
    }
    function endBrush(){
        if (!brush) return;
        brush = null;
        controls.enabled = true;
        overlay.style.display = "none";
        canvas.style.cursor = "";
        drawShapes();
        if (handlers.onBrushEnd) handlers.onBrushEnd();
    }
    // The camera back where a lasso or a brush was drawn
    function goTo(shot){
        if (!shot) return;
        camera.position.set(...shot.position);
        controls.target.set(...shot.target);
        controls.update();
    }

    function startPolygon(){
        endPatch();
        cancelMeasure();
        endPaint();
        cancelLine();
        endBrush();
        cancelLasso();
        cancelPolygon();
        transform.detach();
        drawing = {corners: [], line: null};
        topView();
        if (handlers.onCorners) handlers.onCorners(0);
    }
    function cancelPolygon(){
        if (!drawing) return;
        if (drawing.line){
            shapes.remove(drawing.line);
            drawing.line.geometry.dispose();
            drawing.line.material.dispose();
        }
        drawing = null;
        drawShapes();
    }
    function finishPolygon(){
        if (!drawing || drawing.corners.length < 3) return;
        const ring = drawing.corners.slice();
        cancelPolygon();
        if (handlers.onPolygon) handlers.onPolygon(ring);
    }

    // Views: from the side and above, framing the middle of the model; and straight down
    function place(offset){
        if (!frame) return;
        const [cx, cy, cz] = frame.center;
        const span = Math.max(frame.size[0], frame.size[1], frame.size[2]);
        camera.near = span / 1000;
        camera.far = span * 50;
        camera.position.set(cx + offset[0] * span, cy + offset[1] * span, cz + offset[2] * span);
        controls.target.set(cx, cy, cz);
        camera.updateProjectionMatrix();
        controls.update();
    }
    function frameView(){
        place([0, -0.8, 0.8]);
    }
    function topView(){
        place([0, -0.001, 1.3]);
    }
    // A live check that sets window.__splatmeCamera to an object gets goTo and the framing in it: both tabs looked at
    // from the same places
    // and copies(): Clone Patch's copy meshes as shown (their splats, those shown, place, whether Spark has them ready)
    if (window.__splatmeCamera) Object.assign(window.__splatmeCamera, {goTo, frame: () => frame, copies: () => [...copyViews.flatMap(v => v.meshes),
        ...(copying && copying.ghost ? [{...copying.ghost, keep: null, ghost: true}] : [])].map(item => ({ghost: !!item.ghost,
        splats: item.packed.numSplats, shown: item.keep ? item.keep.reduce((a, b) => a + b, 0) : null, visible: item.mesh.visible,
        position: item.mesh.position.toArray(), initialized: item.mesh.isInitialized, inScene: !!item.mesh.parent,
        sh: Object.keys(item.packed.extra || {}), maxSplats: item.packed.maxSplats}))});

    return {
        // The model at url, loaded whole, with what the task's boundary leaves out hidden (boundary: polygons of
        // rings, empty for none): answers {splats, frame, outside} (outside: how many the boundary hides)
        async load(url, onProgress, boundary){
            const bytes = await fetchBytes(url, onProgress, stopped.signal);
            closed();
            // The positions as Apply reads them, before Spark takes the bytes (it may hand them to its worker)
            const positions = plyPositions(bytes);
            mesh = new SplatMesh({fileBytes: bytes, fileType: "ply"});
            scene.add(mesh);
            await mesh.initialized;
            if (stopped.signal.aborted) mesh.dispose();  // made after the view's own dispose, or not ready for it then
            closed();
            const n = mesh.packedSplats.numSplats;
            if (n !== positions.count) throw new Error("The trained model read as " + n + " splats, not the " + positions.count + " of its header.");
            ({xs, ys, zs} = positions);
            opacity = new Float32Array(n);
            rgb = new Float32Array(n * 3);
            mesh.forEachSplat((i, center, scales, quaternion, alpha, color) => {
                opacity[i] = alpha;
                rgb[3 * i] = color.r;
                rgb[3 * i + 1] = color.g;
                rgb[3 * i + 2] = color.b;
            });
            shown = new Uint8Array(n).fill(1);
            keep = new Uint8Array(n);
            base = boundaryMask(xs, ys, boundary);
            const outside = base ? n - base.reduce((a, b) => a + b, 0) : 0;
            frame = framing(xs, ys, zs);
            frameView();
            drawShapes();
            queueMask();
            return {splats: n, frame, outside};
        },
        // The task's textured model (WebODM's GLB, at url) instead of splats, loaded whole: answers {triangles,
        // frame}. Its pieces are welded into one surface (meshEdits.js), which the edits then cut.
        async loadModel(url, onProgress){
            const bytes = await fetchBytes(url, onProgress, stopped.signal, "The task's textured model is gone, or you may not edit it.");
            closed();
            const draco = new DRACOLoader().setDecoderPath(DRACO_DECODER);
            const loader = new GLTFLoader().setDRACOLoader(draco);
            let gltf;
            try {
                gltf = await new Promise((resolve, reject) => loader.parse(bytes.buffer, "", resolve, reject));
            } finally {
                draco.dispose();  // its decoders' workers: the model is decoded once
            }
            closed();
            const meshes = [];
            gltf.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
            for (const m of meshes) m.layers.enable(PICK_LAYER);
            const pieces = meshes.map(m => ({
                positions: m.geometry.attributes.position.array, indices: m.geometry.index.array.slice(),
                uvs: m.geometry.attributes.uv ? m.geometry.attributes.uv.array : null}));
            // The edits are worked out in a worker, which welds the pieces into one surface and gives it back (the
            // view uses it for the Clone brush's source square)
            const worker = new Worker(import.meta.resolve("/plugins/splatme/editor/modelWorker.js"), {type: "module"});
            loadingWorker = worker;
            let surface;
            try {
                const images = await Promise.all(meshes.map(m => {
                    const image = m.material && m.material.map && m.material.map.image;
                    return image ? createImageBitmap(image) : null;
                }));
                closed();
                surface = await new Promise((resolve, reject) => {
                    const late = setTimeout(() => reject(new Error("The model's worker did not answer in " + LOAD_WAIT / 60000 + " minutes.")), LOAD_WAIT);
                    stopped.signal.addEventListener("abort", () => reject(new Error("The view was closed.")));
                    worker.onmessage = event => {
                        clearTimeout(late);
                        if (event.data.type === "loaded") resolve(event.data.surface);
                        else if (event.data.type === "error") reject(new Error("The model could not be read: " + event.data.message));
                    };
                    worker.onerror = event => {
                        clearTimeout(late);
                        reject(new Error(event.message || "The model's worker did not start."));
                    };
                    worker.postMessage({type: "load", pieces: pieces.map(p => ({positions: p.positions, indices: p.indices, uvs: p.uvs})), images,
                        modules: {meshEdits: import.meta.resolve("/plugins/splatme/meshEdits.js"), editShapes: import.meta.resolve("/plugins/splatme/editShapes.js")}},
                    images.filter(Boolean));
                });
            } catch (e){
                worker.terminate();
                throw e;
            } finally {
                loadingWorker = null;
            }
            model = {group: gltf.scene, meshes, pieces, surface, kept: null, counts: null, fills: null, clones: new Map(), copyMeshes: [],
                worker, seq: 0, shownSeq: 0, busy: false};
            // The edits that could not be worked out: the view keeps the last it showed, and the page says so
            const failed = message => {
                console.error("SplatMe: the model's edits could not be shown:", message);
                model.busy = false;
                if (handlers.onModelBusy) handlers.onModelBusy(false);
                if (handlers.onModelError) handlers.onModelError(message);
            };
            worker.onmessage = event => {
                if (!model || model.worker !== worker) return;
                if (event.data.type === "result") showModelResult(event.data);
                else if (event.data.type === "patch") showPatch(event.data);
                else if (event.data.type === "error" && event.data.seq === model.seq) failed(event.data.message);
            };
            // The worker itself ended (out of memory): no answer comes, and none will
            worker.onerror = event => {
                if (!model || model.worker !== worker) return;
                event.preventDefault();
                failed(event.message || "The model's worker stopped.");
                model.worker = null;
                askPatch();  // a source waiting for its answer is told that none comes
            };
            scene.add(gltf.scene);
            const n = surface.count;
            xs = new Float64Array(n);
            ys = new Float64Array(n);
            zs = new Float64Array(n);
            for (let i = 0; i < n; i++){
                xs[i] = surface.positions[3 * i];
                ys[i] = surface.positions[3 * i + 1];
                zs[i] = surface.positions[3 * i + 2];
            }
            frame = framing(xs, ys, zs);
            frameView();
            drawShapes();
            queueMask();
            warmUp();
            return {triangles: surface.faces.length / 3, frame};
        },
        // What the model's edits do now: {removed, floating, added} triangles, flattened points and filled holes (null
        // before the model shows)
        modelResult(){
            return model && model.counts ? {...model.counts} : null;
        },
        // The edits to show, and which one has the handles (-1: none)
        setEdits(list, index){
            edits = list.map(edit => ({...edit}));
            selected = index;
            drawShapes();
            queueMask();
        },
        // The splats the edits' floaters are, by their numbers in the model (null: none): answers how many of them
        // the boundary leaves, which are those Apply removes for them
        setFloaters(numbers){
            floaters = numbers;
            queueMask();
            return numbers ? numbers.filter(i => !base || base[i]).length : 0;
        },
        // A Colour Adjust's sliders moved: only the colours change (the splats hidden stay as they are)
        setColour(edit){
            const index = edits.findIndex(e => e.type === "colour");
            if (index < 0) return;
            edits[index] = {...edit};
            requestAnimationFrame(() => {
                if (mesh && recolour(mesh.packedSplats.packedArray, mesh.packedSplats.splatEncoding)){
                    mesh.packedSplats.needsUpdate = true;
                    mesh.updateVersion();
                    repaintCopies();
                }
            });
        },
        // What the handles do: "translate" (move), "scale" (size) or "rotate" (turn, about the vertical only)
        setMode(mode){
            transform.setMode(mode);
            transform.showX = transform.showY = mode !== "rotate";
        },
        // A picture of the view as it is, without the shapes and handles: a promise of a JPEG Blob at most width
        // pixels across (null when there is no model, or the browser could not make it)
        capture(width){
            return new Promise(resolve => {
                if (!mesh) return resolve(null);
                const helper = transform.getHelper();
                const clicking = measuring && measuring.object;
                const was = [shapes.visible, helper.visible, measured.visible, clicking && clicking.visible];
                shapes.visible = helper.visible = measured.visible = false;
                if (clicking) clicking.visible = false;
                renderer.render(scene, camera);
                // Copied before the browser shows the frame, which clears the drawing buffer
                const w = Math.min(width, canvas.width), h = Math.max(1, Math.round(canvas.height * w / canvas.width));
                const out = document.createElement("canvas");
                out.width = w;
                out.height = h;
                out.getContext("2d").drawImage(canvas, 0, 0, w, h);
                [shapes.visible, helper.visible, measured.visible] = was;
                if (clicking) clicking.visible = was[3];
                out.toBlob(resolve, "image/jpeg", 0.8);
            });
        },
        // How many splats the edits leave
        keptCount(){
            const copied = copyViews.reduce((sum, v) => sum + v.meshes.reduce((s, item) => s + item.keep.reduce((a, b) => a + b, 0), 0), 0);
            return shown ? shown.reduce((a, b) => a + b, 0) + copied : 0;
        },
        startCopying, endCopying, setCopyMode, nudgeCopy,
        // The median height of what the Clone Patch at index copies now (null for nothing): where its copies anchor
        sourceHeight(index){
            const clone = clonesShown.find(c => c.index === index);
            return clone && mesh ? sourceHeight(xs, ys, zs, clone.source) : null;
        },
        startMeasure, cancelMeasure, finishMeasure, undoMeasurePoint, setMeasurements,
        viewCentre, startPatch, setPatchShape, setPatchDepth, setPatchMode, placePatch, endPatch, finishPatchPolygon, undoPatchCorner,
        startPolygon, cancelPolygon, finishPolygon, startLasso, cancelLasso, startLine, cancelLine, finishLine, undoLinePoint, startPaint, setPaint, endPaint, startBrush, setBrushSize, setBrushRestore, endBrush, goTo, frameView, topView,
        dispose(){
            stopped.abort();
            endPatch(false);
            endCopying(false);
            for (const view of copyViews) view.meshes.forEach(dropCopyMesh);
            copyViews = [];
            if (depthControl.parentNode) depthControl.parentNode.removeChild(depthControl);
            if (loadingWorker) loadingWorker.terminate();
            renderer.setAnimationLoop(null);
            if (pick){
                pick.target.dispose();
                pick.material.dispose();
            }
            observer.disconnect();
            canvas.removeEventListener("pointerdown", onPointerDown);
            canvas.removeEventListener("pointerup", onPointerUp);
            canvas.removeEventListener("pointermove", onPointerMove);
            canvas.removeEventListener("dblclick", onDoubleClick);
            canvas.removeEventListener("pointerleave", onPointerLeave);
            canvas.removeEventListener("pointercancel", onPointerCancel);
            container.removeEventListener("wheel", onWheel, {capture: true});
            container.removeEventListener("pointerdown", onPaintAlt, {capture: true});
            window.removeEventListener("keydown", onKey);
            transform.dispose();
            controls.dispose();
            clearGroup(shapes);
            clearGroup(measured);
            if (measuring) clearMeasuring();
            measuring = null;  // a snap that answers after this finds no measurement, and adds nothing
            if (mesh) mesh.dispose();
            if (model){
                if (model.worker) model.worker.terminate();
                model.group.traverse(o => {
                    if (o.geometry) o.geometry.dispose();
                    if (o.material){
                        if (o.material.map) o.material.map.dispose();
                        o.material.dispose();
                    }
                });
            }
            renderer.dispose();
            if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
            if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        }
    };
}
