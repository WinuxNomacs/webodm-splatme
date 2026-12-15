import { weld, applyEdits, editedPieces, patchSelection, patchPlane, copyTransform, copyPieces, MAX_COPIES, PATCH_CELL } from "../meshEdits";
import { applyShape } from "../editShapes";

// Clone Patch (meshEdits.js): a source selected on the screen with a depth, copied to places on the surface

// An n by n grid of 1 m squares (two triangles each) at height z, in one piece, leaving out the squares hole(i, j)
// says; more squares (a plate) can be added at another height
function grid(n, z = 0, hole = null, plate = null){
    const positions = [], indices = [], uvs = [];
    const square = (i, j, h, size = 1) => {
        const base = positions.length / 3;
        positions.push(i, j, h, i + size, j, h, i + size, j + size, h, i, j + size, h);
        uvs.push(i / n, j / n, (i + size) / n, j / n, (i + size) / n, (j + size) / n, i / n, (j + size) / n);
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!(hole && hole(i, j))) square(i, j, z);
    if (plate) for (const [i, j, h] of plate) square(i, j, h);
    return [{positions: Float32Array.from(positions), indices: Uint32Array.from(indices), uvs: Float32Array.from(uvs)}];
}

// A camera's view-projection matrix (column-major, as three.js gives it) looking from eye at target, z up
function viewProjection(eye, target, fov = 50, aspect = 1){
    const sub = (a, b) => a.map((x, i) => x - b[i]), norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const zc = norm(sub(eye, target)), up = Math.abs(zc[2]) > 0.99 ? [0, 1, 0] : [0, 0, 1];
    const xc = norm(cross(up, zc)), yc = cross(zc, xc);
    const V = [xc[0], yc[0], zc[0], 0, xc[1], yc[1], zc[1], 0, xc[2], yc[2], zc[2], 0, -dot(xc, eye), -dot(yc, eye), -dot(zc, eye), 1];
    const f = 1 / Math.tan(fov * Math.PI / 360), near = 0.1, far = 1000;
    const P = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    const M = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) M[4 * c + r] += P[4 * k + r] * V[4 * c + k];
    return M;
}
// Where a point is on that camera's screen (-1 to 1)
function screen(m, [x, y, z]){
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w];
}
// A rectangle source over the ground from (x0, y0) to (x1, y1), seen from straight above the grid's middle
function sourceOver(n, x0, y0, x1, y1, depth = 0.1){
    const eye = [n / 2, n / 2, 20], view = viewProjection(eye, [n / 2, n / 2, 0]);
    const ring = [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]].map(p => screen(view, p));
    return {shape: "rectangle", ring, view, aspect: 1, camera: {position: eye, target: [n / 2, n / 2, 0]}, depth};
}
const centreOf = (surface, f) => [0, 1, 2].map(i => [0, 1, 2].reduce((s, k) => s + surface.positions[3 * surface.faces[3 * f + k] + i], 0) / 3);
const all = surface => new Uint8Array(surface.faces.length / 3).fill(1);
const keptCount = list => list.reduce((s, k) => s + k, 0);

