import React from 'React';
import PropTypes from 'prop-types';
import { _ } from 'webodm/classes/gettext';
import { request, downloadUrl } from './api';
import { GATEWAY_STATUSES } from './taskUpload';
import { newBox, cleanRing, editLabel, sizeText, applyText, modelText, MAX_HOLE, MAX_FLOATING, newHistory, recordChange, undoChange, redoChange, floatersStrength, addStroke, colourEdit, colourText, newColour, LARGE_MODEL, MAX_EDITS, STRENGTHS, BRUSH_SIZES, COLOURS,
    newCloneSource, MAX_SPLAT_COPIES, MAX_SOURCE_SPLATS, MAX_COPIED_SPLATS } from './editShapes';
import SizeField from './SizeField';
import { unitSystem, onUnitSystemChanged, offUnitSystemChanged } from 'webodm/classes/Units';
import { MEASURES, VOLUME_BASES, leastPoints, measureLines, snapNote, copyText, volumeErrorText } from './measure';
import './Editor.scss';

const SAVE_AFTER = 600;  // ms after the last change before the edits are saved
const BUSY_SHOWN_AFTER = 400;  // ms the model's edits are worked out before the view says so (a stroke's are quicker)
// A touch screen (no mouse): the brush's help names fingers, not buttons and keys
const TOUCH = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
const POLL = 2000;  // ms between looks at an Apply Edits that runs
const TRAINING_POLL = 10000;  // ms between looks at a training that keeps Apply disabled
const FIELD_NAMES = {center: "Centre", size: "Size", turn: "Turn"};
const AXES = ["X", "Y", "Z"];
const ICONS = {clonepatch: "fa-clone", paint: "fa-paint-brush", box: "fa-cube", polygon: "fa-draw-polygon", lasso: "fa-pencil-alt", brush: "fa-paint-brush", floaters: "fa-broom", colour: "fa-palette", floating: "fa-broom", holes: "fa-fill-drip", straighten: "fa-ruler-horizontal"};
const SHAPES = ["box", "polygon", "lasso", "brush"];
// Remove Floating Pieces: the pieces of surface under this many triangles go
const FLOATING_SIZES = [[100, "Small"], [1000, "Medium"], [10000, "Large"]];
// Fill Holes: the holes of up to this many edges are filled
const HOLE_SIZES = [[10, "Small"], [50, "Medium"], [200, "Large"], [1000, "Very Large"]];
// What the splats' Brush does: its mode, its button and what its panel says
const BRUSH_MODES = [
    ["remove", "Remove", "Paint over what to remove. Everything under the brush on screen goes, through to the back."],
    ["restore", "Restore", "Paint over what to bring back. Everything under the brush on screen that the edits listed before removed comes back, through to the back."],
];
const OPS_SHOWN = ["object", "move"];  // the model's shape edits beside Keep and Remove Inside
// The settings Move and Straighten start with, and their steps: [name, axis or null, label, unit, step, low, high,
// shown as (a factor to show it in the unit)]
const OP_DEFAULTS = {move: {offset: [0, 0, 0], scale: [1, 1, 1], soft: 0.5}, straighten: {strength: 1, reach: 0.3, soft: 0.5, lift: [0, 0]}};
const OP_PARAMS = ["offset", "scale", "soft"];
// The model's Repair buttons: the surface brush's modes (Remove Object's too), a box doing Move, and Straighten's line
const REPAIRS = [
    ["fill", "Fill", "fill-drip", "Paint over holes: those under the paint are filled with the texture beside them"],
    ["clone", "Clone Texture", "clone", "Click a good area on the model, then paint where its texture is needed"],
    ["smooth", "Smooth", "water", "Paint over bumps and broken surface to even it out"],
    ["flatten", "Flatten", "grip-lines", "Paint over a surface to make it flat"],
    ["move", "Move", "arrows-alt", "A box that raises, shifts or stretches what it covers, a step at a time"],
    ["straighten", "Straighten", "ruler-horizontal", "Click points along a broken edge on the model, end to end: it is made straight between its ends"],
    ["object", "Remove Object", "eraser", "Paint over an object to remove it down to the surface it stands on, or outline it with Lasso or Polygon"],
    ["clonepatch", "Clone Patch", "clone", "Outline a good patch of the model, then place copies of it, shape and texture, over holes or over what to replace"],
];
// Clone Patch's source shapes and what each asks; its copies' modes and what each does
const PATCH_SHAPES = [
    ["rectangle", "Rectangle", "fa-vector-square", "Drag across the good patch to outline it."],
    ["circle", "Circle", "fa-circle", "Drag from the middle of the good patch outward."],
    ["polygon", "Polygon", "fa-draw-polygon", "Click the corners round the good patch; double-click a corner, or Finish, to close it. Backspace takes back the last corner."],
];
const PATCH_MODES = [
    ["fill", "Fill", "A copy fills the holes under it; the surface under the rest of it keeps its shape and takes its texture."],
    ["replace", "Replace", "A copy takes the place of what is under it, shape and all: for an object, a piece of roof or a wall."],
];
// Clone Patch on the splats: what each copy does to the splats where it lands
const SPLAT_COPY_MODES = [
    ["add", "Add", "A copy goes over what is there: where they overlap, the splats blend."],
    ["replace", "Replace", "A copy first removes what is inside its box where it lands, so an object copies whole."],
];
// The surface brush's modes (the 3D model's Brush): [mode, label, its edit's op, what it does]
const PAINT_MODES = [
    ["fill", "Fill", "fill", "Paint over holes: each hole whose whole edge is under the paint is filled with the texture beside it."],
    ["clone", "Clone", "clone", "Click the middle of a good area, then paint: the texture is copied from the same distance and direction from the good area as from where you started painting."],
    ["smooth", "Smooth", "smooth", "Paint over bumps and broken surface: each stroke evens it out more."],
    ["flatten", "Flatten", "flatten", "Paint over a surface to make it flat, onto the plane of its edge."],
    ["raise", "Raise", "raise", "Each stroke lifts the surface under it by the step, the most at the middle."],
    ["lower", "Lower", "raise", "Each stroke lowers the surface under it by the step, the most at the middle."],
    ["remove", "Remove", "delete", "Paint over what to remove: only the surface under the circle, never what is behind it."],
    ["restore", "Restore", "restore", "Paint over what to bring back of what the edits before this one removed."],
    ["object", "Remove Object", "object", "Paint over the whole object, its foot too: what stands above the surface round it goes, and the surface under it is laid again with the texture round it."],
];
const PAINT_RADIUS = 0.25;  // metres: the surface brush at first
const PAINT_RADII = [0.02, 5];  // as viewer.js's
const RAISE_STEP = 0.02;  // metres: Raise's and Lower's step at first
const PAINT_REPAIRS = ["fill", "clone", "smooth", "flatten", "object"];  // the Repair buttons that start the surface brush
const paintOp = mode => PAINT_MODES.find(([m]) => m === mode)[2];
const PAINT_NOTES = {fill: "Fills the holes it painted over", clone: "Copies the texture picked where it painted", smooth: "Smooths what it painted over",
    flatten: "Flattens what it painted over", raise: "Raises what it painted over", lower: "Lowers what it painted over",
    delete: "Removes what it painted over", restore: "Brings back what it painted over", object: "Removes the object it painted over and fills where it stood"};
const OP_STEPS = {
    move: [
        ["offset", 2, "Up", "m", 0.05, -100, 100, 1], ["offset", 0, "East", "m", 0.05, -100, 100, 1],
        ["offset", 1, "North", "m", 0.05, -100, 100, 1], ["scale", 0, "Stretch East", "%", 5, 10, 1000, 100],
        ["scale", 1, "Stretch North", "%", 5, 10, 1000, 100], ["scale", 2, "Stretch Up", "%", 5, 10, 1000, 100],
        ["soft", null, "Soft Edge", "m", 0.25, 0, 20, 1],
    ],
    straighten: [["strength", null, "Strength", "%", 10, 0, 100, 100], ["reach", null, "Reach", "m", 0.05, 0.05, 20, 1],
        ["soft", null, "Soft Edge", "m", 0.1, 0, 20, 1], ["lift", 0, "Start Height", "m", 0.05, -20, 20, 1], ["lift", 1, "End Height", "m", 0.05, -20, 20, 1]],
};
// The steps an edit's settings take: Straighten's own, else its op's
const stepsOf = edit => edit.type === "straighten" ? "straighten" : edit.op;
const BRUSH_SIZE = 30;  // the Brush's size at first, in pixels across
const THUMBNAIL_WIDTH = 320;  // the picture of the model on its row in SplatMe → Tasks, in pixels across
const THUMBNAIL_AFTER = 2000;  // ms after the model shows before its picture is taken (the splats settle)
const VOLUME_POLL = 2000;  // ms between looks at a Volume WebODM's worker works out
const VOLUME_WAIT = 10 * 60 * 1000;  // ms before a Volume the worker has not finished is given up

// Edit Splats (templates/editor.html, Edit on a task's row in SplatMe → Tasks): the task's trained model in a 3D view
// (editor/viewer.js, loaded by loadViewer through the page's import map) and this panel beside it, below it on a
// phone. Box, Polygon and Lasso edits keep or remove the splats inside them, the Brush removes those painted over,
// Remove Floaters the splats far from the rest or oversized (found by the server); the view hides what they remove as they change.
// Colour Adjust changes the whole model's colours, shown as its sliders move. They are saved as they are made. Apply makes the task's model again from its trained model with them
// (training.py's Apply Edits), which the 3D view, the download and the share links then show.
class EditorPanel extends React.Component {
    static propTypes = {
        taskId: PropTypes.string.isRequired,
        loadViewer: PropTypes.func.isRequired,
        kind: PropTypes.oneOf(["splats", "model"]).isRequired,  // the trained splats, or the textured 3D model
        switcher: PropTypes.node  // Splats or 3D Model, under the heading
    };

    // The API's path for the task: "edits" and "apply" are the splats', "model-edits" and "model-apply" the model's
    path(name){
        return "task/" + this.props.taskId + "/" + (this.isModel() ? "model-" : "") + name;
    }

    isModel(){
        return this.props.kind === "model";
    }

    constructor(props){
        super(props);
        this.floaters = {};  // the server's floaters by strength: a promise of the splats' numbers
        this.state = {
            info: null, error: null, edits: [], selected: -1, mode: "translate", drawing: null, loading: false,
            progress: null, loaded: null, saving: false, saved: true, saveError: null, apply: null, applyError: null, modelError: null,
            starting: false, drafts: {}, lassoing: false, floaters: null, floatersError: null,
            brushing: false, brushSize: BRUSH_SIZE, brushMode: "remove",
            painting: null,  // the surface brush: {mode, radius, step, source, normal}
            // Measure: the measurement being clicked ({kind, points}), those finished this visit (not saved), the
            // Volume's base, and why a point could not be moved onto the point cloud
            measuring: null, measurements: [], volumeBase: "triangulate", measureNote: null,
            history: newHistory()  // the edits before each change, for Undo, and those taken back, for Redo
        };
    }

    componentDidMount(){
        this._mounted = true;
        window.addEventListener("beforeunload", this.handleLeave);
        window.addEventListener("keydown", this.handleKey);
        onUnitSystemChanged(this.handleUnits);
        request("GET", this.path("edits")).then(info => {
            if (!this._mounted) return;
            this.savedEdits = info.edits;
            this.setState({info, edits: info.edits, apply: info.apply});
            if (info.model && info.model.size <= LARGE_MODEL) this.loadModel();
            if (info.apply && info.apply.state === "applying") this.poll();
            if (info.training && !this.isModel()) this.followTraining();
        }).catch(e => {
            if (this._mounted) this.setState({error: e.message});
        });
    }

    componentDidUpdate(_props, prev){
        if (prev.edits !== this.state.edits || prev.loaded !== this.state.loaded) this.showFloaters();
        if (this.viewer && prev.measurements !== this.state.measurements) this.viewer.setMeasurements(this.state.measurements);
    }

