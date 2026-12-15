# Getting Started

This page walks through a fresh install, from nothing to a first trained model, then an upgrade. It is done by a WebODM administrator (a superuser)
with a terminal on WebODM's machine, and on the GPU machine if that is another one. The
[reference](install.md) has every option.

## Fresh Install

### 1. Check What You Need

- **WebODM 4.0.0 or later, running in Docker** (with `./webodm.sh`). For WebODM's native Windows app, follow
  [its own steps](windows.md) instead. SplatMe is tested on WebODM's latest release: if
  something goes wrong, update WebODM and SplatMe to their latest releases first.
- **A machine with an NVIDIA GPU** (GTX 10, GTX 16 or RTX 20 to RTX 50 series): WebODM's machine or another one. It needs
  the GPU's driver (570 or later; 560 or later for a GTX 10), Docker with Docker Compose v2, and the
  [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html).
  To check that a container can use the GPU before downloading anything large, run on that machine:

    ```
    docker run --rm --gpus all ubuntu nvidia-smi -L
    ```

    You should see your GPU listed (`GPU 0: NVIDIA GeForce …`). An error here means the driver or the NVIDIA
    Container Toolkit is missing; the splat node's install would stop at the same point.

- **A network path from WebODM to the splat node**, when the node runs on another machine. WebODM sends each
  training's photos to the node and asks it for progress and the model over HTTP, on the node's port (3100 unless
  installed with `--port`, or the port of an
  [HTTPS proxy](splat-node.md#https-to-a-node-on-another-machine) in front of it). Any firewall in between, on
  either machine or a device on the network, must let WebODM's machine connect to that port and the answers come
  back over the same connections. The node never connects to WebODM. On WebODM's own machine, nothing is needed:
  the node joins WebODM's Docker network.

### 2. Install the Plugin

In WebODM, open **Administration → Plugins**:

- If **Install Plugins** lists SplatMe (marked Experimental), press **Install**.
- Otherwise download `splatme-<version>.zip` from the
  [latest release](https://github.com/WinuxNomacs/webodm-splatme/releases/latest) and send it with **Load Plugin
  (.zip)** on the same page.

SplatMe then shows in the list of plugins.

### 3. Restart WebODM Once

In WebODM's folder, restart it with the options it was started with (`webodm.sh` does not remember them):

```
./webodm.sh restart
```

Add any options you gave `./webodm.sh start`, such as `--port`, `--hostname`, `--media-dir` or `--ssl`.

Until this restart, SplatMe's pages fail now and then and tasks are not trained by themselves.

**You should see**, after the restart: **SplatMe** in WebODM's side menu (with **Tasks** and **Settings**, and
**Node Settings** for staff). WebODM 4.1.0 and later also list Node Settings as **SplatMe** under
**Administration**, and give SplatMe's row in **Administration → Plugins** a settings button to it.

### 4. Install the Splat Node

The splat node is the container that trains, on the GPU machine. Open **SplatMe → Node Settings**: with no node set
yet, **Set Up a Splat Node** shows the commands, each with a **Copy** button. Choose the tab that fits:

=== "On WebODM's Machine"

    Run, on WebODM's machine:

    ```
    curl -fsSL https://github.com/WinuxNomacs/webodm-splatme/releases/latest/download/splatnode.sh | bash -s install
    ```

    It downloads the node's image (4 GB the first time; 10.4 GB once unpacked), checks the GPU, and starts the node
    on WebODM's Docker network. Its last lines include:

    ```
    WebODM found: webapp (network webodm_default)
    The splat node 0.3.1 runs with OpenSplat 1.2.2 (git commit e33f9dd) (folder /home/you/splatnode).
    SplatMe in WebODM (webapp) has this node as OpenSplat: http://splat-node:3100
    ```

    There is nothing to enter: **reload SplatMe → Node Settings**. With several WebODMs on the machine, the
    install stops and names them: run it again with `--webodm <its webapp container>`.

=== "On Another Machine"

    Run, on the GPU machine:

    ```
    curl -fsSL https://github.com/WinuxNomacs/webodm-splatme/releases/latest/download/splatnode.sh | bash -s install --standalone
    ```

    It downloads the node's image (4 GB the first time; 10.4 GB once unpacked), checks the GPU, starts the node on port 3100
    (`--port` for another), and prints its address and token:

    ```
    In WebODM, on SplatMe > Node Settings, press Add a Splat Node, enter these, then Test Connection:
      Address: http://192.168.1.20:3100
      Token:   3f9c…
    ```

    On **SplatMe → Node Settings**, press **Add a Splat Node**, enter them as **Node Address** and **Token**, press **Test Connection**
    ("The splat node answers and can train."), then **Save**. The connection is plain HTTP: let only WebODM's
    machine reach that port, or put an [HTTPS proxy](splat-node.md#https-to-a-node-on-another-machine) in front
    of it.

A failed install is undone, so it can be run again once the problem it names is fixed.

The node trains with [OpenSplat](https://github.com/WebODM/OpenSplat). `--trainer lichtfeld` installs one with
[LichtFeld Studio](https://github.com/MrNeRF/LichtFeld-Studio) instead (a 1.4 GB image), and `--name` installs a
second node beside the first: [Trainers](splat-node.md#trainers). On a GTX 10 series GPU the install picks the
[legacy node](splat-node.md#older-gpus-gtx-10-series) by itself.

**You should see**, on **SplatMe → Node Settings**, the node under its trainer's name ("OpenSplat") in a green
box: "The splat node is ready.", its address, your GPU and its memory, the trainer and the node's version, and
"Idle".

![SplatMe → Node Settings, connected to the splat node](assets/screenshots/admin.png)

### 5. Train a First Task

1. Open **SplatMe → Tasks** in the side menu. It lists the tasks SplatMe can train: tasks whose photos are JPEG
   (or DJI Thermal Analyzer's TIFFs).
2. Press **Train Splats** on a task. For a quick first check choose the **Draft** quality (3,000 steps, about 2
   minutes on an 8 GB GPU), then **Start Training**.
3. The task's row shows the stage, then the step with the time left, a progress bar, **Cancel** and **Show Log**.

**You should see**, when it is done, **View in 3D** on the row, which opens the trained model in the task's 3D
view.

![SplatMe → Tasks with a trained task](assets/screenshots/tasks.png)

From here, [Using SplatMe](using.md) covers the options, continuing a training, and **New Task With Splats**,
which creates a task that trains by itself when its processing completes.

## Upgrade

Upgrade between trainings: a training running during an upgrade picks up again or fails with a message. Your
settings, users' options, tasks' trainings, trained models and edits are kept: they are in WebODM's database and in
the tasks, not in the plugin's folder.

Update WebODM first when it is older than the release needs: a WebODM too old for SplatMe does not load it, and says
so only in its log ("Plugin will not be loaded. Update WebODM."). In WebODM's folder:

```
./webodm.sh update
```

then start it again with the options it was started with (`./webodm.sh start`, with `--port`, `--hostname` and
so on). Its version is under **About**.

### To 0.7.0

On WebODM's native Windows app, follow [its own upgrade](windows.md#upgrade) instead.

0.7.0 runs on WebODM 4.0.0 or later: WebODM needs no update, though its latest release (4.1.1, which 0.7.0 is
tested on) is recommended. The splat node is unchanged since 0.6.0 (0.3.1): coming from 0.6.0 with its node upgraded,
skip step 3. 0.7.0 trains on node 0.2.0 or later; 0.3.1 lets you choose the GPU a node trains on when its machine has
several, and runs on GTX 10 series GPUs.

1. **The plugin**, on **Administration → Plugins**:
    - If **Install Plugins** shows **Update** for SplatMe, press it.
    - Otherwise delete SplatMe (its row's bin), then send `splatme-0.7.0.zip` from the
      [0.7.0 release](https://github.com/WinuxNomacs/webodm-splatme/releases/tag/v0.7.0) with **Load Plugin
      (.zip)**. WebODM refuses the zip while SplatMe is still installed, so delete it first.
2. **Restart WebODM once**, with the options it was started with, as in a [fresh install](#3-restart-webodm-once).
   Until then, WebODM's worker still runs the old plugin, and trainings and **Update the Model** may fail.
3. **The splat node**, on its machine:

    ```
    curl -fsSL https://github.com/WinuxNomacs/webodm-splatme/releases/latest/download/splatnode.sh | bash -s upgrade
    ```

    It checks first that the GPU's driver runs the new image (when the machine has `nvidia-smi`; 570 or later, 560
    for the legacy node), then downloads the newest image, restarts the node keeping its jobs, token and port, and
    deletes the previous image. The node is now given every GPU on its machine. A node on a GTX 10 series GPU moves
    to the [legacy image](splat-node.md#older-gpus-gtx-10-series), as the standard one can't train there. It ends
    with:

    ```
    The splat node runs version 0.3.1 (it was 0.3.0). Its jobs and token are kept.
    The previous image was deleted.
    ```

**You should see**, on **SplatMe → Node Settings**, the node with "The splat node is ready." and node 0.3.1. On a
machine with two or more GPUs, its box shows a warning until a GPU is assigned to it: see
[Several GPUs](splat-node.md#several-gpus).

An install of 0.4.0 or earlier takes the same steps; its node is then listed under its trainer's name
("OpenSplat").

### Later Versions

The same steps: WebODM when the [changelog](changelog.md) says the release needs a newer one, the plugin, a restart
of WebODM, the splat node when the changelog says the release needs a newer one. **Test Connection** on **SplatMe →
Node Settings** also says when the node is too old.
