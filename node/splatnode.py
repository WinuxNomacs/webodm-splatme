#!/usr/bin/env python3
"""The splat node: an HTTP service that trains Gaussian splats from a WebODM training zip with OpenSplat or
LichtFeld Studio (one per node: SPLATNODE_TRAINER_KIND, an adapter in TRAINERS).

Python's standard library only. One job trains at a time (one GPU); the others wait in a queue.

    GET    /health                whether the node works (no token): 503 when its worker has stopped
    GET    /info                  the node, its trainer (trainer_kind, supports: masks, continue), what a
                                  model needs for it to continue it (continue_from), its GPU, its queue
                                  and its options
    POST   /jobs?steps=7000       the training zip as the body; answers the new job. A zip that also holds
                                  resume.ply (a splat model, either trainer's) continues that model: steps
                                  is then the total, the model's own steps included; resume_steps gives the
                                  model's (needed unless OpenSplat wrote it). ref=<the client's name for it>
                                  is kept with the job, for a client whose answer was lost to find it
    GET    /jobs?ref=             every job, or those with that ref
    GET    /jobs/<id>             one job: state, progress, error; once completed, trained_steps
    GET    /jobs/<id>/log?offset= the trainer's output from that byte on (X-Log-Offset: where it now ends)
    GET    /jobs/<id>/result      the trained model (.ply), once the job is completed
    POST   /jobs/<id>/cancel      stop a queued or running job
    DELETE /jobs/<id>             cancel it and delete its files

Every request but GET /health carries "Authorization: Bearer <token>" when SPLATNODE_TOKEN is set. HEAD
answers wherever GET does.

Settings (environment): SPLATNODE_PORT (3100), SPLATNODE_TOKEN, SPLATNODE_DATA (/var/splatnode),
SPLATNODE_TRAINER (the trainer's program: its kind's own path by default), SPLATNODE_TRAINER_KIND (opensplat or
lichtfeld: the adapter in TRAINERS that runs it; an unknown kind stops the node at start), SPLATNODE_KEEP_HOURS (48:
a finished job is deleted after that),
SPLATNODE_STALL_MINUTES (STALL_MINUTES: a trainer that prints nothing for that long is stopped), SPLATNODE_VARIANT
("legacy" in the legacy image, built for GPUs before Turing: /info says so, and a GPU it has no code for is sent to
the standard image).

How it stays up (each has a test in tests/test_splatnode.py that makes the failure happen):

- One worker thread trains the jobs. An error while it handles a job fails that job and the worker goes on. If the
  thread ends anyway, /health answers 503 and the process exits, so Docker starts it again (restart:
  unless-stopped); a start fails the job that was running.
- Every wait has a deadline: a trainer is stopped with SIGTERM, then SIGKILL after GRACE_SECONDS; a trainer that
  goes silent is stopped; a client's socket times out after SOCKET_TIMEOUT. A trainer still there KILL_WAIT after
  SIGKILL (stuck in the driver) fails its job and ends the worker, so the process exits. A watchdog ends the process
  when the worker has not beaten for HEARTBEAT_LIMIT (Docker does not act on /health's 503 by itself).
- A job's state is changed only by Node.transition, under the lock, which refuses a change that is not allowed.
  Files are never deleted under the lock: they are moved to trash/ (a rename) and deleted by the worker.
- A job's saved file that doesn't read, or holds a field of a type the node does not read, is moved to broken/ at
  start; the node starts all the same. A setting that is not a number, or is too small, is logged and its default
  used.
- Every request is answered, an unexpected error included (500, or 507 for a full disk). A client that hangs up
  before its answer is sent is logged in one line.
- /info never waits on nvidia-smi while a job trains (under a training it was seen taking 10 to 31 s, longer than
  a client waits): it answers with the last reading, which a background thread renews every GPU_REFRESH seconds. A
  job whose start gets no reading trains on its GPU as the last reading names it, and its log says so. A number
  nvidia-smi can't read for one GPU ([N/A]) is None in the reading, which keeps every GPU.
- A job's zip is unpacked by the node, between entries checking for a cancel or a stop; a zip that can't be unpacked
  (a damaged entry, a full disk) fails its job with the reason, and the trainer never sees it.
- A trainer that prints its progress only to a terminal (LichtFeld) is given a pseudo-terminal; one that can't be
  opened fails the job with the reason, never a silent fall back to a pipe. A trainer that exits 0 without the model
  it should write fails its job. LichtFeld's home (its logs of every run) is in the job's folder, which goes with it.
"""

import contextlib
import errno
import fcntl
import hmac
import json
import math
import os
import pty
import re
import shutil
import signal
import struct
import subprocess
import sys
import termios
import threading
import time
import traceback
import uuid
import zipfile
import zlib
from array import array
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from types import MappingProxyType
from urllib.parse import parse_qsl, urlsplit

VERSION = "0.3.1"

QUEUED, RUNNING, COMPLETED, FAILED, CANCELED = "queued", "running", "completed", "failed", "canceled"
FINISHED = (COMPLETED, FAILED, CANCELED)
# The only changes of state there are
TRANSITIONS = {QUEUED: (RUNNING, CANCELED), RUNNING: FINISHED}

# The options a job accepts: name -> (the trainer's flag, type, minimum, maximum, default). A type of str is a choice
# (minimum: the choices, maximum: None); bool is on or off (minimum and maximum None).
OPTIONS = {
    "steps": ("--num-iters", int, 1, 200000, 7000),
    "max_gaussians": ("--max-gaussians", int, 0, 50000000, None),
    "sh_degree": ("--sh-degree", int, 1, 3, None),
    "downscale": ("--downscale-factor", float, 1, 16, None),
    # The step the model stops growing at (the trainer's own: half the steps, at most 15,000)
    "densify_until": ("--densify-until", int, 1000, 200000, None),
    # The steps of the model in resume.ply, which a continued job gives when OpenSplat did not write the model
    # (not shown to users)
    "resume_steps": (None, int, 1, 199999, None),
}
# The steps a training goes on for after it stops growing: the last opacity reset recovered from
AFTER_GROWING = 3000
# What a training zip must hold (WebODM's export, app/splats.py export_zip)
REQUIRED_FILES = ("sparse/0/cameras.bin", "sparse/0/images.bin", "sparse/0/points3D.bin")
# The model is a .ply: the only format the trainer continues from (WebODM converts it for its viewer)
MODEL = "model.ply"
# An earlier model in the training zip, to continue from
RESUME = "resume.ply"
# The training zip, as uploaded, and the folder the node unpacks it to for the trainer
DATASET_ZIP = "dataset.zip"
DATASET = "dataset"
KEPT_FILES = ("job.json", "log.txt", MODEL)
JOB_ID = re.compile(r"^[0-9a-f]{32}$")
REF = re.compile(r"^[0-9A-Za-z_-]{1,64}$")
CHUNK = 1 << 20
# The zip and its unpacked copy side by side, then the model: an upload needs this many times its size free
DISK_FACTOR = 2.5

# A model to continue from: a binary little-endian .ply of 3D Gaussian splats, which both trainers write
# (tests/opensplat-model.ply and lichtfeld-model.ply hold the headers of real ones). Its property types, as struct
# codes
PLY_TYPES = {
    "char": "b", "uchar": "B", "short": "h", "ushort": "H", "int": "i", "uint": "I", "float": "f", "double": "d",
    "int8": "b", "uint8": "B", "int16": "h", "uint16": "H", "int32": "i", "uint32": "I", "float32": "f",
    "float64": "d",
}
PLY_HEADER_LIMIT = 1 << 16
PLY_SLACK = 1 << 20  # bytes a model may have past its splats (a trainer's trailing text)
# What a splat model must hold for either trainer to continue it (and f_rest_*, its colours' higher SH degrees)
SPLAT_PROPERTIES = ("x", "y", "z", "f_dc_0", "f_dc_1", "f_dc_2", "opacity", "scale_0", "scale_1", "scale_2",
                    "rot_0", "rot_1", "rot_2", "rot_3")
# OpenSplat's own form (model.cpp's savePly at the pinned commit), the only one its --resume reads: this line right
# after the format (the step it resumes from), then its properties in its order
OPENSPLAT_COMMENT = re.compile(r"^comment Generated by opensplat at iteration (\d+)$")
# Vertices rewritten at a time
REWRITE_CHUNK = 64 << 20  # bytes of the model read at a time, whatever a vertex's size

# OpenSplat's output, as tests/opensplat-output.txt holds it from a real run of the pinned commit
STEP_LINE = re.compile(rb"^Step (\d+): \S+ \[(\d+)%\]")
OUT_OF_MEMORY = re.compile(r"out of memory", re.IGNORECASE)
# CUDA's words for a GPU the image has no code for (tests/opensplat-no-kernel-image.txt: the legacy image on an RTX 50)
NO_KERNEL_IMAGE = re.compile(r"no kernel image is available|cudaErrorNoKernelImageForDevice|CUDA_ERROR_NO_BINARY_FOR_GPU",
                             re.IGNORECASE)