    // The edits' floaters hidden in the view, asked of the server once for each strength
    showFloaters(){
        const strength = floatersStrength(this.state.edits);
        if (!strength){
            if (this.viewer) this.viewer.setFloaters(null);
            if (this.state.floaters || this.state.floatersError) this.setState({floaters: null, floatersError: null});
            return;
        }
        if (!this.state.loaded) return;
        if (this.state.floaters && this.state.floaters.strength === strength){
            if (this.state.floatersError) this.setState({floatersError: null});  // another strength's
            return;
        }
        if (!this.floaters[strength]){
            this.floaters[strength] = request("GET", "task/" + this.props.taskId + "/floaters?strength=" + strength);
            this.floaters[strength].catch(() => { delete this.floaters[strength]; });  // asked again on the next change
        }
        this.floaters[strength].then(found => {
            if (!this._mounted || floatersStrength(this.state.edits) !== strength) return;
            const count = this.viewer.setFloaters(found.removed);
            this.setState({floaters: {strength, count}, floatersError: null});
        }).catch(e => {
            if (this._mounted && floatersStrength(this.state.edits) === strength) this.setState({floatersError: e.message});
        });
    }

    componentWillUnmount(){
        this._mounted = false;
        window.removeEventListener("beforeunload", this.handleLeave);
        window.removeEventListener("keydown", this.handleKey);
        offUnitSystemChanged(this.handleUnits);
        clearTimeout(this.saveTimer);
        clearTimeout(this.busyTimer);
        clearTimeout(this.pollTimer);
        clearTimeout(this.trainingTimer);
        clearTimeout(this.thumbnailTimer);
        clearTimeout(this.copiedTimer);
        if (this.viewer) this.viewer.dispose();
    }

    // The browser asks before leaving while edits are not saved yet
    handleLeave = e => {
        if (!this.state.saved){
            e.preventDefault();
            e.returnValue = "";
        }
    };

    // WebODM's units changed (on its map): the measurements are shown in the new ones
    handleUnits = () => this.forceUpdate();

    // The page's keys, unless typing in a field: Ctrl+Z Undo, Ctrl+Shift+Z or Ctrl+Y Redo, Delete the selected edit,
    // B L P X the Brush, Lasso, Polygon and Box, M Measure (the view has a tool's own keys: Esc, Enter, Backspace, [ and ])
    handleKey = e => {
        const target = e.target;
        if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
        const { info, loaded } = this.state;
        const key = e.key.toLowerCase();
        // Measure works whenever the model shows, even while it cannot be edited (as its buttons)
        if (key === "m" && !e.ctrlKey && !e.metaKey && !e.altKey && loaded && this.viewer){
            e.preventDefault();
            this.measure(this.lastMeasure || "distance");
            return;
        }
        if (!info || !info.can_edit || info.editable || !loaded) return;
        if ((e.ctrlKey || e.metaKey) && !e.altKey){
            if (key === "z" && !e.shiftKey) this.undo();
            else if ((key === "z" && e.shiftKey) || key === "y") this.redo();
            else return;
            e.preventDefault();
            return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const action = {delete: () => this.removeSelected(), b: this.brush, l: this.lasso, p: this.drawPolygon, x: this.addBox}[key];
        if (!action) return;
        e.preventDefault();
        action();
    };

    loadModel = () => {
        const { info } = this.state;
        this.setState({loading: true, error: null});
        this.props.loadViewer().then(m => {
            if (!this._mounted) return null;
            this.viewer = m.createViewer(this.view, {
                onBoxChange: this.handleBoxChange,
                onPolygon: this.handlePolygon,
                onCorners: count => this.setState({drawing: count}),
                onLasso: this.handleLasso,
                onLassoEnd: () => this.setState({lassoing: false}),
                onLine: this.handleLine,
                onLineEnd: () => this.setState({lining: false}),
                onLinePoints: linePoints => this.setState({linePoints}),
                onLineChange: this.handleLineChange,
                onBrushStroke: this.handleBrushStroke,
                onBrushSize: brushSize => this.setState({brushSize}),
                onBrushEnd: () => this.setState({brushing: false}),
                onPaintStroke: this.handlePaintStroke,
                onPaintSource: (source, normal) => {
                    this.freshPaint = true;
                    this.setState({painting: this.state.painting && {...this.state.painting, source, normal}});
                },
                onPaintRadius: radius => this.setState({painting: this.state.painting && {...this.state.painting, radius}}),
                onPaintEnd: () => this.setState({painting: null}),
                onPatchPhase: phase => this.setPatching({phase, ...(phase === "draw" ? {count: null, corners: 0} : {})}),
                onPatchDepth: depth => this.setPatching({depth}),
                onPatchSource: ({count, tooMany, error}) => this.setPatching({count, tooMany, patchError: error || null}),
                onPatchCorners: corners => this.setPatching({corners}),
                onPatchTurn: (turn, raise) => this.setPatching({turn, raise}),
                onPatchCopies: this.handlePatchCopies,
                onPatchEnd: () => this._mounted && this.setState({patching: null}),
                onClones: clones => this._mounted && this.setState({clones}),
                onSplatCopies: this.handleSplatCopies,
                onCopyTurn: (turn, raise) => this.setCopying({turn, raise}),
                onCopyingEnd: () => this._mounted && this.setState({copying: null}),
                snap: this.snapPick,
                // From the state as React will have it: startMeasure tells the first while measure's own change waits
                onMeasurePoints: points => this._mounted && this.setState(state => ({measuring: state.measuring && {...state.measuring, points}})),
                onMeasure: this.handleMeasure,
                onMeasureEnd: () => this._mounted && this.setState({measuring: null}),
                onModelMasked: (removed, floating) => this.setState({modelResult: {removed, floating}}),
                onModelError: modelError => this.setState({modelError}),
                onModelBusy: modelBusy => {
                    clearTimeout(this.busyTimer);
                    this.setState(modelBusy ? {modelBusy, modelError: null} : {modelBusy, busyShown: false});
                    if (modelBusy) this.busyTimer = setTimeout(() => this._mounted && this.setState({busyShown: true}), BUSY_SHOWN_AFTER);
                }
            });
            this.viewer.setMode(this.state.mode);
            const progress = e => {
                if (this._mounted && e && e.total) this.setState({progress: Math.round(e.loaded / e.total * 100)});
            };
            return this.isModel() ? this.viewer.loadModel(info.model.url, progress) : this.viewer.load(info.model.url, progress, info.boundary);
        }).then(loaded => {
            if (!this._mounted || !loaded) return;
            this.setState({loading: false, loaded});
            this.viewer.setEdits(this.state.edits, this.state.selected);
            this.viewer.setMeasurements(this.state.measurements);
            if (this.state.info.applied !== false && !this.isModel()) this.queueThumbnail();
        }).catch(e => {
            if (this._mounted) this.setState({loading: false, error: _("The model did not load:") + " " + ((e && e.message) || e)});
        });
    };

    // After a failed load: the view made anew
    reload = () => {
        if (this.viewer){
            this.viewer.dispose();
            this.viewer = null;
        }
        this.loadModel();
    };

    // A change of the edits from the panel: remembered for Undo (unless it goes on the last change: merge), shown,
    // saved shortly
    change(edits, selected, merge){
        // The model's shapes delete what they cover (meshes.py's op)
        if (this.isModel()){
            edits = edits.map(e => {
                if (!SHAPES.includes(e.type)) return e;
                const op = e.op || "delete";
                return {...OP_DEFAULTS[op], ...e, op};
            });
        }
        const history = merge ? this.state.history : recordChange(this.state.history, this.state.edits);
        this.setState({edits, selected, drafts: {}, history});
        if (this.viewer) this.viewer.setEdits(edits, selected);
        this.queueSave();
    }

    // A box dragged in the view: the view has it already
    handleBoxChange = (index, box) => {
        const now = Date.now();
        // One Undo step for each drag: a change more than a second after the last starts another
        const fresh = this.dragIndex !== index || now - this.dragTime > 1000;
        this.dragIndex = index;
        this.dragTime = now;
        const edits = this.state.edits.slice();
        edits[index] = box;
        this.setState({edits, drafts: {}, history: fresh ? recordChange(this.state.history, this.state.edits) : this.state.history});
        this.queueSave();
    };

    handlePolygon = ring => {
        const clean = cleanRing(ring);
        this.setState({drawing: null});
        if (clean.length < 3) return;
        // A polygon keeps its inside for splats; on the model it removes it (keeping would take nearly all), or the
        // object it outlines
        const op = this.state.outlining ? {op: "object"} : {};
        this.change([...this.state.edits, {type: "polygon", keep: !this.isModel(), ring: clean, ...op}], -1);
    };

    handleLasso = ({ring, view, camera}) => {
        this.setState({lassoing: false});
        const op = this.state.outlining ? {op: "object"} : {};
        this.change([...this.state.edits, {type: "lasso", keep: false, ring, view, camera, ...op}], -1);
    };

    // The tool in use: "lasso", "brush", "polygon", "line", "measure" or null
    activeTool(){
        const { lassoing, brushing, drawing, lining, painting, measuring, patching, copying } = this.state;
        return lassoing ? "lasso" : brushing || painting ? "brush" : drawing !== null ? "polygon" : lining ? "line" : measuring ? "measure" :
            patching || copying ? "patch" : null;
    }

    // A Measure button: ends the tool in use; starts measuring kind unless it was the measurement being clicked
    measure(kind){
        const was = this.state.measuring && this.state.measuring.kind;
        this.endTool();
        if (was === kind || !this.viewer || !this.state.loaded) return;
        this.lastMeasure = kind;
        // Enter finishes: the button pressed keeps no focus for Enter to press it again
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        this.setState({measuring: {kind, points: []}, selected: -1, measureNote: null});
        this.viewer.setEdits(this.state.edits, -1);
        this.viewer.startMeasure(kind, leastPoints(kind));
    }

    // A pick in the view moved onto the task's point cloud by the server: a promise of {point, snapped}
    snapPick = pick => {
        const v = vector => vector.toArray().map(n => n.toFixed(4)).join(",");
        const query = "origin=" + v(pick.origin) + "&direction=" + v(pick.direction) + "&hit=" + v(pick.hit) + "&radius=" + pick.radius.toFixed(4);
        return request("GET", "task/" + this.props.taskId + "/snap?" + query).then(found => {
            if (found.reason && this._mounted) this.setState({measureNote: found.reason});
            return found;
        }, e => {
            if (this._mounted) this.setState({measureNote: _("A point could not be moved onto the point cloud:") + " " + e.message});
            throw e;
        });
    };

    handleMeasure = (kind, points) => {
        if (!this._mounted) return;
        this.measureSeq = (this.measureSeq || 0) + 1;
        const measurement = {id: this.measureSeq, kind, points, base: kind === "volume" ? this.state.volumeBase : null};
        this.setState({measuring: null, measurements: [...this.state.measurements, measurement]});
        if (kind === "volume") this.calculateVolume(measurement);
    };

    // WebODM's own volume (its map's) of a Volume's polygon on the task's DSM, worked out by its worker
    calculateVolume(measurement){
        const update = changes => {
            if (this._mounted) this.setState({measurements: this.state.measurements.map(m => (m.id === measurement.id ? {...m, ...changes} : m))});
        };
        const gone = () => !this._mounted || !this.state.measurements.some(m => m.id === measurement.id);
        const worker = path => fetch("/api/workers/" + path, {credentials: "same-origin"}).then(res => {
            if (!res.ok) throw new Error("WebODM answered " + res.status + ".");
            return res.json();
        });
        const started = Date.now();
        // WebODM's worker endpoints, as its Workers helper asks them, but with a deadline, and no longer once the
        // measurement is deleted or the page left; a few failed looks in a row (WebODM restarting) are borne
        const wait = (id, failures = 0) => new Promise(resolve => setTimeout(resolve, VOLUME_POLL)).then(() => {
            if (gone()) return null;
            if (Date.now() - started > VOLUME_WAIT) throw new Error("WebODM's worker did not finish it in " + VOLUME_WAIT / 60000 + " minutes.");
            return worker("check/" + id).then(result => {
                if (result.error) throw new Error(result.error);
                return result.ready ? worker("get/" + id) : wait(id);
            }, e => {
                if (failures >= 10) throw e;
                return wait(id, failures + 1);
            });
        });
        request("POST", "task/" + this.props.taskId + "/volume", {ring: measurement.points.map(p => [p.point[0], p.point[1]]), base: measurement.base})
            .then(({ celery_task_id }) => wait(celery_task_id))
            .then(result => {
                if (!result) return;
                if (result.error || result.output === undefined) throw new Error(result.error || "WebODM's worker gave no volume.");
                update({volume: Number(result.output), volumeError: null});
            })
            .catch(e => update({volumeError: _("The volume could not be calculated:") + " " + _(volumeErrorText(e.message))}));
    }

    removeMeasurement(id){
        this.setState({measurements: this.state.measurements.filter(m => m.id !== id)});
    }

    copyMeasurement(measurement){
        const text = copyText(measurement, this.measureLabel(measurement), unitSystem());
        const fallback = () => {
            // Without a secure page (WebODM over plain HTTP) the clipboard API is missing: a selected field copied
            const field = document.createElement("textarea");
            field.value = text;
            field.style.cssText = "position: fixed; opacity: 0;";
            document.body.appendChild(field);
            field.select();
            try { document.execCommand("copy"); } finally { document.body.removeChild(field); }
        };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).catch(fallback);
        else fallback();
        this.setState({copied: measurement.id});
        clearTimeout(this.copiedTimer);
        this.copiedTimer = setTimeout(() => this._mounted && this.setState({copied: null}), 1500);
    }

