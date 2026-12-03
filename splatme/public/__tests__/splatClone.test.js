import { keepMask, splatCopies, copyBox, copyPlace, newCloneSource, sourceHeight, MAX_SPLAT_COPIES } from '../editShapes';

// Clone Patch on Edit Splats: the same rule as edits.py's copies() and keep_mask (TestClonePatchOnSplats)
const clone = (center, size, copies, turn = 0) => ({type: "clonepatch", source: {center, size, turn},
    copies: copies.map(([position, t, raise, mode]) => ({position, turn: t, raise, mode}))});
const points = list => [Float64Array.from(list.map(p => p[0])), Float64Array.from(list.map(p => p[1])), Float64Array.from(list.map(p => p[2]))];

describe("Clone Patch on the splats", () => {
    test("a copy is its source's splats moved about the box's middle to the click, turned and raised", () => {
        const [xs, ys, zs] = points([[0, 0, 0], [1, 0, 0.5], [5, 5, 0]]);
        const edit = clone([0.5, 0, 0], [2, 2, 2], [[[10, 20, 3], 90, 0.25, "add"]]);
        const keep = new Uint8Array(3);
        const clones = [];
        keepMask(xs, ys, zs, [edit], keep, null, null, clones);
        const found = splatCopies(xs, ys, zs, [edit], clones);
        expect(found).toHaveLength(1);
        expect(Array.from(found[0].source)).toEqual([0, 1]);
        const place = copyPlace(edit, edit.copies[0]);
        const moved = [0, 1].map(i => place.apply(xs[i], ys[i], zs[i]).map(v => Math.round(v * 1e5) / 1e5));
        expect(moved).toEqual([[10, 19.5, 3.25], [10, 20.5, 3.75]]);
        expect(Array.from(found[0].copies[0].keep)).toEqual([1, 1]);
    });

    test("a source's limit counts every splat its box holds, as the server does, not only those the edits above keep", () => {
        const [xs, ys, zs] = points([[0, 0, 0], [0.1, 0, 0], [0.2, 0, 0], [5, 5, 0]]);
        const removeTwo = {type: "box", keep: false, center: [0.15, 0, 0], size: [0.2, 1, 1], turn: 0};
        const edit = clone([0, 0, 0], [1, 1, 1], [[[10, 0, 0], 0, 0, "add"]]);
        const clones = [];
        keepMask(xs, ys, zs, [removeTwo, edit], new Uint8Array(4), null, null, clones);
        const found = splatCopies(xs, ys, zs, [removeTwo, edit], clones);
        expect(Array.from(found[0].source)).toEqual([0]);
        expect(found[0].inBox).toBe(3);
    });

    test("a copy is anchored at its source's height, its box going with it", () => {
        const edit = clone([0.5, 0, 4], [2, 2, 10], [[[10, 20, 3], 0, 0.25, "replace"]]);
        edit.source.anchor = 0.25;
        expect(copyPlace(edit, edit.copies[0]).apply(1, 0, 0.5).map(v => Math.round(v * 1e5) / 1e5)).toEqual([10.5, 20, 3.5]);
        expect(copyBox(edit, edit.copies[0]).center).toEqual([10, 20, 7]);
        expect(sourceHeight(Float64Array.from([0, 0, 0, 0]), Float64Array.from([0, 0, 0, 0]), Float64Array.from([5, 1, 2, 9]), Int32Array.from([0, 1, 2]))).toBe(2);
        expect(sourceHeight(Float64Array.from([0, 0]), Float64Array.from([0, 0]), Float64Array.from([1, 3]), Int32Array.from([0, 1]))).toBe(2);
        expect(sourceHeight(null, null, null, Int32Array.from([]))).toBeNull();
    });

    test("replace removes what was under a copy and add keeps it", () => {
        const [xs, ys, zs] = points([[0, 0, 0], [10, 0, 0], [10.4, 0, 0], [13, 0, 0]]);
        for (const [mode, kept] of [["add", [1, 1, 1, 1]], ["replace", [1, 0, 0, 1]]]){
            expect(Array.from(keepMask(xs, ys, zs, [clone([0, 0, 0], [1, 1, 1], [[[10, 0, 0], 0, 0, mode]])]))).toEqual(kept);
        }
    });

    test("the edits above choose what is copied and those below trim the copies", () => {
        const [xs, ys, zs] = points([[0, 0, 0], [0.3, 0, 0]]);
        const twice = clone([0, 0, 0], [1, 1, 1], [[[10, 0, 0], 0, 0, "add"], [[20, 0, 0], 0, 0, "add"]]);
        const removeRow1 = {type: "box", keep: false, center: [0.3, 0, 0], size: [0.1, 1, 1], turn: 0};
        const removeCopy2 = {type: "box", keep: false, center: [20, 0, 0], size: [2, 2, 2], turn: 0};
        const shownCount = (edits, floaters, base) => {
            const clones = [];
            keepMask(xs, ys, zs, edits, new Uint8Array(2), base || null, floaters || null, clones);
            return splatCopies(xs, ys, zs, edits, clones, floaters).map(c => c.copies.map(copy => copy.keep.reduce((a, b) => a + b, 0)));
        };
        expect(shownCount([removeRow1, twice])).toEqual([[1, 1]]);  // row 1 removed before: not copied
        expect(shownCount([twice, removeCopy2])).toEqual([[2, 0]]);
        // A later copy in Replace replaces an earlier one where it lands
        expect(shownCount([clone([0, 0, 0], [1, 1, 1], [[[10, 0, 0], 0, 0, "add"], [[10, 0, 0], 0, 0, "replace"]])])).toEqual([[0, 2]]);
        // A copy of a floater goes with it, where Remove Floaters is listed
        expect(shownCount([twice, {type: "floaters", strength: "light"}], [0])).toEqual([[1, 1]]);
        // What the boundary leaves out is not copied
        expect(shownCount([twice], null, Uint8Array.from([0, 1]))).toEqual([[1, 1]]);
    });

    test("a copy's box is its source's where the copy is, turned with it", () => {
        const edit = clone([1, 2, 3], [4, 5, 6], [[[10, 20, 30], 90, 1, "replace"]], 30);
        expect(copyBox(edit, edit.copies[0])).toEqual({type: "box", keep: false, center: [10, 20, 31], size: [4, 5, 6], turn: 120});
    });

    test("a new source box sits on what is in the middle of the view, a third of the view's height a side", () => {
        const frame = {center: [0, 0, 0], size: [100, 100, 10], min: [-50, -50, -5], max: [50, 50, 5]};
        expect(newCloneSource(frame, {point: [3, 4, 2], span: 9})).toEqual(
            {type: "clonepatch", source: {center: [3, 4, 2], size: [3, 3, 3], turn: 0}, copies: []});
        expect(MAX_SPLAT_COPIES).toBe(50);
    });
});