describe("Clone Patch's source", () => {
    test("is the triangles inside the shape on the screen", () => {
        const surface = weld(grid(10));
        const selection = patchSelection(surface, surface.positions, all(surface), sourceOver(10, 2, 2, 4, 4));
        expect(selection.faces.length).toBe(8);  // 4 squares
        for (const f of selection.faces){
            const [x, y] = centreOf(surface, f);
            expect(x > 2 && x < 4 && y > 2 && y < 4).toBe(true);
        }
    });

    test("reaches only its depth behind the surface: a plate's top alone, or the ground under it too", () => {
        // A 2 m plate 1 m above the ground at (2, 2)
        const surface = weld(grid(10, 0, null, [[2, 2, 1], [3, 2, 1], [2, 3, 1], [3, 3, 1]]));
        const shallow = patchSelection(surface, surface.positions, all(surface), sourceOver(10, 2.2, 2.2, 3.8, 3.8, 0.5));
        expect(Array.from(shallow.faces).every(f => centreOf(surface, f)[2] === 1)).toBe(true);
        const deep = patchSelection(surface, surface.positions, all(surface), sourceOver(10, 2.2, 2.2, 3.8, 3.8, 1.5));
        expect(Array.from(deep.faces).some(f => centreOf(surface, f)[2] === 0)).toBe(true);
        expect(deep.faces.length).toBeGreaterThan(shallow.faces.length);
        // Its face is the plate's top
        expect(Array.from(deep.front).every(f => centreOf(surface, f)[2] === 1)).toBe(true);
    });

    test("takes nothing the edits before it removed", () => {
        const surface = weld(grid(10));
        const kept = all(surface);
        kept.fill(0);
        expect(patchSelection(surface, surface.positions, kept, sourceOver(10, 2, 2, 4, 4))).toBe(null);
    });

    test("can be a circle", () => {
        const surface = weld(grid(10));
        const source = sourceOver(10, 0, 0, 1, 1);
        // A circle about (5, 5) 1.5 m across: its radius on the screen, in units of half its height
        const view = source.view, centre = screen(view, [5, 5, 0]), edge = screen(view, [5, 6.5, 0]);
        const selection = patchSelection(surface, surface.positions, all(surface), {...source, shape: "circle", centre, radius: edge[1] - centre[1]});
        for (const f of selection.faces){
            const [x, y] = centreOf(surface, f);
            expect(Math.hypot(x - 5, y - 5)).toBeLessThanOrEqual(1.5);
        }
        expect(selection.faces.length).toBeGreaterThan(8);
    });
});

describe("a copy's place", () => {
    const plane = {point: [2, 2, 0], normal: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], bottom: -1};

    test("moves the source to where the copy goes, turned counter-clockwise by its turn and raised", () => {
        const move = copyTransform(plane, {at: [7, 7, 0], normal: [0, 0, 1], turn: 90, raise: 0.5, mode: "fill"});
        const [x, y, z] = move(3, 2, 0);  // a metre east of the source's point
        expect([x, y, z].map(t => Math.round(t * 1000) / 1000)).toEqual([7, 8, 0.5]);  // a metre north of where it goes
    });

    test("stands a Replace copy on its bottom, so an object's foot is on the surface where it goes", () => {
        const move = copyTransform(plane, {at: [7, 7, 0], normal: [0, 0, 1], turn: 0, raise: 0, mode: "replace"});
        expect(move(2, 2, -1)[2]).toBeCloseTo(0);
        expect(move(2, 2, 0)[2]).toBeCloseTo(1);
    });

    test("lays a copy on a wall when it goes on one", () => {
        const move = copyTransform(plane, {at: [0, 5, 3], normal: [1, 0, 0], turn: 0, raise: 0, mode: "fill"});
        expect(move(2, 2, 0.25)[0]).toBeCloseTo(0.25);  // off the ground is off the wall
    });
});