    measureLabel(measurement){
        const label = _(MEASURES.find(([k]) => k === measurement.kind)[1]);
        const base = measurement.base ? " (" + _(VOLUME_BASES.find(([b]) => b === measurement.base)[1]) + ")" : "";
        const same = this.state.measurements.filter(m => m.kind === measurement.kind);
        return label + " " + (same.indexOf(measurement) + 1) + base;
    }

    // Straighten's traced line, clicks on the model (handleLine): for Straighten edit index, or a new one (-1)
    drawLine(index){
        this.endTool();
        if (!this.viewer) return;
        this.lineIndex = index;
        this.setState({lining: true, linePoints: 0});
        this.viewer.startLine(index);
    }

    handleLine = points => {
        const edits = this.state.edits.slice();
        let index = this.lineIndex;
        this.setState({lining: false});
        if (index < 0){  // the Repair button's: the edit made now
            if (edits.length >= MAX_EDITS) return;
            index = edits.length;
            edits.push({type: "straighten", points, ...OP_DEFAULTS.straighten});
        } else if (edits[index]) edits[index] = {...edits[index], points};
        else return;
        this.change(edits, index);
    };

    // A point of the picked edit's traced line dragged on the model
    handleLineChange = (index, points) => {
        const edits = this.state.edits.slice();
        if (!edits[index]) return;
        edits[index] = {...edits[index], points};
        this.change(edits, this.state.selected);
    };

    // The tool in use stopped as Esc stops it (a polygon's corners and a lasso being drawn are dropped)
    // A line traced again for an edit in the list (Draw the Line Again) is given up when the list changes under it:
    // it would go to whichever edit then sits at its place
    endLineFor(){
        if (this.state.lining && this.lineIndex >= 0) this.endTool();
    }

    endTool(){
        if (!this.viewer) return;
        this.viewer.cancelLasso();
        this.viewer.endBrush();
        this.viewer.cancelPolygon();
        this.viewer.cancelLine();
        this.viewer.endPaint();
        this.viewer.cancelMeasure();
        this.viewer.endPatch(false);
        if (this.viewer.endCopying) this.viewer.endCopying(false);
        this.setState({lassoing: false, brushing: false, drawing: null, lining: false, painting: null, measuring: null, patching: null, copying: null});
    }

    // A tool's button: ends the tool in use; starts it unless it was the one in use
    canStart(tool){
        const was = this.activeTool();
        this.endTool();
        return was !== tool && !!this.viewer && this.state.info.can_edit && this.state.edits.length < MAX_EDITS;
    }

    // object (true): its outline for Remove Object, started from Remove Object's brush panel
    lasso = object => {
        if (!this.canStart("lasso")) return;
        this.setState({selected: -1, lassoing: true, outlining: object === true});
        this.viewer.startLasso();
    };

    // Painting: the session's strokes go into one edit (Undo takes back the last), until Done
    brush = () => {
        if (this.isModel()){
            if (this.state.painting) this.endTool();
            else this.startPainting(this.lastPaintMode || "fill");
            return;
        }
        if (!this.canStart("brush")) return;
        this.freshBrush = true;
        this.setState({selected: -1, brushing: true});
        this.viewer.startBrush(this.state.brushSize, this.state.brushMode === "restore");
    };

    // What the Brush does (BRUSH_MODES), from its panel: the next stroke starts an edit of its own
    setBrushMode(brushMode){
        if (brushMode === this.state.brushMode) return;
        this.freshBrush = true;
        this.setState({brushMode});
        if (this.viewer) this.viewer.setBrushRestore(brushMode === "restore");
    }

    handleBrushStroke = ({stroke, view, aspect, camera}) => {
        const { edits } = this.state;
        const mode = this.state.brushMode;
        const next = addStroke(edits, stroke, view, aspect, camera, this.freshBrush, mode === "restore");
        if (next.length > edits.length && edits.length >= MAX_EDITS){
            this.viewer.endBrush();
            return;
        }
        this.freshBrush = false;
        this.change(next, -1);
    };

    // The surface brush (the 3D model's Brush and the Repair row's Fill, Clone Texture, Smooth and Flatten): each
    // stroke one Undo, the strokes of a mode in one edit until the mode changes
    startPainting(mode){
        this.endTool();
        const { loaded, info, edits } = this.state;
        if (!this.viewer || !loaded || !info.can_edit || edits.length >= MAX_EDITS) return;
        const last = this.lastPaint || {radius: PAINT_RADIUS, step: RAISE_STEP};
        const painting = {mode, radius: last.radius, step: last.step, source: null, normal: null};
        this.freshPaint = true;
        this.lastPaintMode = mode;
        this.setState({selected: -1, painting});
        this.viewer.startPaint(paintOp(mode), painting.radius, null);
    }

    setPainting(changes){
        const painting = {...this.state.painting, ...changes};
        if (changes.mode && changes.mode !== this.state.painting.mode){
            this.freshPaint = true;
            this.lastPaintMode = changes.mode;
            painting.source = null;
        }
        if (changes.step !== undefined) this.freshPaint = true;  // a new amount: a new edit
        painting.radius = Math.min(PAINT_RADII[1], Math.max(PAINT_RADII[0], Math.round(painting.radius * 1000) / 1000));
        this.lastPaint = {radius: painting.radius, step: painting.step};
        this.setState({painting});
        if (this.viewer) this.viewer.setPaint(paintOp(painting.mode), painting.radius, painting.source);
    }

    // continued: the same drag's as the stroke before (the view ends a stroke where the surface jumps), one Undo with it
    handlePaintStroke = (stroke, normal, continued = false) => {
        const { painting } = this.state;
        if (!painting) return;
        const edits = this.state.edits.slice();
        const op = paintOp(painting.mode), amount = painting.mode === "lower" ? -painting.step : painting.step;
        const last = edits[edits.length - 1];
        const points = last && last.type === "paint" ? last.strokes.reduce((sum, s) => sum + s.points.length, 0) : 0;
        const same = !this.freshPaint && last && last.type === "paint" && last.op === op && last.strokes.length < 500 &&
            points + stroke.points.length <= 20000 && (op !== "raise" || last.amount === amount) &&
            (op !== "clone" || (last.source && painting.source && last.source.join() === painting.source.join()));
        this.lastPaint = {radius: painting.radius, step: painting.step};
        if (same) edits[edits.length - 1] = {...last, strokes: [...last.strokes, stroke]};
        else {
            if (edits.length >= MAX_EDITS) return;
            const edit = {type: "paint", op, strokes: [stroke]};
            if (op === "raise") edit.amount = amount;
            if (op === "clone"){
                if (!painting.source) return;
                Object.assign(edit, {source: painting.source, target: stroke.points[0], normal, feather: 0.02});
            }
            edits.push(edit);
        }
        this.freshPaint = false;
        this.change(edits, -1, continued && same);
    };

    setBrushSize(brushSize){
        this.setState({brushSize});
        if (this.viewer) this.viewer.setBrushSize(brushSize);
    }

    addFloaters = () => {
        this.endTool();
        const { edits } = this.state;
        if (this.hasFloaters() || edits.length >= MAX_EDITS) return;
        this.change([...edits, this.isModel() ? {type: "floating", size: 1000} : {type: "floaters", strength: "medium"}], -1);
    };

    addHoles = () => {
        this.endTool();
        const { edits } = this.state;
        if (this.hasHoles() || edits.length >= MAX_EDITS) return;
        this.change([...edits, {type: "holes", size: HOLE_SIZES[0][0]}], -1);
    };

    hasHoles(){
        return this.state.edits.some(e => e.type === "holes");
    }

    // Whether the list has its Remove Floaters (splats) or Remove Floating Pieces (the model) already
    hasFloaters(){
        return this.isModel() ? this.state.edits.some(e => e.type === "floating") : !!floatersStrength(this.state.edits);
    }

    setFloatingSize(index, size){
        const edits = this.state.edits.slice();
        edits[index] = {...edits[index], size};
        this.change(edits, this.state.selected);
    }

    addColour = () => {
        this.endTool();
        const { edits } = this.state;
        if (colourEdit(edits) || edits.length >= MAX_EDITS) return;
        this.change([...edits, newColour()], edits.length);
    };

    // A Colour Adjust slider moved: one Undo step for each slider's drag, as for a box's
    setColour(index, name, value){
        const now = Date.now();
        const drag = index + name;
        const fresh = this.colourDrag !== drag || now - this.colourTime > 1000;
        this.colourDrag = drag;
        this.colourTime = now;
        const edits = this.state.edits.slice();
        edits[index] = {...edits[index], [name]: value};
        this.setState({edits, history: fresh ? recordChange(this.state.history, this.state.edits) : this.state.history});
        if (this.viewer) this.viewer.setColour(edits[index]);
        this.queueSave();
    }

    setStrength(index, strength){
        const edits = this.state.edits.slice();
        edits[index] = {...edits[index], strength};
        this.change(edits, this.state.selected);
    }

    queueSave(){
        clearTimeout(this.saveTimer);
        this.setState({saved: false});
        this.saveTimer = setTimeout(this.save, SAVE_AFTER);
    }

    // One save at a time, so they reach the server in order: one asked for while another runs follows it. Answers
    // once the edits as they are now are saved.
    save = () => {
        clearTimeout(this.saveTimer);
        if (this.saving) return this.saving.catch(() => null).then(() => this.save());
        const edits = this.state.edits;
        if (edits === this.savedEdits && !this.state.saveError){
            this.setState({saved: true});
            return Promise.resolve();
        }
        this.setState({saving: true});
        this.saving = request("PUT", this.path("edits"), {edits}).then(info => {
            this.saving = null;
            this.savedEdits = edits;
            if (!this._mounted) return;
            // Saved unless they changed while the request ran
            this.setState({saving: false, saveError: null, saved: this.state.edits === edits,
                           info: {...this.state.info, applied: info.applied}});
        }, e => {
            this.saving = null;
            if (this._mounted) this.setState({saving: false, saveError: e.message});
            throw e;
        });
        return this.saving;
    };

    addBox = () => {
        this.endTool();
        const { edits, loaded, info } = this.state;
        if (!loaded || !info.can_edit || edits.length >= MAX_EDITS) return;
        this.change([...edits, newBox(loaded.frame, this.viewer.viewCentre())], edits.length);
    };

