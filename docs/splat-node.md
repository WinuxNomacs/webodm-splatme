# The Splat Node

**With the script**, [node/splatnode.sh](https://github.com/WinuxNomacs/webodm-splatme/blob/main/node/splatnode.sh)
([Install](install.md)): it writes a compose file and its `.env` (with the token, readable by its owner only) to
`~/splatnode` (`SPLATNODE_DIR`; `~/splatnode-<name>` with `--name`). The node's settings are read from that `.env`
only, not from variables of the same names in the shell. `status` says whether the node answers, and what to do when its image does not run on its GPU; `connect` adds
the node to SplatMe again (after installing SplatMe, or reinstalling WebODM, whose network the node then joins);
`connect --webodm <container>` connects a node installed `--standalone` to a WebODM on the same machine, after
asking, as the node then listens on that machine only (`--force` does not ask).

**For WebODM's native Windows app**, the node runs in Docker Desktop: [WebODM's Windows App](windows.md).

**Without the script**, from a checkout: `SPLATNODE_TOKEN=<a secret> docker compose -f node/compose.yml up -d`
runs OpenSplat's node (`--build` compiles the image instead: it downloads libtorch and compiles
[OpenSplat](https://github.com/WebODM/OpenSplat) v1.2.2 for CUDA 12.8, for GTX 16 and RTX 20 to RTX 50 series, and
needs about 27 GB of disk). For a GTX 10 series GPU, add `-f node/compose.legacy.yml` after
`-f node/compose.yml`: the [legacy node](#older-gpus-gtx-10-series), published or compiled the same way.

## Trainers

A node runs one trainer, chosen at install: `splatnode.sh install --trainer opensplat` (the default) or
`--trainer lichtfeld` (`--trainer opensplat-legacy` is OpenSplat for [older GPUs](#older-gpus-gtx-10-series)). `status` names it, and `upgrade` keeps it (but moves an OpenSplat node to the other OpenSplat image when its GPU
needs it: [Older GPUs](#older-gpus-gtx-10-series)); to change it, uninstall the node, then install
it again with the other, or install the other beside it.

**Both trainers on one machine**: `--name <name>` installs a node of its own beside the first, for example
`splatnode.sh install --name lichtfeld --trainer lichtfeld`. It gets its own folder (`~/splatnode-<name>`),
container (`splatnode-<name>`), name on WebODM's network (`http://splat-node-<name>:3100`) and port (the first free
one from 3100, unless `--port`). SplatMe lists it as `<name>`; the node installed without `--name` is listed under
its trainer's name. Every command takes the same `--name` to act on that node (`upgrade --name lichtfeld`,
`uninstall --name lichtfeld`), and `status` names the other nodes installed. On one GPU the nodes share it: two
trainings at once may run out of its memory. On a machine with several GPUs, assign each node its own
([Several GPUs](#several-gpus)).

| Trainer | Image (tagged with the node's version and `latest`) | On disk |
| --- | --- | --- |
| [OpenSplat](https://github.com/WebODM/OpenSplat) 1.2.2 | `ghcr.io/winuxnomacs/splatme-node` | 10.4 GB (a 4 GB download) |
| OpenSplat 1.2.2 for older GPUs | `ghcr.io/winuxnomacs/splatme-node-legacy` | 8.0 GB |
| [LichtFeld Studio](https://github.com/MrNeRF/LichtFeld-Studio) v0.5.4.3 | `ghcr.io/winuxnomacs/splatme-node-lichtfeld` | 1.4 GB |

LichtFeld Studio's first training on a GPU starts about 2 minutes late: it builds its GPU code for that GPU, then keeps it in the node's volume for the next ones.
[How It Works](how-it-works.md) describes how each trainer trains.

### Older GPUs (GTX 10 Series)

The nodes above run on GTX 16 and RTX 20 to RTX 50 series GPUs (compute capability 7.5 and later). For a GTX 10
series GPU (Pascal, 6.1; also 6.0 and Volta's 7.0), the install picks the legacy node by itself: the same OpenSplat,
built with CUDA 12.6 and the libtorch made for it. `--trainer opensplat-legacy` asks for it; the install refuses
it on a newer GPU, and refuses the other two on an older one: before downloading anything when the machine has
`nvidia-smi`, otherwise after the download, before the node starts. SplatMe and `status` show its trainer as "OpenSplat 1.2.2 (legacy GPUs)".

- OpenSplat only: LichtFeld Studio needs a GTX 16, RTX 20 or newer GPU.
- These GPUs are slower, and a GTX 1060 has 6 GB or less: lower the Image Size or Max Gaussians when a training
  runs out of memory.
- Needs an NVIDIA driver that runs CUDA 12.6 (560 or later; the other nodes need CUDA 12.8, 570 or later). The
  install and `upgrade` check it before downloading the image when the machine has `nvidia-smi`.
- A training that fails with "This node's image does not run on this GPU" says to run `splatnode.sh upgrade`,
  which moves the node to the image its GPU needs. On a LichtFeld Studio node it says to uninstall the node and
  install the legacy one.
- A node installed on one of these GPUs before the legacy node existed has the standard image, which can't train
  there: `splatnode.sh upgrade` moves it to the legacy image, keeping its jobs, token and port (and moves a legacy
  node to the standard image after a change to a newer GPU). `status` says when a node needs it.

### Several GPUs

A node can use every GPU on its machine, and trains each job on one of them. Left on **Automatic**, it uses the
first GPU its image runs on. With two or more GPUs, the node's box on **SplatMe → Node Settings** shows a warning
until a GPU is assigned: **Edit** the node and choose one under **GPU**, which offers only the GPUs the node's image
runs on. If the assigned GPU is no longer on the machine (removed, replaced, or lost until a reboot), it stays
assigned: trainings use the GPU the node picks meanwhile, and the box shows a warning until the GPU is back or
another is assigned. On such a machine, the job's log names the GPU it trains on.

Several GPUs have been checked only with a simulated second GPU so far: if you train on a machine with several,
please say how it went in the [issues](https://github.com/WinuxNomacs/webodm-splatme/issues).

- **Two trainings at once**: the node trains one job at a time. To train on two GPUs at once, install a second
  node (`splatnode.sh install --name <name>`) and assign each node its own GPU. On WebODM's machine the second
  node is added to SplatMe by itself; installed `--standalone`, add it with **Add a Splat Node**.
- **Mixed GPUs** (a GTX 10 with a newer card): the install picks the node for the newest GPU, then names the
  GPUs it can't train on and gives the command that installs the [legacy node](#older-gpus-gtx-10-series) beside
  it.
- A node installed with node 0.3.0 or earlier was given only the first GPU: `splatnode.sh upgrade` gives it every
  GPU. Assigning a GPU needs node 0.3.1 or later.

## Jobs

The node trains one job at a time and queues the others, and deletes a finished job after 48 hours
(`SPLATNODE_KEEP_HOURS`). A training whose trainer prints nothing for 30 minutes is stopped and fails with that
reason (`SPLATNODE_STALL_MINUTES`). Both are set in the node's `.env` (`~/splatnode/.env`), then `splatnode.sh upgrade`; a value that is not
a number, or is below 1, is logged and the default used. If the node's own worker stops or hangs, or a trainer
cannot be stopped, the node exits and Docker starts it again; the training it was running fails with a message.
`status` says how to start a node that is not running.

## API

Its API ([node/splatnode.py](https://github.com/WinuxNomacs/webodm-splatme/blob/main/node/splatnode.py)), with `Authorization: Bearer <token>`:

| Request | Does |
|---|---|
| `GET /health` | Whether the node works (no token needed): 503 when its worker has stopped |
| `GET /info` | The node, its trainer (`trainer`, its version; `trainer_kind`, `opensplat` or `lichtfeld`; `supports`, whether it takes `masks` and can `continue` a model; `continue_from`, the `properties` a model needs for it to continue it and the SH degrees it takes, `sh_degrees`: node 0.3.0; `variant`, `legacy` for the [legacy node](#older-gpus-gtx-10-series): node 0.3.1), its GPU (with its `compute_cap`: node 0.3.1), `gpus`: every GPU it can use (`index`, `uuid`, `name`, memory, `compute_cap`, and `compatible`: whether its image runs on it) and `gpu`, the one the running job uses or else the one it would pick (`supports.gpu`: node 0.3.1), its queue and the options a job accepts, each with its default and its `min` and `max`, its `choices`, or `"type": "bool"` |
| `POST /jobs?steps=7000` | Starts a job; the body is a WebODM splats training zip. Options, those of the node's trainer only (another is refused): OpenSplat's `steps`, `max_gaussians`, `sh_degree`, `downscale`, `densify_until` (node 0.2.3: OpenSplat's `--densify-until`, at most `steps` - 3,000); LichtFeld Studio's `steps`, `max_gaussians`, `sh_degree`, `strategy` (`mrnf`, `mcmc` or `igs+`), `exposure_correction` (`true` or `false`). Masks in the zip (`masks/<image's name>.png`, black is ignored) are applied. A zip that also holds `resume.ply` (a splat model, written by either trainer) continues that model: `steps` is then the total, and `resume_steps` gives the model's steps (needed unless OpenSplat wrote it, whose model says them). OpenSplat continues another trainer's model rewritten in its own form (the same values); LichtFeld Studio reads either as it is, and trains the steps between. Either trains at the model's SH degree. A model the trainer can't continue (no splat properties, an SH degree it doesn't take, cut short) is refused with the reason. `ref=<name>` (up to 64 letters, digits, `-` or `_`) is kept with the job. `gpu=<UUID>` (node 0.3.1) trains it on that GPU, when it is there and the image runs on it; otherwise, or without it, on the first GPU the image runs on |
| `GET /jobs`, `GET /jobs/<id>` | State (`queued`, `running`, `completed`, `failed`, `canceled`), progress, error, and once completed `trained_steps`, the steps its model was trained to (node 0.3.0); `GET /jobs?ref=<name>` lists the jobs with that ref |
| `GET /jobs/<id>/log?offset=<bytes>` | The trainer's output from that byte on |
| `GET /jobs/<id>/result` | The trained model (`.ply`, which WebODM converts for its viewer) |
| `POST /jobs/<id>/cancel`, `DELETE /jobs/<id>` | Stops a job; deletes it |

## Licences and Source

Each image holds its trainer's licence beside the trainer, and its `splatme.trainer.source` label links to the
trainer's source at the commit it was built from. The node's own code (`splatnode.py`) is SplatMe's, AGPL-3.0.
Each image is built by a Dockerfile in this repository, at the release's tag, which pins every source it is
built from. This is where to find them, not legal advice.

| Image | Licences (in the image) | Built from |
| --- | --- | --- |
| `splatme-node` | OpenSplat: AGPL-3.0 (`/opt/opensplat/LICENSE.txt`) | [OpenSplat](https://github.com/WebODM/OpenSplat) at the commit of [node/Dockerfile](https://github.com/WinuxNomacs/webodm-splatme/blob/main/node/Dockerfile)'s `OPENSPLAT_COMMIT`, and PyTorch's libtorch (2.7.1 for CUDA 12.8, by checksum) |
| `splatme-node-legacy` | OpenSplat: AGPL-3.0 (`/opt/opensplat/LICENSE.txt`) | The same as `splatme-node`, built with [node/legacy.args](https://github.com/WinuxNomacs/webodm-splatme/blob/main/node/legacy.args): CUDA 12.6, and PyTorch's libtorch 2.7.1 for CUDA 12.6, by checksum |
| `splatme-node-lichtfeld` | LichtFeld Studio: GPL-3.0-or-later with its NVIDIA GPU library exception (`/opt/lichtfeld/LICENSE`, `LICENSE-EXCEPTION.txt`); the libraries built with it, each with its licence (`/opt/lichtfeld/THIRD-PARTY-LICENSES.md`) | [LichtFeld Studio](https://github.com/MrNeRF/LichtFeld-Studio) at the commit of [node/lichtfeld.Dockerfile](https://github.com/WinuxNomacs/webodm-splatme/blob/main/node/lichtfeld.Dockerfile)'s `LFS_COMMIT`, its libraries from [vcpkg](https://github.com/microsoft/vcpkg) at `VCPKG_COMMIT` |

All three run on NVIDIA's CUDA base image, under NVIDIA's terms; LichtFeld Studio's image also holds the CUDA runtime,
cuRAND and nvJPEG libraries it loads.

## HTTPS to a node on another machine

On WebODM's machine the node is reached on WebODM's Docker network, and nothing crosses the wire. A node on
another machine is reached over plain HTTP: its token, the task's photos and the trained model cross the network
in clear. To encrypt them, put a TLS proxy in front of the node, on the node's machine, with a certificate WebODM
trusts: a public one, such as Let's Encrypt's (SplatMe checks the certificate, so a self-signed one is refused).
With [Caddy](https://caddyserver.com/docs/install) and a domain name that points at the node's machine (ports 80
and 443 reachable, for the certificate):

1. Make the node listen on its own machine only: in its `.env` (`~/splatnode/.env`) set `SPLATNODE_BIND=127.0.0.1:` (with
    the colon), then run `splatnode.sh upgrade`, which restarts the node and keeps that setting.
2. In `/etc/caddy/Caddyfile`, then `sudo systemctl reload caddy`:

    ```
    splatnode.example.com {
        reverse_proxy 127.0.0.1:3100
    }
    ```

3. On **SplatMe → Node Settings**, the node's **Edit** (or **Add a Splat Node**): Node Address
    `https://splatnode.example.com`, **Test Connection**, **Save**.

Caddy sets no limit on a request's size. Another proxy may need one lifted for the training zip, which holds the
task's photos (nginx: `client_max_body_size 0;`).