describe("Clone Patch", () => {
    const edit = (n, source, copies) => ({type: "clonepatch", source, copies});

    test("in Replace, takes the place of the surface under the copy with the copy, texture and all", () => {
        const surface = weld(grid(10));
        const source = sourceOver(10, 1, 1, 3, 3);
        const result = applyEdits(surface, [edit(10, source, [{at: [7, 7, 0], normal: [0, 0, 1], turn: 0, raise: 0, mode: "replace"}])], applyShape);
        expect(result.copies.length).toBe(1);
        expect(keptCount(result.copies[0].kept)).toBe(8);
        // The copy's 2 m square took out the surface under it, about (7, 7)
        expect(result.removed).toBeGreaterThanOrEqual(8);
        for (let f = 0; f < result.kept.length; f++){
            const [x, y] = centreOf(surface, f);
            if (Math.abs(x - 7) < 0.9 && Math.abs(y - 7) < 0.9) expect(result.kept[f]).toBe(0);
            if (Math.abs(x - 7) > 1.5 || Math.abs(y - 7) > 1.5) expect(result.kept[f]).toBe(1);
        }
        // Drawn with the source's own uvs, in the source's piece
        const [piece] = copyPieces(grid(10), surface, result.copies);
        expect(piece.indices.length).toBe(24);
        expect(Math.min(...piece.uvs)).toBeCloseTo(0.1);
        expect(Math.max(...piece.uvs)).toBeCloseTo(0.3);
    });

    // The brush over a copy at (x, y), seen from above or (from: -1) below
    const brush = (op, x, y, from = 1) => ({type: "paint", op, strokes: [{points: [[x, y, 0]], radius: 3, view: [0, 0, from]}]});

    test("in Fill, Restore puts back only what the copy placed, not a second surface on the one there", () => {
        const surface = weld(grid(10, 0, (i, j) => i === 7 && j === 7));
        const patch = edit(10, sourceOver(10, 1, 1, 4, 4), [{at: [7.5, 7.5, 0], normal: [0, 0, 1], turn: 0, raise: 0, mode: "fill"}]);
        const placed = [...applyEdits(surface, [patch], applyShape).copies[0].kept];
        expect([...applyEdits(surface, [patch, brush("restore", 7.5, 7.5)], applyShape).copies[0].kept]).toEqual(placed);
        const removed = [patch, brush("delete", 7.5, 7.5)];
        expect(applyEdits(surface, removed, applyShape).copied).toBe(0);
        expect([...applyEdits(surface, [...removed, brush("restore", 7.5, 7.5)], applyShape).copies[0].kept]).toEqual(placed);
    });

    test("the Remove brush leaves a copy's triangles that face away from its view", () => {
        const surface = weld(grid(10));
        const patch = edit(10, sourceOver(10, 1, 1, 3, 3), [{at: [7, 7, 0], normal: [0, 0, 1], turn: 0, raise: 0, mode: "replace"}]);
        expect(keptCount(applyEdits(surface, [patch, brush("delete", 7, 7, -1)], applyShape).copies[0].kept)).toBe(8);
        expect(applyEdits(surface, [patch, brush("delete", 7, 7)], applyShape).copied).toBe(0);
    });

    test("in Fill, keeps the copy only over the hole and its rim, and retextures the surface under the rest", () => {
        // A 1 m hole at (7, 7)
        const pieces = grid(10, 0, (i, j) => i === 7 && j === 7);
        const surface = weld(pieces);
        const source = sourceOver(10, 1, 1, 4, 4);
        const result = applyEdits(surface, [edit(10, source, [{at: [7.5, 7.5, 0], normal: [0, 0, 1], turn: 0, raise: 0, mode: "fill"}])], applyShape);
        const copy = result.copies[0];
        const kept = keptCount(copy.kept);
        expect(kept).toBeGreaterThan(0);
        expect(kept).toBeLessThan(copy.kept.length);  // not the whole 3 m copy
        // What is kept is within a cell or so of the hole
        for (let t = 0; t < copy.kept.length; t++){
            if (!copy.kept[t]) continue;
            const p = copy.positions, x = (p[9 * t] + p[9 * t + 3] + p[9 * t + 6]) / 3, y = (p[9 * t + 1] + p[9 * t + 4] + p[9 * t + 7]) / 3;
            expect(Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5))).toBeLessThanOrEqual(0.5 + 1 + 2 * PATCH_CELL);
        }
        // No surface was removed; what the copy covers takes its texture (a clone about where it goes)
        expect(result.removed).toBe(0);
        expect(result.clones.length).toBe(1);
        expect(result.clones[0].edit.anchor).toEqual([7.5, 7.5, 0]);
        expect(result.clones[0].faces.length).toBeGreaterThan(0);
    });

    test("in Fill, fills a hole with a surface under it: what lies deeper than the roof does not cover the hole", () => {
        // A roof with a 1 m hole at (7, 7), a floor 0.8 m under all of it, and a source 1 m deep that takes the floor
        const floor = [];
        for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) floor.push([i, j, -0.8]);
        const surface = weld(grid(10, 0, (i, j) => i === 7 && j === 7, floor));
        const source = sourceOver(10, 1, 1, 4, 4, 1);
        const result = applyEdits(surface, [edit(10, source, [{at: [7.5, 7.5, 0], normal: [0, 0, 1], turn: 0, raise: 0, mode: "fill"}])], applyShape);
        const copy = result.copies[0], p = copy.positions;
        let overHole = 0;
        for (let t = 0; t < copy.kept.length; t++){
            const x = (p[9 * t] + p[9 * t + 3] + p[9 * t + 6]) / 3, y = (p[9 * t + 1] + p[9 * t + 4] + p[9 * t + 7]) / 3, z = (p[9 * t + 2] + p[9 * t + 5] + p[9 * t + 8]) / 3;
            if (copy.kept[t] && x > 7 && x < 8 && y > 7 && y < 8 && Math.abs(z) < 0.01) overHole++;
        }
        expect(overHole).toBe(2);
        expect(result.removed).toBe(0);
    });

    test("in Replace, removes only the surface the copy covers, leaving no gap round it", () => {
        // A 2 m copy about (7.3, 7.3): from 6.3 to 8.3, across the grid's lines
        const surface = weld(grid(10));
        const result = applyEdits(surface, [edit(10, sourceOver(10, 1, 1, 3, 3), [{at: [7.3, 7.3, 0], normal: [0, 0, 1], turn: 0, raise: 0, mode: "replace"}])], applyShape);
        expect(result.removed).toBeGreaterThan(0);
        for (let f = 0; f < result.kept.length; f++){
            if (result.kept[f]) continue;
            for (let k = 0; k < 3; k++){
                const v = 3 * surface.faces[3 * f + k], [x, y] = [surface.positions[v], surface.positions[v + 1]];
                expect(x).toBeGreaterThanOrEqual(6.3 - 1e-6);
                expect(x).toBeLessThanOrEqual(8.3 + 1e-6);
                expect(y).toBeGreaterThanOrEqual(6.3 - 1e-6);
                expect(y).toBeLessThanOrEqual(8.3 + 1e-6);
            }
        }
        // The square wholly under it, 7 to 8, is replaced
        for (let f = 0; f < result.kept.length; f++){
            const [x, y] = centreOf(surface, f);
            if (x > 7 && x < 8 && y > 7 && y < 8) expect(result.kept[f]).toBe(0);
        }
    });

    test("is written with the model: each piece's triangles, then its copies' with their own corners", () => {
        const pieces = grid(10);
        const surface = weld(pieces);
        const result = applyEdits(surface, [edit(10, sourceOver(10, 1, 1, 3, 3), [{at: [7, 7, 0], normal: [0, 0, 1], turn: 0, raise: 0, mode: "replace"}])], applyShape);
        const [written] = editedPieces(pieces, surface, result);
        const surfaceTriangles = keptCount(result.kept);
        expect(written.indices.length / 3).toBe(surfaceTriangles + 8);
        expect(Math.max(...written.indices)).toBe(written.positions.length / 3 - 1);
        expect(written.uvs.length / 2).toBe(written.positions.length / 3);
    });

    test("has its copies trimmed by an edit after it, as the surface is", () => {
        const surface = weld(grid(10));
        const place = edit(10, sourceOver(10, 1, 1, 3, 3), [{at: [7, 7, 0], normal: [0, 0, 1], turn: 0, raise: 0, mode: "replace"}]);
        const box = {op: "delete", type: "box", keep: false, center: [6.5, 7, 0], size: [1, 3, 1], turn: 0};
        const trimmed = applyEdits(surface, [place, box], applyShape);
        expect(keptCount(trimmed.copies[0].kept)).toBe(4);  // the copy's western half gone
        // A box before it leaves the copy alone
        const before = applyEdits(surface, [box, place], applyShape);
        expect(keptCount(before.copies[0].kept)).toBe(8);
    });

    test("copies nothing from a source the edits before it removed", () => {
        const surface = weld(grid(10));
        const box = {op: "delete", type: "box", keep: false, center: [2, 2, 0], size: [3, 3, 1], turn: 0};
        const result = applyEdits(surface, [box, edit(10, sourceOver(10, 1, 1, 3, 3), [{at: [7, 7, 0], normal: [0, 0, 1], turn: 0, raise: 0, mode: "replace"}])], applyShape);
        expect(result.copies.length).toBe(0);
    });

    test("places no more than MAX_COPIES copies", () => {
        const surface = weld(grid(4));
        const copies = Array.from({length: MAX_COPIES + 5}, () => ({at: [3, 3, 5], normal: [0, 0, 1], turn: 0, raise: 0, mode: "replace"}));
        const source = {...sourceOver(4, 0, 0, 1, 1)};
        const result = applyEdits(surface, [edit(4, source, copies)], applyShape);
        expect(result.copies.length).toBe(MAX_COPIES);
    });

    test("finds its plane facing its camera", () => {
        const surface = weld(grid(10));
        const source = sourceOver(10, 1, 1, 3, 3);
        const selection = patchSelection(surface, surface.positions, all(surface), source);
        const plane = patchPlane(surface, surface.positions, selection, source);
        expect(plane.normal[2]).toBeCloseTo(1);
        expect(plane.point[0]).toBeCloseTo(2);
    });
});
