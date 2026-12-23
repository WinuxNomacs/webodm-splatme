# WebODM's Windows App

This page sets up SplatMe on WebODM's native Windows app (the installer from
[webodm.org](https://webodm.org/download)), with the splat node in Docker Desktop on the same PC. With WebODM running
in Docker, on Windows or elsewhere, follow [Getting Started](getting-started.md) instead.

**This is experimental**: the app lacks some of the programs SplatMe uses, so one is added by hand (step 4) and
[one feature does not work](#what-does-not-work).

## Where to Type the Commands

This page uses two terminals, and each command says which one it goes in. A command typed in the other one fails.

- **PowerShell** is Windows' own. Open the Start menu, type `PowerShell` and open **Windows PowerShell**. Step 1
  needs it as administrator: right-click it and choose **Run as administrator**.
- **Ubuntu** is Linux, running in WSL; step 1 installs it. Open the Start menu, type `Ubuntu` and open **Ubuntu**.
  From a PowerShell window, `wsl -d Ubuntu` turns it into an Ubuntu terminal too (plain `wsl` may open Docker
  Desktop's own Linux instead).

Tell them apart by the prompt, the text before the cursor:

| Terminal | Its prompt looks like |
|---|---|
| PowerShell | `PS C:\Users\you>` |
| Ubuntu | `you@PC:~$` |

In Ubuntu, paste with a right-click or **Ctrl+Shift+V**. When it asks for your password, nothing appears as you
type: that is normal, type it and press Enter. Type `exit` or close the window to leave it.

## 1. Check What You Need

- WebODM's Windows app 4.0.0 or later, in `C:\WebODM` (its default folder).
- An NVIDIA GPU (GTX 10, GTX 16 or RTX 20 to RTX 50 series) with its driver: 570 or later; 560 or later for a GTX 10.
- About 11 GB of free disk space for the splat node, and room for your trainings.
- [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/), with its WSL 2 engine (the default).
- Ubuntu in WSL. In PowerShell, run as administrator:

    ```powershell
    wsl --install -d Ubuntu
    ```

    Restart the PC if it asks, then [open **Ubuntu**](#where-to-type-the-commands) and choose a user name and
    password.

- Docker in Ubuntu: in Docker Desktop, **Settings → Resources → WSL Integration**, turn on **Ubuntu**, then
  **Apply**.

Check it all, in [Ubuntu](#where-to-type-the-commands):

```bash
docker run --rm --gpus all ubuntu nvidia-smi -L
```

**You should see** your GPU (`GPU 0: NVIDIA GeForce …`).

## 2. Install the Splat Node

In Ubuntu:

```bash
curl -fsSL https://github.com/WinuxNomacs/webodm-splatme/releases/latest/download/splatnode.sh | bash -s install --standalone
```

It downloads 4 GB the first time. **You should see**, at the end, an address and a **Token**. Copy the token for step
7, and note the port at the end of the address (3100, unless another program uses it).

## 3. Keep the Node on This PC

The node now accepts connections from your whole network. To accept them from this PC only, in Ubuntu:

```bash
docker stop splatnode
sed -i 's/^SPLATNODE_BIND=.*/SPLATNODE_BIND=127.0.0.1:/' ~/splatnode/.env
curl -fsSL https://github.com/WinuxNomacs/webodm-splatme/releases/latest/download/splatnode.sh | bash -s upgrade
```

**You should see** "The splat node runs version …".

## 4. Add splat-tools to WebODM

WebODM converts a trained model for its 3D view with [Splat-Tools](https://github.com/uav4geo/Splat-Tools), which the
Windows app does not include. This downloads the version WebODM uses on Docker, checks it and puts it where WebODM
looks for it. In PowerShell:

```powershell
$name = "splat-tools-1.0.3-x86_64-pc-windows-msvc"
$zip = "$env:TEMP\$name.zip"
$scripts = "C:\WebODM\resources\app\apps\python314\Scripts"
Invoke-WebRequest "https://github.com/uav4geo/Splat-Tools/releases/download/v1.0.3/$name.zip" -OutFile $zip -UseBasicParsing
if ((Get-FileHash $zip).Hash -eq "DBBC3E183898C2D792F4DEE33799CAB8CBB1C91A497F9816C074E469A41FD444") {
    Expand-Archive $zip $env:TEMP -Force
    Copy-Item "$env:TEMP\$name\splat-tools.exe" $scripts
    & "$scripts\splat-tools.exe" --version
} else { "The download is not the expected file: nothing was installed." }
```

**You should see** `splat-tools 1.0.3`.

## 5. Install SplatMe

1. Download `splatme-<version>-windows.zip` from the
   [latest release](https://github.com/WinuxNomacs/webodm-splatme/releases/latest).
2. In WebODM, open **Administration → Plugins** and send it with **Load Plugin (.zip)**.

Use this zip, not the **Install** or **Update** button there: they fetch the one for Docker, whose pages stay empty in
the Windows app.

## 6. Restart WebODM

Close WebODM and open it again. **You should see** **SplatMe** in the side menu.

## 7. Connect the Node

On **SplatMe → Node Settings**, press **Add a Splat Node** and enter:

- **Node Address**, with step 2's port (not the address the script printed, nor `localhost`, which Windows answers
  2 seconds slower):

    ```
    http://127.0.0.1:3100
    ```

- **Token**: the one from step 2.

Press **Test Connection**, then **Save**. **You should see** "The splat node is ready." and your GPU.

## 8. Train a First Task

On **SplatMe → Tasks**, press **Train Splats** on a task, choose the **Draft** quality, then **Start Training**.
**You should see**, when it is done, **View in 3D** on the task's row. [Using SplatMe](using.md) covers the rest.

## What Does Not Work

**Update the Model** on the **3D Model** tab of SplatMe's Edit page: it needs Node.js, which the Windows app does not
include, so edits of WebODM's textured model can be made there but not applied. On the **Splats** tab it works.

## Upgrade

Upgrade when no training runs and no model is being downloaded.

- **SplatMe**: delete it on **Administration → Plugins** (its row's bin), then repeat steps 5 and 6 with the new zip.
  Settings and trainings are kept.
- **The splat node**: in Ubuntu, step 3's last command. The node stays on this PC only.
- **WebODM**: after updating the app, run step 4 again, as the update may remove splat-tools.

## If Something Goes Wrong

| What you see | What to do |
|---|---|
| "A parameter cannot be found that matches parameter name 'fsSL'", or "The term 'sed' is not recognized" | The command went into PowerShell: [open Ubuntu](#where-to-type-the-commands) and run it there |
| "=: command not found" in step 4 | The command went into Ubuntu: run it in PowerShell |
| **Ubuntu** is not in the Start menu | Step 1's `wsl --install -d Ubuntu` did not finish: restart the PC and run it again, in PowerShell as administrator |
| `docker` is not found in Ubuntu, or does not answer | Start Docker Desktop and check its WSL integration (step 1) |
| "ports are not available" in step 2 | A Windows program uses the port: run step 2 again with ` --port 3200` at the end of its command, and use that port in step 7 |
| "ports are not available" in step 3 | Run step 3 again: Docker Desktop had not freed the port yet |
| The token is lost | In Ubuntu: `grep SPLATNODE_TOKEN ~/splatnode/.env` |
| The node does not answer in WebODM | Start Docker Desktop: the node starts with it, unless it was stopped by hand (then run step 3's last command). Check that the address is `http://127.0.0.1:` and step 2's port |
| SplatMe's pages are empty | The Docker zip is installed: delete SplatMe, then repeat steps 5 and 6 |
| A training fails with "splat-tools is not available" | Repeat step 4, then train again |
| "Waiting for the task's model to be closed" | Windows can't replace a model in use: close the pages that show it, or let its download end |