    // Clone Patch on the splats: a source box on what is in the middle of the view, picked to show its handles; Place
    // Copies then places them
    addSplatClone = () => {
        this.endTool();
        const { edits, loaded, info } = this.state;
        if (!loaded || !info.can_edit || edits.length >= MAX_EDITS) return;
        this.change([...edits, newCloneSource(loaded.frame, this.viewer.viewCentre())], edits.length);
    };
    startCopying(index){
        this.endTool();
        const { edits, info } = this.state;
        if (!this.viewer || !info.can_edit || !edits[index] || edits[index].type !== "clonepatch") return;
        const mode = this.lastCopyMode || "add";
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        // The copies anchor at the median height of what the box holds now (part of the last Undo step)
        let list = edits;
        const anchor = this.viewer.sourceHeight(index);
        if (anchor !== null && anchor !== edits[index].source.anchor){
            list = edits.slice();
            list[index] = {...edits[index], source: {...edits[index].source, anchor}};
            this.change(list, -1, true);
        }
        this.setState({selected: -1, copying: {index, mode, turn: 0, raise: 0, full: false}});
        this.viewer.setEdits(list, -1);
        this.viewer.startCopying({index, mode});
    }
    setCopying(changes){
        this.setState(state => state.copying ? {copying: {...state.copying, ...changes}} : null);
    }
    setCopyMode(mode){
        this.lastCopyMode = mode;
        this.setCopying({mode});
        this.viewer.setCopyMode(mode);
    }
    // A copy placed: each one Undo
    handleSplatCopies = (index, copies, full) => {
        if (full){
            this.setCopying({full});
            return;
        }
        const edits = this.state.edits.slice();
        if (!edits[index] || edits[index].type !== "clonepatch") return;
        edits[index] = {...edits[index], copies};
        this.change(edits, -1);
    };
    // What a Clone Patch takes and adds, as the view last said, and whether it is within the limits
    cloneState(index){
        const found = (this.state.clones || []).find(c => c.index === index);
        if (!found) return null;
        const added = (this.state.clones || []).reduce((sum, c) => sum + c.splats * c.copies, 0);
        // The box's splats in all, as the server counts them (edits.copies), not only those the edits above keep
        const held = found.inBox !== undefined ? found.inBox : found.splats;
        return {...found, tooBig: held > MAX_SOURCE_SPLATS, tooMany: added > MAX_COPIED_SPLATS};
    }

    // A Repair button: the surface brush in its mode, Straighten's line to click, or a box doing its op in the middle
    // of the view
    addRepair(op){
        if (PAINT_REPAIRS.includes(op)){
            this.startPainting(op);
            return;
        }
        if (op === "clonepatch"){
            if (this.state.patching) this.endTool();
            else this.startPatching(-1);
            return;
        }
        this.endTool();
        const { edits, loaded, info } = this.state;
        if (!loaded || !info.can_edit || edits.length >= MAX_EDITS) return;
        if (op === "straighten"){
            this.drawLine(-1);
            return;
        }
        this.change([...edits, {...newBox(loaded.frame, this.viewer.viewCentre()), op}], edits.length);
    }

    // Clone Patch: its source drawn, its depth set, then copies placed, each one Undo; index: an edit to place more
    // copies of (-1: a new one, made with its first copy)
    startPatching(index){
        this.endTool();
        const { edits, loaded, info } = this.state;
        if (!this.viewer || !loaded || !info.can_edit) return;
        const edit = index >= 0 ? edits[index] : null;
        if (!edit && edits.length >= MAX_EDITS) return;
        const last = this.lastPatch || {shape: "rectangle", depth: 0.3, mode: "fill"};
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        this.setState({selected: -1, patching: {phase: edit ? "place" : "draw", shape: edit ? edit.source.shape : last.shape,
            depth: edit ? edit.source.depth : last.depth, mode: last.mode, turn: 0, raise: 0, count: null, tooMany: 0, corners: 0, index,
            copies: edit ? edit.copies.length : 0, full: false}});
        this.viewer.setEdits(edits, -1);
        this.viewer.startPatch({shape: last.shape, depth: last.depth, mode: last.mode, edit, index});
    }
    setPatching(changes){
        if (!this.state.patching) return;
        // From the state as React has it after any change still pending (two calls in one event must both count)
        this.setState(state => {
            if (!state.patching) return null;
            const patching = {...state.patching, ...changes};
            this.lastPatch = {shape: patching.shape, depth: patching.depth, mode: patching.mode};
            return {patching};
        });
    }
    handlePatchCopies = (source, copies, full) => {
        const patching = this.state.patching;
        if (!patching) return;
        if (full){
            this.setPatching({full: true});
            return;
        }
        const edit = {type: "clonepatch", source, copies};
        const { edits } = this.state;
        if (patching.index < 0 || patching.index >= edits.length){
            if (edits.length >= MAX_EDITS) return;
            this.setPatching({index: edits.length, copies: copies.length});
            this.change([...edits, edit], -1);
        } else {
            const next = edits.slice();
            next[patching.index] = edit;
            this.setPatching({copies: copies.length});
            this.change(next, -1);
        }
    };

    drawPolygon = object => {
        if (!this.canStart("polygon")) return;
        this.setState({selected: -1, drawing: 0, outlining: object === true});
        this.viewer.startPolygon();
    };

    // An edit picked in the list (picked again: none); only: picked even when it already is
    select(index, only = false){
        const selected = !only && this.state.selected === index ? -1 : index;
        this.setState({selected, drafts: {}});
        if (this.viewer) this.viewer.setEdits(this.state.edits, selected);
    }

    // What a shape does: keep or remove its inside, or (the model's) Remove Object or Move Inside
    setAction(index, action){
        const edits = this.state.edits.slice();
        edits[index] = {...edits[index], keep: action === "keep"};
        if (this.isModel()){
            const op = OPS_SHOWN.includes(action) ? action : "delete";
            const kept = Object.fromEntries(Object.entries(edits[index]).filter(([name]) => !OP_PARAMS.includes(name)));
            edits[index] = {...kept, ...OP_DEFAULTS[op], op};
        }
        this.change(edits, this.state.selected);
    }

    remove(index){
        this.endLineFor();
        if (this.state.patching || this.state.copying) this.endTool();  // they place an edit's copies by its place in the list
        const edits = this.state.edits.filter((_e, i) => i !== index);
        const { selected } = this.state;
        this.change(edits, selected === index ? -1 : selected > index ? selected - 1 : selected);
    }

    removeSelected(){
        if (this.state.selected >= 0 && this.state.selected < this.state.edits.length) this.remove(this.state.selected);
    }

    undo = () => this.step(undoChange(this.state.history, this.state.edits));
    redo = () => this.step(redoChange(this.state.history, this.state.edits));

    // Undo or Redo's edits shown and saved (a brush still painting starts a new edit with its next stroke)
    step(taken){
        if (!taken) return;
        this.endLineFor();
        if (this.state.patching || this.state.copying) this.endTool();  // its copies were those before the step, by its place in the list
        const { edits, history } = taken;
        const selected = this.state.selected < edits.length ? this.state.selected : -1;
        this.freshBrush = true;
        this.setState({edits, selected, drafts: {}, history});
        if (this.viewer) this.viewer.setEdits(edits, selected);
        this.queueSave();
    }

    clear = () => {
        if (!window.confirm(_("Remove all the edits? Update the Model afterwards for the task's model to be whole again."))) return;
        this.endTool();
        this.change([], -1);
    };

    setMode(mode){
        this.setState({mode});
        if (this.viewer) this.viewer.setMode(mode);
    }

    // A box's field typed in: the box changes once the text is a number (a size more than 0)
    setField(field, axis, text){
        const key = field + axis;
        const drafts = {...this.state.drafts, [key]: text};
        const value = parseFloat(text);
        const valid = text.trim() !== "" && isFinite(value) && (field !== "size" || value > 0);
        if (!valid){
            this.setState({drafts});
            return;
        }
        const index = this.state.selected;
        const edit = this.state.edits[index];
        // A Clone Patch's fields are its source box's
        const box = edit.type === "clonepatch" ? {...edit.source} : {...edit};
        if (field === "turn") box.turn = ((value % 360) + 360) % 360;
        else {
            box[field] = box[field].slice();
            box[field][axis] = value;
        }
        const edits = this.state.edits.slice();
        edits[index] = edit.type === "clonepatch" ? {...edit, source: box} : box;
        // A field's typing is one Undo step, as a box's drag is
        const now = Date.now();
        const merge = this.fieldKey === index + key && now - this.fieldTime < 1000;
        this.fieldKey = index + key;
        this.fieldTime = now;
        this.change(edits, index, merge);
        this.setState({drafts});
    }

    apply = () => {
        this.setState({starting: true, applyError: null});
        this.save().then(() => request("POST", this.path("apply"))).then(status => {
            if (!this._mounted) return;
            this.setState({starting: false, apply: status.apply});
            if (status.apply && status.apply.state === "applying") this.poll();
            else this.refresh();
        }).catch(e => {
            if (this._mounted) this.setState({starting: false, applyError: e.message});
        });
    };

    cancelApply = () => {
        this.setState({canceling: true, applyError: null});
        request("POST", this.path("apply"), {cancel: true}).then(status => {
            if (this._mounted) this.setState({canceling: false, apply: status.apply});
        }).catch(e => {
            if (this._mounted) this.setState({canceling: false, applyError: e.message});
        });
    };

    poll(){
        clearTimeout(this.pollTimer);
        this.pollTimer = setTimeout(() => {
            // The splats' Apply is in the task's status; the model's update in its edits
            request("GET", this.isModel() ? this.path("edits") : "task/" + this.props.taskId + "/status").then(status => {
                if (!this._mounted) return;
                this.setState({apply: status.apply});
                if (status.apply && status.apply.state === "applying") this.poll();
                else this.refresh();
            }).catch(e => {
                if (!this._mounted) return;
                // The session ended, the task is gone; else WebODM is restarting (its proxy may answer for it): look again
                if (e.status && GATEWAY_STATUSES.indexOf(e.status) < 0) this.setState({applyError: e.message});
                else this.poll();
            });
        }, POLL);
    }

    // What the server says of the edits now: whether the model was made with them, whether a training runs
    refresh(){
        return request("GET", this.path("edits")).then(info => {
            if (!this._mounted) return info;
            this.setState({info: {...this.state.info, applied: info.applied, training: info.training}});
            if (info.applied && this.state.apply && this.state.apply.state === "completed" && !this.isModel()) this.queueThumbnail();
            return info;
        }).catch(() => null);
    }

    // A picture of the view sent as the task's thumbnail, for its row in SplatMe → Tasks: when the model shows
    // what the task's model has (after loading, and after an update). Nothing is said when it fails: it is a nicety.
    queueThumbnail(){
        clearTimeout(this.thumbnailTimer);
        if (!this.state.info.can_edit) return;
        this.thumbnailTimer = setTimeout(() => {
            if (!this._mounted || !this.viewer) return;
            this.viewer.capture(THUMBNAIL_WIDTH)
                .then(picture => picture ? request("PUT", "task/" + this.props.taskId + "/thumbnail", picture) : null)
                .catch(() => null);
        }, THUMBNAIL_AFTER);
    }

    // A training running when the page opened keeps Apply disabled until it ends
    followTraining(){
        clearTimeout(this.trainingTimer);
        this.trainingTimer = setTimeout(() => {
            this.refresh().then(info => {
                if (this._mounted && (!info || info.training)) this.followTraining();
            });
        }, TRAINING_POLL);
    }

    renderBoxFields(box){
        const { drafts, mode } = this.state;
        const field = (name, axis, value, step) => {
            const key = name + axis;
            return (
                <input type="number" step={step} className="form-control input-sm" aria-label={_(FIELD_NAMES[name]) + (axis !== "" ? " " + AXES[axis] : "")}
                       value={key in drafts ? drafts[key] : value} onChange={e => this.setField(name, axis, e.target.value)} />
            );
        };
        return (
            <div className="splatme-editor-box">
                <div className="btn-group btn-group-sm splatme-editor-modes" role="group" aria-label={_("What the handles do")}>
                    {[["translate", _("Move"), "fa-arrows-alt"], ["scale", _("Size"), "fa-expand"], ["rotate", _("Turn"), "fa-sync-alt"]].map(([m, label, icon]) => (
                        <button key={m} type="button" className={"btn btn-default" + (mode === m ? " active" : "")} onClick={() => this.setMode(m)}>
                            <i className={"fa fa-fw " + icon}></i> {label}
                        </button>
                    ))}
                </div>
                <table className="splatme-editor-fields">
                    <tbody>
                        <tr><th></th>{AXES.map(a => <th key={a}>{a}</th>)}</tr>
                        <tr><th>{_("Centre")}</th>{box.center.map((v, i) => <td key={i}>{field("center", i, v, 0.1)}</td>)}</tr>
                        <tr><th>{_("Size")}</th>{box.size.map((v, i) => <td key={i}>{field("size", i, v, 0.1)}</td>)}</tr>
                        <tr><th>{_("Turn")}</th><td>{field("turn", "", box.turn, 1)}</td><td colSpan="2">{_("degrees")}</td></tr>
                    </tbody>
                </table>
            </div>
        );
    }