# libtorch's words for a driver older than the image's CUDA (12.6 for the legacy image, 12.8 for the others)
DRIVER_TOO_OLD = re.compile(r"driver version is insufficient for CUDA runtime|cudaErrorInsufficientDriver",
                            re.IGNORECASE)
# The line that says why CUDA failed, kept apart from the tail: libtorch prints a stack trace after it, near or past
# the tail's 4 KB, whose last line ("frame #24: ...") says nothing
CAUSE = re.compile(r"CUDA error: |what\(\): |" + NO_KERNEL_IMAGE.pattern + "|" + DRIVER_TOO_OLD.pattern, re.IGNORECASE)
STACK_FRAME = re.compile(r"^(frame #\d+: |Exception raised from )")
# A GPU's UUID as nvidia-smi gives it, which a job may name to train on
GPU_UUID = re.compile(r"^GPU-[0-9a-fA-F-]{8,64}$")
# The image's variant: "legacy" for the one built for GPUs before Turing (GTX 10), None for the standard one
VARIANT = os.environ.get("SPLATNODE_VARIANT") or None


class OpenSplat:
    """What the node knows of one trainer: its options, command line and output. Another trainer is another such
    class in TRAINERS; everything else in the node is the same for all."""

    kind = "opensplat"
    label = "OpenSplat"
    program = "/opt/opensplat/opensplat"
    options = OPTIONS
    # What a job may hold for it: sky masks (masks/<image>.png) and a model to continue from (resume.ply)
    supports = MappingProxyType({"masks": True, "continue": True})
    # The SH degrees of a model it can continue (its --sh-degree's range)
    continue_sh = (1, 2, 3)
    step_line = STEP_LINE
    out_of_memory = OUT_OF_MEMORY

    # Its output goes to a pipe; a trainer that prints its progress only to a terminal is given one
    uses_terminal = False

    def command(self, program, folder, job):
        cmd = [program, os.path.join(folder, DATASET), "-o", os.path.join(folder, MODEL)]
        options = dict(job["options"])
        if job.get("resume"):
            cmd += ["--resume", os.path.join(folder, RESUME)]
            if job.get("resume_sh") is not None:
                options["sh_degree"] = job["resume_sh"]  # the model's: its colours have that many coefficients
        for name, value in options.items():
            if self.options[name][0] is not None:
                cmd += [self.options[name][0], str(value)]
        return cmd

    def environment(self, folder):
        """The trainer's environment: the node's own."""
        return

    def step_of(self, line, job):
        """(step, percent) from a line of its output, or None; a continued model's steps count from its own."""
        match = self.step_line.match(line)
        return (int(match.group(1)), int(match.group(2))) if match else None

    def looks_like_a_step(self, line):
        return line.startswith(b"Step ")

    def collect(self, folder):
        """After it exits 0: why there is no model to keep, or None. OpenSplat writes model.ply itself."""
        return

    def check_job(self, options, model):
        """Refused when a new job can't train; with the zip's model to continue from (its read_ply_header), what
        the job keeps of it: {"resume_sh": its SH degree, "resume_step": the step it continues from}."""
        if model is None:
            if options.get("resume_steps") is not None:
                raise Refused(400, "Option resume_steps is only for a job that continues a model")
            return {}
        degree = continue_degree(model, self)
        own = opensplat_step(model)
        start = own if own is not None else options.get("resume_steps")
        if start is None:
            raise Refused(400, "A job that continues a model OpenSplat did not write needs resume_steps, the "
                          "model's steps")
        if options["steps"] <= start:
            raise Refused(400, f"Option steps must be more than the model's steps ({start}): it is the total")
        return {"resume_sh": degree, "resume_step": start, "resume_rewrite": own is None}

    def prepare(self, folder, job, beat):
        """Before training a continued job: resume.ply in OpenSplat's own form, rewritten when another trainer
        wrote it (the same data). Answers why the job can't train, or None."""
        if not job.get("resume_rewrite"):
            return None
        path = os.path.join(folder, RESUME)
        try:
            model = read_ply_header(path)
            rewrite_for_opensplat(path, model, job["resume_step"], beat)
        except Refused as e:
            return e.message
        except OSError as e:
            if e.errno == errno.ENOSPC:
                return "Not enough disk space on the splat node to prepare the model to continue from"
            return f"The model to continue from could not be prepared: {e}"
        return None

    def check_options(self, options):
        """Refused when the options don't go together (each is already in its range)."""
        grow_until = options.get("densify_until")
        if grow_until is not None and options["steps"] < OPTIONS["densify_until"][2] + AFTER_GROWING:
            raise Refused(400, f"Option densify_until needs steps of {OPTIONS['densify_until'][2] + AFTER_GROWING} or more")
        if grow_until is not None and grow_until > options["steps"] - AFTER_GROWING:
            raise Refused(400, f"Option densify_until must be at most {options['steps'] - AFTER_GROWING}: "
                          f"{AFTER_GROWING} steps less than the steps")


# LichtFeld Studio's output, as tests/lichtfeld-output.txt holds it from a real run of the pinned commit (through a
# terminal: carriage returns and colours): "Training [bar] 66% [00m:29s<00m:15s] 100/300 | Loss ...". Its own
# percentage is not the steps' share: the step and the total are.
ANSI = re.compile(rb"\x1b\[[0-9;?]*[A-Za-z]")
LICHTFELD_STEP = re.compile(rb"^Training \[.*?\] +\d+% \[[^\]]*\] (\d+)/(\d+)")
LICHTFELD_OUT = "lichtfeld"  # its output folder in the job's
LICHTFELD_MODEL = re.compile(r"^splat_(\d+)\.ply$")


