---
name: legacy-node-check
description: Check the legacy splat node (node/legacy.args, for GTX 10 series and other GPUs before Turing) on a machine with such a GPU - the install picking it, a real training, its time, GPU memory and log. Use when working on a machine with a GTX 10 card, or when the legacy node changes before a release.
---

# The legacy splat node checked on a GTX 10

Upcoming-changes "31. A legacy splat node for GTX 10 series GPUs" has the background: the node was built and
checked on an RTX 50, which cannot run it (it fails there with "no kernel image", as it should). The release
waits on a real training on a GTX 10 (compute capability 6.1). The image is not published yet, so it is built
here from the checkout. Memory from the dev machine is not on this one: ask the user for the dev stack's login.

## 1. The machine

Report each reading to the user before going on.

```bash
nvidia-smi --query-gpu=name,compute_cap,driver_version,memory.total --format=csv
docker run --rm --gpus all nvidia/cuda:12.6.3-base-ubuntu24.04 nvidia-smi -L
```

- The compute capability must be 6.x (6.1 for a GTX 1050 to 1080 Ti).
- The legacy image needs a driver for CUDA 12.6: 560 or later on GeForce. An older driver is the user's to
  upgrade (system-wide: ask first).
- The second command checks Docker's NVIDIA runtime (the NVIDIA Container Toolkit). On WSL, the host's
  `nvidia-smi` is `/usr/lib/wsl/lib/nvidia-smi`.
- Set up the repo's host tools as CLAUDE.md's Dev environment says (`.venv`, `npm ci`), and run the node's tests:
  `python3 -m unittest discover -s node/tests -t node`.

## 2. Build the legacy image

The build takes a while (CUDA devel image, libtorch download, OpenSplat compile) and the image is about 8 GB:
run it in the background. Its libtorch check must pass for 60, 61 and 70.

```bash
docker build $(grep -v '^#' node/legacy.args | sed 's/^/--build-arg /') -t splatme-node-legacy:dev node
```

## 3. The install, as a user runs it

Against a throwaway WebODM, never a stack the user runs, or with no WebODM at all (the script then prints the
address and token to enter by hand). Point it at the local image and a scratch folder and project:

```bash
SPLATNODE_IMAGE=splatme-node-legacy:dev SPLATNODE_DIR="$SCRATCH/splatnode" SPLATNODE_PROJECT=splatnode-check \
  setsid -w bash node/splatnode.sh install </dev/null
```

Expected:

- It says "This GPU (compute capability 6.1) is older than the GTX 16 and RTX 20 series: installing the legacy
  node.", and the GPU check passes.
- `curl -s -H "Authorization: Bearer <token>" http://localhost:<port>/info` (the token and port are in
  `$SCRATCH/splatnode/.env`; don't print the token) shows `variant: legacy`, the trainer "OpenSplat ... (legacy GPUs)"
  and `compute_cap` 6.1.
- `install --trainer opensplat` and `--trainer lichtfeld` are refused with the right message, before a download.

Uninstall with the same environment (`... node/splatnode.sh uninstall`) when done.

## 4. A training through SplatMe

Use the dev stack:

- Build its splat node image as the legacy one first. The stack builds `splatme-node:dev` only when it is missing,
  so the legacy build under that tag is the one it runs. Never `up --build splat-node` here: that would rebuild
  the standard image.
- LichtFeld Studio cannot run on this GPU, so leave it out with `SM_LICHTFELD=0`.
- If ODX's GPU image fails on this card, `SM_GPU=0` runs the processing node on the CPU. That also drops the splat
  node: then run the node from step 3 instead, and enter its address in SplatMe → Node Settings.

```bash
docker tag splatme-node-legacy:dev splatme-node:dev
SM_LICHTFELD=0 dev/webodm.sh up
```

Process a small task (about 20 to 80 photos, default options). Then train it from SplatMe → Tasks with the Draft
preset, and again with the default one if Draft works. While each runs, sample the GPU memory:

```bash
nvidia-smi --query-gpu=memory.used,memory.total,utilization.gpu --format=csv -l 5
```

Record for the user:

- the GPU and its memory, the driver, the photos and Image Size;
- each training's steps, time and peak GPU memory;
- whether the model shows in the task's 3D view;
- the node's log (`docker logs sm-splat-node`, or the throwaway node's container), with any error;
- an out-of-memory failure, if one happens: it should be worded as such (the 1060's 6 GB and the 1050's 2 to
  4 GB are likely to hit it at large Image Sizes). Try a smaller Image Size and note where it trains.

## 5. Afterwards

- Write the results into upcoming-changes "31." ("Live (date, GTX ...)"), and update Up next 0.
- Fix whatever failed on its own branch, with a test that makes the failure happen (CLAUDE.md's splat node rules).
  A change to the Dockerfile, `legacy.args` or `splatnode.py` raises the node's `VERSION`.
- Put the dev stack back: `docker rmi splatme-node:dev` before going back to the standard node on a newer GPU.
  Delete the scratch folder and the throwaway node.
- Still left for the release after this: the new ghcr.io package `splatme-node-legacy` made public after its first
  push (the user does this; the publish job checks it).