    // Whether no copy of a splats Clone Patch may be placed: its box takes nothing or too much, or it has all it may
    cannotCopy(index, edit){
        const state = this.cloneState(index);
        return !state || !state.splats || state.tooBig || edit.copies.length >= MAX_SPLAT_COPIES;
    }

    // What of a Clone Patch Update the Model would refuse, or null
    cloneProblem(state){
        if (!state) return null;
        return state.tooBig ? _("The box holds more than") + " " + MAX_SOURCE_SPLATS.toLocaleString("en-US") + " " + _("splats: make it smaller.") :
            state.tooMany ? _("The copies add more than") + " " + MAX_COPIED_SPLATS.toLocaleString("en-US") + " " + _("splats: Update the Model would refuse them.") : null;
    }

    // A Clone Patch on the splats picked in the list: its source box's handles and fields, what it takes, Place Copies
    renderCloneFields(index, edit){
        const state = this.cloneState(index);
        const splats = state ? state.splats : null;
        return (
            <div className="splatme-editor-clone">
                <p>{_("Put the box round the good patch and what stands on it. A copy goes where you click, at the height of most of the splats it copies.")}</p>
                {this.renderBoxFields(edit.source)}
                <p className="splatme-editor-patch-state">
                    {splats === null ? "" : splats === 0 ? _("The box holds no splats: move it over the good patch.") :
                        state.tooBig ? _("The box holds more than") + " " + MAX_SOURCE_SPLATS.toLocaleString("en-US") + " " + _("splats: make it smaller.") :
                        _("It copies") + " " + splats.toLocaleString("en-US") + " " + (splats === 1 ? _("splat") : _("splats")) + "."}
                    {state && state.tooMany ? " " + _("The copies add more than") + " " + MAX_COPIED_SPLATS.toLocaleString("en-US") + " " + _("splats: Update the Model would refuse them.") : ""}
                </p>
                <button type="button" className="btn btn-sm btn-primary" disabled={this.cannotCopy(index, edit)}
                        onClick={() => this.startCopying(index)}>
                    <i className="fa fa-clone fa-fw"></i> {edit.copies.length ? _("Place More Copies") : _("Place Copies")}
                </button>
            </div>
        );
    }