class LichtFeld(OpenSplat):
    """LichtFeld Studio, headless. It continues from a .ply with a new schedule (--init): a continued job says the
    model's steps (resume_steps) and it trains the steps between."""

    kind = "lichtfeld"
    label = "LichtFeld Studio"
    program = "/opt/lichtfeld/bin/LichtFeld-Studio"
    options = MappingProxyType({
        "steps": ("-i", int, 1, 200000, 30000),
        "max_gaussians": ("--max-cap", int, 1000, 50000000, None),
        "sh_degree": ("--sh-degree", int, 0, 3, None),
        "strategy": ("--strategy", str, ("mrnf", "mcmc", "igs+"), None, None),
        "exposure_correction": (None, bool, None, None, None),
        # The steps of the model in resume.ply, which a continued job needs (not shown to users)
        "resume_steps": (None, int, 1, 199999, None),
    })
    supports = MappingProxyType({"masks": True, "continue": True})
    continue_sh = (0, 1, 2, 3)
    uses_terminal = True
    out_of_memory = re.compile(r"out of memory|cudaErrorMemoryAllocation|CUDA_ERROR_OUT_OF_MEMORY", re.IGNORECASE)

    def command(self, program, folder, job):
        options = job["options"]
        dataset = os.path.join(folder, DATASET)
        start = (options.get("resume_steps") or 0) if job.get("resume") else 0
        steps = options["steps"] - start
        cmd = [program, "--headless", "-d", dataset, "-o", os.path.join(folder, LICHTFELD_OUT), "--export", "ply",
               "--undistort", "--log-level", "info", "-i", str(steps)]
        if job.get("resume"):
            cmd += ["--init", os.path.join(folder, RESUME)]
        if os.path.isdir(os.path.join(dataset, "masks")):
            cmd += ["--mask-mode", "ignore"]  # white is kept, black ignored, as SplatMe's masks are
        if job.get("resume") and job.get("resume_sh") is not None:
            options = dict(options, sh_degree=job["resume_sh"])  # the model's: its colours have that many
        for name in ("max_gaussians", "sh_degree", "strategy"):
            if options.get(name) is not None:
                cmd += [self.options[name][0], str(options[name])]
        if options.get("exposure_correction") is not None:
            cmd.append("--exposure-correction" if options["exposure_correction"] else "--no-exposure-correction")
        return cmd

    def environment(self, folder):
        # Its home holds the logs it writes on every run: in the job's folder, they go with it
        return dict(os.environ, HOME=os.path.join(folder, "home"))

    def step_of(self, line, job):
        match = LICHTFELD_STEP.match(ANSI.sub(b"", line).strip())
        if not match:
            return None
        done, total = int(match.group(1)), int(match.group(2))
        start = (job["options"].get("resume_steps") or 0) if job.get("resume") else 0
        if total != job["options"].get("steps", total + start) - start:
            return None  # a line cut mid-write ("1500/30" of 1500/30000): the next redraw has it whole
        return start + done, min(100, done * 100 // max(total, 1))

    def looks_like_a_step(self, line):
        return ANSI.sub(b"", line).strip().startswith(b"Training [")

    def collect(self, folder):
        out = os.path.join(folder, LICHTFELD_OUT)
        try:
            found = sorted((int(m.group(1)), name) for name in os.listdir(out) if (m := LICHTFELD_MODEL.match(name)))
        except OSError as e:
            return f"LichtFeld Studio wrote no model: {e}"
        if not found:
            return "LichtFeld Studio exited without writing a model"
        try:
            os.replace(os.path.join(out, found[-1][1]), os.path.join(folder, MODEL))
        except OSError as e:
            return f"LichtFeld Studio's model could not be kept: {e}"
        return None

    def check_job(self, options, model):
        if model is None:
            if options.get("resume_steps") is not None:
                raise Refused(400, "Option resume_steps is only for a job that continues a model")
            return {}
        degree = continue_degree(model, self)
        start = options.get("resume_steps")
        if start is None:
            raise Refused(400, "A job that continues a model needs resume_steps, the model's steps")
        if options["steps"] <= start:
            raise Refused(400, f"Option steps must be more than resume_steps ({start}): it is the total")
        return {"resume_sh": degree, "resume_step": start}

    def prepare(self, folder, job, beat):
        return None  # it reads any splat .ply by its properties' names

    def check_options(self, options):
        pass


TRAINERS = {adapter.kind: adapter for adapter in (OpenSplat(), LichtFeld())}

# Deadlines
GRACE_SECONDS = 20  # SIGTERM to SIGKILL; inside compose's stop_grace_period (30 s)
KILL_WAIT = 60  # SIGKILL to giving up on the trainer
STALL_MINUTES = 30  # the trainer's longest silence measured, with a margin (see upcoming-changes.md)
SOCKET_TIMEOUT = 120  # one read or write on a client's connection
GPU_REFRESH = 30  # seconds a GPU reading is used before nvidia-smi is asked again


class Refused(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status
        self.message = message


class IllegalTransition(Exception):
    pass


class BadJobFile(Exception):
    pass


class TrainerStuck(Exception):
    """A trainer that SIGKILL did not end: the worker ends, and with it the process."""


def log(message):
    sys.stderr.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} {message}\n")
    sys.stderr.flush()


def parse_options(params, adapter=TRAINERS["opensplat"]):
    """The job's options from the request's query parameters; Refused when one is unknown or out of range."""
    options = {name: spec[4] for name, spec in adapter.options.items() if spec[4] is not None}
    for name, value in params.items():
        if name not in adapter.options:
            raise Refused(400, f"Unknown option: {name}")
        _, kind, low, high, _ = adapter.options[name]
        if kind is bool:
            if value.lower() not in ("true", "false", "1", "0"):
                raise Refused(400, f"Option {name} must be true or false")
            options[name] = value.lower() in ("true", "1")
            continue
        if kind is str:
            if value not in low:
                raise Refused(400, f"Option {name} must be one of {', '.join(low)}")
            options[name] = value
            continue
        try:
            value = kind(value)
        except ValueError:
            raise Refused(400, f"Option {name} must be a number") from None
        if not low <= value <= high:
            raise Refused(400, f"Option {name} must be between {low} and {high}")
        options[name] = value
    adapter.check_options(options)
    return options


def check_dataset(path):
    """Refused unless the file is a training zip whose every entry stays inside the folder it is extracted to.

    Answers whether it holds a model to continue from.
    """
    if not zipfile.is_zipfile(path):
        raise Refused(400, "The dataset is not a zip file")
    with zipfile.ZipFile(path) as z:
        names = z.namelist()
    for name in names:
        if name.startswith(("/", "\\")) or ".." in name.replace("\\", "/").split("/") or ":" in name:
            raise Refused(400, f"The dataset has an unsafe file name: {name}")
    missing = [name for name in REQUIRED_FILES if name not in names]
    if missing:
        raise Refused(400, f"The dataset has no {missing[0]} (it must be a WebODM splats training zip)")
    if not any(name.startswith("images/") and not name.endswith("/") for name in names):
        raise Refused(400, "The dataset has no images")
    return RESUME in names


def extract_resume(dataset, dest, free):
    """The zip's model to continue from, as a file of its own (the trainer takes it as an argument): its header.
    Its header is read first, and the model refused when its size in the zip is not its splats' (a small upload
    must not write gigabytes: zipfile stops at that size) or is more than the free disk space."""
    try:
        with zipfile.ZipFile(dataset) as z, z.open(RESUME) as src:
            size = z.getinfo(RESUME).file_size
            head = src.read(PLY_HEADER_LIMIT)
            model = ply_header(head, size)
            if size > model["offset"] + model["vertices"] * model["stride"] + PLY_SLACK:
                raise Refused(400, "The model to continue from has more data than its splats")
            if size > free:
                raise Refused(507, "Not enough disk space on the splat node")
            with open(dest, "wb") as f:
                f.write(head)
                shutil.copyfileobj(src, f, CHUNK)
    except (zipfile.BadZipFile, zlib.error, EOFError, RuntimeError, NotImplementedError) as e:
        raise Refused(400, f"The model to continue from could not be read from the dataset: {e}") from None
    return model


def read_ply_header(path):
    """A model's .ply header (see ply_header), from its file."""
    with open(path, "rb") as f:
        head = f.read(PLY_HEADER_LIMIT)
    return ply_header(head, os.path.getsize(path))


def ply_header(head, size):
    """A model's .ply header from its first bytes and its size: {vertices, properties: [(name, type)], lines,
    offset, stride}. Refused when it is not a binary little-endian .ply with one element, its vertices, of
    properties that are not lists, or is cut short."""
    if not head.startswith(b"ply\n"):
        raise Refused(400, "The model to continue from is not a .ply file")
    end = head.find(b"\nend_header\n")
    if end < 0:
        raise Refused(400, "The model to continue from has no end to its header")
    lines = head[4:end].decode("ascii", "replace").split("\n")
    vertices, properties = None, []
    for line in lines:
        words = line.split()
        if not words or words[0] in ("comment", "obj_info", "format"):
            continue
        if words[0] == "element" and vertices is None and len(words) == 3 and words[1] == "vertex" and words[2].isdigit():
            vertices = int(words[2])
        elif words[0] == "property" and vertices is not None and len(words) == 3 and words[1] in PLY_TYPES:
            properties.append((words[2], words[1]))
        else:
            raise Refused(400, f"The model to continue from has a header line it can't read: {line[:80]}")
    if not lines or lines[0] != "format binary_little_endian 1.0":
        raise Refused(400, "The model to continue from is not a binary little-endian .ply")
    if not vertices:
        raise Refused(400, "The model to continue from holds no splats")
    names = [name for name, _ in properties]
    if len(set(names)) != len(names):
        raise Refused(400, "The model to continue from has a property twice")
    offset = end + len(b"\nend_header\n")
    stride = struct.calcsize("<" + "".join(PLY_TYPES[kind] for _, kind in properties))
    if size < offset + vertices * stride:
        raise Refused(400, "The model to continue from is cut short")
    return {"vertices": vertices, "properties": properties, "lines": lines, "offset": offset, "stride": stride}


def splat_sh_degree(model):
    """The SH degree of a splat model's colours (0 to 3, from its f_rest_ properties). Refused when it lacks what a
    trainer needs to continue it."""
    kinds = dict(model["properties"])
    missing = [name for name in SPLAT_PROPERTIES if name not in kinds]
    if missing:
        raise Refused(400, "The model to continue from is not a splat model: it has no " + ", ".join(missing))
    rest = sum(1 for name in kinds if name.startswith("f_rest_"))
    named = [name for name in kinds if name.startswith(("f_dc_", "f_rest_"))]
    if any(f"f_rest_{i}" not in kinds for i in range(rest)) or len(named) != rest + 3:
        raise Refused(400, "The model to continue from has its colours' properties out of sequence")
    if any(kinds[name] not in ("float", "float32") for name in (*SPLAT_PROPERTIES, *named)):
        raise Refused(400, "The model to continue from has a splat property that is not a float")
    for degree in range(4):
        if rest == 3 * ((degree + 1) ** 2 - 1):
            return degree
    raise Refused(400, f"The model to continue from has {rest} f_rest_ properties: no SH degree from 0 to 3")


def continue_degree(model, adapter):
    """The model's SH degree, refused when the adapter's trainer can't continue a model of it."""
    degree = splat_sh_degree(model)
    if degree not in adapter.continue_sh:
        raise Refused(400, f"{adapter.label} can't continue a model of SH degree {degree}")
    return degree


def opensplat_properties(degree):
    rest = 3 * ((degree + 1) ** 2 - 1)
    return ["x", "y", "z", "nx", "ny", "nz", "f_dc_0", "f_dc_1", "f_dc_2", *(f"f_rest_{i}" for i in range(rest)),
            "opacity", "scale_0", "scale_1", "scale_2", "rot_0", "rot_1", "rot_2", "rot_3"]


def opensplat_step(model):
    """The step of a model in OpenSplat's own form (its --resume reads it as it is), or None for another form."""
    match = OPENSPLAT_COMMENT.match(model["lines"][1]) if len(model["lines"]) > 2 else None
    if not match or model["lines"][2] != f"element vertex {model['vertices']}":
        return None
    try:
        expected = opensplat_properties(splat_sh_degree(model))
    except Refused:
        return None
    if model["properties"] != [(name, "float") for name in expected]:
        return None
    return int(match.group(1))


def rewrite_for_opensplat(path, model, step, beat):
    """The model at path rewritten in OpenSplat's own form, at step: its comment, its properties in its order (zero
    normals where the model has none), every other property dropped. The data is unchanged; beat() is called as it
    goes (the worker's heartbeat)."""
    order = opensplat_properties(splat_sh_degree(model))
    names = [name for name, _ in model["properties"]]
    floats_only = all(kind in ("float", "float32") for _, kind in model["properties"]) and sys.byteorder == "little"
    record = struct.Struct("<" + "".join(PLY_TYPES[kind] for _, kind in model["properties"]))
    index = {name: i for i, name in enumerate(names)}
    width, n = len(order), len(names)
    header = "".join(["ply\nformat binary_little_endian 1.0\n", f"comment Generated by opensplat at iteration {step}\n",
                      f"element vertex {model['vertices']}\n", *(f"property float {name}\n" for name in order),
                      "end_header\n"])
    temporary = path + ".rewrite"
    try:
        with open(path, "rb") as src, open(temporary, "wb") as dst:
            src.seek(model["offset"])
            dst.write(header.encode("ascii"))
            left = model["vertices"]
            while left > 0:
                count = min(max(1, REWRITE_CHUNK // model["stride"]), left)
                data = src.read(count * model["stride"])
                if len(data) != count * model["stride"]:
                    raise Refused(400, "The model to continue from is cut short")
                out = array("f", bytes(4 * count * width))
                if floats_only:
                    values = array("f")
                    values.frombytes(data)
                    for j, name in enumerate(order):
                        if name in index:
                            out[j::width] = values[index[name]::n]
                else:
                    for k, values in enumerate(record.iter_unpack(data)):
                        base = k * width
                        for j, name in enumerate(order):
                            if name in index:
                                out[base + j] = float(values[index[name]])
                dst.write(out.tobytes())
                left -= count
                beat()
        os.replace(temporary, path)
    except BaseException:
        with contextlib.suppress(OSError):
            os.remove(temporary)
        raise


def note(log_file, text):
    """A line of the node's own in a job's log, beside the trainer's output; a full disk does not stop the job."""
    try:
        log_file.write(f"[splat node] {text}\n".encode())
        log_file.flush()
    except OSError:
        pass


def step_of(line, adapter=TRAINERS["opensplat"], job=None):
    """(step, percent) from a line of the trainer's output, or None."""
    return adapter.step_of(line, job or {"options": {}})


def describe_option(spec):
    """An option as /info describes it."""
    _, kind, low, high, default = spec
    if kind is bool:
        return {"type": "bool", "default": default}
    if kind is str:
        return {"choices": list(low), "default": default}
    return {"min": low, "max": high, "default": default}


LINE_LIMIT = 64 << 10


def segments(read):
    """The trainer's output as (line, complete) pairs, split at a newline or a carriage return (a terminal's progress
    bar redraws its line with one), from read() giving bytes and b"" at the end. A line still being written when
    read() returns comes too, not complete: a progress bar prints no line end until its next redraw."""
    pending = b""
    while True:
        data = read()
        if not data:
            break
        parts = re.split(rb"[\r\n]", pending + data)
        pending = parts.pop()
        yield from ((part, True) for part in parts if part)
        if len(pending) > LINE_LIMIT:  # output that never ends a line: kept as a line of its own, not without end
            yield pending, True
            pending = b""
        if pending:
            yield pending, False
    if pending:
        yield pending, True


def explain(code, tail, adapter=TRAINERS["opensplat"], cause=""):
    """Why the trainer failed, from its exit code, the end of its output and the line that said why CUDA failed (cause,
    kept apart from the tail)."""
    tail = cause + tail
    if adapter.out_of_memory.search(tail):
        return "The GPU ran out of memory. Try a smaller image size or fewer gaussians."
    if NO_KERNEL_IMAGE.search(tail):
        # splatnode.sh upgrade moves an OpenSplat node between its two images (install refuses while one is installed)
        upgrade = "on the node's machine, run splatnode.sh upgrade (with the node's --name, if it has one), which moves it"
        if VARIANT == "legacy":
            return f"This GPU is too new for the legacy splat node: {upgrade} to the standard node."
        if adapter.kind == "lichtfeld":
            return ("LichtFeld Studio does not run on this GPU. A GTX 10 series GPU needs the legacy splat node: "
                    "uninstall this node, then install it again with splatnode.sh install --trainer opensplat-legacy.")
        return (f"This node's image does not run on this GPU. A GTX 10 series GPU needs the legacy splat node: "
                f"{upgrade} to the legacy node.")
    if DRIVER_TOO_OLD.search(tail):
        return ("This machine's NVIDIA driver is too old for the splat node: update it (560 or later for the legacy "
                "node, 570 or later for the others).")
    lines = [line.strip() for line in tail.splitlines() if line.strip()]
    if lines and cause.strip() and STACK_FRAME.match(lines[-1]):
        lines = [cause.strip()]
    how = "was killed by signal %s" % -code if code < 0 else f"ended with code {code}"
    return "The trainer {}{}".format(how, ": " + lines[-1][:500] if lines else "")


def gpu_info():
    """Every GPU the node can use, in nvidia-smi's order: its index, UUID, name, memory in MiB and compute capability
    ("6.1"; None from an nvidia-smi that can't say); None without nvidia-smi or a GPU. A number nvidia-smi can't read
    for a GPU ("[N/A]") is None; the GPU is kept (tests/nvidia-smi-query.txt is a real answer)."""
    def number(text):
        return int(text) if re.fullmatch(r"\d+", text) else None

    for fields in ("index,uuid,name,memory.total,memory.used,compute_cap", "index,uuid,name,memory.total,memory.used"):
        has_cap = fields.endswith("compute_cap")
        try:
            lines = subprocess.run(
                ["nvidia-smi", "--query-gpu=" + fields, "--format=csv,noheader,nounits"],
                capture_output=True, text=True, timeout=10, check=True,
            ).stdout.strip().splitlines()
        except subprocess.CalledProcessError:
            continue  # an older nvidia-smi refuses compute_cap: asked again without it
        except (OSError, subprocess.SubprocessError, ValueError):
            return None
        gpus = []
        for line in lines:
            # A GPU's name may hold a comma: the fields around it are counted from both ends
            parts = [part.strip() for part in line.split(",")]
            cap = parts.pop() if has_cap and parts else None
            if len(parts) < 5:
                continue  # not a GPU's line
            index, uuid_, *name, total, used = parts
            gpus.append({"index": number(index), "uuid": uuid_, "name": ", ".join(name), "memory_total": number(total),
                         "memory_used": number(used),
                         "compute_cap": cap if cap and re.fullmatch(r"\d+\.\d+", cap) else None})
        return gpus or None
    return None


def gpu_fits(gpu):
    """Whether this node's image runs on a GPU: the legacy one on compute capability 6.0 to 7.4, the others on 7.5 and
    later. A GPU whose nvidia-smi can't say is taken to fit."""
    try:
        cap = float(gpu.get("compute_cap"))
    except (TypeError, ValueError):
        return True
    return 6.0 <= cap < 7.5 if VARIANT == "legacy" else cap >= 7.5


def pick_gpu(gpus, given=None):
    """The GPU a job trains on, and why: the one given (its UUID) when it is here and fits, else the first that fits
    (automatic); (None, why) when none does."""
    fitting = [g for g in gpus or () if gpu_fits(g)]
    for gpu in fitting:
        if given and gpu.get("uuid") == given:
            return gpu, "the GPU given to this node"
    if not fitting:
        return None, "no GPU this node's image runs on"
    if given:
        return fitting[0], f"automatic: the GPU given to this node ({given}) is not one it can use here"
    return fitting[0], "automatic: the first GPU this node's image runs on"


def is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def is_time(value):
    return is_number(value) and value >= 0


def is_count(value):
    return isinstance(value, int) and not isinstance(value, bool)


# A saved job's fields past its id, state, options and created: whether a value is one the node can use
JOB_FIELDS = {
    "progress": is_number, "step": is_count, "trained_steps": is_count,
    "started": lambda v: v is None or is_time(v), "finished": lambda v: v is None or is_time(v),
    "size": lambda v: v is None or is_count(v), "resume": lambda v: isinstance(v, bool),
    "error": lambda v: v is None or isinstance(v, str), "ref": lambda v: v is None or isinstance(v, str),
    "gpu": lambda v: v is None or isinstance(v, str), "resume_sh": lambda v: v is None or is_count(v),
    "resume_step": lambda v: v is None or is_count(v), "resume_rewrite": lambda v: isinstance(v, bool),
}


def read_job(path, job_id, adapter=TRAINERS["opensplat"]):
    """A job's saved record, checked; BadJobFile (or OSError, ValueError) when it can't be used."""
    with open(path) as f:
        job = json.load(f)
    if not isinstance(job, dict) or job.get("id") != job_id or job.get("state") not in TRANSITIONS.keys() | set(
        FINISHED
    ):
        raise BadJobFile("not a job record")
    if not isinstance(job.get("options"), dict) or set(job["options"]) - adapter.options.keys():
        raise BadJobFile("its options are not ones the node knows")
    if not is_time(job.get("created")):
        raise BadJobFile("it has no creation time")
    for name, value in job["options"].items():
        kind = adapter.options[name][1]
        if kind in (bool, str):
            fits = isinstance(value, kind)
        else:
            fits = is_number(value) and (kind is float or is_count(value))
        if not fits:
            raise BadJobFile(f"its option {name} is not a {kind.__name__}")
    job.pop("canceling", None)  # an internal flag that 0.2.1 and earlier saved
    for name, default in (("progress", 0), ("step", 0), ("started", None), ("finished", None), ("error", None),
                          ("size", None), ("resume", False), ("ref", None)):
        job.setdefault(name, default)
    # The fields the node reads, of the type it reads them as: one that is not would stop the queue (expire, sorting)
    for name, fits in JOB_FIELDS.items():
        if name in job and not fits(job[name]):
            raise BadJobFile(f"its {name} is not what the node reads")
    return job


class Node:
    HEARTBEAT_LIMIT = 300  # seconds without a beat from the worker before /health says it is stuck

    def __init__(self, data_dir, trainer, keep_hours=48, stall_minutes=STALL_MINUTES, kind="opensplat"):
        self.adapter = TRAINERS[kind]
        self.jobs_dir = os.path.join(data_dir, "jobs")
        self.trash_dir = os.path.join(data_dir, "trash")
        self.broken_dir = os.path.join(data_dir, "broken")
        self.trainer = trainer
        self.keep_seconds = keep_hours * 3600
        self.stall_seconds = stall_minutes * 60
        self.grace = GRACE_SECONDS
        self.kill_wait = KILL_WAIT
        self.on_worker_death = None
        self.lock = threading.Condition()
        self.trainer_said = None
        # The jobs' state, changed only under the lock
        self.jobs = {}
        self.queue = []
        self.cancel_requested = set()
        self.delete_requested = set()
        self.reserved = 0  # bytes of free space that uploads in progress count on
        self.process = None
        self.stopping = False
        self.worker_died = False
        self.heartbeat = time.monotonic()
        # The GPU as nvidia-smi last read it, changed only in refresh_gpu
        self.gpu_lock = threading.Lock()
        self.gpu = None
        self.gpu_at = None
        self.gpu_refreshing = False
        self.job_gpu = None  # the UUID of the GPU the running job trains on, when the node chose one
        for folder in (self.jobs_dir, self.trash_dir, self.broken_dir):
            os.makedirs(folder, exist_ok=True)
        self.load()
        self.worker = threading.Thread(target=self.run_worker, daemon=True)
        self.worker.start()
        threading.Thread(target=self.watch, daemon=True).start()

    # Jobs on disk

    def path(self, job_id, *names):
        return os.path.join(self.jobs_dir, job_id, *names)

    def save(self, job):
        tmp = self.path(job["id"], "job.json.tmp")
        with open(tmp, "w") as f:
            json.dump(job, f)
        os.replace(tmp, self.path(job["id"], "job.json"))

    def discard(self, path):
        """Move a file or folder into trash/, deleted later by the worker outside the lock (a rename is instant)."""
        try:
            os.replace(path, os.path.join(self.trash_dir, uuid.uuid4().hex))
        except FileNotFoundError:
            pass

    def empty_trash(self):
        for name in os.listdir(self.trash_dir):
            target = os.path.join(self.trash_dir, name)
            if os.path.isdir(target) and not os.path.islink(target):
                shutil.rmtree(target, ignore_errors=True)
            else:
                try:
                    os.remove(target)
                except OSError:
                    pass

    def load(self):
        """The jobs a previous run left: the queued ones wait again, the one that was running has failed."""
        with self.lock:
            self.load_jobs()

    def load_jobs(self):
        for job_id in sorted(os.listdir(self.jobs_dir)):
            folder = self.path(job_id)
            if not os.path.exists(os.path.join(folder, "job.json")):
                self.discard(folder)  # an upload that never finished
                continue
            try:
                job = read_job(os.path.join(folder, "job.json"), job_id, self.adapter)
            except (OSError, ValueError, BadJobFile) as e:
                log(f"Job {job_id}: its job.json can't be used ({e}); moved to broken/")
                try:
                    os.replace(folder, os.path.join(self.broken_dir, job_id))
                except OSError as e:
                    log(f"Job {job_id}: could not be moved to broken/ either ({e})")
                continue
            self.jobs[job_id] = job
            if job["state"] == RUNNING:
                try:
                    self.transition(job_id, FAILED, error="The splat node restarted while this job was training")
                except OSError as e:
                    log(f"Job {job_id}: its failure could not be saved ({e})")
        self.queue = [j["id"] for j in sorted(self.jobs.values(), key=lambda j: j["created"]) if j["state"] == QUEUED]

    # The only place a job's state changes

    def transition(self, job_id, state, **fields):
        """Move a job to a new state (called with the lock held), save it and wake whoever waits.

        The new state is in memory before it is saved: a save that fails (a full disk) raises, but the job has
        still moved on, so nothing stays "running" for it; its file then says so until the next start.
        """
        job = self.jobs[job_id]
        if state not in TRANSITIONS.get(job["state"], ()):
            raise IllegalTransition(f"Job {job_id} can't go from {job['state']} to {state}")
        job.update(fields, state=state)
        if job_id in self.queue:
            self.queue.remove(job_id)
        if state == RUNNING:
            job["started"] = time.time()
        if state in FINISHED:
            job["finished"] = time.time()
            self.cancel_requested.discard(job_id)
            # Only the result and the log are kept: not the dataset, nor the folder the trainer extracted it to
            folder = self.path(job_id)
            for name in os.listdir(folder):
                if name not in KEPT_FILES or (name == MODEL and state != COMPLETED):
                    self.discard(os.path.join(folder, name))
            if state == COMPLETED:
                # The model's steps, as a client records them (it continues from them)
                # (a trainer may print no progress for its last steps)
                job.update(progress=100, size=os.path.getsize(self.path(job_id, MODEL)),
                           trained_steps=job["options"]["steps"], step=job["options"]["steps"])
        self.lock.notify_all()
        self.save(job)

    def public(self, job):
        out = dict(job, options=dict(job["options"]))
        out["position"] = self.queue.index(job["id"]) + 1 if job["id"] in self.queue else None
        return out

    def get(self, job_id):
        job = self.jobs.get(job_id) if JOB_ID.match(job_id) else None
        if job is None:
            raise Refused(404, "No such job")
        return job

    # The API's actions

    def create(self, options, stream, length, ref=None, gpu=None):
        need = int(length * DISK_FACTOR)
        with self.lock:
            if need > shutil.disk_usage(self.jobs_dir).free - self.reserved:
                raise Refused(507, "Not enough disk space on the splat node")
            self.reserved += need
        job_id = uuid.uuid4().hex
        try:
            os.makedirs(self.path(job_id))
            dataset = self.path(job_id, DATASET_ZIP)
            with open(dataset, "wb") as f:
                left = length
                while left > 0:
                    data = stream.read(min(CHUNK, left))
                    if not data:
                        raise Refused(400, "The upload ended early")
                    f.write(data)
                    left -= len(data)
            resume = check_dataset(dataset)
            # What it unpacks to, against the disk left once the other uploads' reservations are kept
            with zipfile.ZipFile(dataset) as z:
                expanded = sum(info.file_size for info in z.infolist())
            with self.lock:
                free = shutil.disk_usage(self.jobs_dir).free - (self.reserved - need)
            if expanded > free:
                raise Refused(507, "Not enough disk space on the splat node to unpack the dataset")
            model = extract_resume(dataset, self.path(job_id, RESUME), free) if resume else None
            kept = self.adapter.check_job(options, model)
            job = {
                "id": job_id, "state": QUEUED, "options": options, "progress": 0, "step": 0,
                "created": time.time(), "started": None, "finished": None, "error": None, "size": None,
                "resume": resume, "ref": ref, "gpu": gpu, **kept,
            }
            self.save(job)
        except BaseException:
            with self.lock:
                self.discard(self.path(job_id))
            raise
        finally:
            with self.lock:
                self.reserved -= need
        with self.lock:
            self.jobs[job_id] = job
            self.queue.append(job_id)
            self.lock.notify_all()
            return self.public(job)

    def cancel(self, job_id):
        with self.lock:
            job = self.get(job_id)
            if job["state"] == QUEUED:
                self.transition(job_id, CANCELED)
            elif job["state"] == RUNNING:
                # The worker stops the trainer, then finishes the job
                self.cancel_requested.add(job_id)
                self.lock.notify_all()
            return self.public(job)

    def delete(self, job_id):
        """Cancel the job and delete its files; a running job's files go once its trainer has stopped."""
        with self.lock:
            job = self.get(job_id)
            if job["state"] == QUEUED:
                self.transition(job_id, CANCELED)
            del self.jobs[job_id]
            if job["state"] == RUNNING:
                self.cancel_requested.add(job_id)
                self.delete_requested.add(job_id)
                # Its folder stays for the trainer until it stops; without job.json a restart meanwhile drops it
                self.discard(self.path(job_id, "job.json"))
                self.lock.notify_all()
            else:
                self.discard(self.path(job_id))

    def info(self):
        # The trainer and the GPU are asked outside the lock: a slow nvidia-smi must not hold up the jobs
        with self.lock:
            running = [j["id"] for j in self.jobs.values() if j["state"] == RUNNING]
            queued = len(self.queue)
        trainer = self.trainer_version()
        if trainer and VARIANT == "legacy":
            trainer += " (legacy GPUs)"
        return {
            "name": "SplatMe splat node", "version": VERSION, "trainer": trainer,
            "trainer_kind": self.adapter.kind, "variant": VARIANT, "supports": {**self.adapter.supports, "gpu": True},
            "continue_from": {"properties": list(SPLAT_PROPERTIES), "sh_degrees": list(self.adapter.continue_sh)},
            **self.gpus_answer(self.gpu_reading(bool(running))),
            "running": running[0] if running else None, "queued": queued,
            "options": {n: describe_option(s) for n, s in self.adapter.options.items()},
        }

    def gpus_answer(self, gpus):
        """/info's GPUs: gpu, the one a job trains on (the running one's, else the one automatic picks: what an
        older SplatMe shows), and gpus, every GPU with whether this node's image runs on it."""
        gpus = gpus or []
        running = [g for g in gpus if g.get("uuid") and g.get("uuid") == self.job_gpu]
        shown = running[0] if running else (pick_gpu(gpus)[0] or (gpus[0] if gpus else None))
        return {"gpu": shown, "gpus": [dict(g, compatible=gpu_fits(g)) for g in gpus]}

    def health(self):
        silent = time.monotonic() - self.heartbeat
        ok = self.worker.is_alive() and not self.worker_died and silent < self.HEARTBEAT_LIMIT
        return {"ok": ok, "worker_silent_seconds": round(silent)}

    def gpu_reading(self, busy):
        """The GPU's last reading, renewed once it is GPU_REFRESH old: in the background when there is a reading to
        answer with meanwhile or a job trains (nvidia-smi is then slow), else at once (it is quick when idle)."""
        with self.gpu_lock:
            reading = self.gpu
            due = not self.gpu_refreshing and (self.gpu_at is None or time.monotonic() - self.gpu_at >= GPU_REFRESH)
            if due:
                self.gpu_refreshing = True
        if due and (reading is not None or busy):
            threading.Thread(target=self.refresh_gpu, args=(busy,), daemon=True).start()
        elif due:
            reading = self.refresh_gpu(busy)
        return reading

    def refresh_gpu(self, busy):
        """Asks nvidia-smi. No answer while a job trains keeps the last reading; no answer when idle means no GPU."""
        try:
            reading = gpu_info()
        except Exception:  # noqa: BLE001 (gpu_info answers None itself; a reading must never end the thread silently)
            log("Reading the GPU failed:\n" + traceback.format_exc())
            reading = None
        with self.gpu_lock:
            if reading is not None or not busy:
                self.gpu = reading
            self.gpu_at = time.monotonic()
            self.gpu_refreshing = False
            return self.gpu

    def trainer_version(self):
        """The trainer's version, asked once (it loads libtorch, which takes seconds); a failure is asked again."""
        if self.trainer_said is None:
            try:
                out = subprocess.run(
                    [self.trainer, "--version"], capture_output=True, text=True, timeout=30, check=False
                )
                if out.returncode == 0 and out.stdout.strip():
                    said = out.stdout.strip().splitlines()[0]
                    # OpenSplat prints its version alone; LichtFeld its name and version
                    self.trainer_said = said if said.startswith(self.adapter.label) else f"{self.adapter.label} {said}"
            except (OSError, subprocess.SubprocessError):
                pass
        return self.trainer_said

    def stop(self):
        with self.lock:
            self.stopping = True
            self.lock.notify_all()

    # The worker: one job at a time

    def beat(self):
        self.heartbeat = time.monotonic()

    def run_worker(self):
        """The worker, supervised: if its loop ends other than by stop(), the node is told (main() exits)."""
        try:
            self.work()
        except BaseException:  # noqa: BLE001 (whatever ended the worker is logged before the node is told)
            log("The worker stopped:\n" + traceback.format_exc())
        if not self.stopping:
            self.died()

    def died(self):
        if not self.worker_died:
            self.worker_died = True
            if self.on_worker_death:
                self.on_worker_death()

    def watch(self):
        """The watchdog: a worker stuck somewhere it does not beat (a hung disk) ends the process too."""
        while not self.stopping and not self.worker_died:
            time.sleep(1)
            if not self.stopping and time.monotonic() - self.heartbeat > self.HEARTBEAT_LIMIT:
                log(f"The worker has not beaten for {self.HEARTBEAT_LIMIT} seconds")
                self.died()

    def work(self):
        self.empty_trash()  # what a previous run left
        while not self.stopping:
            self.beat()
            job_id = None
            try:
                job_id = self.next_job()
                if job_id is not None:
                    self.run_job(job_id)
                self.empty_trash()
            except TrainerStuck:
                raise
            except Exception as e:  # noqa: BLE001 (a job's failure must not end the worker)
                log(f"The worker's pass failed (job {job_id}):\n" + traceback.format_exc())
                if job_id is not None:
                    self.fail_quietly(job_id, f"The splat node failed: {e}")
                time.sleep(1)  # an error that repeats does not spin

    def next_job(self):
        """The next job to train, moved to running; None when there is none yet (after a short wait)."""
        with self.lock:
            self.expire()
            if not self.queue:
                self.lock.wait(5)
                return None
            job_id = self.queue[0]
            try:
                self.transition(job_id, RUNNING)  # takes it off the queue
            except Exception as e:  # noqa: BLE001 (saving it failed: the job fails, the worker goes on)
                log(f"Job {job_id} could not start:\n" + traceback.format_exc())
                self.fail_quietly(job_id, f"The splat node failed: {e}")
                return None
            return job_id

    def fail_quietly(self, job_id, error):
        """Fail a job that is still running after an error; never raises (it runs where errors are handled)."""
        try:
            with self.lock:
                job = self.jobs.get(job_id)
                if job is not None and job["state"] == RUNNING:
                    self.transition(job_id, FAILED, error=error)
        except Exception:  # noqa: BLE001
            log(f"Job {job_id} could not be marked failed:\n" + traceback.format_exc())

    def command(self, job):
        return self.adapter.command(self.trainer, self.path(job["id"]), job)

    def run_job(self, job_id):
        with self.lock:
            # Canceled or deleted between being picked and starting
            if job_id in self.cancel_requested:
                self.finish_job(job_id, CANCELED)
                return
            job = self.jobs[job_id]
        folder = self.path(job_id)
        # cause: CUDA's line that says why it failed, kept apart: the stack trace after it outgrows the tail
        output = {"tail": b"", "last": time.monotonic(), "cause": b""}
        code = None
        try:
            with open(os.path.join(folder, "log.txt"), "wb") as log_file:
                why = self.unpack(job_id, log_file)
                if why is None and job.get("resume"):
                    why = self.adapter.prepare(folder, job, self.beat)
                if why is None:
                    why = self.interrupted(job_id)  # canceled, or the node stopping, while it unpacked or rewrote
                if why is None:
                    output["last"] = time.monotonic()
                    why, code = self.train(job_id, job, folder, log_file, output)
                if why is None and code == 0:
                    why = self.adapter.collect(folder)
        finally:
            self.job_gpu = None  # however the job ends: a trainer that could not start included
        with self.lock:
            self.process = None
            if why == CANCELED:
                self.finish_job(job_id, CANCELED)
            elif why is not None:
                self.finish_job(job_id, FAILED, why)
            elif code == 0 and os.path.isfile(os.path.join(folder, MODEL)):
                self.finish_job(job_id, COMPLETED)
            else:
                said, cause = (output[k].decode("utf-8", "replace") for k in ("tail", "cause"))
                self.finish_job(job_id, FAILED, explain(code, said, self.adapter, cause))

    def gpu_environment(self, job, folder, log_file):
        """The trainer's environment. With several GPUs (the container has them all; a trainer trains on one), its
        CUDA_VISIBLE_DEVICES names the job's GPU (pick_gpu), and the job's log says which and why."""
        env = self.adapter.environment(folder)
        try:
            gpus = gpu_info()
        except Exception:  # noqa: BLE001 (no reading: the last one, as when nvidia-smi answers nothing)
            log("Reading the GPUs failed:\n" + traceback.format_exc())
            gpus = None
        if gpus is None:
            # nvidia-smi timed out or failed (it is slow under load): the node's last reading still names the GPUs
            with self.gpu_lock:
                gpus = self.gpu
            if not gpus:
                note(log_file, "nvidia-smi gave no reading of the GPUs: the trainer finds its GPU itself")
                return env
            note(log_file, "nvidia-smi gave no reading of the GPUs: the node's last reading is used")
        self.job_gpu = None
        if len(gpus) < 2:
            return env
        gpu, why = pick_gpu(gpus, job.get("gpu"))
        if gpu is None:
            note(log_file, f"There is {why}: the trainer finds its GPU itself")
            return env
        self.job_gpu = gpu["uuid"]
        note(log_file, f"Training on GPU {gpu['index']}, {gpu['name']} ({why})")
        return dict(env or os.environ, CUDA_VISIBLE_DEVICES=gpu["uuid"])

    def train(self, job_id, job, folder, log_file, output):
        """Runs the trainer until it ends or is stopped: (why it was stopped, or None; its exit code)."""
        terminal = None
        if self.adapter.uses_terminal:
            try:
                terminal = pty.openpty()
                # Wide enough that its progress line never wraps
                fcntl.ioctl(terminal[1], termios.TIOCSWINSZ, struct.pack("HHHH", 50, 250, 0, 0))
            except OSError as e:
                for fd in terminal or ():
                    os.close(fd)
                return f"The splat node could not open a terminal for the trainer: {e}", None
        try:
            out = terminal[1] if terminal else subprocess.PIPE
            # Its own process group: a stop reaches whatever the trainer started
            process = subprocess.Popen(
                self.command(job), cwd=folder, stdin=subprocess.DEVNULL, stdout=out, stderr=subprocess.STDOUT,
                start_new_session=True, env=self.gpu_environment(job, folder, log_file),
            )
        except BaseException:
            if terminal:
                os.close(terminal[0])  # no trainer to read
            raise
        finally:
            if terminal:
                os.close(terminal[1])  # the trainer has it; the master sees the end once it exits
        source = terminal[0] if terminal else process.stdout.fileno()
        with self.lock:
            self.process = process
        reader = threading.Thread(target=self.read_output, args=(job_id, job, source, log_file, output), daemon=True)
        reader.start()
        try:
            why = self.supervise(job_id, process, output)
            # What the trainer started and left behind (it would hold the GPU into the next job, and the output)
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except (ProcessLookupError, PermissionError):
                pass
            reader.join(10)  # the output ends with the last of them
        finally:
            if terminal:
                os.close(terminal[0])
            elif process.stdout:
                process.stdout.close()
        return why, process.returncode

    def unpack(self, job_id, log_file):
        """The job's zip unpacked into dataset/ for the trainer, then the zip deleted (its space is needed for the
        training). Answers why the job ends instead (canceled, the node stopping, the zip unusable), or None.

        The trainer is given the folder, not the zip: OpenSplat's zip reader (miniz) refuses a zip between 2 GiB and
        about 4.29 GB whose entries past 2 GiB have ZIP64 offsets, which is how WebODM's export writes them. Python's
        zipfile reads them. The names were checked at upload (check_dataset); they are checked again here.
        """
        zip_path = self.path(job_id, DATASET_ZIP)
        root = os.path.realpath(self.path(job_id, DATASET))
        started = time.monotonic()
        try:
            with zipfile.ZipFile(zip_path) as z:
                # resume.ply was taken out at upload; the trainer is given it as an argument
                infos = [info for info in z.infolist() if not info.is_dir() and info.filename != RESUME]
                size = sum(info.file_size for info in infos)
                note(log_file, f"Unpacking the dataset: {len(infos)} files, {size / 1e6:.0f} MB")
                with self.lock:
                    if size > shutil.disk_usage(self.jobs_dir).free - self.reserved:
                        return "Not enough disk space on the splat node to unpack the dataset"
                for info in infos:
                    why = self.interrupted(job_id)
                    if why is not None:
                        return why
                    self.unpack_file(z, info, root)
            os.remove(zip_path)
        except OSError as e:
            if e.errno == errno.ENOSPC:
                return "Not enough disk space on the splat node to unpack the dataset"
            return f"The dataset could not be unpacked: {e}"
        except (zipfile.BadZipFile, zlib.error, EOFError, NotImplementedError) as e:
            return f"The dataset could not be unpacked: {e}"
        note(log_file, f"Unpacked in {time.monotonic() - started:.0f} s")
        return None

    def unpack_file(self, z, info, root):
        target = os.path.realpath(os.path.join(root, info.filename))
        if not target.startswith(root + os.sep):
            raise zipfile.BadZipFile(f"unsafe file name: {info.filename}")
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with z.open(info) as src, open(target, "wb") as dst:
            while True:
                data = src.read(CHUNK)
                if not data:
                    break
                dst.write(data)
                self.beat()

    def interrupted(self, job_id):
        """Why a running job must stop now (canceled, or the node stopping), or None."""
        with self.lock:
            if job_id in self.cancel_requested:
                return CANCELED
            if self.stopping:
                return "The splat node was stopped while this job was training"
        return None

    def finish_job(self, job_id, state, error=None):
        """The end of a job the worker ran (lock held): a deleted job's folder goes, the others are finished."""
        if job_id in self.delete_requested:
            self.delete_requested.discard(job_id)
            self.cancel_requested.discard(job_id)
            self.discard(self.path(job_id))
        else:
            self.transition(job_id, state, error=error)

    def supervise(self, job_id, process, output):
        """Wait for the trainer, stopping it when asked or when it goes silent. Answers why it was stopped."""
        why, term_sent, kill_sent = None, None, None
        while True:
            try:
                process.wait(timeout=0.2)
                return why
            except subprocess.TimeoutExpired:
                pass
            self.beat()
            now = time.monotonic()
            if why is None:
                why = self.interrupted(job_id)
                if why is None and now - output["last"] > self.stall_seconds:
                    minutes = max(1, round(self.stall_seconds / 60))
                    why = f"The trainer printed nothing for {minutes} minutes and was stopped"
            if why is not None and term_sent is None:
                self.signal(process, signal.SIGTERM)
                term_sent = now
            elif term_sent is not None and now - term_sent > self.grace:
                self.signal(process, signal.SIGKILL)
                kill_sent = kill_sent or now
                if now - kill_sent > self.kill_wait:
                    self.fail_quietly(job_id, "The trainer could not be stopped: the splat node restarts")
                    raise TrainerStuck(f"Job {job_id}: the trainer is still there {self.kill_wait} s after SIGKILL")

    @staticmethod
    def signal(process, sig):
        try:
            os.killpg(process.pid, sig)
        except (ProcessLookupError, PermissionError):
            pass

    def read_output(self, job_id, job, source, log_file, output):
        """The trainer's output into its log, its progress into the job; never raises (a full disk included)."""
        last_saved, understood, warned = 0, False, False

        def read():
            try:
                return os.read(source, 65536)
            except OSError as e:
                if e.errno == errno.EIO:
                    return b""  # a terminal whose trainer has exited
                raise

        try:
            for line, complete in segments(read):
                # A terminal's line comes with its colours and padded to its width
                line = ANSI.sub(b"", line).rstrip() if self.adapter.uses_terminal else line
                output["last"] = time.monotonic()
                if complete:
                    output["tail"] = (output["tail"] + line + b"\n")[-4096:]
                    if not output["cause"] and CAUSE.search(line.decode("utf-8", "replace")):
                        output["cause"] = line[:500] + b"\n"
                    try:
                        log_file.write(line + b"\n")
                        log_file.flush()
                    except OSError:
                        pass
                step = self.adapter.step_of(line, job)
                if step is None:
                    if complete and self.adapter.looks_like_a_step(line) and not warned:
                        # The trainer's wording changed (tests/ holds its output from the pinned commit)
                        log(f"Job {job_id}: a step line the node does not understand: {line[:200]!r}")
                        warned = True
                    continue
                understood = True
                with self.lock:
                    job_now = self.jobs.get(job_id)
                    if job_now is None or job_now["state"] != RUNNING:
                        continue
                    job_now["step"], job_now["progress"] = step
                    if time.monotonic() - last_saved > 5:
                        last_saved = time.monotonic()
                        try:
                            self.save(job_now)
                        except OSError as e:
                            log(f"Job {job_id}: its progress could not be saved ({e})")
        except Exception:  # noqa: BLE001
            log(f"Job {job_id}: its output could not be read:\n" + traceback.format_exc())
        if not understood:
            log(f"Job {job_id}: the trainer printed no step the node understands (no progress was shown)")

    def expire(self):
        """Forget the jobs that finished long ago (called with the lock held); their folders go to the trash."""
        now = time.time()
        for job in list(self.jobs.values()):
            if job["state"] in FINISHED and now - (job["finished"] or now) > self.keep_seconds:
                del self.jobs[job["id"]]
                self.discard(self.path(job["id"]))


class Handler(BaseHTTPRequestHandler):
    server_version = "SplatNode/" + VERSION
    protocol_version = "HTTP/1.1"
    timeout = SOCKET_TIMEOUT

    # (method, path, the method that answers it, whether it needs the token)
    ROUTES = (
        ("GET", r"/health", "health", False),
        ("GET", r"/info", "info", True),
        ("GET", r"/jobs", "list_jobs", True),
        ("POST", r"/jobs", "create_job", True),
        ("GET", r"/jobs/(?P<job_id>[^/]+)", "get_job", True),
        ("DELETE", r"/jobs/(?P<job_id>[^/]+)", "delete_job", True),
        ("POST", r"/jobs/(?P<job_id>[^/]+)/cancel", "cancel_job", True),
        ("GET", r"/jobs/(?P<job_id>[^/]+)/log", "send_log", True),
        ("GET", r"/jobs/(?P<job_id>[^/]+)/result", "send_result", True),
    )
    ROUTES = tuple((method, re.compile(path + r"/?\Z"), name, auth) for method, path, name, auth in ROUTES)

    def log_message(self, fmt, *args):
        log(fmt % args)

    def start_response(self, status, headers):
        self.started = True
        self.send_response(status)
        for name, value in headers.items():
            self.send_header(name, value)
        self.end_headers()

    def send_body(self, data):
        if self.command != "HEAD":
            self.wfile.write(data)

    def send_json(self, status, body, headers=()):
        data = json.dumps(body).encode()
        self.start_response(status, {"Content-Type": "application/json", "Content-Length": str(len(data)), **dict(headers)})
        self.send_body(data)

    def handle_request(self):
        self.started = False
        url = urlsplit(self.path)
        params = dict(parse_qsl(url.query))
        method = "GET" if self.command == "HEAD" else self.command
        try:
            matches = [(m, r.match(url.path), name, auth) for m, r, name, auth in self.ROUTES if r.match(url.path)]
            if not matches:
                raise Refused(404, "Not found")
            route = next(((match, name, auth) for m, match, name, auth in matches if m == method), None)
            if route is None:
                allowed = sorted({m for m, *_ in matches} | ({"HEAD"} if any(m == "GET" for m, *_ in matches) else set()))
                return self.send_json(405, {"error": "Method not allowed"}, {"Allow": ", ".join(allowed)})
            match, name, auth = route
            token = self.server.token
            if auth and token:
                given = self.headers.get("Authorization", "")
                if not hmac.compare_digest(given.encode(), ("Bearer " + token).encode()):
                    raise Refused(401, "Wrong or missing token")
            return getattr(self, name)(params, **match.groupdict())
        except Refused as e:
            self.answer_error(e.status, e.message)
        except (BrokenPipeError, ConnectionResetError):
            log(f"{self.command} {url.path}: the client hung up before its answer")
            self.close_connection = True
        except Exception as e:  # noqa: BLE001 (every request is answered)
            log(f"{self.command} {url.path} failed:\n" + traceback.format_exc())
            full = isinstance(e, OSError) and e.errno == errno.ENOSPC
            self.answer_error(507 if full else 500, f"The splat node failed: {e}")

    def answer_error(self, status, message):
        # A refused upload's body has not been read: the connection can't be reused
        self.close_connection = True
        if self.started:
            return  # the answer had begun: the closed connection tells the client
        try:
            self.send_json(status, {"error": message})
        except OSError:
            pass  # the client is gone

    do_GET = do_HEAD = do_POST = do_PUT = do_PATCH = do_DELETE = handle_request

    # The answers

    def health(self, params):
        status = self.server.node.health()
        self.send_json(200 if status["ok"] else 503, status)

    def info(self, params):
        self.send_json(200, self.server.node.info())

    def list_jobs(self, params):
        node = self.server.node
        ref = params.get("ref")
        with node.lock:
            jobs = [node.public(j) for j in sorted(node.jobs.values(), key=lambda j: j["created"])
                    if ref is None or j.get("ref") == ref]
        self.send_json(200, jobs)

    def create_job(self, params):
        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            raise Refused(411, "Content-Length is required") from None
        if length <= 0:
            raise Refused(400, "The request has no dataset")
        ref = params.pop("ref", None)
        if ref is not None and not REF.match(ref):
            raise Refused(400, "ref must be 1 to 64 letters, digits, - or _")
        gpu = params.pop("gpu", None) or None  # the GPU SplatMe gives the job (its UUID); none: automatic
        if gpu is not None and not GPU_UUID.match(gpu):
            raise Refused(400, "gpu must be a GPU's UUID, as nvidia-smi gives it (GPU-...)")
        options = parse_options(params, self.server.node.adapter)
        self.send_json(201, self.server.node.create(options, self.rfile, length, ref, gpu))

    def get_job(self, params, job_id):
        node = self.server.node
        with node.lock:
            job = node.public(node.get(job_id))
        self.send_json(200, job)

    def delete_job(self, params, job_id):
        self.server.node.delete(job_id)
        self.send_json(200, {"deleted": True})

    def cancel_job(self, params, job_id):
        self.send_json(200, self.server.node.cancel(job_id))

    def send_log(self, params, job_id):
        node = self.server.node
        with node.lock:
            node.get(job_id)
        try:
            offset = max(0, int(params.get("offset", 0)))
        except ValueError:
            raise Refused(400, "offset must be a number") from None
        try:
            with open(node.path(job_id, "log.txt"), "rb") as f:
                f.seek(offset)
                data = f.read(4 * CHUNK)
        except OSError:
            data = b""
        self.start_response(200, {
            "Content-Type": "text/plain; charset=utf-8", "Content-Length": str(len(data)),
            "X-Log-Offset": str(offset + len(data)),
        })
        self.send_body(data)

    def send_result(self, params, job_id):
        node = self.server.node
        with node.lock:
            state = node.get(job_id)["state"]
        if state != COMPLETED:
            raise Refused(409, f"The job has no result: it is {state}")
        try:
            f = open(node.path(job_id, MODEL), "rb")  # noqa: SIM115 (closed below, once sent)
        except OSError:
            raise Refused(404, "The result was deleted") from None
        with f:
            self.start_response(200, {
                "Content-Type": "application/octet-stream", "Content-Length": str(os.fstat(f.fileno()).st_size),
                "Content-Disposition": 'attachment; filename="model.ply"',
            })
            if self.command != "HEAD":
                shutil.copyfileobj(f, self.wfile, CHUNK)


MAX_CONNECTIONS = 128  # connections served at once: past it one is answered 503 and closed at once (high enough that a few idle sockets cannot lock SplatMe out)


class Server(ThreadingHTTPServer):
    """One thread a connection, at most MAX_CONNECTIONS of them: clients that send slowly (or never finish) hold
    a thread each until the socket's timeout, and without a limit they could hold the node's memory and threads."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.slots = threading.BoundedSemaphore(MAX_CONNECTIONS)

    def process_request(self, request, client_address):
        if not self.slots.acquire(blocking=False):
            try:
                request.sendall(b"HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")
            except OSError:
                pass
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, client_address)
        except BaseException:
            self.slots.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.slots.release()


def make_server(host, port, data_dir, trainer, token="", keep_hours=48, stall_minutes=STALL_MINUTES, kind="opensplat"):
    server = Server((host, port), Handler)
    server.daemon_threads = True
    server.node = Node(data_dir, trainer, keep_hours, stall_minutes, kind)
    server.token = token
    return server


def setting(env, name, default, minimum):
    """A number from the environment: empty or unset is the default, and so is a wrong value, which is logged."""
    text = env.get(name, "").strip()
    if not text:
        return default
    try:
        value = float(text)
    except ValueError:
        value = None
    if value is None or not math.isfinite(value) or value < minimum:
        log(f"{name}={text!r} is not a number of at least {minimum}: {default} is used")
        return default
    return value


def main():
    env = os.environ
    token = env.get("SPLATNODE_TOKEN", "")
    kind = env.get("SPLATNODE_TRAINER_KIND", "").strip() or "opensplat"
    if kind not in TRAINERS:
        # A setting no job could run with: stopping says so at once, where a running node would fail every job
        log(f"SPLATNODE_TRAINER_KIND={kind!r} is not a trainer this node has ({', '.join(sorted(TRAINERS))})")
        sys.exit(2)
    server = make_server(
        "0.0.0.0", int(env.get("SPLATNODE_PORT", "3100")), env.get("SPLATNODE_DATA", "/var/splatnode"),
        env.get("SPLATNODE_TRAINER", "").strip() or TRAINERS[kind].program, token,
        setting(env, "SPLATNODE_KEEP_HOURS", 48, 1), setting(env, "SPLATNODE_STALL_MINUTES", STALL_MINUTES, 1), kind,
    )
    if not token:
        log("SPLATNODE_TOKEN is not set: anyone who can reach this port can use the GPU")

    def worker_died():
        # Crash-only: Docker starts the node again, and the start fails the job that was running
        log("The worker has stopped: exiting so the node is started again")
        os._exit(70)

    server.node.on_worker_death = worker_died

    def stop(*_):
        server.node.stop()
        threading.Thread(target=server.shutdown, daemon=True).start()

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    log(f"Splat node {VERSION} ({TRAINERS[kind].label}) on port {server.server_address[1]}")
    server.serve_forever()
    # The worker stops the trainer (SIGTERM, then SIGKILL) and finishes its job before the process ends
    server.node.worker.join(GRACE_SECONDS + 5)


if __name__ == "__main__":
    main()
