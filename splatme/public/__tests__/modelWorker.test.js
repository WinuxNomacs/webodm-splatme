// The model's worker (editor/modelWorker.js), run here as a module: its messages in through self.onmessage, its
// answers caught where it posts them
const answers = [];
const square = x => ({positions: Float32Array.from([x, 0, 0, x + 1, 0, 0, x + 1, 1, 0, x, 1, 0]), indices: Uint32Array.from([0, 1, 2, 0, 2, 3]),
    uvs: Float32Array.from([0, 0, 1, 0, 1, 1, 0, 1])});
const box = (x, changes) => ({type: "box", keep: false, center: [x, 0.5, 0], size: [0.9, 2, 1], turn: 0, ...changes});

describe("the model's worker", () => {
    let post;
    beforeAll(async () => {
        post = self.postMessage;
        self.postMessage = message => answers.push(message);
        await import("../editor/modelWorker");
        jest.spyOn(console, "error").mockImplementation(() => {});
        // A texture that can't be read here (no OffscreenCanvas): a clone's answer fails part way
        await self.onmessage({data: {type: "load", modules: {meshEdits: "../meshEdits", editShapes: "../editShapes"},
            pieces: [square(0), square(5)], images: [{width: 4, height: 4}, {width: 4, height: 4}]}});
    });
    afterAll(() => {
        self.postMessage = post;
        self.onmessage = null;
        console.error.mockRestore();
    });
    const send = async (seq, edits) => {
        await self.onmessage({data: {type: "edits", seq, edits}});
        return answers[answers.length - 1];
    };

    test("sends again, after an answer that failed, the pieces it had not sent", async () => {
        expect(answers[0].type).toBe("loaded");
        const first = await send(1, []);
        expect(first.indices.map(i => i && i.length)).toEqual([6, 6]);
        const remove = box(5.5, {op: "delete", size: [2, 2, 1]});
        const clone = {type: "paint", op: "clone", source: {point: [0.2, 0.5, 0], normal: [0, 0, 1]},
            strokes: [{points: [[0.8, 0.5, 0]], radius: 1, view: [0, 0, 1]}]};
        const failed = await send(2, [remove, clone]);
        expect(failed.type).toBe("error");
        const next = await send(3, [remove]);
        expect(next.type).toBe("result");
        expect(next.indices.map(i => i && i.length)).toEqual([6, 0]);  // not null: "as before"
    });
});