    // While copies are placed on the splats: Add or Replace, what each does, the turn and height, and Done
    renderCopying(){
        const { mode, turn, raise, full, index } = this.state.copying;
        const edit = this.state.edits[index];
        const copies = edit ? edit.copies.length : 0;
        const problem = this.cloneProblem(this.cloneState(index));
        return (
            <div className="alert alert-info splatme-editor-drawing splatme-editor-patch">
                <div className="btn-group btn-group-sm splatme-editor-brush-mode" role="group" aria-label={_("What a copy does")}>
                    {SPLAT_COPY_MODES.map(([m, label]) =>
                        <button key={m} type="button" className={"btn " + (mode === m ? "btn-primary" : "btn-default")} aria-pressed={mode === m}
                                onClick={() => this.setCopyMode(m)}>{_(label)}</button>)}
                </div>
                <p>{_(SPLAT_COPY_MODES.find(([m]) => m === mode)[2])}</p>
                <p>{_("Move the pointer over the splats: the copy follows it. Click or tap to place it; the wheel or the buttons below turn it, Up and Down or the arrows raise and lower it. Drag turns the view, right-drag moves it, Shift+wheel zooms.")}</p>
                <p className="splatme-editor-patch-state">{_("Turn")}: {turn}°, {_("Height")}: {raise >= 0 ? "+" : ""}{Math.round(raise * 100)} cm. {copies === 1 ? _("1 copy placed.") : copies + " " + _("copies placed.")}</p>
                {this.renderNudges()}
                {problem ? <p className="text-warning">{problem}</p> : ""}
                {full ? <p className="text-warning">{full === "task" ? _("A task holds at most 200 copies in all.") :
                    _("An edit holds at most 50 copies: press Done, then start another.")}</p> : ""}
                <div className="splatme-editor-drawing-actions">
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => this.endTool()}>{_("Done")}</button>
                </div>
            </div>
        );
    }

    // The copy being placed turned and raised by buttons, for a touch screen with no wheel or keys
    renderNudges(){
        const nudge = (notches, steps) => this.viewer && this.viewer.nudgeCopy(notches, steps);
        return (
            <div className="btn-group btn-group-sm splatme-editor-nudges" role="group" aria-label={_("Turn or raise the copy")}>
                <button type="button" className="btn btn-default" title={_("Turn Left")} aria-label={_("Turn Left")} onClick={() => nudge(1, 0)}><i className="fa fa-undo"></i></button>
                <button type="button" className="btn btn-default" title={_("Turn Right")} aria-label={_("Turn Right")} onClick={() => nudge(-1, 0)}><i className="fa fa-redo"></i></button>
                <button type="button" className="btn btn-default" title={_("Raise")} aria-label={_("Raise")} onClick={() => nudge(0, 1)}><i className="fa fa-arrow-up"></i></button>
                <button type="button" className="btn btn-default" title={_("Lower")} aria-label={_("Lower")} onClick={() => nudge(0, -1)}><i className="fa fa-arrow-down"></i></button>
            </div>
        );
    }

    // Move's or Smooth's settings, each with - and + to change it a step at a time (each step one Undo)
    // While the surface brush is on: its modes, what the mode does, its size (and Raise's step), and Done
    renderPatching(){
        const { phase, shape, depth, mode, turn, raise, count, tooMany, corners, copies, full, patchError } = this.state.patching;
        const depthText = depth < 1 ? Math.round(depth * 100) + " cm" : (Math.round(depth * 100) / 100) + " m";
        return (
            <div className="alert alert-info splatme-editor-drawing splatme-editor-patch">
                {phase === "place" ?
                    <div>
                        <div className="btn-group btn-group-sm splatme-editor-brush-mode" role="group" aria-label={_("What a copy does")}>
                            {PATCH_MODES.map(([m, label]) =>
                                <button key={m} type="button" className={"btn " + (mode === m ? "btn-primary" : "btn-default")} aria-pressed={mode === m}
                                        onClick={() => { this.setPatching({mode: m}); this.viewer.setPatchMode(m); }}>{_(label)}</button>)}
                        </div>
                        <p>{_(PATCH_MODES.find(([m]) => m === mode)[2])}</p>
                        <p>{_("Move the pointer over the model: the copy follows it. Click or tap to place it; the wheel or the buttons below turn it, Up and Down or the arrows raise and lower it. Drag turns the view, right-drag moves it, Shift+wheel zooms.")}</p>
                        <p className="splatme-editor-patch-state">{_("Turn")}: {turn}°, {_("Height")}: {raise >= 0 ? "+" : ""}{Math.round(raise * 100)} cm. {copies === 1 ? _("1 copy placed.") : copies + " " + _("copies placed.")}</p>
                        {this.renderNudges()}
                        {full ? <p className="text-warning">{_("An edit holds at most 50 copies: press Done, then start another.")}</p> : ""}
                        {patchError || tooMany ? <p className="text-warning">{patchError || _("Its source now takes more than") + " " + tooMany.toLocaleString("en-US") + " " + _("triangles: no copy can be placed.")}</p> : ""}
                    </div> :
                    <div>
                        <div className="btn-group btn-group-sm splatme-editor-brush-mode" role="group" aria-label={_("The shape of the good patch")}>
                            {PATCH_SHAPES.map(([s, label, icon]) =>
                                <button key={s} type="button" className={"btn " + (shape === s ? "btn-primary" : "btn-default")} aria-pressed={shape === s}
                                        onClick={() => { this.setPatching({shape: s, phase: "draw", count: null}); this.viewer.setPatchShape(s); }}>
                                    <i className={"fa " + icon + " fa-fw"}></i> {_(label)}
                                </button>)}
                        </div>
                        <p>{phase === "draw" ? _(PATCH_SHAPES.find(([s]) => s === shape)[3]) + " " + _("The view holds still while you outline it.") :
                            _("What is lit is copied. Drag the arrows beside the outline up or down, or turn the wheel, to reach deeper behind the surface (an object down to the ground under it) or less deep.")}</p>
                        {phase === "depth" ?
                            <p className="splatme-editor-patch-state">
                                {_("Depth")}: {depthText}. {count === null ? _("Finding what it takes…") : patchError ? patchError : tooMany ? _("It takes more than") + " " + tooMany.toLocaleString("en-US") + " " + _("triangles: outline less, or make it less deep.") :
                                    count === 0 ? _("It takes nothing: outline part of the model.") : count.toLocaleString("en-US") + " " + _("triangles.")}
                            </p> : ""}
                    </div>}
                <div className="splatme-editor-drawing-actions">
                    {phase === "draw" && shape === "polygon" ?
                        <button type="button" className="btn btn-sm btn-primary" disabled={corners < 3} onClick={() => this.viewer.finishPatchPolygon()}>{_("Finish")}</button> : null}
                    {phase === "depth" ?
                        <button type="button" className="btn btn-sm btn-primary" disabled={!count || !!tooMany} onClick={() => this.viewer.placePatch()}>{_("Place Copies")}</button> : null}
                    {phase === "depth" ?
                        <button type="button" className="btn btn-sm btn-default" onClick={() => { this.setPatching({phase: "draw", count: null}); this.viewer.setPatchShape(shape); }}>{_("Outline Again")}</button> : null}
                    <button type="button" className={"btn btn-sm " + (phase === "place" ? "btn-primary" : "btn-default")} onClick={() => this.endTool()}>{phase === "place" ? _("Done") : _("Cancel")}</button>
                </div>
            </div>
        );
    }

    renderPainting(){
        const { mode, radius, step, source } = this.state.painting;
        const help = PAINT_MODES.find(([m]) => m === mode)[3];
        const row = (label, shown, unit, minus, plus, disabledMinus, disabledPlus) => (
            <tr>
                <th>{_(label)}</th>
                <td><button type="button" className="btn btn-sm btn-default" aria-label={_(label) + " -"} disabled={disabledMinus} onClick={minus}><i className="fa fa-minus fa-fw"></i></button></td>
                <td className="splatme-editor-step-value">{shown}</td>
                <td><button type="button" className="btn btn-sm btn-default" aria-label={_(label) + " +"} disabled={disabledPlus} onClick={plus}><i className="fa fa-plus fa-fw"></i></button></td>
                <td>{unit}</td>
            </tr>
        );
        return (
            <div className="alert alert-info splatme-editor-drawing">
                <div className="btn-group btn-group-sm splatme-editor-brush-mode" role="group" aria-label={_("What the brush does")}>
                    {PAINT_MODES.map(([m, label]) =>
                        <button key={m} type="button" className={"btn " + (mode === m ? "btn-primary" : "btn-default")} aria-pressed={mode === m}
                                onClick={() => this.setPainting({mode: m})}>{_(label)}</button>)}
                </div>
                <p>{mode === "clone" && !source ? _("Click the middle of a good area on the model to copy from.") : _(help)}
                {" "}{TOUCH ? _("Drag a finger to paint; two fingers turn and zoom the view.") :
                    _("Drag to paint; Alt+drag or the middle button turns the view, right-drag moves it. The wheel or [ and ] size the brush, Shift+wheel zooms.")}</p>
                <table className="splatme-editor-fields splatme-editor-steps">
                    <tbody>
                        {row("Size", (2 * radius).toFixed(2), "m", () => this.setPainting({radius: radius / 1.25}), () => this.setPainting({radius: radius * 1.25}),
                            radius <= PAINT_RADII[0], radius >= PAINT_RADII[1])}
                        {mode === "raise" || mode === "lower" ?
                            row("Step", Math.round(step * 100), "cm", () => this.setPainting({step: Math.max(0.01, Math.round((step - 0.01) * 100) / 100)}),
                                () => this.setPainting({step: Math.min(1, Math.round((step + 0.01) * 100) / 100)}), step <= 0.01, step >= 1) : null}
                    </tbody>
                </table>
                <div className="splatme-editor-drawing-actions">
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => this.endTool()}>{_("Done")}</button>
                    {mode === "object" ?
                        <button type="button" className="btn btn-sm btn-default" title={_("Drag round the object instead")} onClick={() => this.lasso(true)}>
                            <i className="fa fa-pencil-alt fa-fw"></i> {_("Lasso")}
                        </button> : null}
                    {mode === "object" ?
                        <button type="button" className="btn btn-sm btn-default" title={_("Click a polygon round the object, from above, instead")} onClick={() => this.drawPolygon(true)}>
                            <i className="fa fa-draw-polygon fa-fw"></i> {_("Polygon")}
                        </button> : null}
                    {mode === "clone" && source ?
                        <button type="button" className="btn btn-sm btn-default" onClick={() => this.setPainting({mode: "clone", source: null})}>{_("Pick the Source Again")}</button> : null}
                </div>
            </div>
        );
    }

    renderOpFields(index, edit){
        // A setting the edit was saved without (a line traced before its heights were): its start
        const current = name => edit[name] !== undefined ? edit[name] : OP_DEFAULTS[stepsOf(edit)][name];
        const value = (name, axis) => axis === null ? current(name) : current(name)[axis];
        const set = (name, axis, raw, low, high, factor) => {
            if (!Number.isFinite(raw)) return;
            const v = Math.min(high, Math.max(low, raw)) / factor;
            const edits = this.state.edits.slice();
            const changed = {...edits[index]};
            if (axis === null) changed[name] = name === "passes" ? Math.round(v) : Math.round(v * 1000) / 1000;
            else {
                changed[name] = current(name).slice();
                changed[name][axis] = Math.round(v * 1000) / 1000;
            }
            edits[index] = changed;
            this.change(edits, this.state.selected);
        };
        // A number typed is taken on Enter or when the field is left (each keystroke would be clamped, and an Undo
        // step); one that is not a number is dropped
        const { drafts } = this.state;
        const draftKey = (name, axis) => "step:" + name + axis;
        const drop = (name, axis) => {
            const left = {...this.state.drafts};
            delete left[draftKey(name, axis)];
            this.setState({drafts: left});
        };
        const take = (name, axis, low, high, factor) => {
            const text = this.state.drafts[draftKey(name, axis)];
            if (text === undefined) return;
            drop(name, axis);
            set(name, axis, parseFloat(text), low, high, factor);
        };
        return (
            <table className="splatme-editor-fields splatme-editor-steps">
                <tbody>
                    {OP_STEPS[stepsOf(edit)].map(([name, axis, label, unit, step, low, high, factor]) => {
                        const shown = Math.round(value(name, axis) * factor * 1000) / 1000;
                        return (
                            <tr key={name + axis}>
                                <th>{_(label)}</th>
                                <td><button type="button" className="btn btn-sm btn-default" aria-label={_(label) + " -"} disabled={shown <= low}
                                            onClick={() => set(name, axis, shown - step, low, high, factor)}><i className="fa fa-minus fa-fw"></i></button></td>
                                <td><input type="number" step={step} min={low} max={high} className="form-control input-sm" aria-label={_(label)}
                                           value={draftKey(name, axis) in drafts ? drafts[draftKey(name, axis)] : shown}
                                           onChange={e => this.setState({drafts: {...drafts, [draftKey(name, axis)]: e.target.value}})}
                                           onBlur={() => take(name, axis, low, high, factor)}
                                           onKeyDown={e => {
                                               if (e.key === "Enter") take(name, axis, low, high, factor);
                                               else if (e.key === "Escape") drop(name, axis);
                                           }} /></td>
                                <td><button type="button" className="btn btn-sm btn-default" aria-label={_(label) + " +"} disabled={shown >= high}
                                            onClick={() => set(name, axis, shown + step, low, high, factor)}><i className="fa fa-plus fa-fw"></i></button></td>
                                <td>{unit}</td>
                            </tr>
                        );
                    })}
                </tbody>
                {edit.type === "straighten" ?
                    <tfoot>
                        <tr><td colSpan="5">
                            <button type="button" className="btn btn-sm btn-default" onClick={() => this.drawLine(index)}
                                    title={_("Trace it on the model again; or drag a point of the line in the view")}>
                                <i className="fa fa-pencil-alt fa-fw"></i> {_("Draw the Line Again")}
                            </button>
                        </td></tr>
                    </tfoot> : null}
            </table>
        );
    }

    renderColourFields(index, edit){
        return (
            <div className="splatme-editor-colour">
                {COLOURS.map(([name, label]) => {
                    const value = Math.round(edit[name] * 100);
                    return (
                        <label key={name}>
                            <span>{_(label)}</span>
                            <input type="range" min="-100" max="100" value={value}
                                   onChange={e => this.setColour(index, name, parseInt(e.target.value, 10) / 100)} />
                            <span className="splatme-editor-colour-value">{value > 0 ? "+" + value : value}</span>
                        </label>
                    );
                })}
            </div>
        );
    }

    renderList(){
        const { edits, selected, info } = this.state;
        if (!edits.length) return <p className="splatme-editor-empty">{this.isModel() ? _("No edits yet. The tools above remove, fill and repair parts of the model.") : _("No edits yet. The tools above keep or remove parts of the model, or adjust its colours.")}</p>;
        return (
            <ul className="list-group splatme-editor-list">
                {edits.map((edit, i) => (
                    <li key={i} className={"list-group-item" + (i === selected ? " active" : "")}>
                        <a href="javascript:void(0)" onClick={() => this.select(i)} title={edit.type === "box" ? _("Show this box's handles and fields") : edit.type === "colour" ? _("Show its sliders") :
                            edit.type === "clonepatch" && !this.isModel() ? _("Show its source box's handles and fields") : ""}>
                            <i className={"fa fa-fw " + ICONS[edit.type]}></i> {edit.type === "floating" ? this.floatingLabel() : edit.type === "holes" ? this.holesLabel() : editLabel(edit, this.floatersCount(edit))}
                        </a>
                        {(edit.type === "lasso" || edit.type === "brush") && edit.camera && this.viewer ?
                            <a href="javascript:void(0)" className="splatme-editor-goto" onClick={() => this.viewer.goTo(edit.camera)}>{_("Go to Its View")}</a> : ""}
                        <div className="splatme-editor-item-actions">
                            {edit.type === "brush" ? <span className="splatme-editor-item-note">{edit.restore ? _("Brings back what it painted over") : edit.op === "object" ? _("Removes what it painted over and fills the hole") : _("Removes what it painted over")}</span> :
                            edit.type === "holes" ?
                                <SizeField value={edit.size} sizes={HOLE_SIZES} max={MAX_HOLE} unit="edges" bound="up to"
                                           label={_("The largest hole to fill, in edges around it")} disabled={!info.can_edit}
                                           onChange={size => this.setFloatingSize(i, size)} /> :
                            edit.type === "colour" ? <span className="splatme-editor-item-note">{colourText(edit)}</span> :
                            edit.type === "straighten" ? <span className="splatme-editor-item-note">{_("Makes its traced line straight between its ends")}</span> :
                            edit.type === "paint" ? <span className="splatme-editor-item-note">{_(PAINT_NOTES[edit.op === "raise" && edit.amount < 0 ? "lower" : edit.op])}</span> :
                            edit.type === "clonepatch" ?
                                <span className="splatme-editor-item-note">
                                    {this.isModel() ? _("Copies its outlined patch") : _("Copies the splats in its box")}{" "}
                                    {info.can_edit ? <button type="button" className="btn btn-xs btn-default" disabled={!this.isModel() && this.cannotCopy(i, edit)} onClick={() => (this.isModel() ? this.startPatching(i) : this.startCopying(i))}>
                                        <i className="fa fa-clone fa-fw"></i> {edit.copies.length ? _("Place More Copies") : _("Place Copies")}
                                    </button> : null}
                                </span> :
                            edit.type === "floating" ?
                                <SizeField value={edit.size} sizes={FLOATING_SIZES} max={MAX_FLOATING} unit="triangles" bound="under"
                                           label={_("Pieces under this many triangles are removed")} disabled={!info.can_edit}
                                           onChange={size => this.setFloatingSize(i, size)} /> :
                            edit.type === "floaters" ?
                                <select className="form-control input-sm" value={edit.strength} disabled={!info.can_edit}
                                        aria-label={_("How many floaters to remove")} onChange={e => this.setStrength(i, e.target.value)}>
                                    {STRENGTHS.map(([value, label]) => <option key={value} value={value}>{_(label)}</option>)}
                                </select> :
                                <select className="form-control input-sm" value={OPS_SHOWN.includes(edit.op) ? edit.op : edit.keep ? "keep" : "remove"} disabled={!info.can_edit}
                                        aria-label={_("What this edit does")} onChange={e => this.setAction(i, e.target.value)}>
                                    <option value="keep">{_("Keep Inside")}</option>
                                    <option value="remove">{_("Remove Inside")}</option>
                                    {this.isModel() && edit.type !== "box" ? <option value="object">{_("Remove Object")}</option> : ""}
                                    {this.isModel() ? <option value="move">{_("Move Inside")}</option> : ""}
                                </select>}
                            {info.can_edit ?
                                <button type="button" className="btn btn-sm btn-default" title={_("Delete this edit (Delete when it is selected)")} aria-label={_("Delete")} onClick={() => this.remove(i)}>
                                    <i className="fa fa-trash fa-fw"></i>
                                </button> : ""}
                        </div>
                    </li>
                ))}
            </ul>
        );
    }

    // Remove Floating Pieces in the list, with how many triangles the edits take with it, once the view has said
    floatingLabel(){
        const result = this.viewer && this.state.loaded ? this.viewer.modelResult() : null;
        if (!result) return _("Floating Pieces");
        if (this.state.modelBusy) return <span>{_("Floating Pieces")}, <i className="fa fa-circle-notch fa-spin fa-fw"></i> {_("finding them…")}</span>;
        return _("Floating Pieces") + ", " + result.floating.toLocaleString("en-US") + " " + (result.floating === 1 ? _("triangle") : _("triangles"));
    }

    // Fill Holes in the list, with how many holes the edits fill, once the view has said
    holesLabel(){
        const result = this.viewer && this.state.loaded ? this.viewer.modelResult() : null;
        if (!result) return _("Holes");
        if (this.state.modelBusy) return <span>{_("Holes")}, <i className="fa fa-circle-notch fa-spin fa-fw"></i> {_("filling…")}</span>;
        return _("Holes") + ", " + result.filled.toLocaleString("en-US") + " " + _("filled");
    }

    // How many splats the floaters edit is, once the server has said (null before)
    floatersCount(edit){
        const { floaters } = this.state;
        return edit.type === "floaters" && floaters && floaters.strength === edit.strength ? floaters.count : null;
    }

    renderSaveState(){
        const { saving, saved, saveError } = this.state;
        if (saveError) return <div className="text-danger">{_("The edits were not saved:")} {saveError}</div>;
        if (saving || !saved) return <div className="splatme-editor-save">{_("Saving")}</div>;
        return <div className="splatme-editor-save">{_("Saved")}</div>;
    }

    renderDownload(){
        const { saving, saved, saveError } = this.state;
        const title = _("The trained model with these edits, as Update the Model makes it, in the .ply format other splat tools open");
        if (saving || !saved || saveError){
            return (
                <button type="button" className="btn btn-sm btn-default splatme-editor-download" disabled title={_("The edits must be saved first")}>
                    <i className="fa fa-download fa-fw"></i> {_("Download .ply")}
                </button>
            );
        }
        return (
            <a className="btn btn-sm btn-default splatme-editor-download" href={downloadUrl(this.props.taskId)} title={title}>
                <i className="fa fa-download fa-fw"></i> {_("Download .ply")}
            </a>
        );
    }

    renderPanel(){
        const { info, edits, selected, loaded, drawing, apply, applyError, starting, lassoing, brushing, brushSize, brushMode } = this.state;
        const canEdit = info.can_edit && !!loaded;
        const busy = !canEdit || edits.length >= MAX_EDITS;
        const tool = this.activeTool();
        const toolClass = name => "btn btn-sm " + (tool === name ? "btn-primary active" : "btn-default");
        const applying = !!apply && apply.state === "applying";
        const box = selected >= 0 && edits[selected] && edits[selected].type === "box" ? edits[selected] : null;
        const clone = !this.isModel() && selected >= 0 && edits[selected] && edits[selected].type === "clonepatch" ? edits[selected] : null;
        const colour = selected >= 0 && edits[selected] && edits[selected].type === "colour" ? edits[selected] : null;
        const stepped = selected >= 0 && edits[selected] && OP_STEPS[stepsOf(edits[selected])] ? edits[selected] : null;
        return (
            <div className="splatme-editor-panel">
                <div className="splatme-editor-tools">
                    <button type="button" className="btn btn-sm btn-default" disabled={busy} onClick={this.addBox}
                            title={_("A box that removes what is inside it, or keeps only that (X)")}>
                        <i className="fa fa-cube fa-fw"></i> {_("Add Box")}
                    </button>
                    <button type="button" className={toolClass("polygon")} disabled={busy && tool !== "polygon"} onClick={this.drawPolygon}
                            aria-pressed={tool === "polygon"} title={_("Draw a polygon from above that keeps what is inside it, or removes it (P)")}>
                        <i className="fa fa-draw-polygon fa-fw"></i> {_("Draw Polygon")}
                    </button>
                    <button type="button" className={toolClass("lasso")} disabled={busy && tool !== "lasso"} onClick={this.lasso} aria-pressed={tool === "lasso"}
                            title={_("Draw around what to remove: everything inside on screen goes, through to the back (L)")}>
                        <i className="fa fa-pencil-alt fa-fw"></i> {_("Lasso")}
                    </button>
                    <button type="button" className={toolClass("brush")} disabled={busy && tool !== "brush"} onClick={this.brush} aria-pressed={tool === "brush"}
                            title={_("Paint over what to remove, or what to bring back: everything under the brush on screen, through to the back (B)")}>
                        <i className="fa fa-paint-brush fa-fw"></i> {_("Brush")}
                    </button>
                    {this.isModel() ? "" :
                        <button type="button" className={toolClass("patch")} disabled={busy && tool !== "patch"} onClick={this.addSplatClone}
                                title={_("A box round a good patch of splats, then copies of it placed with clicks, over what to cover or replace")}>
                            <i className="fa fa-clone fa-fw"></i> {_("Clone Patch")}
                        </button>}
                    {this.isModel() ?
                        <button type="button" className="btn btn-sm btn-default" disabled={busy || this.hasFloaters()}
                                onClick={this.addFloaters} title={_("Remove the small pieces of surface apart from the rest of the model")}>
                            <i className="fa fa-broom fa-fw"></i> {_("Remove Floating Pieces")}
                        </button> : ""}
                    {this.isModel() ?
                        <button type="button" className="btn btn-sm btn-default" disabled={busy || this.hasHoles()}
                                onClick={this.addHoles} title={_("Fill the model's small holes, coloured from around each one")}>
                            <i className="fa fa-fill-drip fa-fw"></i> {_("Fill Holes")}
                        </button> :
                        <button type="button" className="btn btn-sm btn-default" disabled={busy || this.hasFloaters()}
                                onClick={this.addFloaters} title={_("Remove the splats far from the rest, and the oversized ones")}>
                            <i className="fa fa-broom fa-fw"></i> {_("Remove Floaters")}
                        </button>}
                    {this.isModel() ? "" :
                        <button type="button" className="btn btn-sm btn-default" disabled={busy || !!colourEdit(edits)}
                                onClick={this.addColour} title={_("Change the whole model's brightness, contrast, saturation and warmth")}>
                            <i className="fa fa-palette fa-fw"></i> {_("Colour Adjust")}
                        </button>}
                </div>
                {this.isModel() ? <h4>{_("Repair")}</h4> : ""}
                {this.isModel() ?
                    <div className="splatme-editor-tools splatme-editor-repairs" role="group" aria-label={_("Repair")}>
                        {REPAIRS.map(([op, label, icon, title]) =>
                            <button key={op} type="button" className={"btn btn-sm " + ((op === "straighten" && this.state.lining && this.lineIndex < 0) || (this.state.painting && this.state.painting.mode === op) || (op === "clonepatch" && this.state.patching) ? "btn-primary active" : "btn-default")}
                                    disabled={busy} onClick={() => this.addRepair(op)} title={_(title)}>
                                <i className={"fa fa-" + icon + " fa-fw"}></i> {_(label)}
                            </button>)}
                    </div> : ""}
                {this.state.lining ?
                    <div className="alert alert-info splatme-editor-drawing">
                        {_("Click points along the edge where it is now, from where it is straight at one end to where it is straight at the other; double-click the last, or Finish. Backspace takes back the last point. The edge is then made straight between the first and last points, the surface within Reach moving with it.")}
                        <div className="splatme-editor-drawing-actions">
                            <button type="button" className="btn btn-sm btn-primary" disabled={(this.state.linePoints || 0) < 3} onClick={() => this.viewer.finishLine()}>{_("Finish")}</button>
                            <button type="button" className="btn btn-sm btn-default" onClick={() => this.endTool()}>{_("Cancel")}</button>
                        </div>
                    </div> : ""}
                {lassoing ?
                    <div className="alert alert-info splatme-editor-drawing">
                        {this.state.outlining ? _("Drag around the object to remove: what stands above the surface round it goes, and the surface under it is laid again.") :
                            _("Drag around what to remove. Everything inside on screen goes, through to the back: turn the view first to see it apart.")}
                        <div className="splatme-editor-drawing-actions">
                            <button type="button" className="btn btn-sm btn-default" onClick={() => this.viewer.cancelLasso()}>{_("Cancel")}</button>
                        </div>
                    </div> : ""}
                {this.state.painting ? this.renderPainting() : ""}
                {this.state.patching ? this.renderPatching() : ""}
                {this.state.copying ? this.renderCopying() : ""}
                {brushing ?
                    <div className="alert alert-info splatme-editor-drawing">
                        <div className="btn-group btn-group-sm splatme-editor-brush-mode" role="group" aria-label={_("What the brush does")}>
                            {BRUSH_MODES.map(([mode, label]) =>
                                <button key={mode} type="button" className={"btn " + (brushMode === mode ? "btn-primary" : "btn-default")} aria-pressed={brushMode === mode}
                                        onClick={() => this.setBrushMode(mode)}>{_(label)}</button>)}
                        </div>
                        <p>{_(BRUSH_MODES.find(([mode]) => mode === brushMode)[2])}
                        {" "}{_("The view holds still while you paint: press Done to turn it.")}</p>
                        <label className="splatme-editor-brush-size">
                            {_("Size")}
                            <input type="range" min={BRUSH_SIZES[0]} max={BRUSH_SIZES[1]} value={brushSize}
                                   onChange={e => this.setBrushSize(parseInt(e.target.value, 10))} />
                            <span>{brushSize} px</span>
                        </label>
                        <div className="splatme-editor-drawing-actions">
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => this.viewer.endBrush()}>{_("Done")}</button>
                        </div>
                    </div> : ""}
                {drawing !== null ?
                    <div className="alert alert-info splatme-editor-drawing">
                        {this.state.outlining ? _("Click the corners of a polygon round the object, in the view from above. Click the first corner, or double-click, to close it.") :
                            _("Click the polygon's corners in the view from above. Click the first corner, or double-click, to close it.")}
                        <div className="splatme-editor-drawing-actions">
                            <button type="button" className="btn btn-sm btn-primary" disabled={drawing < 3} onClick={() => this.viewer.finishPolygon()}>{_("Finish")}</button>
                            <button type="button" className="btn btn-sm btn-default" onClick={() => this.endTool()}>{_("Cancel")}</button>
                        </div>
                    </div> : ""}
                <div className="splatme-editor-views">
                    <button type="button" className="btn btn-sm btn-default" disabled={!loaded} onClick={() => this.viewer.topView()}>
                        <i className="fa fa-arrow-down fa-fw"></i> {_("Top View")}
                    </button>
                    <button type="button" className="btn btn-sm btn-default" disabled={!loaded} onClick={() => this.viewer.frameView()}
                            title={_("Back to the view the page opened with")}>
                        <i className="fa fa-home fa-fw"></i> {_("Reset View")}
                    </button>
                </div>
                {loaded ? <p className="splatme-editor-hint">{_("Drag to turn, right-drag to move, scroll to zoom, double-click to centre.")}</p> : ""}
                {this.renderMeasure()}
                <h4>{_("Edits")}</h4>
                {info.unreadable ?
                    <p className="text-warning">{info.unreadable} {_("They may be from another version of SplatMe: ask an administrator to restart WebODM. A change here replaces them.")}</p> : ""}
                {this.renderList()}
                {this.state.floatersError ? <p className="text-danger">{_("The floaters could not be found:")} {this.state.floatersError}</p> : ""}
                {box && canEdit ? this.renderBoxFields(box) : ""}
                {clone && canEdit ? this.renderCloneFields(selected, clone) : ""}
                {colour && canEdit ? this.renderColourFields(selected, colour) : ""}
                {stepped && canEdit ? this.renderOpFields(selected, stepped) : ""}
                {info.can_edit ?
                    <div className="splatme-editor-history">
                        <button type="button" className="btn btn-sm btn-default" disabled={!this.state.history.undo.length} onClick={this.undo} title={_("Undo (Ctrl+Z)")}>
                            <i className="fa fa-undo fa-fw"></i> {_("Undo")}
                        </button>
                        <button type="button" className="btn btn-sm btn-default" disabled={!this.state.history.redo.length} onClick={this.redo} title={_("Redo (Ctrl+Shift+Z)")}>
                            <i className="fa fa-redo fa-fw"></i> {_("Redo")}
                        </button>
                        <button type="button" className="btn btn-sm btn-default" disabled={!edits.length} onClick={this.clear}>
                            <i className="fa fa-eraser fa-fw"></i> {_("Clear Edits")}
                        </button>
                        {this.renderSaveState()}
                    </div> : ""}
                {info.can_edit ?
                    <div className="splatme-editor-apply">
                        <button type="button" className="btn btn-primary" disabled={applying || starting || (info.training && !this.isModel())}
                                title={this.isModel() ? _("Make the task's textured 3D model again from its original, with these edits, for WebODM's 3D view, share links and Textured Model download") :
                                    _("Make the task's splat model again from its trained model, with these edits, for its 3D view, download and share links")} onClick={this.apply}>
                            <i className={(applying || starting ? "fa fa-circle-notch fa-spin" : "fa fa-check") + " fa-fw"}></i> {_("Update the Model")}
                        </button>
                        {applying ?
                            <button type="button" className="btn btn-sm btn-default" disabled={this.state.canceling} onClick={this.cancelApply}
                                    title={_("Stop applying the edits: the task's model stays as it was")}>
                                <i className="fa fa-times fa-fw"></i> {_("Cancel")}
                            </button> : this.isModel() ? "" : this.renderDownload()}
                        {info.training && !this.isModel() ? <p className="text-warning">{_("The task's splats are being trained: update the model when the training is done.")}</p> : ""}
                        {applyText(apply) ? <p className={apply.state === "failed" ? "text-danger" : ""}>{applyText(apply)}</p> : ""}
                        {!applying && modelText(info.applied, apply, this.props.kind) ?
                            <p className={"splatme-editor-model " + (info.applied ? "text-success" : "text-warning")}>{modelText(info.applied, apply, this.props.kind)}</p> : ""}
                        {applyError ? <p className="text-danger">{applyError}</p> : ""}
                        {apply && apply.state === "completed" && info.applied ?
                            <a className="btn btn-sm btn-default" href={"/3d/project/" + info.project + "/task/" + this.props.taskId + "/" + (this.isModel() ? "" : "?t=splats")}>
                                <i className="fa fa-cube fa-fw"></i> {_("View in 3D")}
                            </a> : ""}
                    </div> : ""}
            </div>
        );
    }

    // Measure: Distance, Height, Area and Volume, clicked on the model; the points move onto the task's point cloud
    renderMeasure(){
        const { loaded, measuring, measurements, volumeBase, measureNote, copied } = this.state;
        const units = unitSystem();
        const lines = m => measureLines(m, units).map(([name, text]) => [_(name), _(text)]);
        const kindOf = kind => MEASURES.find(([k]) => k === kind);
        return (
            <div className="splatme-editor-measure">
                <h4>{_("Measure")}</h4>
                <div className="splatme-editor-tools" role="group" aria-label={_("Measure")}>
                    {MEASURES.map(([kind, label, icon]) =>
                        <button key={kind} type="button" className={"btn btn-sm " + (measuring && measuring.kind === kind ? "btn-primary active" : "btn-default")}
                                disabled={!loaded} aria-pressed={!!measuring && measuring.kind === kind} onClick={() => this.measure(kind)}
                                title={_(kindOf(kind)[4]) + (kind === (this.lastMeasure || "distance") ? " (M)" : "")}>
                            <i className={"fa " + icon + " fa-fw"}></i> {_(label)}
                        </button>)}
                </div>
                {measuring ?
                    <div className="alert alert-info splatme-editor-drawing">
                        {_(kindOf(measuring.kind)[4])} {_("Backspace takes back the last point.")}
                        {measuring.kind === "volume" ?
                            <label className="splatme-editor-volume-base">
                                {_("Base")}{" "}
                                <select className="form-control input-sm" value={volumeBase} onChange={e => this.setState({volumeBase: e.target.value})}>
                                    {VOLUME_BASES.map(([base, label]) => <option key={base} value={base}>{_(label)}</option>)}
                                </select>
                            </label> : ""}
                        {measuring.points.length >= leastPoints(measuring.kind) && measuring.kind !== "volume" ?
                            <ul className="splatme-editor-measure-lines">{lines(measuring).map(([name, text]) => <li key={name}>{name}: {text}</li>)}</ul> : ""}
                        <div className="splatme-editor-drawing-actions">
                            {measuring.kind !== "height" ?
                                <button type="button" className="btn btn-sm btn-primary" disabled={measuring.points.length < leastPoints(measuring.kind)}
                                        onClick={() => this.viewer.finishMeasure()}>{_("Finish")}</button> : ""}
                            <button type="button" className="btn btn-sm btn-default" onClick={() => this.endTool()}>{_("Cancel")}</button>
                        </div>
                    </div> : ""}
                {measuring || measurements.length ?
                    <p className="splatme-editor-hint">{_("Each point moves onto the task's point cloud under the pointer, which is more precise than the splats. A point drawn in red could not be, and is on the splats only.")}</p> : ""}
                {measureNote ? <p className="text-warning">{measureNote}</p> : ""}
                {measurements.length ?
                    <ul className="list-unstyled splatme-editor-measurements">
                        {measurements.map(m =>
                            <li key={m.id}>
                                <strong><i className={"fa " + kindOf(m.kind)[2] + " fa-fw"}></i> {this.measureLabel(m)}</strong>
                                <ul className="splatme-editor-measure-lines">{lines(m).map(([name, text]) => <li key={name}>{name}: {text}</li>)}</ul>
                                {snapNote(m.points) ? <p className="text-warning">{_(snapNote(m.points))}</p> : ""}
                                <button type="button" className="btn btn-xs btn-default" onClick={() => this.copyMeasurement(m)} title={_("Copy its numbers")}>
                                    <i className={"fa " + (copied === m.id ? "fa-check" : "fa-copy") + " fa-fw"}></i> {copied === m.id ? _("Copied") : _("Copy")}
                                </button>{" "}
                                <button type="button" className="btn btn-xs btn-default" onClick={() => this.removeMeasurement(m.id)} aria-label={_("Delete")} title={_("Delete this measurement")}>
                                    <i className="fa fa-trash fa-fw"></i>
                                </button>
                            </li>)}
                    </ul> : ""}
                {measurements.length ?
                    <button type="button" className="btn btn-sm btn-default" onClick={() => this.setState({measurements: [], measureNote: null})}>
                        <i className="fa fa-eraser fa-fw"></i> {_("Clear Measurements")}
                    </button> : ""}
            </div>
        );
    }

    renderViewNote(){
        const { info, loading, loaded, progress, error } = this.state;
        if (error){
            return (
                <div className="splatme-editor-note">
                    <p className="text-danger">{error}</p>
                    {info && info.model ? <button type="button" className="btn btn-default" onClick={this.reload}>{_("Try Again")}</button> : ""}
                </div>
            );
        }
        if (loading) return <div className="splatme-editor-note"><i className="fa fa-circle-notch fa-spin fa-fw"></i> {this.isModel() ? _("Loading the 3D model") : _("Loading the trained model")}{progress != null ? " (" + progress + "%)" : ""}</div>;
        if (!loaded && info && info.model && info.model.size > LARGE_MODEL){
            return (
                <div className="splatme-editor-note">
                    <p>{_("This model is large:")} {sizeText(info.model.size)}{info.model.splats ? ", " + Number(info.model.splats).toLocaleString("en-US") + " " + _("splats") : ""}. {_("It is loaded whole, which may be slow, or fail on a phone or a computer with little memory.")}</p>
                    <button type="button" className="btn btn-primary" onClick={this.loadModel}>{_("Load Anyway")}</button>
                </div>
            );
        }
        return null;
    }

    // "854,042 triangles, 53,471 of them removed by the edits."
    modelStats(loaded){
        const result = this.viewer ? this.viewer.modelResult() : null;
        const removed = result && result.removed ? ", " + result.removed.toLocaleString("en-US") + " " + _("of them removed by the edits") : "";
        const flattened = result && result.moved ? "; " + result.moved.toLocaleString("en-US") + " " + (result.moved === 1 ? _("point moved") : _("points moved")) : "";
        const cloned = result && result.cloned ? "; " + result.cloned.toLocaleString("en-US") + " " + (result.cloned === 1 ? _("triangle retextured") : _("triangles retextured")) : "";
        const filled = result && result.filled ? "; " + result.filled.toLocaleString("en-US") + " " + (result.filled === 1 ? _("hole filled") : _("holes filled")) : "";
        const copied = result && result.copied ? "; " + result.copied.toLocaleString("en-US") + " " + (result.copied === 1 ? _("triangle copied") : _("triangles copied")) : "";
        const line = loaded.triangles.toLocaleString("en-US") + " " + _("triangles") + removed + flattened + filled + cloned + copied + ".";
        if (this.state.modelBusy) return <span>{line} <i className="fa fa-circle-notch fa-spin fa-fw"></i> {_("Showing the edits…")}</span>;
        if (this.state.modelError){
            return <span className="text-danger">{_("The edits could not be shown:")} {this.state.modelError} {_("The view shows them as they were before.")}</span>;
        }
        return line;
    }

    render(){
        const { info, error, loaded } = this.state;
        const heading = (
            <div>
                <h3><i className="fa fa-splat fa-fw"></i> {this.isModel() ? _("Edit 3D Model") : _("Edit Splats")}{info ? ": " + (info.name || this.props.taskId) : ""}</h3>
                <p><a href="../../">{_("Back to SplatMe Tasks")}</a></p>
                {this.props.switcher || ""}
            </div>
        );
        if (!info){
            return <div>{heading}{error ? <p className="text-danger">{error}</p> : <p><i className="fa fa-circle-notch fa-spin fa-fw"></i> {_("Loading")}</p>}</div>;
        }
        if (!info.can_edit){
            // The trained model (or the textured model's original), uncut, is only for those who may edit
            return (
                <div>
                    {heading}
                    <p className="text-warning">{this.isModel() ? _("Only those who may change this task's project may edit its 3D model.") : _("Only those who may change this task's project may edit its splats.")}</p>
                    {!info.editable && !this.isModel() ? <div className="splatme-editor-apply">{this.renderDownload()}</div> : ""}
                </div>
            );
        }
        return (
            <div>
                {heading}
                {info.editable ? <p className="text-warning">{info.editable}</p> :
                    <div className="splatme-editor">
                        <div className="splatme-editor-view" ref={el => { this.view = el; }}>
                            {this.renderViewNote()}
                            {this.state.busyShown && loaded ? <div className="btn btn-default btn-sm splatme-editor-busy" role="status">
                                <i className="fa fa-circle-notch fa-spin fa-fw"></i> {_("Showing the edits…")}</div> : ""}
                        </div>
                        {this.renderPanel()}
                    </div>}
                {loaded && this.isModel() ? <p className="splatme-editor-stats">{this.modelStats(loaded)}</p> : ""}
                {loaded && !this.isModel() ? <p className="splatme-editor-stats">{Number(loaded.splats).toLocaleString("en-US")} {_("splats")}
                    {loaded.outside ? ", " + Number(loaded.outside).toLocaleString("en-US") + " " + _("of them hidden for being outside the task's boundary (the model was trained with Crop to Boundary)") : ""}.</p> : ""}
            </div>
        );
    }
}

// Edit Splats' page: the task's splats or its textured 3D model, chosen above the panel. It starts with the splats
// when the task has a model SplatMe trained, else with the 3D model; ?model=1 in the address asks for the 3D model.
export default class EditorPage extends React.Component {
    static propTypes = {
        taskId: PropTypes.string.isRequired,
        loadViewer: PropTypes.func.isRequired
    };

    constructor(props){
        super(props);
        const asked = /[?&]model=1(&|$)/.test(window.location.search);
        this.state = {kind: asked ? "model" : null, choices: null};
    }

    componentDidMount(){
        this._mounted = true;
        request("GET", "task/" + this.props.taskId + "/status").then(status => {
            if (!this._mounted) return;
            const choices = {splats: !!status.editable, model: !!status.model_editable};
            this.setState({choices, kind: this.state.kind || (choices.splats || !choices.model ? "splats" : "model")});
        }).catch(() => {
            if (this._mounted) this.setState({choices: {splats: true, model: true}, kind: this.state.kind || "splats"});
        });
    }

    componentWillUnmount(){
        this._mounted = false;
    }

    choose(kind){
        if (kind === this.state.kind) return;
        const go = () => {
            if (!this._mounted) return;
            const url = new URL(window.location.href);
            if (kind === "model") url.searchParams.set("model", "1");
            else url.searchParams.delete("model");
            window.history.replaceState(null, "", url.pathname + url.search);
            this.setState({kind});
        };
        // The panel's edits not saved yet are saved first: the other panel replaces it
        const panel = this.panel;
        if (!panel || (panel.state.saved && !panel.saving && !panel.state.saveError)) return go();
        // again while a change made during a save is not yet saved
        const saveAll = () => panel.save().then(() => (panel.state.edits === panel.savedEdits ? null : saveAll()));
        saveAll().then(go, () => {
            if (window.confirm(_("The edits were not saved. Switch anyway, without the last changes?"))) go();
        });
    }

    render(){
        const { kind, choices } = this.state;
        if (!kind) return <div><i className="fa fa-circle-notch fa-spin fa-fw"></i> {_("Loading")}</div>;
        const switcher = choices && choices.splats && choices.model ?
            <div className="btn-group splatme-editor-kind" role="group" aria-label={_("What to edit")}>
                {[["splats", _("Splats"), "fa-splat"], ["model", _("3D Model"), "fa-cube"]].map(([k, label, icon]) => (
                    <button key={k} type="button" className={"btn btn-sm " + (kind === k ? "btn-primary active" : "btn-default")}
                            aria-pressed={kind === k} onClick={() => this.choose(k)}>
                        <i className={"fa fa-fw " + icon}></i> {label}
                    </button>
                ))}
            </div> : null;
        return <EditorPanel key={kind} ref={el => { this.panel = el; }} kind={kind} taskId={this.props.taskId} loadViewer={this.props.loadViewer} switcher={switcher} />;
    }
}
