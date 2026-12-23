# Upcoming changes

A WebODM plugin that automates training Gaussian splats for a task. WebODM (3.3 and later) already exports a
task's training data and imports, converts and displays a trained model (a task's **⋯ → Splats** dialog on the
Dashboard, `app/splats.py`, `app/api/splats.py`, `worker/tasks.py`); the training in between is done by hand in
other software. The plugin does that step.

## Decisions needed (for the user, collected as work goes on)

Each is decided with the user when its phase is planned or before the release it affects; once decided, it moves
into its phase's section and leaves this list.

None open.

## Phases (current and upcoming)

**Up next**

0. P5: the upgrade's move to the legacy image checked on a GTX 10 now that 0.6.0's images are published (0.5.0's
   `splatnode.sh` installs the standard node, the new one upgrades it, a training follows).
1. A legacy splat node for GTX 10 series GPUs (asked 2026-12-01, built on branch `legacy-node`, merged): checked
   here as far as an RTX 50 allows, then on a GTX 1080 (2026-12-02): it installs, trains and shows, at Draft and
   High. See "31. A legacy splat node for GTX 10 series GPUs" (Live, GTX 1080).
   Its install, upgrade and uninstall reviewed on the GTX 1080 (2026-12-02, branch `legacy-install-fixes`): four
   bugs fixed; the rest planned in "33. The legacy node's install, upgrade and uninstall reviewed", for the user to
   prioritise.
2. The splats' Clone Patch (E1 on the splats, built 2026-12-01, branch `splat-clone`): a source box, copies
   placed by clicking, Add or Replace. See "32. Clone Patch on the splats". Anchored at the source splats'
   median height (the user, 2026-12-01; branch `clone-anchor`). The Clone Patch selection could also
   serve the other shape tools (the user's decision 2026-11-29, a later phase).

Small items left from the 0.5.0 reviews: I (a pinch adds a Measure point; to fix with Straighten's), AF
(minimatch), and a test of Ignore Sky's mask mode. SplatMe supports WebODM 4.0.0 and later (the user, 2026-11-28):
`webodmMinVersion` is 4.0.0, released with 0.6.0.
From the 0.7.0 review: Z and AA, with the next splat node version.

**Then**

1. Editing ideas from LichtFeld Studio and Splatshop (asked 2026-11-24), after phase 3 (the LichtFeld node) is
   built and merged; planned with the user then. First: clone patches that fill holes (E1). See "23. Editing ideas
   from LichtFeld Studio and Splatshop (proposed)".
2. Surfaces that build walls, floors and ceilings in a model (asked 2026-11-26): plan the tool with the user. See
   "26. Surfaces for walls, floors and ceilings (asked 2026-11-26, to plan)".

**Later**

0. Proposed after R10 (2026-11-23), not yet decided: the splats rendered onto the model's texture (texture is
   what still sets the model apart from its splats), photo projection for fills and clones, and fills that stay
   inside the removed area when it joins older holes.
1. Proposed, not yet decided: HTTPS to a splat node on another machine, self-signed and pinned in SplatMe
   (asked 2026-11-16; the docs for a TLS proxy went into 0.2.0 with the guided setup). See "4. HTTPS to the splat node
   (proposed)".
2. Review with the user which features would be better with small, targeted pull requests to WebODM (a SplatMe
   section in Task Options, SplatMe's row in the New Task panel), then reach out to the maintainer.
3. Proposed, not yet decided: recommended steps for an Image Size (a measured study of steps against image
   size, the node's GPU memory in `/info`, a recommendation with time and memory under the fields). See
   "6. Steps for an Image Size (proposed)".
4. Research, after the trainer spike and the feature work (asked 2026-11-24): estimating a training's steps from
   its number of photos. See "20. Steps from the number of photos (research, later)".
5. libtorch's licence in the OpenSplat image (found 2026-11-25 in 3g; the user: for a future release, not this
   one). libtorch's download holds no licence file, so `splatme-node` ships libtorch (BSD-3-Clause, with NVIDIA's
   cuDNN and cuBLAS under NVIDIA's terms) without its notices. `node/Dockerfile` fetches PyTorch's `LICENSE` (and
   `NOTICE`, if its v2.7.1 tag has one) from that tag, pinned by checksum, into `/opt/libtorch/`; The Splat
   Node's Licences and Source table names it. Needs a new node `VERSION` once 0.3.0 is published, and a rebuild
   (about 30 minutes) to check it.
6. Proposed, to decide later (asked 2026-11-26): a native splat node for WebODM's Windows app, without Docker (the
   larger lift, the user's leaning). The app with the Docker node is built (see Done, 2026-12-15). See
   "27. Native Windows support (proposed, to decide later)".

**Dropped**

- macOS (2026-11-21, the user's decision after the first setup on a Mac): SplatMe does not support macOS, which
  cannot train (no NVIDIA GPU), and development continues on a machine that can. The proposals from that setup
  (the docs saying so, `splatnode.sh install` stopping early on a Mac, Safari's pinch-zoom in Edit Splats) are
  dropped with it. Kept from it: `taskUpload.js` (the case clash also breaks a media folder on Windows) and
  `node/splatnode.py`'s executable bit.
- OpenSplat's other training options (2026-11-19, the user's decision): SplatMe keeps OpenSplat's defaults for
  every option it does not set now. OpenSplat itself gives no guidance on them (its README, `--help`, the
  maintainers' issue replies and WebODM's docs, checked 2026-11-18 at e33f9dd). See "7. OpenSplat's other
  training options (dropped)".
  Except `--densify-until`, asked for on 2026-11-21 as Grow Until (built, see "11. Grow Until (built)").

- Native Windows app (2026-11-15, the user's decision after checking their native install; since built with the
  Docker node, 2026-12-15, see Done): WebODM's native
  app is not ready for it. It ships no `splat-tools` (WebODM's own Splats import cannot convert there either)
  and no Node or webpack to build a plugin's page scripts. SplatMe supports Docker installs of WebODM only. See
  "Native Windows app (dropped)".
- Denser starting cloud (2026-11-14, the user's decision after the measurements): more starting points gave no
  better result on the dev task at several times the training time. See "Denser starting cloud (dropped)".
- Restarting WebODM's worker from the SplatMe page, and starting a training from the task's panel when the
  worker does not hear of completed tasks (2026-11-15, the user's decision): an administrator restarts WebODM
  by hand once after installing or updating, as the README says.

**Done**

- Docs published apart from releases (asked and built 2026-12-22, branch `docs-publishing`): `.github/workflows/docs.yml`
  publishes the `docs` branch (a push to it that changes the site, by hand, or called by the release), refusing a
  branch without the latest release tag; `release.yml` merges its tag into `docs` (job `docs-branch`) and calls it.
  The user's decisions: a push to `docs` publishes; Claude pushes `docs` for a correction without asking and
  reports after (repo `CLAUDE.md`). Set up on GitHub by the user: the `github-pages` environment allows the `docs`
  branch. The first use: the Windows page's terminals (b05d5bd).
- SplatMe on WebODM's native Windows app, with the splat node in Docker Desktop (asked and built 2026-12-15, branch
  `windows-app`): the walkthrough `docs/windows.md`, `dev/build-zip.sh --windows` and its zip in the release, and the
  fixes it needed (tests in `test_splatme.py`). Unreleased. See "27. Native Windows support", B.
- Release 0.7.0 (released 2026-12-15): SplatMe on WebODM's native Windows app, with a zip of its own, and the release
  review's fixes; splat node 0.3.1 unchanged. Tag `v0.7.0` on 1eaa6cb, Release run 49629954635 succeeded (both zips,
  `splatnode.sh`, the docs). The published `splatme-0.7.0.zip` is SHA-256 `a29cce1a...`, the Windows one `5bbb161b...`:
  the same contents as the zips the release check tested, packed again. Directory entry: branch `splatme-0.7.0` on the
  user's fork (245b536, from upstream's `main`), pull request https://github.com/WebODM/WebODM-Plugins/pull/25, merged 2026-12-15. See "Release review of 0.7.0",
  "Fixes from the release review of 0.7.0" and "Release check of 0.7.0".
- Release 0.6.0 (released 2026-12-02): Clone Patch on the splats and the model, the legacy node for GTX 10, several
  GPUs; node 0.3.1; WebODM 4.0.0 or later, tested on 4.1.1. Run by hand 47009225336 built the three images (the
  legacy one on a runner for the first time); tag `v0.6.0` on bbcae46, Release run 47020168361 succeeded (the zip,
  `splatnode.sh`, the three images as 0.3.1 and `latest`, each pulled without a login, the docs). The published
  zip's SHA-256 is `54b7e614...` (the same files as the release check's `e8befb7c...`, built from 1673901: only the
  zip's timestamps differ). Directory entry: branch `splatme-0.6.0` on the user's fork (37fb00e, from upstream's
  `main`), pull request https://github.com/WebODM/WebODM-Plugins/pull/21, merged 2026-12-03. See "Release review of 0.6.0",
  "Fixes from the release review of 0.6.0" and "Release check of 0.6.0".
- Clone Patch on the 3D model (built 2026-11-29, branch `clone-patch`, merged): the selection, its depth, copies
  in Fill or Replace, Place More Copies, Update the Model. Unreleased, with WebODM 4.1.0's phase. See "30. Clone
  Patch on the 3D model (built 2026-11-29)".
- WebODM 4.1.0 and its Administration hooks (built 2026-11-29, branch `webodm-4.1`, merged): the page registered
  through `admin_menu()` and `settings_button_url()`, SplatMe → Node Settings (main.js hides it from non-staff),
  `webodmMinVersion` 4.0.0, the dev stack on 4.1.0. Unreleased: ships with the next feature phase. With it, the
  user's bug of Administration collapsing on SplatMe's page (fixed by the registered items, confirmed by the user).
  See "29. WebODM 4.1.0 and its Administration hooks".
- Release 0.5.0 (released 2026-11-27): LichtFeld Studio, several splat nodes, Measure; node 0.3.0; WebODM 4.0.1
  or later. Tag `v0.5.0` on 3f1e094, Release run 46099629137 succeeded (the zip, `splatnode.sh`, both node images,
  public on ghcr.io, and the docs). The published zip's SHA-256 is `d79e55a5...`. The directory entry is branch
  `splatme-0.5.0` on the user's fork (774518d, from upstream's `main` at 96dad99), pushed 2026-11-27; the user
  opens the pull request. See "Release review of 0.5.0", "Release check of 0.5.0" and "28. Measuring on splats".
- LichtFeld Studio as a second trainer (phases 2 and 3, sections 19, 21, 22 and 24): released in 0.5.0.
- Release 0.4.0 (released 2026-11-23): Release run 45264707250, directory entry merged upstream (PR #15).
- Several splat nodes at once (asked 2026-11-25, built 2026-11-26, 25a to 25f): an OpenSplat and a LichtFeld node
  together, the user choosing which trains; Continue on any node whose trainer can read the model. Unreleased: it
  ships with the LichtFeld release (node 0.3.0). See "25. Several splat nodes (asked 2026-11-25, planned
  2026-11-26)" and "Decisions needed" (the default node's name).
- Release 0.4.0 prepared (2026-11-23): the release review (findings A to Y), the fixes the user chose on
  `review-server`, `review-engine` and `review-editor`, then `release/0.4.0`: version, CHANGELOG, the documentation's
  corrections and removals, Getting Started's upgrade from 0.3.0 with node 0.2.3, five screenshots retaken, and the
  release check. See "Release review of 0.4.0 (done)", "Fixes from the release review of 0.4.0 (built)" and
  "Release check of 0.4.0 (done)".
- The rest of the UX review (2026-11-22), all twelve findings, in `ux-editor` (1 to 5), `ux-tasks` (6, 7, 8,
  12) and `ux-pages` (9, 10, 11). See "12. UX review, the rest". For the next release's changelog (written).
- The 0.3.0 directory entry (2026-11-19): the user's pull request,
  https://github.com/WebODM/WebODM-Plugins/pull/13, was merged on 2026-11-19 (branch `splatme-0.3.0` on the
  user's fork, from upstream's `main` at 28e61d0; the release zip's SHA-256 `092648bf...`). Checked 2026-11-22
  in https://plugins.webodm.org/index.json: SplatMe 0.3.0, `experimental: true`, WebODM 4.0.0 or later.
- File names apart from their case (2026-11-21, found on the first setup on macOS): `public/newTask.js` (the
  upload) is now `public/taskUpload.js`. Beside `NewTask.jsx`, on a case-insensitive disk (the dev stack's mount on
  a Mac or Windows; a WebODM whose media folder, where uploaded plugins live, is on one) `import NewTask from
  './NewTask'` opened `newTask.js`, so New Task With Splats on SplatMe → Tasks had no component. A Jest test
  (`__tests__/fileNames.test.js`) fails when two files in a folder share a name apart from case or extension.
  Checked in Chromium and WebKit with the box, both panels and a picked photo. For the next release's changelog.
- Grow Until (2026-11-21): OpenSplat's `--densify-until` as an optional option, in Advanced and on Continue;
  node 0.2.3. Code in `node/splatnode.py`, `splatme/training.py`, `public/trainingView.js` and the forms; tests in
  `node/tests`, `test_splatme.py` and Jest. A real training with it ran 2026-11-22 (with the UX review's live
  check). Not yet: Getting Started's upgrade steps for the node, on the next release's branch. See "11. Grow Until (built)".
- Fixes from the release review of 0.3.0 (2026-11-19): A, B, C, E, G, I, M, N, O, P, Q, R, S, T, U, V, the
  documentation, and Cancel for Apply (D, the user's choice, which also covers F). See "Fixes from the release
  review of 0.3.0 (built)".
- Restore Brush (2026-11-19, from the UX review the same day), on Edit Splats: Remove and Restore in the Brush's
  panel; the edits now apply in their list's order. With it, the docs for WebODM's own start view and for the
  download's orientation (Level Ground and Set North dropped). Code: `splatme/edits.py` (`clean_brush`,
  `keep_mask`), `training.py` (`shown_model`), `public/editShapes.js` (`keepMask`, `addStroke`, `editLabel`),
  `public/Editor.jsx`, `public/editor/viewer.js`; tests in `splatme/tests/test_splatme.py` and
  `public/__tests__/editShapes.test.js`; `docs/editing.md`, `docs/api.md`. See "10. UX review".
- SplatMe in WebODM's plugin directory (2026-11-18): the user's pull request,
  https://github.com/WebODM/WebODM-Plugins/pull/9, was merged on 2026-11-17. Checked 2026-11-18 in
  https://plugins.webodm.org/index.json, the list Administration → Plugins → Install Plugins shows: SplatMe
  0.2.0, `experimental: true`, WebODM 4.0.0 or later. The directory serves its own repack of the release zip
  (`splatme.zip`, SHA-256 fc6eeabf...): the same files as `splatme-0.2.0.zip` plus a generated
  `public/webpack.config.js`; it also builds a prebuilt zip for installs that cannot build page scripts. The page
  itself was not opened in a browser (no admin sign-in was at hand).
- More splat editing (2026-11-18, asked the same day), on Edit Splats: the Brush, Colour Adjust and Download .ply
  (the edited model as a `.ply`, also on the task's row on SplatMe → Tasks). Code: `splatme/edits.py`,
  `crop.py` (`crop_ply`'s `change`), `training.py` (`shown_model`, `edited_model`), `api.py` (`Download`),
  `public/Editor.jsx`, `public/editor/viewer.js`, `public/editShapes.js`, `public/TrainSplats.jsx`,
  `public/api.js`; tests in `splatme/tests/test_splatme.py`, `public/__tests__/editShapes.test.js` and
  `api.test.js`; `docs/editing.md`, `docs/api.md`. Steps 2a to 2c in "9. More splat editing".
- Splat editing (2026-11-18, asked the same day): Edit Splats, a page of SplatMe's own (Edit on SplatMe → Tasks),
  on Spark 2.4.0 and three.js 0.187.0 vendored in `splatme/public/vendor`: Box, Polygon, Lasso and Remove
  Floaters, kept as shapes and applied to the trained `.ply` on the server by Apply Edits and after every
  training. Code: `splatme/edits.py`, `training.py` (`shown_model`, Apply Edits), `api.py` (`Edits`, `Floaters`,
  `Apply`), `templates/editor.html`, `public/Editor.jsx`, `public/editor/viewer.js`, `public/editShapes.js`;
  tests in `splatme/tests/test_splatme.py` and `public/__tests__/editShapes.test.js`; `docs/editing.md`. Steps
  2a to 2d in "8. Splat editing".
- Documentation after the release (2026-11-17): `docs/how-it-works.md` (How It Works: what SplatMe takes from
  WebODM, and how OpenSplat trains a model, from WebODM 4.0.0's `app/splats.py` and OpenSplat e33f9dd), the
  network path from WebODM to a node on another machine in Getting Started's checklist, and the `release-check`
  skill (`.claude/skills/release-check`, with its scripts). Published by hand (run 44114401146, documentation
  only).
- The rest of the review's findings (2026-11-16): D–H in `splatme/training.py` and `node.py`, N and O in
  `splatme/public` and `templates/options.html`, R and the job's `ref` in `node/splatnode.py`, S in
  `node/splatnode.sh`, U in `release.yml`. Tests: 13 in `test_splatme.py` (one a `TransactionTestCase` with two
  requests at once), 5 in `node/tests`; pages, the script and the workflow's step checked live. See "The rest of
  the review's findings (built)".
- Release check of 0.2.0 (2026-11-16): 0.1.1 and node 0.2.0 from the published release on a throwaway WebODM,
  upgraded to `dist/splatme-0.2.0.zip` and node 0.2.2, data kept, trainings before and after. See "Release check
  of 0.2.0 (done)".
- Fixes from the review of 0.2.0 (2026-11-16), in 0.2.0 with splat node 0.2.2: A, B, C, I, J, K, L, M (the plugin),
  P, Q (the node), T (the release) and the documentation. See "Fixes from the review of 0.2.0 (built)".
- Release review of 0.2.0 (2026-11-16): findings A–U, the documentation's corrections and removals, the live
  sweep. See "Release review of 0.2.0 (done)".
- Splash image and thanks (2026-11-16), in 0.2.0: `docs/assets/splash/`, the top and the Thanks section of
  `README.md` and `docs/index.md`. See "Splash image and thanks (built)".
- The splat node made robust (2026-11-16), splat node 0.2.2 in SplatMe 0.2.0: `node/splatnode.py` (the store and
  `Node.transition`, the supervised worker, the deadlines, `trash/` and `broken/`, the routes), `TestFailures` and
  `TestTrainerOutput` in `node/tests/test_splatnode.py` with the stand-in's misbehaving modes and the captured
  OpenSplat output, `SPLATNODE_STALL_MINUTES` in `splatnode.sh` and `compose.yml`, the release's check by the
  image's inputs. See "The splat node made robust (built)".
- Documentation on GitHub Pages (2026-11-16), in 0.2.0: `docs/` (Home, Getting Started, the reference pages
  moved from the README, Changelog included from `CHANGELOG.md`), `zensical.toml`, `docs/requirements.txt`
  (hashed lock), the `docs` and `docs-deploy` jobs in `release.yml`, the short README, the admin page's links.
  See "Documentation on GitHub Pages (built)".
- Guided splat node setup (2026-11-16), in 0.2.0: the install steps on Administration → SplatMe
  (`templates/node.html`: `#splatme-guide`, `#splatme-guide-toggle`, `placeGuide`, `copy`), the README's
  "HTTPS to a node on another machine", `splatnode.sh upgrade` keeping `SPLATNODE_BIND`. See "Guided splat node
  setup (built)".
- Fixes from the release review (2026-11-16), released as 0.2.0 with splat node 0.2.1: every finding of the
  review of 0.1.1, in three merged branches (`install-fixes`, `training-fixes`, `page-fixes`) and
  `release/0.2.0`; tests in `node/tests`, `splatme/tests/test_splatme.py` (88) and `splatme/public/__tests__`
  (73). See "Fixes from the release review (built)".
- Install, upgrade and uninstall (2026-11-16): the repository made public after a privacy check (a place name
  removed from the files; the history kept, the user's choice); `dev/build-zip.sh`; the release workflow
  (`.github/workflows/release.yml`), run by hand once: the zip in 9 s, the node's image built and pushed in 12
  minutes (`ghcr.io/winuxnomacs/splatme-node:0.2.0` and `latest`, public by inheriting the repository's access);
  `node/splatnode.sh`, checked with the local and the published image, standalone and connected to a throwaway
  WebODM with SplatMe from the zip. The directory entry waits for the release (phase 1). See "Install, upgrade
  and uninstall (built)".
- Training defaults and the form's tables (2026-11-15): 30,000 steps (OpenSplat's own) at Image Size 1,600 by
  default (`training.DEFAULTS`, `TrainDialog.jsx`, `formFromOptions`); under Steps a fixed table of the
  trainer's stages with hover tips (`trainingStages`, `stagesCells`, `STAGE_TIPS`, `StagesTable.jsx`, Settings'
  copy in `options.html`), also under More Steps; under Image Size a table of each camera's photos as they are
  and as trained (`trainedSize`, `imageSizeRows`, `ImageSizeTable.jsx`, the check's `photo_sizes` from
  `training.photo_sizes`, the New Task panel's first JPEG); Image Size's hint says photos are scaled down
  whole, never cropped; the Quality hints without "laptop GPU". Tests: Jest's "the trainer's stages under
  Steps" and "the photos' size under Image Size", Django's check tests. See "Training defaults and the form's
  tables (built)".
- Thermal tasks (2026-11-15): DJI Thermal Analyzer's tasks listed and trained, their temperature TIFFs drawn
  as JPEGs over one range for the whole task in a Thermal Colours palette (nine: Grayscale, Black Hot, Iron and
  WebODM's own maps), given to WebODM's export through a stand-in task (`thermal.py`; `training.py`'s
  `compatible`, `problem`, `parse_options`' `palette`, `export_and_send`'s Drawing stage; `api.py`'s `check`
  `thermal` and `status` `thermal`); Thermal Colours in place of Ignore Sky in `OptionsFields.jsx` and on
  Settings (`options.html`); the row names the palette and range (`trainingView.js` `thermalText`). Tests: six
  Django tests (`# Thermal tasks`), Jest's "a thermal task's colours". See "Thermal tasks (built)".
- OpenSplat presets (2026-11-15): a study of OpenSplat's code and 25 measured trainings, then Draft 3,000 steps
  (2,000 grew nothing), Standard 7,000, a new Fine 15,000 and High 30,000, each hint with its time and GPU
  memory; a note for step counts the trainer handles badly (`trainingView.js` `stepsNote`, also in
  `templates/options.html`); the Image Size and Max Gaussians hints say which to lower when the GPU runs out of
  memory; the node built from OpenSplat e33f9dd. Tests: `trainingView.test.js`. See "OpenSplat presets (built)".
- Only compatible tasks on SplatMe → Tasks (2026-11-15, from `new.md`): `training.compatible` (JPEG photos,
  and once completed what a training needs; or splats already), used by api.py's `tasks`, which leaves out
  projects with no such task and adds `addable`; New Task With Splats above the list (`Tasks.jsx`). Test:
  `test_the_tasks_list_leaves_out_tasks_splatme_cannot_train_and_projects_with_none`. See "Only compatible
  tasks on SplatMe → Tasks (built)".
- New tasks in SplatMe (2026-11-15): New Task With Splats in each project's heading on SplatMe → Tasks
  (`public/NewTask.jsx`: SplatMe's panel above WebODM's own `NewTaskPanel`; `public/newTask.js`: the task
  created, its training setting saved, the files uploaded, the task committed, through WebODM's task API);
  rows show the processing's progress and error (api.py's `tasks`: `running_progress`, `last_error`); the
  Dashboard's button is a link to it, and `panelSettings.js` and `notice.js` are gone. Tests:
  `newTask.test.js` (Jest), the tasks list's Django test; a live creation in the browser. See "New tasks in
  SplatMe (built)".
- SplatMe's Tasks page (2026-11-15; a bug: SplatMe's answer to the task panel's hook dropped other plugins'
  buttons): the side menu's SplatMe is a submenu, SplatMe → Tasks (`templates/tasks.html`,
  `public/Tasks.jsx`, rows of `TrainSplats.jsx`; api.py's `tasks`) and SplatMe → Settings (`settings.html`,
  now at `/plugins/splatme/settings/`); the Dashboard's task panel has only a Splats line with Open in SplatMe
  (`TaskLine.jsx`, placed by `Dashboard.jsx`); SplatMe's panel above Edit Task, `find-task` and the task panel
  hook's button are gone. Tests: `test_the_tasks_list_has_the_tasks_of_the_projects_the_user_may_see_with_their_splats`,
  `test_the_tasks_and_settings_pages_are_in_the_menu_and_need_a_login`, Jest's rows and line
  (`trainingView.test.js`); the browser check showed Lightning's Share on the first task panel opened. See
  "SplatMe's Tasks page (built)".
- SplatMe in Administration (2026-11-15): the splat node's address and token are changed on a SplatMe page
  under Administration (superusers); every user sees the node's state and address on the side menu's SplatMe
  page; each user saves their own New Task With Splats options, and the administrators' are the starting
  point. `splatme/templates/admin.html`, `settings.html`, `node.html`, `options.html`, `public/main.js` (the
  Administration item), `plugin.py` (`admin/`), `api.py` (`url` for everyone, `automation` per user,
  `automation/shared`), `training.py` (`own_options`, `shared_options`). Tests: 2 new and 2 changed in
  `test_splatme.py` (64). See "SplatMe in Administration (built)".

- Time left (2026-11-15): "Step 4,650 of 7,000, about 12 min left" in the task's panel while it trains.
  `splatme/training.py` (`time_left`, `keep_window`, `left_text`, `step_status`, in `wait_for_node`),
  `api.py` (`time_left` in the status). Tests: 3 new in `test_splatme.py` (62). See "Time left (built)".

- Less fragile page parts (2026-11-15): SplatMe says where it cannot add its parts to WebODM's pages (notices,
  the Edit Task panel's "cannot tell which task"), warns while WebODM's worker does not hear of completed tasks,
  finds an Edit Task panel's task by its name when React's props are not there, places its button itself so
  other plugins' buttons beside Import show too, and has Change back in the task's panel.
  `splatme/public/Dashboard.jsx`, `NewTaskButton.jsx`, `EditTaskSplats.jsx`, `AutoDialog.jsx`,
  `TrainSplats.jsx`, `panelSettings.js`, `notice.js`, `restartText.js`, `main.js`; `training.py` (`listens`),
  `api.py` (`find-task`, `listening` in the status and for everyone in `automation`). Tests: 2 new in
  `test_splatme.py` (59), 4 new in Jest (40). See "Less fragile page parts (built)".

- SplatMe's panel (2026-11-15): above WebODM's New Task panel opened with New Task With Splats, and above every
  Edit Task panel, as DJI Thermal Analyzer's is above its task panel: Train Splats When Completed and the
  options. Replaces the button's pressed state and the task panel's Change (and `AutoDialog.jsx`).
  `splatme/public/SplatMePanel.jsx`, `NewTaskButton.jsx`, `EditTaskSplats.jsx` (with `main.js`, Dashboard
  only), `panelSettings.js` (was `newTaskSettings.js`), `TrainSplats.jsx`, `api.py` (`automation?ranges=1`
  again, no `new_task`). Tests: 4 new in Jest (36), 1 changed in `test_splatme.py`. See "SplatMe's panel
  (built)".

- New Task With Splats (2026-11-15): a button beside "Select Images and GCP" in a project on the Dashboard;
  only a task created with it is trained by itself. It replaces the control in the Edit Task Options dialog
  and the administrators' default for every task. `splatme/public/NewTaskButton.jsx`, `main.js` (the
  `addNewTaskButton` hook), `newTaskSettings.js`, `AutoDialog.jsx`, `training.py` (`new_task_options`,
  `get_auto`), `api.py` (`task/<id>/auto` with `new_task`, `automation`), `templates/settings.html` ("New Task
  With Splats"). Tests: 1 new in `test_splatme.py` (57 in all), Jest unchanged in number (32). See "New Task
  With Splats (built)".

- Crop To Boundary (2026-11-14): a task processed with a boundary GeoJSON shows only the splats inside it.
  `splatme/crop.py`, `training.py` (`import_model`, the `crop` option, `cropped`), `api.py` (`check`'s
  `boundary`), `public/OptionsFields.jsx`, `public/trainingView.js`, `templates/settings.html`. Tests: 4 in
  `test_splatme.py`, 1 in Jest. See "Crop To Boundary (built)".
- Ignore Sky (2026-11-14): a checkbox in the Train Splats dialog, the Train Splats When Completed dialog and
  the SplatMe page's Automatic Training form; the worker masks the sky in the exported photos and the trainer
  ignores it. `splatme/sky.py`, `training.py` (`export_and_send`, the `masking` state, `sky_masks`),
  `public/OptionsFields.jsx`, `public/trainingView.js`, `templates/settings.html`. Tests: 9 in
  `test_splatme.py`, 2 in Jest. See "Ignore Sky (built)".
- Continue training (2026-11-14): the Train Splats dialog on a task's panel offers Start Over or Continue From
  Step N for a task SplatMe trained, and continuing asks only More Steps. Splat node 0.2.0 (`node/splatnode.py`:
  a job's model is a `.ply`; a zip that holds `resume.ply` continues it), `splatme/training.py` (`start` with
  `resume`, `trained_steps`, `convert`, `import_model`), `api.py` (`check`'s `trained_steps`),
  `public/TrainDialog.jsx`, `public/trainingView.js` (`continueFromForm`, `defaultMoreSteps`). Tests: 2 in
  `node/tests`, 3 in `test_splatme.py`, 3 in Jest. Checked on the dev stack with the real node: 2,000 steps,
  then continued to 3,000 (the node's job started at step 2,010; WebODM's converter took 15 s for a 125 MB
  `.ply`), run in a process of its own because the dev worker still has the old code; the dialog in a headless
  browser at desktop and phone width, with the train request answered by the check. Not checked: the continued
  model in the 3D view. The user then continued the task from the browser through WebODM's worker, which had
  not been restarted: 3,000 to 6,000 steps, imported as a `.rad` with the `.ply` kept.

- Task Options (2026-11-14): a task's automatic training in WebODM's Edit Task Options dialog (the Options
  row's Edit button in the New Task and Edit Task panels), below `pc-quality` in the Point Cloud section,
  without a change to WebODM. `splatme/public/main.js` (the `presetDialogOptionsReady` hook),
  `OptionsButton.jsx` (the button and where the setting goes), `newTaskSettings.js` (a new task's setting, held
  on the page until WebODM creates the task), `AutoDialog.jsx` and `Dialog.jsx` (drawn inside WebODM's dialog),
  `api.py` (`automation?ranges=1`). Tests: 7 in Jest (`__tests__/newTaskSettings.test.js`), 1 in
  `test_splatme.py`. Checked in a headless browser on the dev stack: an existing task's setting saved at once
  from the dialog, kept after the dialog's own Cancel, reset, at phone width; typing in the dialog and Escape
  (which closes SplatMe's dialog only); a new task's setting kept while the panel is open, sent to the task
  WebODM creates on Start Processing, and forgotten when the panel is canceled. Not checked: a real new task
  (the creation was answered by the check itself with a task that does not exist, so that nothing was created
  or uploaded; the server then answered 404 to the setting, as it should).

- Automation (2026-11-14): a task is trained when it completes, and again after it is processed again, when its
  own setting or the administrators' default says so. `splatme/plugin.py` (the `task_completed` receiver, at
  the module's top level), `splatme/training.py` (`completed`, a task's setting `auto::<task>`, the default
  `auto_default`, `worker_listens`), `splatme/api.py` (`task/<id>/auto`, `automation`; the status carries
  `auto`), the task's panel (`TrainSplats.jsx`: the "Train Splats When Completed" line and `AutoDialog.jsx`;
  the options form shared with the Train Splats dialog is `OptionsFields.jsx`), the SplatMe page's "Automatic
  Training" section. Tests: 10 in `test_splatme.py`, 4 in Jest. Checked in a headless browser on the dev stack:
  the task's setting saved, kept through a reload, reset to the default, at phone width; the default saved on
  the SplatMe page, a wrong number refused beside the Save button, and the "not active yet" warning, which is
  true there (the stack's worker started before the receiver existed). In a worker started fresh (a second
  worker on its own queue) the receiver is connected and the signal calls it. Not checked: a real task
  completing in a restarted worker (the stack's worker was not restarted, and its one task has a model).

- UI (2026-11-14): SplatMe's part of a task's expanded panel on the Dashboard (`splatme/public/main.js`,
  `TrainSplats.jsx`, `TrainDialog.jsx`, `LogDialog.jsx`, `Dialog.jsx`, `api.js`; what they show is
  `trainingView.js`, tested by Jest in `public/__tests__`), the side menu's SplatMe page
  (`templates/settings.html`), and the views they need (`api.py`: `check`, the node's state for every user,
  trying an address without saving). Checked in a headless browser on the dev stack, on HomerunObliqueRGB
  (1,005 photos): the button, the dialog and its field errors, the page at phone width, the settings page; a
  Draft training started from the button, followed through a reload of the page into the training stage (the
  export took 3.5 minutes), its log read while it grew, then canceled, which left the task without a model as it
  was. Not checked in a browser: a training that completes ("View in 3D"), a failed one, and the page as a user
  who is not an administrator (the Django tests cover what that user is sent).

- Orchestration (2026-11-14): `splatme/training.py` (the job: export, send, follow, import; its record in the
  global data store; cancel; picking up a job that lost its worker), `splatme/node.py` (the node's API as the
  plugin uses it), `splatme/api.py` (train, status, cancel, log; the node's settings for administrators), tests
  in `splatme/tests/test_splatme.py` against a stand-in node (`tests/fake_node.py`). Checked on the dev stack
  with a task imported for the check, on the real node: 2,000 steps trained and imported in 226 s (84 s of it
  the export), a training canceled mid-way, and a worker job killed mid-training (picked up from the node's job
  after a minute, nothing exported again).

- Splat node (2026-11-14): `node/` (`splatnode.py`, the HTTP job service; `Dockerfile`, OpenSplat v1.2.2 on CUDA
  12.8 in a 10.6 GB image; `compose.yml`), its tests (`node/tests`, against a stand-in trainer), and the node in
  the dev stack (`sm-splat-node`, `dev/compose.splatnode.yml`). Checked with real jobs on the GPU: 2,000 steps
  in 49 s with live progress, the result downloaded, a running job canceled (the queued one then started), and a
  restart mid-job (the job is reported failed, with the reason).

- Spike (2026-11-14): the trainer is **OpenSplat**. Results under "Spike results" below.

- Scaffold (2026-11-14): the plugin `splatme/` (id `splatme`, name "SplatMe"; it registers and does nothing),
  its test (`splatme/tests/test_splatme.py`), the dev stack (`dev/webodm.sh`, `dev/compose.yml`,
  `dev/compose.gpu.yml`: http://localhost:8008, containers `sm-*`), Ruff, the `test` skill, `CLAUDE.md`,
  `README.md`. Jest, ESLint and Playwright arrive with the first script (the UI phase).

## Decisions (2026-11-14)

- **Training runs in a companion GPU container** ("splat node") the user starts beside WebODM with one extra
  compose file, as the NodeODX processing node is. The plugin reaches it over HTTP at an address set in the
  plugin's settings. No change to WebODM is needed: the plugin does not start the container (WebODM's containers
  have no Docker socket), it only talks to it. The container is not in the plugin's zip; it is an image and a
  compose file this repo publishes.
- **The trainer is OpenSplat** (https://github.com/WebODM/OpenSplat, AGPL-3.0), chosen by the spike over Brush
  and nerfstudio.
- **Training starts from a button** on a completed task; automatic training on completion came later (Automation, built),
  as a setting that is off by default.
- **First release: Docker installs of WebODM 4.0.0 only** (`webodmMinVersion` 4.0.0, Python 3.14). The native
  Windows app was planned, then dropped (2026-11-15: see "Native Windows app (dropped)"). 3.3.2 is not supported (its splat code is the same, so it could be added).
- **The node's address is a plugin setting, not one of WebODM's Processing Nodes** (Administration → Processing
  Nodes). A node listed there must speak NodeODX's API, is offered in the New Task form's "Processing Node"
  list and is picked automatically for ordinary tasks when its queue is the shortest
  (`ProcessingNode.find_best_available_node` does not look at the engine): a splat node there would be sent
  photos to process. The setting holds a host, a port and a token, so the node can be on another GPU machine.
  Listing it under Processing Nodes later needs a change to WebODM (skip nodes by engine), to propose then.
- **Datasets go to the node over HTTP**, as WebODM sends photos to NodeODX: the node does not have to be on
  WebODM's machine.
- **Training uses the task's results, not only its photos.** WebODM's export (`prepare_export`) already carries
  the structure-from-motion results: each photo's solved position and rotation (`shots.geojson`), the calibrated
  cameras with their lens distortion (`cameras.json`) and the dense georeferenced point cloud
  (`georeferenced_model.laz`) sampled to about 125,000 points, which the gaussians start from. No trainer run
  redoes the alignment.
- **The service in the splat node is written in Python**, standard library only.
- **Thermal tasks are a later phase** (built since, differently: see "Thermal tasks (built)"): TIFFs converted to radiometric JPEGs with the DJI thermal SDK that the
  DJI Thermal Analyzer plugin has, available only when that plugin is installed too.
- **Deployment is as simple and automated as it can be for a WebODM administrator.** Every design choice is
  weighed by how the plugin and the node are installed, updated and moved. What follows from it is under
  "Deployment" below.
- **The node's address and token are set by administrators, for everyone**: one node per WebODM, in the global
  data store; users never see the token.
- **Anyone who can edit a project may train its tasks** (`change_project`, as for WebODM's own splat upload).
- **Training again replaces a task's splat only when the new training succeeds.**
- **The "Train Splats" dialog offers a Quality choice and an Advanced section**: Draft (2,000 steps), Standard
  (7,000, the default), High (30,000, OpenSplat's default); Advanced, closed at first, has Steps, Image Size and
  Max Gaussians as numbers.
- **The settings are a "SplatMe" item in the side menu**, shown to every user (WebODM gives a plugin no way to
  limit a menu item): administrators get the node's address, token and "Test Connection"; other users see only
  the node's state, never its address or token.
- **JavaScript tooling is host-only and pinned**, the same set as webodm-dji-thermal: Jest, ESLint, Playwright
  in a root `package.json`. Other tooling needed along the way is proposed when it comes up.
- **Plugin guidelines first.** A pull request to WebODM only when a feature needs it and the user approves that
  change: small, targeted, with only critical tests.

## What the design must respect

- WebODM's webapp and worker containers have no GPU, no torch and no Docker socket; ODX has no splat option.
- `run_function_async` (`app/plugins/worker.py`) sends only the function's own source to the worker, takes
  JSON arguments, has no time limit and uses one of the worker's slots while it runs. The plugin's job in the
  worker therefore only exports, hands over, polls and imports; the heavy work is in the splat node.
- A folder in WebODM's temporary directory (`MEDIA_TMP`) older than 24 hours is deleted hourly, even mid-job:
  work in the plugin's persistent folder (`get_persistent_path`).
- The export is in the task's projected coordinates minus its offset, and the 3D view moves the model back by
  that offset. A trainer that re-centres, rotates or rescales the scene must have that undone, or the splat will
  not sit on the point cloud.
- Reprocessing a task deletes its `assets/` folder, the splat model included.
- A compacted task has no images; only JPEG images and non-spherical cameras export; the import needs the
  task's point cloud.
- A plugin cannot add an asset type (`available_assets` is rebuilt from `Task.ASSETS_MAP`). The plugin writes the
  existing one: `assets/splats/model.rad`, then `update_available_assets_field()`, `update_size()`, `save()`,
  as `process_splats` does. The 3D view, the download and the share links then work unchanged.
- There is no hook for a task's **⋯** menu. `Dashboard.addTaskActionButton` puts a button in the task's expanded
  panel, is called once when the panel opens and not again when the task changes.
- WebODM stops listening one moment after the first plugin's answer to a hook (`ApiFactory.js`): a button that
  waits for its script (the hook's dependency list) is dropped when another plugin answers first, and an
  immediate answer drops the others'. SplatMe answers none of the task panel's hooks (see "SplatMe's Tasks
  page (built)"): it trains on its own page and puts its line in the panel itself.
- `/api/workers/check|get|cancel/<id>` need no login (the id is the only secret): the plugin's own views check
  the project's permissions (`TaskView.get_and_check_task`, and `check_project_perms(..., ("change_project",))`
  to start, cancel or delete).
- Job state that outlives the page goes in the plugin's data store, read by a status view the page polls
  (as the cesiumion and dronedb plugins do).

## Deployment (what an administrator does, and what the design owes them)

- **The plugin is one zip**, uploaded in Administration → Plugins, and updated by uploading the next zip there
  (WebODM then asks for a restart). It needs nothing else in WebODM's containers: no Python package beyond
  WebODM's own, no change to WebODM's compose files, no environment variable.
- **An update deletes the plugin's persistent folder.** An uploaded plugin lives in `media/plugins/splatme`,
  which is also what `get_persistent_path()` returns, and an update replaces that whole folder (`app/admin.py`).
  So settings and job state live only in the data stores (the database); the folder holds only a running job's
  working files, and a job that loses them (an update, a restart of the worker) picks up again from its recorded
  state or fails with a message, never stays "training" forever.
- **The node is one image and one compose file**: a published image (no half-hour build), started with one
  command, updated with `docker compose pull && docker compose up -d`. Publishing the image needs a release
  workflow, decided in "Install, upgrade and uninstall".
- **The plugin and the node are updated separately**, so each says its version (`GET /info`) and the plugin names
  the mismatch and what to update, rather than failing mid-job. The node's API changes only by adding.
- **Connecting the two is one settings page**: the address and the token, a "Test Connection" button that says
  what is wrong (unreachable, wrong token, no GPU, version too old), and the node's state. Moving the node to
  another machine is starting it there and changing the address.
- **Nothing to clean by hand**: the node deletes its finished jobs, the plugin deletes its working files, and a
  failed job leaves nothing behind.

## Spike results (2026-11-14)

Machine: RTX 5060 Laptop GPU (8 GB), Docker under WSL2. Task: a residential street on the :8002 stack (220
JPEGs of 4032x3024, exported at 1600 px, 126,513 points sampled from the dense point cloud; 209 photos straight down and 11 oblique, so the
splat itself is poor). The other five tasks there are thermal TIFFs, which WebODM's export refuses.

- **OpenSplat v1.2.2: works.** Built from source in a container on `nvidia/cuda:12.8.1-devel-ubuntu24.04` with
  libtorch 2.7.1+cu128 and `CMAKE_CUDA_ARCHITECTURES="75;80;86;89;120"` (its own Dockerfile stops at CUDA 12.4,
  too old for an RTX 50). It has no released binaries.
  - It takes WebODM's training zip as its input (`opensplat training.zip -n <steps> -o <file>`), keeps the scene's
    coordinates unless given `--center`, undistorts the images itself, and writes `.ply`, `.splat`, `.spz` or
    `.rad`: with `.rad` there is nothing to convert.
  - 2,000 steps: 54 s, 3.0 GB of GPU memory. 7,000 steps: 192 s, 4.4 GB, 281,885 gaussians. The default is
    30,000 steps; `--max-gaussians` (default 5 million) bounds memory.
  - Progress is a line every 10 steps, `Step 1990: 0.189796 [99%]`, then `Wrote <file>`. It extracts the zip
    beside it (`opensplat-<id>/`), which is left behind and must be deleted.
  - Alignment: the gaussians' extents match the exported points', and in the task's 3D view the splat
    sits where the point cloud does. Its `.ply`, uploaded in the task's Splats dialog, converts with WebODM's
    `splat-tools`.
  - The build image is 27 GB (CUDA's development image, libtorch and the build): the splat node needs a second
    stage with only what the program runs with.
- **Brush v0.3.0: no GPU in Docker under WSL2.** It has released binaries (42 MB, Apache-2.0) and reads COLMAP
  data, but renders through Vulkan, and a container under WSL2 has only the CPU's Vulkan (llvmpipe): 200 steps
  produced nothing in two minutes. Not tried on a Linux host, where NVIDIA's Vulkan driver is available. A
  candidate for the native Windows app (since dropped).
- **nerfstudio: not tried.** Its image (`dromni/nerfstudio:1.1.5`, 13 GB, November 2024) has PyTorch 2.1.2 for
  CUDA 11.8, which does not support an RTX 50; it would have to be rebuilt, and its poses are centred, oriented
  and scaled by default.

Found on the way:

- A task whose images are not JPEG (the thermal tasks' TIFFs) cannot be exported: the plugin says so before
  starting. Drawing them is "Thermal tasks (built)".
- A headless browser draws the 3D view in software, slowly: a screenshot of it needs a small window and a long
  timeout (800x520, four minutes).

## Phase details

### The splat node made robust (built)

**Asked 2026-11-16:** WebODM's maintainer called `node/splatnode.py` fragile (their wording was not found in the
repository's issues, pull requests or commit comments). Reviewed the same day, reading the code and then making each
suspected failure happen against the real service (the tests' stand-in trainer, faults injected by hand).

**Found, run and confirmed:**

- A. The training thread dies on any error outside the training itself (a write failing for a full disk as a job
  starts, in `work()` or in `finish()`), and nothing notices: `/health` answers 200, Docker says healthy, new jobs
  are accepted and wait forever, the first stays "running". Only a restart clears it.
- B. One `job.json` without a `state` stops the node from starting (`KeyError` in `load()`): the container
  restarts in a loop until the file is deleted by hand.
- C. An error the code did not expect (a full disk during an upload) closes the connection without an answer:
  SplatMe says the node does not answer instead of why.
- D. Nothing has a deadline on the trainer: Cancel sends SIGTERM only, so a trainer that does not exit stays
  "running" and holds the queue, and `DELETE` waits for it forever (its request timed out). A trainer that hangs
  without exiting (as OpenSplat did on an unreadable photo, fixed at the pinned commit) holds the GPU for good.
- E. No socket timeout (`Handler.timeout` is None): a client that stalls mid-upload holds a thread and its partly
  written job folder until the node restarts.

**Found by reading:**

- F. `finish()` and `expire()` delete a job's extracted photos (up to gigabytes) while holding the one lock every
  request waits for: SplatMe's status requests time out after 15 s, and 5 minutes without an answer fails a training.
  Not measured.
- G. A job's state has no single owner: job records are changed from several threads, partly outside the lock; state
  changes happen in six places with no check that a change is allowed; the internal `canceling` flag is saved and
  served by the API; `self.process` assumes one job.
- H. Progress and "out of memory" come from OpenSplat's console wording (`STEP_LINE`, a substring); a reworded
  trainer silently loses progress, time left and the memory message, and no test holds real output.
- I. Routing is one `if` chain: a wrong method's 405 says "Not found"; HEAD answers 501.
- J. The tests' stand-in trainer always behaves, and no test fills the disk, damages a job file, stalls a client or
  ignores SIGTERM: why all of the above passed.

**Sound:** zip entry names checked before extraction, the token compared in constant time, `job.json` replaced
atomically, options range-checked, a failed upload cleaned up, the node run as an unprivileged user.

**Root causes, and what changes in the approach:**

1. Errors were handled for a job, not for the machinery that runs the jobs. Now: every loop that runs unattended is
   supervised, and a failure it can't recover from ends the process (crash-only), which Docker restarts
   (`restart: unless-stopped` in every compose file the node is run from) and whose start fails the job that was
   running, as a restart already does.
2. Waits had no deadline. Now: every wait has one (sockets, the trainer's silence, the trainer's stop, a request
   waiting on a job).
3. State had many writers under one lock that also covered slow work. Now: one owner of the jobs' state, one
   function for a state change that refuses an illegal one, copies handed out, and no file work under the lock.
4. The stand-ins only behaved. Now: each failure above has a test that makes it happen, written before the fix and
   seen failing on the current code; the stand-in trainer can misbehave (ignore SIGTERM, go silent, crash).
5. The trainer's output was matched from memory of what it prints. Now: matched against lines captured from a real
   run of the pinned OpenSplat, kept as a test fixture and captured again when the pin changes.

**The design** (same HTTP API and JSON, so SplatMe 0.2.0 needs no change; Python's standard library only, as now):

- **Jobs' state** in one class (the store): `create`, `transition(job_id, to, **fields)` (allowed moves only:
  queued → running or canceled; running → completed, failed or canceled; anything else refused and logged), reads
  answer copies. Saved through the same atomic write. The request to cancel is kept beside the record, not in it.
- **Files** are removed outside the lock: a finished job's leftovers and an expired or deleted job's folder are
  renamed into `trash/` under the lock (instant), and deleted by the worker without it; `trash/` is emptied at start.
- **The worker** catches and logs everything per pass and goes on; a job whose handling raised is failed with the
  error. If the worker's thread ends anyway, `/health` answers 503 and the process exits with an error, so Docker
  restarts it. Its last pass time is in `/health`, so a stuck worker is visible too.
- **Deadlines:** the trainer starts in its own process group; Cancel and stop send SIGTERM, then SIGKILL to the group
  after a grace period (20 s, inside compose's 30 s `stop_grace_period`). A trainer silent longer than
  `SPLATNODE_STALL_MINUTES` is stopped and its job failed with that reason; the default is set from the longest
  silence measured in a real training of the largest dev task (HomerunObliqueRGB, 959 photos), with a margin.
  `Handler.timeout` 120 s per socket read or write. `DELETE` of a running job stops it and answers at once; its
  files go when the trainer has stopped.
- **Startup** never fails on one job: a `job.json` that does not read or lacks a field is moved to `broken/`, named in
  the log, and the node starts.
- **Every request is answered:** an unexpected error answers 500 with its message (507 for a full disk), logged with
  its traceback. Routing is a table of (method, path pattern) → handler: 405 with `Allow`, HEAD wherever GET is.
- **Disk:** uploads in progress reserve their share of the free space, so two at once can't both pass the check.
- **The trainer's output:** progress and the memory message are matched against `node/tests/opensplat-output.txt`,
  lines captured from a real run at the pinned commit (step lines, preprocessing, CUDA's out-of-memory). A running
  job with no step line after its preprocessing logs a warning, so a reworded trainer shows in the log.
- **Version:** splat node 0.2.2 (0.2.1 was never published: the release workflow builds a node version once and
  refuses a changed node without a new one). Getting Started's expected output and the CHANGELOG follow.

**Tests** (`node/tests`, written first, each seen failing on the current code): a full disk at a job's start, at its
end and mid-upload; a damaged `job.json`; a trainer that ignores SIGTERM (Cancel, `DELETE`, stop); a silent trainer;
a stalled upload; the worker's thread ending (503, the exit); an illegal state change; a status request answered
while a large folder is being deleted (timed); the fixture's lines parsed. Then a real training on the dev stack's
node (`dev/webodm.sh up --build splat-node`), cancel and delete during it, and a restart of the throwaway node with a
job running.

**Build order:** the failing tests; the store and the transitions; the worker, the deadlines and the files; the
requests; the fixture from a real run; then the real checks, the docs and the version.

**Open decision:** none in the design (it changes no behaviour SplatMe or an administrator sees, except clearer
errors and stuck states that now end). The stall default is measured, not chosen.

**As built and checked (2026-11-16, branch `node-robust`):**

- The 15 failure tests were seen failing on 0.2.1 first. Three of them first passed for the wrong reason (SIGTERM
  reached the stand-in before it had set itself to ignore it; a timing loop missed the delete): they now wait for
  the trainer's first step and time the request at the delete. Then 38 tests pass, three runs in a row.
- The measured silences: HomerunObliqueRGB (959 photos, 1,600 px, a 559 MB zip, 3,000 steps) on the pinned OpenSplat
  took 133 s; the longest silence was 4.3 s (before the first step line, which comes every 10 steps), the
  extraction 2.2 s. An original-size export of thousands of photos on a slow disk is estimated under 10 minutes,
  mostly extraction: `STALL_MINUTES` is 30.
- A real out-of-memory could not be made on this machine (three trainings at once fit: WSL lets the GPU use the
  computer's memory); its sample is the pinned libtorch's message.
- On a throwaway node from the new image (port 3199, its own volume): a real training completed with its result;
  Cancel ended the trainer in 1.0 s; `DELETE` answered at once and the folder went; `docker stop` with a job
  training took 1.4 s and failed the job ("stopped"); `docker kill` then start failed it ("restarted"); HEAD and
  405 answer; then a job trained; nothing left in `trash/` or `broken/`, no trainer running.
- The dev stack's node rebuilt to 0.2.2 kept its 11 jobs from 0.2.0 (none set aside), and SplatMe's check reads it.
- Also found and fixed: the release workflow's version check failed any second commit within an unreleased node
  version (it compared with the commit that set `VERSION`); it now compares a published version's inputs hash
  (`splatme.node.inputs`, a label the build adds). Run locally: 0.2.0 (no label) noticed and skipped, 0.2.2 built,
  a different hash refused. While running it, its `imagetools create` for `latest` was not stubbed and tried to
  push; it was refused (no registry login here) and `latest` is unchanged (0.2.0's digest).

### Splash image and thanks (built)

Asked 2026-11-16 in `new.md`, before the release:

> add a pre-release phase to add a thank you section to the readme that thanks the primary contributing projects
> with webodm and Piero Toffanin (only personal callout) at the top of the mentions. Link to their official
> projects.
>
> I've added a splash image and a medium sized version of it in the ignored directory. Move both files to an
> appropriate location and check them in. Make the full sized version the readme and documentation splash image,
> use the medium one or resize if necessary.

**The images.** `ignored/splatme-2nd-logo.jpg` (2,912 x 1,440, 2.9 MB) and `ignored/splatme-2nd-logo (Medium).jpg`
(1,366 x 675, 241 KB): the SplatMe title in splashes, a drone and a model being trained, and WebODM's logo and name
at the top left.

- Moved to `docs/assets/splash/` as `splash.jpg` and `splash-medium.jpg` (no spaces or brackets in a path a page
  links to), and committed; `ignored/` no longer has them. They are not in the plugin's zip (only `splatme/` is).
- **Shown at the top of the README and the docs' Home**, above the first line. The full image is the splash; a page
  shows the medium one (241 KB rather than 2.9 MB, still sharp at the width GitHub and the site show it), and a
  click opens the full one. The site's build copies both.
- Its alternative text says what it shows, for a screen reader.

**Thanks.** A "Thanks" section at the end of the README and of the docs' Home (before the licence in the README),
each name linked to the project's official page:

- **Piero Toffanin**, first and the only person named: the creator and maintainer of WebODM, ODX and OpenSplat.
- **WebODM** (https://github.com/WebODM/WebODM): SplatMe is its plugin, and reuses its export, splat conversion and
  3D view.
- **OpenSplat** (https://github.com/WebODM/OpenSplat): the trainer in the splat node.
- **ODX** (https://github.com/WebODM/ODX): the sky model Ignore Sky uses.
- **Splat-Tools** (https://github.com/uav4geo/Splat-Tools): the conversion WebODM runs on a trained model.
- **PyTorch** (https://pytorch.org): libtorch, which OpenSplat trains with.

Each link and each "what it gives SplatMe" checked against the code and the project's page as it is built (who
maintains each one, from its repository, not from memory).

**Also changed:** the repo CLAUDE.md's "The README only introduces SplatMe and links to Getting Started and the docs"
and the same line in the `release-review` skill gain "with its splash image and its thanks".

**Decided with the user** (2026-11-16):

1. The splash is kept as it is, WebODM's logo and name included. Replaced the same day by the user's new images, without WebODM's logo.
2. The splash goes at the top; the 3D view screenshot moves below the first paragraph.
3. The thanks list above, with Piero Toffanin on WebODM's line, linked to https://piero.dev/.

**As built:** the images in `docs/assets/splash/`; the README and the docs' Home open with the medium image,
linked to the full one; the 3D view screenshot stays below the opening paragraphs; "Thanks" ends both (before
the licence in the README). Each link answered (2026-11-16). `zensical build` strict: no issues; the Home page
headless at 1,280 and 320 px: no console errors, no sideways scroll.

### The rest of the review's findings (built)

Asked 2026-11-16: the findings of "Release review of 0.2.0 (done)" left for later are fixed before 0.2.0's tag.
Node 0.2.2 is not published yet, so the node's changes stay 0.2.2 (no new `VERSION`). Each fix gets a test that
makes its failure happen, seen failing first.

*Unattended trainings (training.py)*

- **D**: `start()` replacing a stale record deletes that record's node job first (as `cancel()` of a stale job does);
  an automatic start goes through `start()`, so it is covered too.
- **E**: a new record is created under a lock on SplatMe's own `Plugin` row (`select_for_update`), the one row that
  always exists, since WebODM's data store has no unique key: `start()` reads the current record and writes the new
  one under it, so a second request sees the first's record ("already being trained"). `ensure_follower()`, which
  creates its record the same way, takes the same lock.
- **F**: the follower keeps its samples per node job, not per task, so a new training starts from none.
- **G**: a takeover counts only when the run it replaces had started (`run()` marks its record as it starts): a run
  still waiting in WebODM's worker queue is not a lost worker. A job that fails by the takeover limit while
  importing keeps its node job (the node deletes it after its keep-hours), as its model is finished.
- **H**:
  - splat-tools gets a deadline (1 hour; killed, then "The trained model could not be converted: splat-tools took
    longer than an hour").
  - The model, the kept `.ply` and its options are first written beside their places under temporary names, then
    renamed in place one after another: a failure while writing leaves the task as it was.
  - An answer from the node that is not JSON (a proxy's page) is a `NodeError` ("The splat node at … answered
    something that is not a splat node's answer"), which the follower treats as a node not answering, with its hour
    of patience.
  - An upload whose answer is lost (the connection drops after the zip is sent): SplatMe sends its run id with the
    upload (`ref`, which the node stores and lists in `GET /jobs`); when the answer is lost, it asks the node for the
    job with that `ref`. As built: it follows that job rather than deleting it (the upload did succeed); with no
    such job the training fails as before. Only to a node 0.2.2 or later (an older one refuses `ref`).

*The pages*

- **N**: the Tasks page stops asking while its tab is hidden and asks again when it shows. While a task processes it
  follows that task's status through WebODM's own task API (no folder read) and reloads the whole list only when a
  task's status changes.
- **O**:
  - Labels tied to their fields (`htmlFor`/`id`): Steps, Image Size, Max Gaussians, Quality, Thermal Colours, More
    Steps.
  - A failed New Task With Splats keeps the typed task name.
  - Title Case, one rule (the one most names already follow): articles, conjunctions and prepositions of three
    letters or fewer are lower case unless first ("Set Up a Splat Node", "Install the Plugin"); longer words are
    capitalised ("New Task With Splats", "Continue From Step"). Two names change: Crop To Boundary → **Crop to
    Boundary**, Use The Administrators' Defaults → **Use the Administrators' Defaults**, in the pages and the docs.
    The rule goes into `CLAUDE.md`.

*The splat node and its script*

- **R**:
  - A trainer that has not ended a minute after SIGKILL (stuck in the driver) fails its job ("The trainer could not
    be stopped") and the worker ends, so the process exits and Docker starts it again.
  - A watchdog thread exits the process when the worker's heartbeat is older than its limit (today only `/health`
    says 503, which Docker does not act on).
  - Deleting a running job moves its `job.json` to the trash at once, so a restart before its trainer stops does
    not bring it back as failed.
- **S**:
  - `upgrade` asks first when the node is training (`/info`'s `running`): "A training runs on the node: the upgrade
    restarts the node and that training fails. Upgrade now?" [y/N]. With no terminal it stops and names `--force`.
  - `connect --webodm` on a node that listens on every address says that it will then listen on this machine only
    (a WebODM on another machine can no longer reach it) and asks first.
  - `status` on a node that is not running says how to start it (the `docker compose … up -d` command for its
    folder).

*The release*

- **U** (`release.yml`):
  - Only "manifest unknown" from ghcr.io means a version is not published; any other error fails the job, never a
    build over a published version.
  - `latest` moves only to a version at least as new as the one it points to (its `org.opencontainers.image.version`
    label, compared as versions), so a tag on an older commit or a run by hand cannot move it back.
  - The login reads the token from the step's environment.
  - Tested by running the steps' shell on the host against a stand-in `docker`; the workflow itself first runs with
    the tag.

**Decided with the user (2026-11-16):** the Title Case rule and `upgrade`'s question as proposed above.

**Built (2026-11-16)**, branch `review-findings`. Each new test was seen failing on the code before it. Checked
live:
- The node, as its own container from this branch on another port: a real GPU job keeps its `ref` and is found
  by it; a running job deleted just before a `docker kill` is gone after the start.
- SplatMe → Tasks, on the dev stack in a headless browser with a processing task faked in its answers: one list,
  then WebODM's task API until the status changed, then one list; nothing for 35 s with the tab hidden, one list
  when shown. The labels name their fields. With the create request aborted, New Task With Splats keeps the
  typed name.
- `splatnode.sh` with a stand-in `docker` and `curl`, with and without a terminal.
- The workflow's step, run on the host against ghcr.io's real answers with pushes blocked: unpublished, published,
  older than `latest`, a registry that does not answer.

### Release check of 0.2.0 (done)

On a throwaway production WebODM 4.0.0 (port 8018, project `sm-scratch`, its own volumes and administrator,
removed after), with a copy of a 217-photo task imported from a backup zip made from a copy of its folder (the
dev task untouched), 2026-11-16:

- **0.1.1 as published**: the release's zip and `splatnode.sh` downloaded (the zip's SHA-256 the same as the
  local build's). Load Plugin (.zip) installed it in 8 s; after the restart it registered. The script installed
  node 0.2.0 from ghcr.io, connected to the throwaway, and saved the address and token in SplatMe. A Draft
  (3,000 steps) trained and imported in about 3 minutes. Then set: the default automatic options, the
  administrator's own options and the task's automatic training.
- **The upgrade, as Getting Started says**: Load Plugin (.zip) refused while SplatMe was installed; delete, load
  `dist/splatme-0.2.0.zip` (SHA-256 `4c9d598a…`, from 7886338), restart. Before the restart the plugins row
  still said 0.1.1 and `revive` answered 404 (the old processes); after it, 6 of 6 answered 204. Every SplatMe
  data store row was the same after as before (the job's record, the three options, the node's address, the token,
  which still matches the node's). The node: `main`'s `splatnode.sh upgrade`, with a `docker` wrapper standing in
  for the pull of a published 0.2.2 (it moved `latest` onto the local 0.2.2 build): "The splat node runs version
  0.2.2 (it was 0.2.0). Its jobs and token are kept. The previous image was deleted."
- **On 0.2.0**: SplatMe saw node 0.2.2; Continue trained 0.1.1's model from step 3,000 to 8,000 and imported it.
  Fix A with real Celery: the worker restarted during a training left its record frozen; after 103 s with no sign
  of life, one `GET revive` (what every signed-in page asks) took the training over within a second, and it
  completed. SplatMe → Tasks (View in 3D) and Administration → SplatMe ("The splat node is ready.") loaded
  without console errors.
- Cleaned up: `splatnode.sh uninstall --yes` (the jobs' volume, the tag), the stack's containers, volumes and
  network, the task copy. The dev stack and its node were not touched.

**Run again after "The rest of the review's findings" (2026-11-17)**, the same way, with `dist/splatme-0.2.0.zip`
from e7fd2b6 (SHA-256 `b31c05a5…`) and a node image built from that commit's `node/` (`splatme-node:relcheck`;
the dev stack's image predates the fixes). Added: an upgrade under a running training, and Continue on node 0.2.0.

- **On 0.1.1** (published zip, SHA-256 the same as the release's): node 0.2.0 installed from ghcr.io by the
  published `splatnode.sh`; a Draft trained and imported in 2 minutes; the defaults, the administrator's options and
  the task's automatic training saved.
- **The plugin upgraded under a running training**: a 7,000-step training of 0.1.1 on the node (step 520) while
  SplatMe was deleted, 0.2.0 loaded and WebODM restarted. 0.1.1's worker job died with the restart; the record
  stood still for 106 s; one `GET revive` and 0.2.0's follower took it over within a second (step 4,010 by then),
  and it completed and imported through `replace_files` (`.rad`, `.ply`, options; no staged file left). The record
  gained 0.2.0's fields (`waiting`); every setting was as before, and the token still the node's.
- **Continue on node 0.2.0** (no `ref`, which an older node refuses): 7,000 to 10,000 steps, imported.
- **`splatnode.sh upgrade` during that training, with no terminal**: refused with "…Upgrade once it is done, or run
  again with --force.", exit 1, the node and the training untouched. Once idle: "The splat node runs version 0.2.2
  (it was 0.2.0). Its jobs and token are kept. The previous image was deleted." (a `docker` wrapper standing in for
  the pull of a published 0.2.2).
- **On 0.2.0 with node 0.2.2**: Continue 10,000 to 13,000; the node's `GET /jobs?ref=<run>` found the job. WebODM's
  worker restarted mid-training: the record stood still until SplatMe's pages were opened (GET only), whose revive
  took it over; it completed and imported (iteration 13,000). SplatMe → Tasks (View in 3D) and Administration →
  SplatMe ("The splat node is ready.") without console errors. The Dashboard showed WebODM's welcome page: the
  throwaway had no processing node, so it lists no projects (WebODM's behaviour, not SplatMe's).
- No error or traceback in the webapp's, the worker's or the node's logs; the webapp logged both takeovers.
- Cleaned up as before (and the `relcheck` image); the dev stack and its node not touched.

### Fixes from the review of 0.2.0 (built)

Each with a test seen failing first, then passing (Django 99, Jest 75 with `__tests__/api.test.js`, the node's 40):

- **A**: `training.revive()` takes over every stale job when any task completes or fails (`task_completed`, and a
  new `task_failed` receiver, after the task's own handling) and from any signed-in WebODM page (`main.js` asks
  `GET revive`, 204), at most every 30 s a process (`REVIVE_EVERY`). The follower (`follow_node`, its pass now
  `follow_all`) survives its own errors, closing the database connection; 30 in a row (`FOLLOWER_ERRORS`) end it
  for the next revive to start another. Live: every signed-in page asks it, the login page does not.
- **B**: an HTTP error from the node gets the hour of patience a silent node gets ("Waiting for the splat node to
  answer (it answered 502)"); a training that fails for the node is dropped there. The fake node answers errors on
  request (`failures`).
- **C**: the heartbeat closes a broken database connection.
- **I**: Show Log gives a non-administrator `UNAVAILABLE` rather than the node's error.
- **J, K, L, M**: the Tasks page retries a failed first load and asks again for a list that crossed a row's
  action; the Splats line says why it has nothing ("Sign in again…" for a 403); a request with no answer says
  "WebODM did not answer…" (`api.js`'s `sendTo`); `training.unlisted()` gives the reason a task is not listed
  (the status' `unlisted` with `?listed=1`), shown on the Splats line. Live: a 502 on the first list, then the
  rows 15 s later; a 403 on the line, then its message.
- **P**: CUDA 12.8.2 base images (devel `sha256:7fc48a36…`, base `sha256:b382332b…`, from Docker Hub 2026-11-16),
  `apt-get upgrade` in the final stage. Built and a 3,000-step training of a 217-photo task completed (90 s) on a
  throwaway node; the dev node rebuilt on it.
- **Q**: `splatnode.setting()`: a value that is not a number of at least 1 is logged and its default used (checked
  in the throwaway node's log with `SPLATNODE_STALL_MINUTES=abc`).
- **T**: the node job checks the tag against the manifest before anything is pushed (its script run for v0.2.0
  and v0.2.1).
- **The documentation**: the corrections and removals listed in the review, and `admin.png` retaken (node 0.2.2).

### Fixes from the release review of 0.3.0 (built)

**Decided with the user (2026-11-19):** the recommended set: A, B, C, M, N, O, P, the low E, G, I, Q, R, S, T, U,
V and the documentation; D measured first, then decided with the user; F, H, J, K, W and X wait. The check task
restored the same day (an Apply of its empty edits: 10,028 splats left out by its boundary, as trained). For A,
Edit Splats and its model only for those who may change the task's project; for B, Download .ply stays open to
anyone who may see the task, its file kept per task until the edits or the model change, one made at a time.

**Design:**

- A. The trained model and its options move from `assets/splats/` to the task's `data/splatme/` folder, which
  WebODM's asset view and Download Assets → All do not serve, and its backups and Duplicate still copy. A task
  trained before moves its files there the first time SplatMe looks for them. The Edit Splats page and a new
  `task/<id>/model` request serve it only to those who may change the project; others are told so. The floaters'
  request likewise.
- B. Download .ply keeps its file in the plugin's `downloads/<task>/`, named by a hash of the trained model (size,
  time), the edits and the boundary; a request for the same serves it, a change makes it again and drops the old.
  One is made at a time for a task (a lock file); a second request waits for it, up to a deadline. Files not asked
  for in a day, and those of deleted tasks, are removed.
- C. An Apply is `waiting` until its worker job starts; a waiting one is not failed as lost until a longer deadline,
  as trainings are.
- E. An Apply removes the task's earlier runs' folders when it starts.
- G. Strength must be a string, a number too large reads as out of range, the body must be an object, and a
  trained model whose header does not read gives a clear error, all as 400.
- I. A file error is logged with its details; the answer says the model could not be made, without paths.
- P. The edits a model was made with (an Apply or a training's import) are kept as a hash; the page says when
  the saved edits differ: "The edits changed since they were applied."
- M. One save at a time: a change while one runs is sent when it answers; Apply waits for it.
- N. The page reads the splats' positions from the `.ply` itself (32-bit), not from Spark's packed splats.
- O. Escape while drawing a polygon tells the page, as Cancel does.
- Q. A box's handles attach only for those who may edit.
- R. Apply's progress stops on a 403, 404 or 500 and says why; it keeps asking only when WebODM does not answer.
- S. The floaters' error said once; Apply enabled when a training running at the page's start ends; a failed load
  can be tried again; `pointercancel` ends a stroke; a field's typing is one Undo step; the box fields' labels
  match the panel; drawing a polygon on a phone scrolls its Finish into view; a task not found shows the page's
  heading and a link back; the empty list's text names every tool; the Tasks page's intro names editing.
  Colour Adjust's clipping and two tabs wait.
- T. `splatme/LICENSE`, the AGPL text, in the zip.
- U. The vendored Spark's `sourceMappingURL` line removed (its hash in `vendor/README.md` updated).
- V. eslint 10.15.0; Zensical 0.1.2 in `requirements-dev.txt` and, with hashes, `docs/requirements.txt`.
- The documentation: the corrections and removals listed in the review, and a 0.2 to 0.3 upgrade in Getting
  Started; the screenshots of SplatMe → Tasks and Edit Splats taken again once the pages are fixed.
- D. The worst cases Apply allows timed on the dev machine (a model of a few million splats, lassos at 2,000
  corners, brushes at 20,000 points); the times go to the user, who decides on lower limits or a cancel.

**Built (2026-11-19)**, on branch `fix-review-server`:

- D measured in the dev stack's web container, on a million synthetic splats: a box 0.04 s; a polygon or lasso of
  2,000 corners 3.7 to 3.8 s; a brush stroke of 20,000 points 3.8 s; 500 strokes of 40 points 4.5 s. So 200
  maximal edits take about 15 minutes a million splats. The user chose a Cancel: `POST task/<id>/apply` with
  `cancel` marks the record canceled and clears its run; the job checks its run before each chunk of the cut and
  after the conversion, so it stops, or does not replace the model. The same check covers F. Edit Splats has
  Cancel beside Apply's progress.
- Q needs nothing more: with A, a user who may not edit never gets the editor or the model.
- L: Getting Started's 0.2 to 0.3 section says why the restart matters (an old worker looks for the trained models
  where 0.2 kept them: seen live, an Apply failed "not trained by SplatMe" until `sm-worker` restarted).
- Code: `training.py` (`trained_dir`, `trained_model`'s move, `completed`, `shown_current`, `set_shown`,
  `edited_model` with `download_dir`, `clear_downloads`, `download_name`, `get_apply`'s requeue, `check_apply`,
  `cancel_apply`), `edits.py` (`fingerprint`, `get_with_fingerprint`, the checks of G), `api.py` (`Model`, the
  floaters and the edits for editors, file errors, Apply's cancel), `plugin.py`; `Editor.jsx`, `editor/viewer.js`
  (`fetchBytes`, `onPointerCancel`), `editShapes.js` (`plyPositions`, `applyText`), `Editor.scss`, `Tasks.jsx`;
  `splatme/LICENSE`; the vendored Spark and its README; `package.json`, `requirements-dev.txt`,
  `docs/requirements.txt`; the docs and two screenshots.
- Tests: 10 new Django tests (146 in all), each seen failing on the code before its fix; 4 new Jest tests (124),
  the reader's seen failing without it. Ruff, ESLint, the docs' strict build: clean.
- Live, on copies of the check task (deleted after), headless with the GPU: the model loads through SplatMe's
  request; the view counts 10,028 splats outside the boundary, the server's own count (10,030 before N); Escape
  frees the panel; the notice shows after a change and clears after Apply; Cancel stops an Apply and keeps the
  model; at 320 px the drawing controls stay in sight; a plain user who may not see the task gets the heading,
  the link back and the reason; no console error.

### Release check of 0.7.0 (done 2026-12-15: passed, the Windows app included)

`dist/splatme-0.7.0.zip` from 921827a, SHA-256 `6287f45a...`, on a throwaway WebODM 4.1.1 (`rehearse.sh`, the Brighton
Beach task copied twice), and the published node 0.3.1 throughout (its image's inputs are unchanged since v0.6.0). 0.6.0
installed with its node: a training completed, the three saved settings, a longer training started. The plugin
upgraded to 0.7.0 under it (refused over the installed one, deleted, sent again): after the restart the record stood
still, one `revive` took it over, it completed. Settings and token unchanged; the browser that visited before loaded
`main.js?v=0.7.0` and the new bundles from the network. Continue completed. `splatnode.sh upgrade` (the new script)
with no terminal while training: refused naming `--force`, exit 1, files unchanged; once idle: "The splat node runs
version 0.3.1 (it was 0.3.1). Its jobs and token are kept." Then Continue, the node busy with no error, a second
training queued, the worker restarted mid-training and taken over, both completed; the pages without console errors.
Logs: only the takeovers. Cleaned: the throwaway's containers, volumes and networks, the node, the scratch folder.

A first run stopped at the install of 0.6.0's node by 0.6.0's `splatnode.sh`; the same command worked by hand a minute
later. Its output was filtered out, so the cause is not known; `rehearse.sh` now prints it when that step fails.

The Windows zip (SHA-256 `df64c6e6...`, the same files plus seven in `public/build`): in the app (WebODM 4.1.0) 0.6.0's
build was deleted and 0.7.0 sent through Administration's plugin page: "SplatMe installed successfully", its files the
zip's. After the user restarted the app, on a copy of
the Brighton Beach task (18 photos) and the user's own node (0.3.1, `splatnode.sh`, port 3100): a Draft completed in 66 s
(49 s of training), shown in View in 3D and on the Tasks page. Continue to 4,000 steps completed too, its model replaced
while a slow download of the old one ran; that download arrived intact (it was not shown that Windows still held the file
open then, so the wait for an open file is checked only by the review's run in the app's Python). The test task and
its project were deleted. Not checked on the app: New Task With Splats, automatic training.

### Fixes from the release review of 0.7.0 (built 2026-12-15)

All but Z and AA, which need a new splat node version (the user's choice; with the next one), on branch `fixes-0.7.0`,
each with a test seen failing on the code before where the code can be tested (Django, Jest, the node's):
- The plugin (A, B, F, W, X, Y): `convert` polls splat-tools, its errors in a file; `JOB_STALE` (600 s on Windows) for a
  job's own steps, `STALE` for the follower; `when_closed` and `put_in_place` wait up to 15 minutes for a file open on
  Windows, `replace_files` keeps hard links to what it replaces and puts it back; `taskkill` for PDAL's .bat. Run in the
  app's own Python under eventlet with the real splat-tools: a 1.2 GB model converted in 149 s with 149 one-second
  beats, stopped at its timeout, and an open model waited for, then put back.
- The pages (G to M, O to U): `Upload.commit` asks WebODM for the task before a second commit; `placed` in a copy;
  `forgetSent` in the model's worker. Looked at live: the GPU form (simulated nodes), Clone Patch and the tab switch on
  a copy of the check task. By reading only: M, R and S.
- The script (N, V), not in the node's image: node 0.3.1 stays. The docs (C, D, E), the version, the changelog.

### Release review of 0.7.0 (done 2026-12-15; fixes: all but Z and AA, the user's choice 2026-12-15)

`main` at e369eaf against v0.6.0: only the Windows app work changed, the whole product read again by three readers
(the plugin's Python, its pages, the splat node and its script); the release, the pins, the docs and the live sweep
by hand. "checked": made to happen by a script against the real code, or confirmed again in the code; "read": from
reading only. Tests: Ruff, ESLint, Jest 275, node 162, Django 242, the strict docs build, all passing. Live sweep
(Dashboard, Tasks, Settings, Node Settings; `admin` and `testuser`; 320 and 1,280 px): no console error, no
overflow, the admin page refused to the plain user, no token in a page.

**High (the Windows app only)**
- **A (checked)**: `convert` (`training.py`) waits in `subprocess.run`, which on the app blocks its only worker
  process (Celery on eventlet): no heartbeat, and its timeout does nothing. A conversion over `STALE` (60 s) is taken
  for a lost worker: a training is imported again up to its fourth loss, then fails; Update the Model on the splats
  fails every time. `splat-tools.exe` took 168 s on a synthetic 236 MB model. Popen, polled, stderr to a file, and a
  longer `STALE` on Windows for the other long steps (the export's PDAL, floaters, copies).
- **B (checked)**: Windows refuses to replace a file that is open. A model being viewed or downloaded while a
  training imports fails the training, or leaves the new `.rad` beside the old `.ply` (no longer continued or
  edited). Retry with a deadline, put the old `.rad` back if a later replace fails, `drop_thumbnail` included.

**Medium**
- **C (checked, timed from the app's Python)**: `http://localhost:3100` takes 2 s a request on Windows (IPv6 first,
  the node on IPv4 only), `127.0.0.1` 0.01 s: `docs/windows.md` (step 7, the table) and `node.html`'s help.
- **D (checked)**: `docs/windows.md`'s Upgrade stops the node first, which skips the script's warning of a running
  training, and a failed download leaves it stopped. The stop belongs to step 3 only.
- **E (checked with stand-ins)**: a Windows program on port 3100 makes step 2 fail on every try (`port_in_use` sees
  only WSL). A troubleshooting row: run it with `--port 3200`.
- **F (checked)**: on every platform, `import_model` checks only for a cancel before it replaces the model, not that
  it is still the job's run: a run given up can overwrite the newer one's. `update(task_id, run)` before it.
- **G (checked in the code)**: a node's assigned GPU that is missing: with one GPU left the form has no GPU field to
  change it; with more, any save clears it. Offer it as missing, send `gpu` only when changed.
- **H (checked)**: New Task With Splats: a lost answer to the commit, never retried, tells the user to cancel, which
  removes a task WebODM may be processing.
- **I (checked)**: the model's Restore brush also shows a Clone Patch Fill's triangles left out on purpose: a doubled
  surface, written by Update the Model too.
- **J (checked)**: after an edit the model worker could not work out, pieces it never sent count as sent: the view
  stays wrong.
- **K (checked in the code)**: Use the Administrators' Defaults keeps the previous node's trainer: Save files
  OpenSplat's options under a LichtFeld node.
- **L (checked in the code)**: the model's Clone Patch: Place Copies right after a depth change uses the old depth's
  answer; a source over the limit is then skipped without a word.
- **M (checked in the code)**: a proxy's 502, 503 or 504 ends Update the Model's progress until a reload.
- **N (checked)**: `splatnode.sh install` interrupted (Ctrl+C) while the node starts is not undone and shows no token.
  `trap 'exit 130' INT TERM HUP`. The script is not in the image: no new node version.

**Low**
- Pages: **O** (checked in the code) the list's Place More Copies skips the panel's limits; **P** (checked) the Remove
  brush takes a copy's far side; **Q** (read) an edit made during the save is lost when switching Splats and 3D Model;
  **R** (read) the splats' download goes on after the view closes; **S** (read) a dead worker leaves the depth panel
  working; **T** (checked in the code) the GPU field's help is out of date, and shows "NaN GB" without a memory size;
  **U** (checked in the code) a floaters error's reason repeated.
- Script: **V** (checked) `status` and `connect` print the LAN address when the node listens on 127.0.0.1.
- Plugin: **W** (checked) Measure's 15 s limit does not stop PDAL on Windows; **X** (checked) two first Ignore Sky
  trainings at once on Windows, one fails (a file named by the process id); **Y** (read) saving a thumbnail while the
  old one is sent is a 500 on Windows.
- Node, each needing a new node version, so for the next one: **Z** (checked) a trainer is left running if its
  output thread can't start; **AA** (checked) `broken/` is never emptied.

**Documentation**: `windows.md`: "one feature does not work" and "On the Splats tab it works" are false for larger
models until A; the 11 GB is the node alone; Upgrade to say that trainings and downloads must be over. At the
release: the version, the changelog's heading, Getting Started's Upgrade.

**Found sound**: `try_lock`, imports and Ignore Sky on Windows; the prebuilt pages on 4.0.0 to 4.1.1 (by comparing
the sources); permissions, CSRF, the token; Measure's plain path on Linux (three dev tasks); both zips (the Windows
one only adds `public/build`); the pins (Ruff and Zensical minor versions behind; npm's moderate advisories are dev
only, AF of 0.5.0). Not covered: continuing, New Task With Splats and automatic training live on the Windows app; the
release workflow's changed job on a runner.

### Release check of 0.6.0 (done 2026-12-02: passed)

`dist/splatme-0.6.0.zip` from 1673901 (branch `release/0.6.0`), SHA-256 `e8befb7c...`, and a node image from its
`node/` (0.3.1), on a throwaway WebODM 4.1.1 (`rehearse.sh`, the Brighton Beach task copied twice). 0.5.0 installed
with its node 0.3.0 (its own `splatnode.sh`): a training completed, the three saved settings, a longer training
started. The plugin upgraded to 0.6.0 under it (refused over the installed one, deleted, sent again): after the
restart the record stood still, one `revive` took it over, it completed. Settings and token unchanged; the browser
that visited before loaded `main.js?v=0.6.0` and the new bundles from the network. The 0.3.0 node told "lacks
choosing its GPU on a machine with several: update it to 0.3.1 or later" (J). Continue on the old node completed.
`splatnode.sh upgrade` with no terminal while training: refused naming `--force`, exit 1, files unchanged; once
idle: "The splat node runs version 0.3.1 (it was 0.3.0). Its jobs and token are kept." (and "The previous image is
still used ...: kept", the stand-in's tag). On 0.6.0 and 0.3.1: Continue, the node busy with no error, a second
training queued, the worker restarted mid-training and taken over, both completed; the pages without console
errors. Logs: only the two takeovers. Not checked here: the upgrade's move to the legacy image on a GTX 10 (P5,
after the release). Cleaned: the node uninstalled, `splatme-node:latest` tagged back, the stack and its volumes,
the image and the scratch folder removed; the `sm-` containers as they were.

### Fixes from the release review of 0.6.0 (built 2026-12-02)

All but S, W and Z (the user's choice), each with a test seen failing on the code before (Django in
`test_splatme.py`, Jest, the node's in `node/tests`), merged branch by branch; Django 239, Jest 275, node 162 on
WebODM 4.1.1:
- `review-plugin-0.6.0` (B, J, L, P, T, U, AF and the plugin side of AA; A, F to I, Q, R on Edit Splats):
  `shown_model` counts the copies added; `CURRENT_VERSION` 0.3.1; a missing GPU stays assigned (`gpu_missing`, the
  box warns); UUIDs for administrators only, each GPU `assigned`; `edit_node` (a node form saved whole);
  `MAX_TASK_COPIES` 200 and a `MemoryError` as an `EditsError`; a GPU memory nvidia-smi can't read is None. The
  editor: the model's Clone Patch drawn without a box (`splatSource`), a drag keeps the anchor, the source counted
  as the server does (`inBox`), the tool ended by a delete, Undo or Clear, a tap places a model copy, Turn Left,
  Turn Right, Raise and Lower buttons (`nudgeCopy`, within 20 m), a worker's error shown. Checked live with the
  `editor-check` skill on both kinds.
- `review-node-0.6.0` (K, M, V, X, Y, AA, AB): the last GPU reading used when nvidia-smi gives none; `upgrade` in
  the "no kernel image" messages; `read_job` checks every field's type; `job_gpu` reset in a `finally`; an
  unreadable number is None; nvidia-smi samples captured (`node/tests/nvidia-smi*.txt`, RTX 5060, driver 615.83,
  UUID replaced), which found the "CUDA UMD Version" header; `SPLATNODE_PREVIOUS_IMAGE` finishes a failed move;
  `other_gpus` skips GPUs another installed node covers.
- `review-release-0.6.0` (AC, AD, AE): the anonymous pull checked before tagging, a ghcr.io error told from "not
  found", `persist-credentials: false`, timeouts, cross-spawn 7.1.2.
- `webodm-4.1.1` (E, AG): the dev stack on 4.1.1; `drop_cached_models` removes `model.nxt`.
- `review-docs-0.6.0` (C, D, N and the documentation's list) and `editing.png` retaken.

### Release review of 0.6.0 (done 2026-12-02; fixes: all but S, W, Z, the user's choice 2026-12-02)

`main` at 68f2bbf (plugin 0.6.0 to be, node 0.3.1 unpublished), against v0.5.0. Read by five readers in parallel
(the plugin's Python, its pages, the splat node, the release and its pins, the docs), the main findings checked
again in the code before this record ("checked": confirmed in the code or made to happen by a script against the
real code; "read": from reading only). Tests: Jest 274, node 149, Django 236, all passing. Live sweep: Dashboard,
SplatMe → Tasks, SplatMe → Settings, SplatMe → Node Settings, as `admin` and `testuser`, 320 and 1,280 px, both
dev nodes on node 0.3.1: no console error but livereload's, no horizontal overflow, the plain user refused the
admin page (403) and shown no node address.

The user's decisions (2026-12-02): fix all but S, W and Z; ship Several GPUs saying it has been checked only with a
simulated second GPU (N); move the dev stack to WebODM 4.1.1 and run the release check on it (E); the user runs the
release workflow by hand once before the tag, so the legacy image is built on a runner (O).

**High**
- **A (checked)**: a model Clone Patch makes Edit Splats' 3D Model throw: `drawShapes` (`viewer.js`) draws every
  `clonepatch`'s source as a box since the splats' Clone Patch, and the model's has no `center`. A task with one
  saved can't open its model ("The model did not load: edit.center is not iterable"); the first copy placed is not
  saved. Draw the box (and attach the handles) only for the splats' kind.
- **B (checked)**: a Replace copy that turns a patch in place (as many splats removed as added) is dropped:
  `shown_model`'s `kept == total and not change` (`training.py`) returns the trained model, since `kept` counts the
  copies. Apply, the import and Download give the unedited model while the page says applied.
- **C (checked)**: "Administration → SplatMe" is wrong on WebODM 4.0.x (no Administration item there since 0.6.0;
  WebODM adds it from 4.1.0): about 15 places in the docs, `splatnode.sh` (`say` before Add a Splat Node),
  `node.html` (the GPU warning, `notes()`). Name SplatMe → Node Settings.
- **D (checked)**: Getting Started's Upgrade is still 0.4.0 to 0.5.0 (WebODM 4.0.1, the 0.5.0 zip, node 0.3.0); the
  install's sample says 0.3.0.
- **E (checked)**: WebODM 4.1.1 released 2026-12-02 (a never-cache middleware, nginx headers for `/static/`; Django
  and DRF unchanged); the dev pin is 4.1.0.

**Medium**
- **F (checked)**: dragging a splats Clone Patch's source box drops its `anchor` (the transform's `objectChange`
  replaces `source`), so every copy jumps in height; Place More Copies sets the anchor again, moving copies placed.
- **G (checked)**: the source's 200,000-splat limit counts kept splats on the page, every trained splat on the
  server (`edits.py`): Place Copies allowed, Update the Model refused.
- **H (checked)**: deleting an edit or Undo while placing copies leaves the tool on an index: on the splats every
  move throws, on the model a click overwrites another edit. End the tool in `remove`, `clear` and `step`.
- **I (read)**: on touch, a tap places no model Clone Patch copy (the hit is set only on a move); neither tool can
  turn or raise a copy without a wheel or keys.
- **J (checked)**: `node.py`'s `CURRENT_VERSION` is 0.3.0: a 0.3.0 node's administrator is not told GPU choice needs
  0.3.1.
- **K (checked)**: a slow `nvidia-smi` (over 10 s) at a job's start drops the GPU given to the node: no
  `CUDA_VISIBLE_DEVICES`, nothing in the log. Fall back to the node's last reading and say so.
- **L (read)**: one GET while an assigned GPU is missing from `/info` deletes the assignment for good
  (`forget_gpu`). Keep it; a missing GPU trains on automatic and the admin page warns.
- **M (checked)**: the node's "no kernel image" message says `install --trainer ...`, which refuses while a node is
  installed; `upgrade` moves it. Also the legacy node's message, and The Splat Node page.
- **N (checked)**: Several GPUs checked only with a simulated second GPU; the docs and changelog say so.
- **O (read)**: the legacy image never built on a runner: the user's run by hand before the tag.
- **P (checked)**: Clone Patch limits are per edit (10,000 copies allowed in all: about 27 min for a 10M-splat model,
  part of it in a Download GET); a `MemoryError` in `copies()` fails a finished training instead of falling back to
  without edits. Cap the copies per task; catch `MemoryError`.

**Low**
- Pages: **Q** a copy's raise unlimited on the page (the server refuses beyond 20 m); **R** a model Clone Patch
  worker error shows as "It takes nothing", a dead worker as "Finding what it takes…" for ever; **S** (deferred)
  copy meshes rebuilt on every frame of a source-box drag.
- Plugin: **T** OneNode POST saves the GPU before the name and address are checked (a 400 leaves it saved); **U**
  GPU UUIDs reach every user; **AF** `edits.py`'s comment on `copies` (None is refused).
- Node: **V** a job record with a field of the wrong type stops the queue while `/health` says ok; **W** (deferred,
  as in 0.3.0) 128 idle unauthenticated sockets lock a standalone node out; **X** a failed move then a second
  upgrade leaves the old image; **Y** `other_gpus` proposes a node already installed; **Z** (deferred, no effect on
  0.6.0) the driver check reads the local `:latest`; **AA** one `[N/A]` from `nvidia-smi` drops every GPU, and its
  output is parsed against hand-written stand-ins only (capture samples); **AB** `job_gpu` stays set after a trainer
  that failed to start.
- Release: **AC** the anonymous pull is checked after `latest` moved (0.5.0's run showed a new package from this
  repo comes out public: CLAUDE.md's "starts private" reworded); **AD** cross-spawn's critical advisory (Windows,
  dev only): lock update; **AE** the hash error names no `legacy.args`, a transient `imagetools` error read as a
  private package, `persist-credentials`, job timeouts, the header comment, `requirements-dev.txt`'s 4.0.1, the
  vendor README's `modelView.js`.

**Found while moving to WebODM 4.1.1 (E)**
- **AG (high, checked)**: WebODM 4.1.1's 3D view streams a task's GLB as `model.nxt`, built once into the task's
  assets cache; SplatMe's Update the Model removed WebODM's smaller cached GLBs but not it, so the 3D view kept
  the model from before. `meshes.drop_cached_models` removes it too (`Task.get_nxt_path`, 4.1.1 and later). Checked
  live on 4.1.1 on a copy of the check task: built, removed by Update the Model, built again from the new GLB. A
  build under way while Update the Model runs could still write the old one (WebODM's lock; not handled).
- Found by the node's fixes (AA's samples): this machine's driver (615.83, WSL) heads `nvidia-smi` with "CUDA UMD
  Version", not "CUDA Version", so `splatnode.sh`'s driver check read nothing and passed every image; it reads both.

**Documentation** (corrections, then removals): the legacy image in Licences and Source; `install.md`'s node
versions; the Circle drawn from its middle; `editing.png` without Clone Patch; nodes sharing a GPU (several GPUs);
the GPU line only with two or more; "before downloading" only with `nvidia-smi`; a second node added by itself on
WebODM's machine; the overviews without Clone Patch; `using.md` "0.3.0 or later"; `how-it-works.md` 4.1.0; the
texture-limit message without Clone Patch; the changelog's order and its node requirement in the header; CLAUDE.md's
node paragraph and code list. Removed: the changelog's 4.0.1 history and "Docker Desktop lets such a node start",
`editing.md`'s median, `splat-node.md`'s PyTorch reason, CLAUDE.md's 4.0.1 history, the GPU warning's wording.

**Found sound**: the splats' Clone Patch rule on the page and the server (but G), its spherical harmonics turned
(checked numerically); permissions, CSRF, XSS, the token; every WebODM API used exists in 4.0.0; 0.5.0's saved state
reads unchanged; the node's failure handling (the upgrade from 0.5.0's install on a GTX 10 against stand-ins, a
failed download or compose up undone); the release workflow (triggers, permissions, actions pinned by SHA and
latest, the zip, 0.3.1 built new and 0.3.0 left); the pins (but E and AD; Zensical 0.1.5 and minor dev pins
behind, no advisories).

### Fixes from the release review of 0.5.0 (built 2026-11-27)

All but AB (the user's run by hand), AC (deferred) and AF (dev only), each with a test seen failing on the code
before (Django in `test_splatme.py`, the node's in `node/tests`), merged branch by branch:
- `review-plugin` (A to C, F to M, O, P; `training.py`, `api.py`, `node.py`): `start` no longer filters a model's
  options (`parse_options` and `skipped_options` already do); `listed_node` (a removed node is the default for the
  settings that chose it); `saved_setting` keeps the options from before for trainers not yet saved, and a first
  own or task setting starts from what the form showed (`set_auto` takes the user); `job_node_id` (a record from
  before plan 25 means `default`); `training_on` (removal and a new address refused while a training is under way
  or waits for `revive`, under the lock); `name_after_trainers` takes no lock when nothing changes;
  `node.checked_info` (a broken `/info` cannot fail the pages); `GET node`'s address for superusers only; Check asks
  no node for those who may not train; `follow_all` asks a silent node once a look; `CURRENT_VERSION` 0.3.0 with
  `ADDED` (what an older node lacks).
- `review-pages` (D, E, N): Save and the new task wait while a node switch is answered, and a failed switch goes back;
  Train Splats shows "Checking the splat node" while switching; Change opens with the chosen node's trainer's
  options; the node panel's errors beside their button, and a removed node's open form closed. Checked live with
  the node's answers delayed and failed in the browser.
- `review-node` (Q to X): `extract_resume` reads the header first and checks the model's size against its splats
  and the disk, and the dataset's unpacked size is checked at upload and before unpacking; the trainer's process
  group is killed after it exits; the rewrite's chunk is 64 MB; `segments` caps a line at 64 KB; a LichtFeld
  progress line counts only with the job's total; a damaged model is a 400; a cancel after the unpack or the
  rewrite starts no trainer; the pty master is closed when the trainer cannot start; `Server` (at most 128
  connections); `splatnode.sh`: `free_port` skips other installs' ports, `uninstall --yes` keeps a local image,
  `node_info` passes the token on curl's stdin.
- `review-release` (Y, Z, AA, AD, AE): images pushed under `run-<run id>`, then the `publish` job tags both and
  checks an anonymous pull before the plugin's release; a package never published is recognised through the API;
  `lichtfeld.Dockerfile` builds from CUDA 12.8.2 (the tag OpenSplat's uses); `AGPL-3.0-only`; a concurrency group.
- `review-docs` (AG to AK) and the two screenshots retaken (`admin.png`, `train.png`).

### Release review of 0.5.0 (done 2026-11-26; fixes: all but AB, AC, AF, the user's choice 2026-11-27)

`main` at f4ba2b1 (plugin 0.5.0 to be, node 0.3.0), against v0.4.0. Read by five readers in parallel (the plugin's
Python, its pages, the splat node, the release and its pins, the docs), each finding checked again in the code
before this record ("checked": confirmed in the code or made to happen by a script against the real code; "read":
from reading only). Live sweep: Dashboard, SplatMe → Tasks, SplatMe → Settings, Administration → SplatMe, as
`admin` and `testuser`, 320 and 1,280 px, with both dev nodes: no console error, no horizontal overflow, the plain
user refused the admin page (403) and shown no node address.

**The plugin**
- **A (high, checked)**: Continue on the other trainer keeps only the options the node lists
  (`training.py` `start`, the `trained_kind != node_kind` filter), so SplatMe's own options are lost: Image Size
  falls back to 1,600, Crop to Boundary turns on, Ignore Sky and a thermal palette are dropped (the photos drawn in
  other colours than the model learned). Filter only `NODE_OPTIONS`.
- **B (high, checked)**: removing a node leaves its id in the administrators', the users' and the tasks' saved
  settings; `saved_setting` then refuses it ("That splat node is not set up in SplatMe"). New Task With Splats
  fails to create the task, and a task's Change dialog cannot save, not even to turn training off; with one node
  left nothing on the page can fix it. Treat an id no longer set up as the default (as the automatic start does),
  in the forms and in `saved_setting`.
- **C (medium, checked)**: a setting from 0.4.0 (only `options`) loses them on its first save: `options` becomes
  the trainer just saved, and the other trainer falls back to it (LichtFeld's steps and Max Gaussians shown and
  sent to OpenSplat). Keep the options from before for the trainers not yet saved.
- **D (medium, read)**: while a form switches node (up to 15 s when a node does not answer), Save sends the new
  node with the old trainer's fields and files them under the new trainer (Change, New Task With Splats, SplatMe →
  Settings); a failed switch leaves the select on the new node with the old form for good. Train Splats keeps the
  old node's form after a failed switch, and swaps Continue's fields for Start Over's while switching. Disable Save
  while switching, and on a failure say so and go back to the node before.
- **E (low-medium, read)**: Change opens with the last saved options, not the chosen node's trainer's
  (`settingOptions` is not applied on its first load).
- **F (low-medium, checked)**: a training started before the upgrade (no `node` in its record) follows the
  current default: once another node is made the default, it fails "no longer has this job" while the old node
  trains on. A missing `node` means `default`, the id the moved node has.
- **G (low-medium, read)**: a node's address can be changed while it trains (removal is refused); the training
  then fails. Refuse a new address while it trains.
- **H (low, checked)**: a numbered name ("OpenSplat 2") makes every GET of Check or Nodes rewrite the node list
  under the records' lock (`names_differ` compares with the bare label).
- **I (low, read)**: a broken or hostile node's `/info` can 500 Check, Train and saves (an option without
  `min`/`max`, non-string choices or `continue_from` properties, a blank `trainer_kind` that then sets the whole
  list aside on the next read, a non-numeric `X-Log-Offset`). Validate `/info` once, in `Node.check`.
- **J (low-medium, checked)**: `GET node` still gives every user the default node's `url`; `GET nodes` gives
  addresses to superusers only (and the docs say every user sees the address). One rule: superusers only.
- **K (low, read)**: Check on a public task asks every node for an anonymous visitor (threads, 15 s timeouts) and
  gives node names; only those who may train need `nodes`.
- **L (low, read)**: the follower asks each node in turn, 15 s per job on a node that does not answer: with 5 jobs
  on a dead node, healthy nodes' jobs lag about 75 s and a second follower starts.
- **M (low, read)**: `remove_node` checks for trainings outside the lock and skips stale records (one waiting
  for `revive`); a task's first automatic setting starts from the administrators' `by_kind`, not the user's.
- **N (low, read)**: the Splat Node panel puts a failed Make Default or Remove's error in another node's open
  form; removing the node being edited leaves its form posting to it (404).
- **O (low, checked)**: a Continue on the other trainer names none of the options it left out (the filter runs
  before `skipped_options`), though Using SplatMe says it does.
- **P (medium, checked)**: Test Connection's "older node" notice stops at 0.2.3 (`node.py` `CURRENT_VERSION`):
  a 0.2.3 node is not told what 0.3.0 adds (continuing the other trainer's model). Raise it with its own text.

**The splat node** (made to happen by the reader with scripts against `splatnode.py`, unless "read")
- **Q (medium)**: an upload's `resume.ply` and dataset entries are unpacked with no size limit: a 1 MB zip wrote a
  1 GB file before the refusal (bzip2 or lzma would write far more), filling the disk under other jobs. Check the
  declared sizes against free space and, for the model, against its header's size. Needs the token.
- **R (medium-low)**: after the trainer exits, its children are not killed (the group is signalled only on a
  cancel or stall) and the node waits 10 s for them; one could keep the GPU into the next job, and the reader
  thread outlives its closed fd. Kill the group after the leader exits; close the fd after the reader ends.
- **S (medium-low)**: the rewrite reads 65,536 vertices a chunk whatever a vertex's size: a model with 2,500 extra
  properties took 1.3 GB of memory. Size the chunk in bytes.
- **T (low)**: output with no line end is handled in quadratic time and unbounded memory (105 MB: 257 s); a
  progress line cut mid-write can be read as another step. A damaged `resume.ply` answers 500, not 400; a
  pseudo-terminal fd leaks each time LichtFeld can't start; a cancel during the unpack or the rewrite still starts
  the trainer (checked in the code too).
- **U (low-medium, read)**: `free_port` sees only ports listening now: with the first node stopped,
  `install --name b` takes its port, and the first node then fails to start. Skip every `~/splatnode*/.env`'s port.
- **V (low, read)**: `uninstall --yes` deletes a locally built image too (found in 25e's test, where it deleted
  `splatme-node-lichtfeld:dev`): keep a local image under `--yes`, and say so.
- **W (low, read)**: the token is on `curl`'s command line in `splatnode.sh` (visible in `ps` to local users);
  pass the header on stdin.
- **X (low, read)**: no limit on the HTTP server's threads: a slow client holds one, without the token
  (`--standalone` nodes).

**The release**
- **Y (high, plausible)**: `splatme-node-lichtfeld` is a new package; GitHub's docs say a new package starts private,
  while the plan records the first package as public "by inheriting the repository's access". If private,
  `--trainer lichtfeld` fails the moment the release is out. Check an anonymous pull before the plugin's release
  is made, or publish it once by hand and make it public before the tag.
- **Z (medium-high, checked)**: the image matrix is `fail-fast: false`: one image can push its version and
  `latest` while the other fails and the release is skipped; a 0.4.0 user's `upgrade` then gets node 0.3.0 with
  no plugin 0.5.0 (that they work together is not verified). Build both, then push from a job that needs both.
- **AA (medium, read)**: the "version not published yet" check has only seen a missing tag in an existing
  package; LichtFeld's first run meets a missing package, whose error wording is not known.
- **AB (medium, known)**: the LichtFeld build has never run on a GitHub runner (4 cores, 16 GB, its disk); no
  `timeout-minutes`. The user's run by hand, before the tag; then a timeout.
- **AC (medium, known, deferred)**: libtorch's notices are not in the OpenSplat image.
- **AD (medium, read)**: `lichtfeld.Dockerfile` builds from `nvidia/cuda:12.8.0-devel`, a tag NVIDIA lists as
  unsupported (deleted some months after); `node/Dockerfile`'s 12.8.2 is supported.
- **AE (low)**: the manifest is still 0.4.0 (the release branch raises it); the image label `AGPL-3.0` is a
  deprecated SPDX id (`AGPL-3.0-only`); no `concurrency` group; WebODM 4.0.1 (2026-11-15, security fixes) is out:
  rehearse on it too.
- **AF (low)**: Dependabot's minimatch alert (dev only, through Jest and babel-jest): no Jest release fixes it;
  only an npm `overrides`. Not reachable (no untrusted patterns).

**The documentation**
- **AG (high)**: Getting Started quotes the old install output ("now trains on this node"; now "has this node as
  OpenSplat"); its upgrade section is still 0.3.0 to 0.4.0; Using SplatMe's Continue paragraph (and Train Splats'
  "Continuing sharpens the model it has") is OpenSplat's (LichtFeld restarts the schedule and grows again, and has
  no Grow Until); `admin.png` shows the one-node form and node 0.2.3; `train.png` lacks SH Degree.
- **AH (medium)**: "enter them as Node Address and Token" (Getting Started, Install, The Splat Node's HTTPS, and
  the admin page's guide "enter them below") now needs **Add a Splat Node** or **Edit** first; Using SplatMe says
  every user sees the node's address (J); the pages' introductions say "The splat node" for a list.
- **AI (medium)**: Using SplatMe's times, memory and step notes are OpenSplat's but read as general (one sentence
  for LichtFeld, from `dev/benchmarks/check-task.json`: Max Gaussians is its lever); the images' sizes disagree
  (6.6 GB unpacked against "a seventh" for LichtFeld's 1.4 GB: measure again); the changelog lacks the node
  version 0.5.0 needs, addresses for superusers only, LichtFeld's 2-minute first start, and leads with history.
- **AJ (low)**: `api.md`: DELETE needs the CSRF token too, `POST node` is superusers', `check` lacks `has_splats`,
  `defaults`, `problem`, `node_error`; `~/splatnode/.env` is `~/splatnode-<name>/.env` for a named node; How It
  Works' LichtFeld command line lacks `--mask-mode ignore` and `--log-level info` (and `-i` is the steps left when
  continuing); Full size is capped at 3,840 px by LichtFeld; "Crop To Boundary" in Using SplatMe.
- **AK (economy)**: Install repeats Getting Started (keep it the reference: flags, `connect`, upgrade, uninstall);
  the `--name` paragraph is in four places (full in The Splat Node, a line and a link elsewhere); The Splat Node's
  first paragraph mixes the script and running without it; the README's feature list and section list are longer
  than an introduction; How It Works' growing schedule sentence reads as a contradiction.

**Found sound**: permissions on every new view (superusers for nodes, `change_project` for training and
automation), CSRF on every write, no token sent to a page or a log; every change to the node list under the lock
and its move from 0.4.0 done once; a list that does not read set aside; no `innerHTML` with data in the pages
(names and errors as text); answers for a node no longer chosen dropped; hostile PLY headers (a fuzz of 3,000)
refused cleanly with no temporary file left; zip paths checked twice; every node route but `/health` behind the
token (constant-time); runtime images without build tools, as uid 1000; the workflow's triggers (a tag, by hand),
least-privilege permissions, actions pinned by SHA (each the latest), the zip's single `splatme/` root without
tests, the vendored libraries' hashes, both trainers pinned by commit and LichtFeld's licence in its image.

### Fixes from the release review of 0.4.0 (built)

Built 2026-11-23 on three branches, each merged with its tests; the results of the engine's changes checked equal
to the old code's on random strokes, moves and Remove Objects (scratch scripts, deleted).

- `review-server` (meshes.py, training.py, node.py, api.py, node.html, the Grow Until fields, node/splatnode.py):
  A (only the size saved), B (no update while processing; one whose task started processing or whose GLB changed
  fails), C (the GLB an update wrote is stamped in `modelshown::`; kept originals dropped when it no longer
  matches), E (file errors without paths), H (Grow Until's messages, minimums, placeholder; the node's comment),
  Y (Test Connection names what a node older than 0.2.3 lacks: `node.update_note`). Tests: five new Django tests,
  the Grow Until ones extended, one node test.
- `review-engine` (meshEdits.js, viewer.js): J (column grid along the thinnest axis, segments cut to the model's
  bounds and walked in pieces; a stroke follows the surface along the pointer's path and ends where it jumps, its
  pieces one Undo), O (the grid made again after a move over 2 m), K (nearest-first soft edge, rings or columns,
  exact), N (Remove Object's holes from the triangles round each piece), M (sources in the cache keys), L (atlas
  about square, 16,384 a side at most, an update past it fails with why), P (a fill goes when a rim corner loses
  the surface). Tests: three new Jest tests (cache keys, packing, loose fills), seen failing first.
- `review-editor` (Editor.jsx, Editor.scss, viewer.js, modelWorker.js): R, S, T, U, V, W. Checked live: typed
  150 stays 150, a change then a switch is saved, switching during a load (no page error once
  `forceContextLoss`, tried for S, was taken out: it threw on the next view), one finger paints without turning
  the view and two turn it (touch through CDP), a broken drag is one Undo, the painting panel at 375 px.

### Release review of 0.4.0 (done)

Asked 2026-11-23 ("continue" into the release): the review the `release-review` skill describes, before 0.4.0 (3D
model editing, Grow Until, the UX review). Read: `git diff v0.3.0..main` (90 commits, 66 files) in full, then the
whole product again, in five parts read in parallel (the server's Python, the mesh edit engine, the Edit page, the
other pages with the node and the release, the documentation); each finding below marked checked was confirmed
again in the code. Run: the engine on synthetic meshes (timings below; a randomised 150-step run of every edit kind
found the preview and the server's rule identical), crafted model edits through `meshes.clean` (all refused
cleanly), the node's failures against its real code (54 tests, crafted Grow Until values, an encrypted zip), the
zip built, and the live sweep. No change was made during the review. Weights: medium unless marked.

*The server (meshes.py, training.py)*

- A. Update the Model saves the task row it read before Node ran (up to 30 min earlier): `update_size(commit=True)`
  reverts a rename, a share, a Restart, or a move to another project made meanwhile; the move leaves the database
  on the old project with the files in the new one's folder. Previous K, made worse. Checked.
- B. Update the Model never checks the task's status: during a reprocessing (WebODM empties `assets` and extracts
  the new results for minutes before `task_completed`) it can keep the new files as "originals" or overwrite the
  new model with the old one plus the edits. Checked in code.
- C. The kept originals are trusted without checking they belong to the current model: they are cleared only by
  the `task_completed` receiver, which does not run while SplatMe is disabled (or a worker started before it was
  installed); an update after such a reprocessing writes the old model back. Plausible.
- D. (low-medium) Download → Textured Model (3D Tiles) and All keep the unedited model, public viewers included: a
  removed object or person can still be downloaded there. The docs do not say so. Checked.
- E. (low) An update's `OSError` (disk full, a missing file) is stored with the server's paths and shown in Status
  and Tasks to anyone who may see the task. Previous I, made worse. Checked.
- F. (low) A cancel after the last check lets the files be replaced, and the record says canceled while the model
  was updated; a run failed as lost can overlap the next one's cleanup (previous F's pattern). Checked.
- G. (low) Node killed for memory says "Node failed." (or a V8 stack line); a GLB piece without UVs fails with a
  bare TypeError. Plausible.
- H. (low) Grow Until on Continue From Step: with fewer than 4,000 added steps every value is refused, with an
  inverted range in the message; the inputs allow 0 (the minimum is 1,000 or the model's steps + 1,000); the
  placeholder "As the model was trained" is wrong when the model had none (blank means the trainer's own on the new
  total; using.md says the same); the comment on AFTER_GROWING says the faint gaussians are pruned at least once,
  but OpenSplat prunes only at a multiple of 3,000 after Grow Until and before the last step, so Grow Until at a
  multiple of 3,000 exactly 3,000 before the end never prunes. Checked.
- I. (low) Smaller: Remove Floating Pieces' count is not kept in the update's record; a failed copy of the
  originals leaves a `.splatme-new` file; Node keeps running with no deadline if only the Celery child dies; a
  training's time is lost when its job never showed "training"; a reduced copy of a GLB over 150 MB made during an
  update can be the old model. Plausible.
- Still standing from 0.3.0: H (a PUT of edits has no overall size limit) and L (the worker must restart after the
  upgrade; Getting Started's step does it).

*The mesh edit engine (meshEdits.js, modelWorker.js, meshApply.mjs)*

- J. (high for crafted edits, medium in the page) A brush stroke's segment scans every 0.25 m cell of its box:
  one segment (0,0,0) to (50,50,50) took 3.0 s on 498k triangles; radius 5 m, 11-15 ms a point (1,600 points,
  17.8 s). In the page, a stroke that leaves the model and comes back far away makes one such segment (and paints a
  straight line through the air between them): `paintTo` has no jump limit. On the server, points are allowed up to
  1e9 m, so a crafted edit spins Node until its 30-minute deadline. Checked.
- K. Move Inside's Soft Edge is inside x outside: soft 20 m on 250k vertices took 4.0 s (10 m box), 11.4 s (20 m)
  and 16.9 s (30 m), on every preview update. Checked.
- L. The server's clone atlas has no height limit: a 50 x 50 m Clone made a 4096 x 6140 atlas; past about 1.1 ha
  of cloned or detailed fill it exceeds 16,384 texels (a common GPU limit; WebODM's 3D view not checked). The
  preview packs 8 m chunks and never shows it. Measured up to 4096 x 6140; the limits beyond are not checked.
- M. The preview's part cache misses a change at a clone's source: an earlier Remove, Raise or Move over the source
  keeps the old texture in the view, while Update the Model renders a new one (4 of 5 parts differed in a test,
  same keys). Wide fills likewise keep a source the surface around them no longer has. Checked.
- N. Remove Object goes over the whole model for each separate piece marked: 200 pieces 0.9 s, 1,000 3.6 s, 3,000
  11.3 s on 318k triangles (a lasso over vegetation with many floaters). Checked.
- O. (medium-low) After anything moves more than 2 m, every later brush stroke scans every triangle: a Fill stroke
  took 0.8 s after a 1.9 m move and 3.3 s after 2.1 m (500k triangles). Checked.
- P. (low-medium) Fills are never removed by later edits: Fill Holes, then a Remove brush over the area and Remove
  Floating Pieces leave the fill as a floating patch. Preview and server agree. Checked.
- Q. (low) Full-size texture copies per textured piece touched, in the tab and in Node; not measured. Crafted edit
  lists can make `paintedObject` and `neckHoles` slow (bounded by the 30-minute deadline). Texture colours of
  smooth fills differ slightly (sharp's resize against the canvas's). Plausible.

*The Edit page (Editor.jsx, viewer.js, SizeField.jsx)*

- R. Switching Splats / 3D Model drops edits not saved yet (the panel remounts and its save timer is cleared; no
  question asked): drag a box and switch within 600 ms, or after a failed save. Checked.
- S. Switching (or Try Again) while the 3D model loads leaves its worker running (it is kept only once loaded) and
  the load then adds to a disposed renderer; the fetch is not aborted; the Draco decoder's workers are never
  disposed, so each load makes a new pool. Checked.
- T. The worker's errors are only logged: the view and the counts keep the last result as if current, and a worker
  that crashes after loading (out of memory) leaves "Showing the edits…" for good; the load has no deadline.
  Checked.
- U. Delete, the bin or Undo while tracing Draw the Line Again puts the line on whatever edit then sits at its
  place (a Move box), and the view hides that edit meanwhile. Checked.
- V. The - / + fields (Stretch, Reach, Soft Edge…) clamp on every keystroke: typing 150 in Stretch East gives 1000
  ("1" becomes 10), Reach "0.3" becomes 0.05 at "0"; each keystroke is its own Undo. Checked.
- W. The surface brush on a phone: the view cannot turn while painting (Alt+drag and the middle button only), a
  second finger starts a new stroke, the fixed painting panel likely covers half the view, and its help names only
  mouse keys. Plausible (not run on touch).
- X. (low) Smaller, checked: starting a tool clears the selection in the list but not in the view (its handles
  come back, a Straighten point can be dragged while painting); `pointercancel` not handled for the surface brush
  and point drags; the view's keys fire while typing (Enter in Fill Holes' size field also closes a polygon),
  against editing.md; the 3D model's Brush and Draw Polygon tooltips are the splats' ("through to the back");
  Update the Model stays "updating" after a polling error; the 404 text says "The trained model is gone" for the
  3D model; the page title is Edit Splats on 3D Model; editor.html names a missing EditorPage.jsx; Repair buttons
  lack `aria-pressed`, and Straighten and Fill restart rather than end on a second press; the size field's menu
  has no menu roles and stays open on Tab; "no triangle removed" for an update that only filled or moved; the
  floaters' error repeats its first words (previous S); two tabs, last save wins (previous S); on a task not found,
  the Splats / 3D Model switch shows under "Not found."; on SplatMe → Tasks at 320 px the ••• menu wraps onto its
  own line (live sweep).

*The other pages, the node and the release*

- Y. (low) Checked: a node 0.2.2 refuses Grow Until clearly but fails datasets over 2 GB with no hint, and
  MIN_VERSION stays 0.2.0, so Test Connection accepts it; an encrypted zip fails with a raw `RuntimeError` text and
  a traceback; Train Splats shows "0" for a saved full-size Image Size (blank elsewhere) and does not pre-fill a
  saved Grow Until; `vendor/README.md` names a missing `editor/modelView.js`; the vendored Draco decoder is 1.5.6
  (three.js r187's), while Draco 1.5.7 and 1.5.8 list security fixes (it decodes the task's own model, for editors
  only); previous W (`persist-credentials`) and X (CUDA 12.8 end of support, undated) stand; "Learn more" is not in
  Title Case, if links count as names.

*The documentation*: 18 corrections and 7 removals, for the user before they are applied. Corrections:
using.md's step 2 (**Follow it**) is swallowed by step 1 in the built page; Getting Started has no 0.3.0 to 0.4.0
upgrade, its outputs say node 0.2.2, its older sections link zips from `releases/latest` (gone after this
release), and the 0.2 to 0.3 step names **Update the Model** where 0.3.0 says **Apply**; install.md says a node of
0.2.0 or later will do; Editing Splats says Download .ply shows instead of Edit (it shows too) and that a task with
WebODM's own splats has no Edit (it has, on 3D Model); Move's box is at the model's middle, not the view's;
Uninstall does not say the kept originals and the edited model stay, nor that removing `data/splatme` loses the
originals; the README and Home do not mention 3D model editing, and three.js's thanks name only Edit Splats;
api.md says Apply in prose; the CHANGELOG omits `trained_grow_until`; Esc and Escape both used; screenshots out of
date: editing.png (Side View, Apply), tasks.png (no picture, the old intro, the project's button), train.png (no
Grow Until, Image Size 0), admin.png (node 0.2.2), editing-model.png (Remove Object cut off). Removals: the older
upgrade sections; Editing the 3D Model repeating "Showing the edits…" and its internals, the texture file names,
"specks of a few centimetres"; using.md's permissions paragraph at the top; two long sentences split (using.md's
continuing paragraph, editing.md's unreadable edits).

*Dependencies (checked 2026-11-23)*: three.js 0.187.0 and Spark 2.4.0 are the latest, no advisories, every
vendored file matches its hash and three's tarball; Draco 1.5.6 (Y); the actions are their latest releases, by
SHA; the CUDA 12.8.2 images are active, by digest; OpenSplat e33f9dd is main's head; libtorch 2.7.1's advisories
(GHSA-v32g-mr63-3j83 new, 2026-11-10) are all in Python, `torch.load` or RPC paths OpenSplat does not use; eslint
10.15.0 latest; jest 30.5.2's glob and minimatch (moderate, dev only, no fix); Playwright 1.64.1 (1.65.1 out);
Zensical 0.1.2 (0.1.3 features only), the docs' lock clean in OSV.

*The live sweep*: the Dashboard, SplatMe → Tasks, SplatMe → Settings, Administration → SplatMe and Edit at 320 and
1,280 px, as an administrator and a plain user (403 on the administrators' page; 404 from Edit's API): no console
error besides livereload, no sideways scroll; the only write tried was Edit's thumbnail, by design, blocked.

*Sound*: permissions on every new view (change_project for writes, `get_and_check_task` for reads, the original's
URL only for editors, the originals in `data/`, never served); CSRF; texture names from constants only; Node run
from an argument list with a deadline and a group kill; every crafted model edit refused cleanly; one update per
task under the records' lock; each file written beside and renamed (Duplicate's hard links never written through);
the thumbnail checked as a JPEG; upgrades from 0.3.0's records and keys; the preview's rule identical to the
server's; the save chain and the view-only path; previous M, N, O, P, Q, T, U fixed; the node's Grow Until
validation and its passing to OpenSplat; the VERSION rule (0.2.3, not yet on ghcr); the zip (68 files, 1.76 MB,
one `splatme/` root, Draco's licence in it); the docs' numbers and keys (presets, limits, steps, sizes, api.md's
routes).

### Release review of 0.3.0 (done)

Asked 2026-11-19 ("what's left before release?", then "start"): the review the `release-review` skill describes,
before 0.3.0 (splat editing). Read: `git diff v0.2.0..main` (26 commits, 43 files, mostly Edit Splats) in full,
then the whole product again. Four parts read in parallel (the plugin's Python, its pages, the node and the
release with every pin, the documentation), each finding checked again in the code before it is listed here.
Run: Apply with Restore strokes in the worker, after its restart (a copy of the check task, deleted after:
Brush 48,867 removed; Brush then Restore over it, none; Restore then Brush, 48,867; Remove Floaters Strong, 371;
then a Restore over part, 309), Apply's failures read in its code, and the live sweep. No change was made during
the review. Weights: medium unless marked.

*The server (training.py, api.py, edits.py)*

- A. The trained model as the trainer wrote it, before Crop to Boundary and the edits, is served to anyone who
  may see the task: it lies in the task's `assets/splats/` (`splatme-model.ply`), which WebODM's asset view serves
  to a public task's viewers (`app/api/tasks.py:729`, `get_and_check_task`) and Download Assets → All packs; the
  Edit Splats API even hands out its URL. A house removed with a box, or land outside the boundary, comes back
  from a share link. There since 0.1; editing now promises the removal. Checked.
- B. Download .ply and the floaters' request do the whole work in WebODM's web server on every request (the
  floaters' cKDTree, every edit, a full copy of the model written), for anyone who may see the task, anonymous
  viewers of a public task included; nothing is cached or limited. A few repeated requests on a large public model
  tie up the web workers. Checked.
- C. An Apply that waits in WebODM's worker queue for more than 60 s is failed as "WebODM's worker stopped"
  (`get_apply`, `STALE`), and when it starts it finds its run gone and does nothing. Trainings have a `waiting`
  marker for this; Apply has none. Checked in code; how often the queue is that busy is not measured.
- D. Apply has no time bound and no cancel: the limits allow 200 edits of 2,000 corners or 20,000 brush points
  each, every corner and stroke piece a pass over each million splats; while it runs the task cannot be trained
  or applied again. Cost per edit checked; the times are not measured.
- E. (low) An Apply whose worker is killed leaves its folder (`apply/<task>/<run>`, the cut `.ply` and the new
  model) until the task is deleted. Checked.
- F. (low) An Apply that lost its record (heartbeat writes failing over 60 s) still replaces `splats.rad` after
  the conversion, and a second Apply uses the same temporary name. Plausible.
- G. (low) Crafted edits answer 500, not 400: `"strength": []` (TypeError on the dict), an integer of hundreds of
  digits (OverflowError), a JSON array as the body; a trained `.ply` whose header does not parse fails the GET.
  Checked.
- H. (low) A PUT of edits has no size limit (DRF reads the stream; the limits allow about 100 MB of brush points),
  kept in one row and sent back on every GET. Only for those who may change the project.
- I. (low) Download's and the floaters' error text includes the server's paths (`str(OSError)`), shown to public
  viewers too. Checked.
- J. (low) WebODM's Duplicate hard-links a task's files (`task.py:494`): Apply's `os.utime` on a copy's trained
  `.ply` changes the original's time, by which SplatMe tells its own model from one uploaded in WebODM's Splats
  dialog. Checked (the original check task's `.ply` has the time of an Apply on its copy).
- K. (low) Apply saves the whole task row (`update_size(commit=True)` on a task read before the file move): a
  Restart clicked then can be overwritten. WebODM's own Splats import does the same. Plausible.
- L. (low) After an upgrade, until the worker restarts, Apply fails as "WebODM's worker stopped" (its old module
  has no `apply`). Getting Started's upgrade steps already restart WebODM; a 0.2 to 0.3 section must keep that.

*The pages (Editor.jsx, viewer.js)*

- M. Saves can overlap: a change while a save runs sends another; answers in the wrong order leave the page on
  "Saving" for good (Download .ply disabled, leaving always asks), or store the older edits; Apply's save can race
  the timer's. Checked.
- N. The preview reads splat centres from Spark's packed splats, at half precision (16-bit), while Apply uses the
  `.ply`'s 32-bit values; heights are not offset, so near a shape's edge the preview and Apply differ by up to
  0.125 m at 200 m elevation and 1 m at 1,500 m. Checked in the vendored Spark.
- O. Escape while drawing a polygon cancels it in the view but leaves the panel drawing, every tool disabled, until
  Cancel (`cancelPolygon` does not tell the page). Checked.
- P. Edit Splats does not say when the edits changed since the last Apply: "Edits applied. 34,308 splats removed."
  shows beside "No edits yet" (seen on the check task). Checked.
- Q. (low) A user who may only view can drag a box (its handles attach for anyone): the save fails with 403 and
  nothing shows; Download .ply is disabled and leaving asks. Checked.
- R. (low) Apply's progress keeps asking every 2 s after a 403, 404 or 500, and shows nothing. Checked.
- S. (low) Smaller: the floaters' error repeats its first words; a training running when the page opened keeps
  Apply disabled until a reload; Colour Adjust's preview clips bright colours the server does not; a failed load
  has no retry; an interrupted touch (`pointercancel`) can leave the brush down; every keystroke in a box field is
  an Undo step; the box fields' labels say "center" and "turn "; on a phone, Finish sits below the view while
  drawing; a task not found shows a bare "Not found." with no heading or link back; the empty list's text names
  only boxes and polygons; the Tasks page's intro does not mention editing; two tabs: the last save wins without a
  warning.

*The node and the release*

- T. (low) The zip carries no licence text for SplatMe itself (`LICENSE` is outside `splatme/`); the vendored MIT
  notices ship. Checked.
- U. (low) The vendored Spark ends with a `sourceMappingURL` to a map not vendored (a 404 in the browser's
  developer tools). Checked.
- V. (low) Dev pins: eslint 10.12.0 (10.15.0 fixes a moderate minimatch advisory, noted at 0.2.0 and not done);
  Zensical 0.1.2 (2026-11-17) updates two of its own dependencies for advisories; jest's copy of glob and
  minimatch has no fix. None ships in the zip.
- W. (low) `release.yml`'s checkouts keep `persist-credentials` at its default, leaving the write token in
  `.git/config` while the repo's scripts run.
- X. (low) The node's CUDA 12.8.2 images become unsupported when their R570 driver does, and NVIDIA deletes such
  tags six months later; then no new node version builds. Not dated yet.

*The documentation*: 19 corrections and 13 removals, listed for the user before they are applied. The main ones:
Using SplatMe's Advanced list (Steps, Image Size, Max Gaussians) is swallowed by the paragraph above it (seen in
the built page); Editing Splats says Apply goes on without edits that do not read (it fails with the reason); it
says others see the edits (Edit shows only to those who may change the project); Restore and Remove/Restore
switches start a new brush edit, the Lasso has Keep Inside and Cancel, the box's modes include Move; How It Works
says the model is cut only by the boundary; Home and the README do not link Editing Splats; three.js and Spark
are not thanked; Getting Started has no upgrade from 0.2 to 0.3 and the kept records leave out the edits; the
screenshot of SplatMe → Tasks predates Edit and Download .ply, and Edit Splats has none; "about a second" timings
and "opens upright in Blender" were not measured. Removals: repetition in Editing Splats ("through to the back"
three times), reasoning the reader does not need, the start view's section placed between the edits and Apply,
history in Using SplatMe. CHANGELOG: no 0.3.0 entry yet (the release branch).

*Dependencies (checked 2026-11-19)*: three.js 0.187.0 and Spark 2.4.0 are the latest, no advisories, their six
files match `vendor/README.md`'s hashes; OpenSplat is still main's head; the CUDA tags are active, by digest;
the actions are their latest releases, by SHA; libtorch 2.7.1's advisories are in Python APIs OpenSplat does not
use; the docs' lock has no advisory in OSV.

*The live sweep*: the Dashboard, SplatMe → Tasks, SplatMe → Settings, Administration → SplatMe and Edit Splats at
320 and 1,280 px, as an administrator and a plain user (403 on the administrators' page; 404 on Edit Splats for
a task they may not see): no console error besides livereload, no sideways scroll, no write attempted.

*Sound*: permissions on every new write (change_project), CSRF, the editor's route and template, no unsafe HTML;
the preview's rule matches the server's (box, polygon, lasso, brush, order, restore within the boundary,
floaters, colour matrix, limits); damaged edits left as they are; Apply against training under the records' lock;
a lost Apply failed when next read; a task deleted during Apply; Download's temporary files; tasks trained by
0.2.0 editable; the zip (58 files, 1.5 MB, `splatme/` its only root, no tests or dev files); the node, read again.

*Also found*: the dev stack's check task was applied on directly on 2026-11-18 (34,308 splats removed, its edits
since cleared), against the rule to copy it: its shown model is cut by edits it no longer has. An Apply with its
empty edits makes it whole again; the user decides.

### Release check of 0.5.0 (done)

Rehearsed three times on 2026-11-27, each on a throwaway production WebODM (port 8018, project `sm-scratch`, removed
after) with two copies of the 18-photo Brighton Beach task (the dev task untouched): 0.4.0 as published (SHA-256
checked against its `.sha256`) and its own `splatnode.sh install` (node 0.2.3 from ghcr.io), upgraded to the new zip
under a running training, then the node upgraded to `splatme-node:relcheck` (built from the same commit, its
`splatnode.py` compared: identical) through a `docker` stand-in for the pull.

**The first run (WebODM 4.0.0) found two bugs, both fixed and merged before the final run** (the user's decision:
SplatMe has no release schedule, findings are fixed before the release):

- **A training node looked broken** (since 0.2.x). Under a training `nvidia-smi` took 10 to 31 s on this machine
  (WSL; under 1.2 s idle), and the node's `/info` waited for it. SplatMe waits 15 s, so while a node trained, the
  nodes list showed "does not answer" (or "has no GPU it can use" when it answered with no reading), Train Splats
  refused to start or queue a training on another task, and an automatic training would have failed (read in the
  code). Fix (branch `fix-busy-gpu`): the node answers with its last GPU reading, renewed in the background every
  30 s, and logs a client that hangs up in one line; SplatMe accepts a busy node with no GPU reading, which helps
  nodes before 0.3.0 only when they answer within 15 s (seen in the second run: sometimes accepted, sometimes not;
  upgrading the node is what fixes it). Tests in `node/tests` (slow `nvidia-smi` under a training, a reading that
  raises, a client hanging up) and Django (a busy node without a reading), each seen failing on the old code.
- **Browsers kept the old pages after an upgrade** (since 0.1.0). The server gives `public/` no Cache-Control; after
  a reinstall, headless Chromium ran the old `build/Tasks.js` from its disk cache. Fix (branch
  `fix-stale-bundles`): each bundle's URL carries a version made from its built files (`plugin.bundle_version`);
  main.js asks `/plugins/splatme/bundles`; the pages link their stylesheets (WebODM's SystemJS takes one only by a
  name ending in `.css`).

**Then, with the user (2026-11-27), as recorded then: each release is tested on the newest WebODM only** and
raises `webodmMinVersion` to it, now 4.0.1 (a misreading: corrected 2026-11-28, see CLAUDE.md; the minimum follows
what the code needs, and 0.5.0's code needs nothing past 4.0.0) (released 2026-11-15; its plugin script versions, menus and project permission
checks touch SplatMe); Getting Started's upgrade starts with updating WebODM. The dev stack moved to 4.0.1 (Django
208, Jest 229, the node's tests and the docs build pass on it). A second run on 4.0.1, between the fixes, passed
every step but had no browser check yet.

**The final run**: WebODM 4.0.1, `dist/splatme-0.5.0.zip` from 560c385 (`release/0.5.0`), SHA-256
`349b6771a6f06ddc3043327205b5fa2d56066713d1fdbdfbce3ae6770e289237`, by `scripts/rehearse.sh` (now in the skill):

1. 0.4.0 installed ("SplatMe installed successfully"), two task copies imported.
2. The 0.4.0 node: "The splat node 0.2.3 runs", "SplatMe in WebODM (smz-webapp) now trains on this node".
3. On 0.4.0: a 1,500-step training completed; the administrators' defaults (4,000 steps, Image Size 1,200, Ignore
   Sky), the administrator's own options (2,500, 1,000, no Crop) and a task's automatic training (3,500, 900) saved;
   a browser profile visited the Dashboard and Tasks (`main.js?v=0.4.0`, unversioned bundles); a 12,000-step
   training started.
4. The upgrade under it: "Cannot load plugin: A plugin with the name splatme already exist...", deleted, "SplatMe
   installed successfully", WebODM restarted. The record stood at step 930 for 99 s; one `GET revive` (204) took it
   over (step 4,210 fifteen seconds later); it completed.
5. Every setting as saved; the node migrated to the nodes list as `default`, named "OpenSplat" after its trainer,
   same address, its token still the node's; `update`: "Node 0.2.3 trains, but lacks continuing another trainer's
   model: update it to 0.3.0 or later." The browser back: `main.js?v=0.5.0`, `bundles`, `Dashboard.js?v=d7faddea7c13`,
   `Tasks.js?v=78f477d6124b`, all from the network.
6. Continue From Step on the old node: completed.
7. The node's upgrade during a training, no terminal: "A training runs on the node: the upgrade restarts the node and
   that training fails. Upgrade once it is done, or run again with --force.", exit 1, its files unchanged.
8. Idle: "The splat node runs version 0.3.0 (it was 0.2.3). Its jobs and token are kept." then "The previous image is
   still used (by a container or another tag): kept." (the user's own stopped `splatnode` container uses it); its
   settings kept, `SPLATNODE_TRAINER_KIND=opensplat` added.
9. On 0.5.0 and node 0.3.0: Continue; while it trained, the nodes list three times "busy": true with no error,
   another task's check with no node error, and a second training queued ("Position 1 in the node's queue"); WebODM's
   worker restarted; the pages (GET only) took both over and both imported. Tasks ("View in 3D") and Administration
   → SplatMe ("The splat node is ready.", the node shown as "OpenSplat") without console errors.
10. Logs: no traceback in the webapp, the worker or the node; the webapp logged each takeover.

Not rehearsed: WebODM's **Update** button for SplatMe (Install Plugins), which appears only once the directory lists
0.5.0; it installs the same zip. **Cleanup**: the node uninstalled, the stack removed with its volumes and network,
`splatme-node:relcheck` deleted, the local `ghcr.io/winuxnomacs/splatme-node:latest` tag pointed back at the user's
0.2.3 image (`976d3844…`, which the stand-in had moved), the task copies deleted. Kept: the pulled
`webodm/webodm_webapp:4.0.1` image (the dev stack runs it now).

### Release check of 0.4.0 (done)

On a throwaway production WebODM 4.0.0 (port 8018, project `sm-scratch`, removed after), with two copies of the
217-photo task imported from a backup zip (the dev task untouched), 2026-11-23. `dist/splatme-0.4.0.zip` from
4205f4a, SHA-256 `1f069ee942c72d4aa50e2e29664feced7b14ac8168d0d100bffb0aa34eab81b0`; node image
`splatme-node:relcheck` from the same commit (its `splatnode.py` compared with the commit's: identical). The
release's node port was 3118: the user's own node holds 3100 on this machine.

- **0.3.0 as published** (SHA-256 `092648bf…`, the release's own) and its `splatnode.sh install` (node 0.2.2 from
  ghcr.io): a Draft trained and imported; the administrators' defaults, the administrator's own options, a task's
  automatic training and a splat edit (Remove Floaters) saved.
- **The upgrade under a running training** (7,000 steps, at step 50): "Cannot load plugin: A plugin with the name
  splatme already exist...", deleted, "SplatMe installed successfully" (0.4.0), WebODM restarted. The record stood
  at step 50 for 80 s; one `GET revive` (204) took it over (step 1,570 twenty seconds later) and it completed. Every
  record as before (the job completed, `shown::<id>` added); the saved token still the node's (compared by hash).
- **On the old node under 0.4.0**: `node` answered `update`: "Node 0.2.2 trains, but has no Grow Until and cannot
  train datasets over 2 GB: update it to 0.2.3 or later."; Continue From Step on the idle copy (3,000 to 4,000) and
  on the other (7,000 to 10,000) completed.
- **The node's upgrade** from the commit's `splatnode.sh`: during a training, with no terminal: "A training runs on
  the node: the upgrade restarts the node and that training fails. Upgrade once it is done, or run again with
  --force.", exit 1, the node untouched. Idle, through a `docker` stand-in for the pull: "The splat node runs
  version 0.2.3 (it was 0.2.2). Its jobs and token are kept." then "The previous image is still used (by a
  container or another tag): kept." (the user's own node runs that image; expected here).
- **On 0.4.0 and node 0.2.3**: `update` null; Continue with Grow Until (4,000 to 9,000, Grow Until 6,000), WebODM's
  worker restarted mid-training; the record stood still until SplatMe's pages were opened (GET only), whose revive
  took it over; it imported. Update the Model on the 3D model (Remove Floating Pieces 1,000, Fill Holes 50):
  completed, 2,628 triangles removed, 3,786 holes filled. The splat edit saved on 0.3.0 applied (92 removed).
- **Pages**: SplatMe → Tasks (View in 3D) and Administration → SplatMe ("The splat node is ready.") without console
  errors.
- **Logs**: no traceback in the webapp, the worker or the node; the webapp logged both takeovers ("lost its
  worker, starting another"). One "Not Found: /plugins/splatme/main.js" right after installing 0.3.0, before its
  restart (0.3.0's install, not the upgrade).
- **Cleanup**: the node uninstalled, the stack removed with its volumes, `splatme-node:relcheck` deleted, the
  local `ghcr.io/winuxnomacs/splatme-node:latest` tag pointed back at the user's 0.2.2 image (the stand-in had
  moved it), the task copy and zips deleted. No `smz-` container, `sm-scratch` volume or network left.

### Release check of 0.3.0 (done)

On a throwaway production WebODM 4.0.0 (port 8018, project `sm-scratch`, removed after), with two copies of the
217-photo task imported from a backup zip (the dev task untouched), 2026-11-19. `dist/splatme-0.3.0.zip` from
37f3472, SHA-256 `d417085ef3bd0b26da77c2b383aef61536fde4583293a2bb9d8f28b5b7e91e4d` (57 files, one `splatme/`
root, `LICENSE` and the vendored three.js and Spark in it). The node is unchanged, so the node's upgrade (steps 7
and 8) did not apply: the published node 0.2.2 ran throughout.

- **0.2.0 as published** (SHA-256 `d2e6443e…`, the release's own): installed, restarted; the release's
  `splatnode.sh install` pulled node 0.2.2 from ghcr.io and connected it. A Draft (3,000 steps) trained and imported
  in about 3 minutes, its uncut model in `assets/splats/`, where the asset URL served it (200). Then saved: the
  administrators' defaults, the administrator's own options and the task's automatic training.
- **The upgrade under a running training**: a Continue (3,000 to 8,000) at step 3,500 while SplatMe was deleted,
  0.3.0 loaded ("SplatMe installed successfully", after "Cannot load plugin: A plugin with the name splatme already
  exist...") and WebODM restarted. The record stood still for 91 s; one `GET revive` (204) took it over and it
  completed. The model and its options went to `data/splatme/`, and nothing was left in `assets/splats/` but
  `model.rad`. Every setting as before (the job's record gained `edited` and `resume`, and `shown::<id>` was added);
  the saved token still the node's (compared by hash).
- **A model 0.2.0 trained and left idle** (a second copy, back on 0.2.0, a Draft, then 0.3.0 again): after the
  restart its uncut model was still served as an asset (200) until SplatMe looked at the task; opening SplatMe →
  Tasks moved it to `data/splatme/` with its times kept, and the asset URL answered 404 from then on.
- **On 0.3.0**: edits saved (Remove Floaters, Colour Adjust); `floaters` answered; Apply took 10 s (7,985 cropped,
  2,628 edited) and replaced `model.rad`. A second Apply canceled at once: "canceled", `model.rad` unchanged,
  `applied` false, no Apply folder left. Download .ply: 386,335 splats (the trained 406,624 less the boundary's
  7,985 and Strong floaters), the second request from the kept file (0.19 s against 0.65 s); `model` gave the
  trained `.ply`. A Continue (to 7,000) with WebODM's worker restarted mid-training: the record stood still until
  SplatMe's pages were opened (GET only), whose revive took it over; it imported with the edits applied again
  (13,798 edited), and the node was asked by `ref`.
- **Pages**: SplatMe → Tasks (View in 3D), Administration → SplatMe ("The splat node is ready.") and Edit Splats
  (the model drawn with the GPU browser, "Floaters, 13,798 splats", Saved) without console errors.
- **Logs**: no traceback in the webapp, the worker or the node; the webapp logged both takeovers. One webpack error
  ("Can't resolve './Editor.jsx'") came from the check's own return to 0.2.0, built by a process still holding
  0.3.0's pages, and was gone after the restart; both upgrades to 0.3.0 built without errors.
- **Found, for the user**: Edit Splats keeps showing the last Apply's message after a later training has made the
  model again. Here it read "Applying the edits was canceled: the task's model is as it was." under a model the
  Continue had just made with the edits. A completed Apply's message goes stale the same way.
- Cleaned up: `splatnode.sh uninstall --yes` (its volume, network and the pulled image), the stack's containers,
  volumes and network, the task copies and every scratch file. The dev stack and its node were not touched.

**The finding fixed** (the user's choice): a training's import deletes the task's last Apply record
(`training.py`, after `set_shown`; Apply and a training refuse to run at the same time, so no running Apply is
lost). Test: `test_a_training_clears_the_last_apply_which_no_longer_says_what_the_model_is`, seen failing first;
147 Django tests pass.

**Run again on the fixed zip** (`dist/splatme-0.3.0.zip` from f7f9191, SHA-256
`4f437dcfd69b7c66cbe81a7d3bdb776398d17cf3d3044202cb816db520d84233`), 2026-11-19, with two task copies trained on
0.2.0 before one upgrade (no return to 0.2.0 this time):

- On 0.2.0 as published: both Drafts trained and imported; the settings saved; task A's uncut model served as an
  asset (200).
- The upgrade during task B's Continue (step 3,390): the record stood still for 76 s; SplatMe's pages, opened with
  GET only, revived it and it imported into `data/splatme/`. The same visit moved A's idle model there with its
  times kept; A's asset URL then 404 (200 after the restart, before SplatMe looked). Settings as before (B's record
  and `shown::<B>` the only changes); the token still the node's.
- On 0.3.0, task A: edits saved, `floaters` answered, Apply in 12 s (7,976 cropped, 3,124 edited), a second
  Apply canceled with `model.rad` unchanged, Download .ply 384,901 splats (kept file: 0.21 s against 0.77 s),
  `model` the trained `.ply`. Then a Continue with WebODM's worker restarted mid-training: revived by the pages,
  imported with the edits (13,878 edited), and `apply` was then null: Edit Splats showed no Apply message (the
  fix), drawn with the GPU browser, without console errors. SplatMe → Tasks and Administration → SplatMe without
  console errors.
- Logs: no error or traceback in the webapp, the worker or the node; both upgrades' builds without errors; the
  webapp logged both takeovers.
- Cleaned up the same way; nothing of the throwaway left, the dev stack untouched.

### Release review of 0.2.0 (done)

Asked 2026-11-16, before 0.2.0's tag: a review for bugs and weak areas to harden before SplatMe is published in
WebODM's plugin directory, and of the documentation for accuracy and for saying only as much as it should (a
statement that does not help its reader is removed). The user made it a rule for every release unless they say
otherwise (`CLAUDE.md`; the procedure is the `release-review` skill).

**Builds on** the review of 0.1.1 ("Fixes from the release review (built)"), whose findings were all fixed in
0.2.0. This one reads what changed since `v0.1.1` (37 commits, 44 files) in full, including those fixes (the
follower job of J, the install script's rework), the guided setup and the docs site; then the whole product again
for weak areas, as that review did not look at hardening (limits, timeouts, resource use) or the dependencies'
state. It runs after "The splat node made robust" and applies its lessons to the rest: the plugin's own unattended code (the
follower job and its heartbeat in `training.py`, `splatnode.sh`) gets the same failure-by-failure probing, run, not
only read.

**The parts, read in parallel** (one subagent each, briefed with its files and the skill's lenses; each finding
checked again in the code before it is reported):

- The plugin's Python: `training.py`, `api.py`, `node.py`, `sky.py`, `crop.py`, `thermal.py`, `plugin.py`,
  against WebODM 4.0.0.
- The pages: `splatme/public`, `splatme/templates`.
- The splat node and the release: `node/` (service, Dockerfile, script, compose), `release.yml`,
  `dev/build-zip.sh`, the zip's contents; every pin checked again under the vetting rule.
- The documentation: `docs/`, `README.md`, `CHANGELOG.md`, the pages' own text. Each statement checked against the
  code or a run; each removal and correction listed.

Then a live sweep of the pages on the dev stack (reading only, 320 and 1,280 px, administrator and plain user).

**What comes out:** the findings here, lettered, each with a concrete failure, its weight and whether it was
checked; what was found sound. No change is made during the review.

**Decided with the user (2026-11-16):** the recommendation: A, B, C, I, J, K, L, M, P, Q, T and the documentation go
into 0.2.0; the rest waits, to be reviewed with the user before a release. Then (2026-11-16) the user chose to fix the
rest before 0.2.0 too: "The rest of the review's findings". **Was open:** which go into 0.2.0 and which wait; for the documentation, the list of
removals and corrections is shown before it is applied.

**Found (2026-11-16).** Four parts read in parallel (the plugin's Python, its pages, the node and the release, the
documentation), each finding then re-read in the code; the plugin's follower and the install script were also made
to fail ("run"). No data loss, no permission, CSRF or XSS hole; the 0.1.1 fixes hold. Weights: medium unless marked.

*Unattended trainings (training.py)*

- A. Nothing restarts a lost follower or worker job until someone opens a SplatMe page (run: a database error ends
  the follower; another task completing restarts nothing; a status request does). An automatic training left
  overnight is not imported, and after the node's 48 hours its model is gone ("no longer has this job").
- B. One HTTP error from the node fails every training it has (run: one 502 → failed, the job left training on the
  node). A node behind the documented HTTPS proxy answers 502 while it restarts; a changed token answers 401. The
  hour of patience applies only to a node that does not answer at all.
- C. (low) After a lost database connection the heartbeat never reconnects (no `connection.close()` in its
  `except`): a long silent step is taken over and started again. Plausible.
- D. (low) A stale record replaced by Train or an automatic start leaves its node job training, unfollowed.
- E. (low) Two first Train requests at once make two rows for one key; WebODM's data store then deletes both and
  sets nothing (checked in `app/plugins/data_store.py`): the next start returns no state and trains nothing.
- F. (low) The follower's time-left samples are kept per task, not per training: a task trained again while the
  follower lives starts from the old samples.
- G. (low) The takeover limit counts time a job waits in WebODM's worker queue; its failure while importing deletes
  the finished model on the node. Plausible, rare.
- H. (low) splat-tools runs with no timeout; a failure between the final file moves leaves `splats.rad` replaced but
  the task failed; a non-JSON answer from the node (a proxy's page) shows as "Unexpected error"; an upload whose
  answer is lost leaves the node training it unfollowed.
- I. (low) Show Log answers a public task's anonymous viewer with the node's error text (its address), which Test
  Connection hides from non-administrators.

*The pages*

- J. (low) The Tasks page never retries a failed first load (WebODM restarting when it opens: "The request failed
  (502)." until reloaded); a list answer dropped while a row's action answers can leave a new task unshown.
- K. (low) The Dashboard's Splats line spins forever after a 403 or 404 (an expired session), with no message.
- L. (low) Network errors show the browser's text ("Failed to fetch").
- M. (low) A task SplatMe does not list is told its photos are not JPEG even when the reason is another (compacted,
  missing assets); the Tasks page's empty text leaves out thermal TIFFs.
- N. (low) The Tasks list re-reads every task's folder every 15 s while any task processes, whatever project is
  chosen, also in a hidden tab.
- O. (low) Labels not tied to their fields (Steps, Image Size, Max Gaussians, Quality, Thermal Colours, More Steps);
  a failed New Task With Splats resets the typed task name; Title Case differs for short words ("How to Install a
  Splat Node", "Use The Administrators' Defaults").

*The splat node and its script*

- P. The CUDA 12.8.1 base images are 20 months old and, by NVIDIA's support policy as the reviewer read it, past
  their end of support since 12.8.2 (2026-04-30): Docker Hub may delete them, and then no new node image builds.
  Both tags are still there today. The fix is 12.8.2 (same libtorch), node 0.2.3, and a GPU training again.
- Q. (low) The node's settings are not checked (run: `SPLATNODE_STALL_MINUTES=abc` → a traceback and a restart
  loop; by the code, 0 stops every training at once and a negative keep-hours expires every result).
- R. (low) A trainer stuck past SIGKILL (in the driver) is waited on forever with `/health` ok; a stale heartbeat
  only makes `/health` 503, which Docker does not act on. A job deleted in the moment before its trainer starts can
  return after a restart.
- S. (low) `upgrade` restarts the node during a training without a warning (`/info` says whether one runs);
  `connect --webodm` on a standalone node closes it to other machines without saying so; `status` on a stopped node
  does not say how to start it.

*The release*

- T. A tag whose version is not the manifest's still pushes the node's image as `latest` (the node job runs first;
  only the plugin job checks the version): `splatnode.sh upgrade` then installs a node no release describes.
- U. (low) Any ghcr error reads as "not published" and the version is built again over the published one; a tag
  on an older commit moves `latest` back; the login step puts the token in its script rather than its environment.

*Dependencies (checked 2026-11-16)*: OpenSplat is its main branch's head; the actions are their latest releases,
pinned by SHA; the docs' lock is the latest of each, no advisories. libtorch 2.7.1's advisories are in Python's
`torch.load` and RPC, which OpenSplat does not use: kept, an upgrade planned with new output samples. Dev tools only:
eslint 10.15.0 fixes a moderate minimatch advisory (jest's copy has no fix yet); Django 5.2.19 fixes 5 CVEs in the
IDE pin, which mirrors WebODM 4.0.0's 5.2.18 (the runtime is WebODM's).

*The documentation*: 20 corrections and 22 removals, listed for the user before they are applied. The main ones:
the image is a 4 GB download (6.6 GB unpacked; the script's uninstall says 10 GB); the install with several WebODMs
stops and names them, it does not ask; continuing "or beyond" does grow the model; the DJI plugin's button is DJI
Thermal Task; a trained task's button is Train Splats Again; the admin screenshot shows node 0.2.0 and lacks How to
Install a Splat Node; the README's Requirements and Status sections (on the docs' Home already); internals and
history in Using SplatMe and Install.

*The live sweep*: the Dashboard, SplatMe → Tasks, SplatMe → Settings and Administration → SplatMe at 320 and
1,280 px, as an administrator and a plain user (403 on the administrators' page, WebODM's own): no console error, no
sideways scroll.

*Sound*: permissions on every view, the token never in a page or log, CSRF on every write, no unsafe HTML, inputs
parsed against ranges and whitelists, every node request with a timeout, work folders cleaned, job state changed
under row locks with run ids, the sky model checked by SHA-256, upgrades from 0.1.1 records; the node's design as
built (transitions, deadlines, trash, broken/, path checks, timing-safe token); the script's quoting, its undo of a
failed install, no sudo; the workflow's per-job permissions and SHA-pinned actions.

### Fixes from the release review (built)

A review of 0.1.1 before SplatMe goes into WebODM's plugin directory (2026-11-16): the plugin's Python, its pages,
and the install and upgrade path, each read against WebODM 4.0.0's code, then a sweep of the live pages (the
Dashboard, SplatMe → Tasks, SplatMe → Settings, Administration → SplatMe; 375 and 1,280 px wide, as an
administrator and as a plain user). The sweep found no layout breakdown and no script error. The top finding of each
part was checked again in the code ("checked"); the rest are as the review read them. Nothing here is a data loss or
a security hole; the tokens, permissions, CSRF and file handling were found sound.

**Install and upgrade (node/splatnode.sh, the release workflow, the README)**

- A. `upgrade` and `status` stop silently when the node does not answer (checked: `node_version`'s failing curl
  ends the script under `set -euo pipefail`, exit 7, no message), so the command for a broken node does nothing.
- B. `install` joins the WebODM webapp's alphabetically first network: behind a reverse proxy (`proxy`,
  `traefik`…) Test Connection passes from the webapp while the worker, which runs the trainings, cannot reach the
  node.
- C. `connect --webodm` saves `http://splat-node:3100` in a WebODM that is not on the node's network, and says it
  worked.
- D. Each node upgrade leaves the previous image (6.6 GB) behind; uninstall removes only the current one.
- E. The release workflow builds the node's image only when its version is new: a node change without a version
  bump never ships, a failed `latest` push is never repaired, and the release (with `releases/latest`'s
  `splatnode.sh`) goes live before the image is built.
- F. The README's `./webodm.sh restart` restarts WebODM without the options it was started with (`--port`,
  `--media-dir`, `--ssl`…): its projects can seem gone.
- G. A failed install (port taken, health wait over) leaves `compose.yml`, and `install` then refuses to run
  again; the port is not checked first.
- H. The 6.6 GB image is downloaded before the GPU check (which needs it), and kept when the check fails.
- Lower: `upgrade` reports success when the registry is unreachable (it takes the image as a local one); `upgrade`
  never rewrites `compose.yml`; the printed address (`hostname -I`) can be a Docker or WSL one; exported
  `SPLATNODE_*` variables override `.env`; uninstall clears SplatMe's address but keeps the token; `GET /info` runs
  `opensplat --version` and `nvidia-smi` under the node's lock; finished jobs are not expired while the queue is busy;
  on WebODM older than 4.0.0, Load Plugin (.zip) says it installed SplatMe, which then does not show (WebODM's).

**Trainings (splatme/training.py, node.py, thermal.py, crop.py)**

- I. A task processed again while its splats train gets the old model (checked: the import looks only at the
  status and `georeferenced_model.laz`), and its automatic training is skipped as "already being trained".
- J. Every training holds one of WebODM's worker slots until it ends, even while it only waits in the node's queue:
  many automatic trainings at once can starve WebODM's own processing for hours.
- K. A dropped connection while the model downloads fails a training that finished (the node keeps the model 48
  hours, nothing fetches it again); a node unreachable for 5 minutes fails the job without cancelling it there.
- L. Continue uses the options of the task's last training, not of the one that made the model (checked): after a
  canceled or failed training with other options, Continue sends a model with the wrong SH degree and image size.
- M. Any `.png` or `.tif` in a task's folder hides a JPEG task from SplatMe → Tasks (ODM's `_mask.png` masks,
  `align.tif`), and a GCP or `geo.txt` file makes a thermal task "not thermal" (checked for the first).
- Lower: a job whose worker is killed (memory) is started again every minute while a page is open; the heartbeat
  thread stops on Django's `InterfaceError`; Cancel is ignored once the import starts; a slow node answer after a big
  upload leaves a job nobody follows (15 s timeout); Crop To Boundary keeps what is in a boundary's holes; the
  thermal range holds every photo's sample in memory (about 1.2 GB for 5,000 photos); the status 500s for an
  anonymous viewer of a public task; `onnxruntime` (Ignore Sky) comes with WebODM's `geodeep`, not its own
  requirements.

**The pages (splatme/public)**

- N. On SplatMe → Tasks, another project's New Task With Splats replaces a box that is still uploading (checked):
  the upload goes on unseen, without its warning on leaving the page or its Try Again.
- O. Closing Train Splats (or Change) while Start Training (or Save) is answering loses the answer (checked): the
  training runs, the row shows no progress and stops refreshing.
- P. A refresh that lands between a task completing and its automatic training starting stops the refreshing for
  good, on the Tasks page and in the Dashboard's Splats line.
- Q. The Dashboard's Splats line stops following after one failed request (WebODM restarting, a network blip).
- R. While anything trains, the Tasks page asks for every task (each listing its images folder) every 3 s.
- Lower: the task links miss projects after the Dashboard's first page; a task SplatMe cannot train still gets
  Open in SplatMe, and New Task With Splats accepts non-JPEG photos; SplatMe's click guard in the New Task panel
  also blocks WebODM's other primary buttons there; Enter in More Steps can send Start Training twice; an older
  refresh can overwrite an action's answer; the dialogs do not hold the keyboard's focus; the progress row is too
  wide below 340 px; another plugin's button can land after SplatMe's in the project's button group.

**Decided (2026-11-16, the user):**

- **Everything found goes into 0.2.0**, the lower items and J included (proposed was all but J, R, the dialogs'
  focus and the rest of the lower items). Then a release, checked on a throwaway WebODM as 0.1.0 was, and the
  directory entry with 0.2.0.
- **A task processed again while its splats train** (I): the training is cancelled when the new processing
  completes, and a task set to Train Splats When Completed is then trained again on the new results; otherwise its
  row says the training was cancelled because the task was processed again.

**Design of J** (WebODM runs a plugin's work only through `run_function_async`, and its beat schedule has no room
for a plugin): a training's own job ends once its photos are on the node. One follower job follows every training
the node has queued or running, and imports each as it finishes. It is started, when no live heartbeat in the data
store says it runs, by a training's upload and by the status requests; it ends when no training is left on the node.
That makes one worker slot for all the trainings waiting on the node, rather than one each. The export and the
import still take a slot while they run.

**Build order:** install and upgrade (A–H and their lower items), then the trainings (I, K–M, J, the lower
items), then the pages (N–R, the lower items), each on its own branch with its tests; then the release branch.

**Built and checked (2026-11-16):**

- Install and upgrade: `node/splatnode.sh` against a throwaway WebODM whose webapp was also on a proxy's network
  (`aaa-proxy`): the worker's network chosen, the refusals (two WebODMs, a port in use), a failed install undone
  (a volume it made removed, one an uninstall kept left), status and upgrade with the node stopped, the previous
  image deleted (a `docker` stand-in moved the tag as a pull would), connect moving the node, uninstall clearing
  the token. Not exercised: the GPU check failing after a real download. The release workflow's version check run
  locally: it passes on this branch and fails on 0.1.1's `main` (0.2.0's image files changed after its version).
- Trainings, with real Celery on a throwaway WebODM with a copy of ThermalTest and a throwaway node: while the node
  trained, the worker ran one job (the follower); the export and the import each ran as their own job; Continue
  of a 0.1 model refused without its record, then trained with the model's options; a reprocess (point cloud
  touched, model removed, `completed()` called) canceled the training, dropped its node job and trained again;
  a cancel while the follower held the training kept the model.
- Pages, on the dev stack (reading only): the Tasks page's links (`?id=`) show one project with the task open, the
  dialog keeps and gives back the focus, SplatMe's button stays last, no sideways scroll at 320 px, New Task With
  Splats names a PNG. On the throwaway: Train Splats stays open while its start is answered, only the training's
  row is asked for while it trains (0 lists in 20 s), the list goes on after a task completes (4 in 12 s).
  Not exercised live: New Task With Splats' buttons during an upload (the throwaway had no processing node
  online); covered by the code and Jest.
- Release check: 0.1.1 installed and trained on a throwaway, then upgraded with Load Plugin (.zip) (refused over
  it, then delete, load, restart): the task's record, setting and the node's address kept; node 0.2.0 upgraded to
  a local build of 0.2.1. `dist/splatme-0.2.0.zip` from 7825736: sha256
  `48885cc90306717566d883ad2ab90bcf572b3f803b2bdf4255383030c74170ac`.

### The splat node's API (built)

`node/splatnode.py`, with `Authorization: Bearer <token>`: `GET /info` (trainer, GPU, queue, the options and
their ranges), `POST /jobs?steps=&max_gaussians=&sh_degree=&downscale=` (body: the training zip; answers the job),
`GET /jobs/<id>` (`state`: queued, running, completed, failed, canceled; `progress`, `step`, `position` in the
queue, `error`, `size`), `GET /jobs/<id>/log?offset=`, `GET /jobs/<id>/result` (`model.rad`),
`POST /jobs/<id>/cancel`, `DELETE /jobs/<id>`. One job trains at a time; a finished job is deleted after 48
hours; the node's queue is the GPU's queue. Not done: a smaller image (10.6 GB, most of it libtorch's CUDA
libraries, some of which OpenSplat may not load).

### The plugin's API (built)

Under `/api/plugins/splatme/`: `POST task/<id>/train` (options `steps`, `image_size`, `max_gaussians`,
`sh_degree`; defaults 7,000 steps and 1,600 px images, the node's ranges apply), `GET task/<id>/status`
(`state`: starting, exporting, uploading, queued, training, importing, completed, failed, canceled; `progress`
of that state, `status`, `error`, `active`, `has_splats`), `POST task/<id>/cancel`, `GET task/<id>/log?offset=`
(the node's log; the next offset in `X-Log-Offset`), `GET task/<id>/check` (before training: the task's
`problem`, `warnings` such as WebODM's own for photos that all point down, the node's `ranges` or `node_error`),
`GET node` (the node's state for every user; for administrators also `url`, `token_set` and what is wrong) and
`POST node` (administrators: `url`, `token`, and `save` false to only try them; never answers the token). The
status also says `can_train` and the task's own `task_status`. A page follows a job by asking the
status every few seconds; the status request is also what gives a job that lost its worker a new one.
Automatic training: `GET task/<id>/auto` and `POST task/<id>/auto` (`enabled` and the options, or `reset` true
to follow the default again; needs the right to change the project), `GET automation` (the default; for
administrators also `listening`, whether the worker tells the plugin of completed tasks) and `POST automation`
(administrators). The status carries the task's `auto` (`enabled`, `options`, `own`), and a job says `auto`
when it was started by the task completing.

Found while building it:

- **WebODM's worker imports every plugin when it starts, and only then** (corrected 2026-11-14, see
  "1. Automation"): a receiver connected at a plugin module's top level is called in the worker, where
  `task_completed`, `task_failed` and the deletion of a task happen. A plugin installed or changed after the
  worker started is not there until the worker restarts, so the plugin does not rely on `task_removing` alone:
  a training job stops when its task is gone, and records of deleted tasks are swept when a training starts.
- The worker keeps a plugin's modules loaded: after a change to `splatme/`, a worker process that already ran a
  job runs the old code until the worker restarts (WebODM asks for a restart after a plugin update).
- The export is the slow part on a busy machine (84 s to 325 s for 220 photos resized to 1,600 px, against 70 s
  of training for 2,000 steps), and it is redone for every training. Keeping it for the next training of the
  same task is a candidate for "Continue training".

### Automation (built)

Train a task when it completes, and again after it is reprocessed (reprocessing deletes the task's assets,
its splat model included). A task that completes with a model (an imported task) is not trained.

**Is `task_completed` enough? Yes** (checked 2026-11-14 at the maintainer's request, WebODM 4.0.0, Celery
5.6.3, in debug and in production mode):

- The worker skips `boot()` (`app/urls.py`: "don't execute boot with celery workers"), so a plugin's
  `register()` is not called there. But Celery checks the Django project when a worker starts
  (`DjangoWorkerFixup.validate_models` runs Django's checks, which import `app.urls`), and building WebODM's
  URL patterns calls `get_plugins()`, which imports every plugin's module. A module-level
  `@receiver(signals.task_completed)` is therefore connected in the worker's parent process and inherited by
  every child. This is what the published `tasknotification` plugin relies on.
- Measured: a worker started fresh (a second worker on a queue of its own, stopped afterwards) has the plugin's
  `task_removing` receiver connected, and sending the signal there calls it. The stack's long-running worker
  showed no receiver only because it had started before the receiver was written: it still holds the
  scaffold's `plugin.py`. The earlier conclusion ("the worker does not load plugins") came from that stale
  worker and from one-off processes that do not go through Celery's start.
- What the signal does not cover, and the plugin must handle itself:
  - **A plugin uploaded or updated after the worker started is not imported there** until WebODM restarts
    (the worker imports plugins once). The SplatMe page must say when automation is not active yet (a probe
    job asks the worker whether the receiver is connected) and the install steps say to restart WebODM.
  - **`get_plugins()` imports disabled plugins too**: the receiver checks that the plugin is enabled.
  - The receiver must be connected at module level (not in `register()`), and runs inside the worker's task:
    it only starts the training job (`run_function_async`) and returns.
  - `CELERY_SKIP_CHECKS` set in the worker's environment would skip the import; WebODM does not set it.
- So: **no watcher and no pull request for detection.** The decision "Watcher now + PR to WebODM" is replaced
  by a `task_completed` receiver.

Decided (2026-11-14):

- **Every task that can train** is trained (no skipping of tasks whose photos point straight down).
- **Per task, chosen by the user**: a new task has the setting (on or off, with the Quality and the options)
  at creation and while editing; **administrators set the default** every new task starts from, on the SplatMe
  page. A user's change applies to that task only. Presets are well guided, with sensible defaults.
- **"Train Splats" / "Train Splats Again" stay** on every task that qualifies, for training by hand.

Built without a pull request: the administrators' default applies to every new task, and the task's expanded
panel on the Dashboard has the setting ("Train Splats When Completed", with Change) from the moment the task
exists, while it processes too. A task without a setting of its own follows the default as it is when the task
completes. A training that cannot start (the node does not answer, a wrong option) is left on the task as a
failed training; under the default, a task that cannot be trained at all is passed over without a word.

### Task Options (built, then replaced by New Task With Splats)

The user's intent: SplatMe's settings are part of a task's options, chosen where a task is created and edited,
and used when the task is started or restarted and completes. Training only the splats of a completed task
stays with Train Splats / Train Splats Again in the task's panel. Decided (2026-11-14): first without touching
WebODM; reach out to the maintainer later, with a pull request then.

What WebODM 4.0.0 gives a plugin in the Edit Task Options dialog (`EditPresetDialog.jsx`): one hook,
`PluginsAPI.Dashboard.presetDialogOptionsReady`, called when the dialog opens with the task (none for a new
task) and the dialog's option components; a plugin answers with controls, each drawn below one existing option.
The dialog's sections are a fixed table and its options are the processing node's: a plugin can add neither a
section nor an option.

Built, as decided:

- **Where**: below `pc-quality` (Point Cloud section; the first option when a node has no `pc-quality`), a
  line "SplatMe" with the button "Train Splats When Completed: Off (the default) / On: Standard". The section
  is closed when the dialog opens, as all are.
- **An existing task** (the Edit Task panel): the button opens the same dialog as the task's panel does, and
  Save there changes the task's setting at once, whatever the Edit Task Options dialog's and the Edit Task
  panel's own Save and Cancel do.
- **A new task** (the New Task panel): the hook gives neither the project nor the task to be, and no hook
  tells a plugin of a created task. The setting is held on the page with the New Task panel it was chosen in;
  the page hears WebODM's own request that creates the task (jQuery's `ajaxSend` / `ajaxComplete` notices of
  `POST /api/projects/<id>/tasks/`, whose answer is the task) and saves the setting on that task. A panel that
  is canceled, or whose task could not be created, forgets it. This listens to the page's requests, which is
  not one of WebODM's plugin hooks: it goes when WebODM tells plugins of a created task (phase 2).
- **Not built: SplatMe's row in the New Task panel** (chosen as "Both": the row and the button in the dialog).
  WebODM stops listening to a hook after the first plugin's answer (`ApiFactory.js` removes the listener one
  tick after the first response). Lightning, a core plugin, answers `addNewTaskPanelItem` after loading a
  script; an immediate answer from SplatMe arrives first and Lightning's cost estimate is dropped (tried in
  a browser on the dev stack: with a second plugin answering, the panel has that plugin's item and Lightning
  never asks `is_lightning_node`). Held until the dispatcher is fixed in WebODM (phase 2).

### SplatMe's panel (built)

The user's request (2026-11-15): instead of a button in the Options row of the New Task and Edit Task panels,
a SplatMe settings panel above them, as webodm-dji-thermal's Measurement panel above its New Task panel (its
`ThermalTaskPanel.jsx`). Decided:

- **New Task**: SplatMe's panel shows only on a New Task panel opened with New Task With Splats (and on one
  opened another way when that button is pressed while it is open), with Train Splats When Completed ticked.
- **Edit Task**: SplatMe's panel shows above every Edit Task panel; it replaces the task panel's "Train Splats
  When Completed" Change link and its dialog.
- **WebODM's own New Task panel and upload stay** (DJI Thermal draws its own copy of `NewTaskPanel` and uploads
  itself, because it converts the photos; SplatMe does not need to, and keeps Resize Images and Alignment).

Built:

- Both panels are placed in the page, above WebODM's (`.new-task-panel` in the project, `.edit-task-panel` in
  the task list), as DJI Thermal places its own: not a WebODM hook. Without the place, no panel and WebODM's
  works as ever.
- The choice waits on the page with WebODM's panel and goes to the task when WebODM's own request for that
  panel succeeds: the task's creation (New Task) or its PATCH (Edit Task's Save). Cancel drops it. Review,
  Start Processing and Save wait while SplatMe's numbers are wrong (the panel says why).
- **Which task an Edit Task panel edits** is read from the props React gave WebODM's `EditTaskPanel`
  (`taskOfPanel` in `EditTaskSplats.jsx`): the page names it nowhere and no hook gives it. This relies on React
  16's internals; a WebODM on another React would show no panel there until it is adjusted.
- The task's panel shows "Train Splats When Completed: On: …" only while the task is set to train, without a
  link (Claude's choice: the only sign left on the task, to be dropped if not wanted).

Checked in a headless browser on the dev stack at desktop and phone width, with the creation, the edit, the
setting and the uploads answered by the check (nothing written): no panel from WebODM's own button and the
button adding it; the panel above WebODM's, ticked; a wrong number holding Review; Start Processing sending
the chosen options; the Edit Task panel's choice sent after Save and not after Cancel. Not checked: a real
task trained from either panel.

### New Task With Splats (built)

The user's request (2026-11-15): instead of the control in the Edit Task Options dialog, a "New Task w/Splat"
button beside "Select Images and GCP", as the DJI Thermal Task button of webodm-dji-thermal. Decided:

- **It replaces** the Edit Task Options control ("Task Options (built)" above describes what is gone:
  `OptionsButton.jsx` and the `presetDialogOptionsReady` hook).
- **Only tasks created with the button are trained by themselves.** The administrators' default that trained
  every new task is gone; this replaces the 2026-11-14 decisions "every task that can train is trained" and
  "administrators set the default every new task starts from".
- **webodm-dji-thermal is not touched.** WebODM 4.0.0 keeps only the first plugin's answer to
  `addNewTaskButton` unless all answer at once: SplatMe answers at once, DJI Thermal after loading its script,
  so with both installed the DJI Thermal Task button does not show. Known and accepted; the dispatcher's fix
  is in phase 2. (Fixed since, in "Less fragile page parts": SplatMe places its button itself and no longer
  answers that hook.)

Built (the last two points are Claude's reading of the decisions, to be corrected if wrong):

- **The button** ("New Task With Splats", Dashboard, a project's row of buttons): the task is WebODM's own.
  The button presses WebODM's "Select Images and GCP" (the hook gives a plugin only the project), so the
  picker, the New Task panel, resizing and presets are WebODM's. The New Task panel that opens from that press
  is marked; a press of WebODM's own button or files dropped on the project cancel the mark. While the
  project's New Task panel is open the button shows the mark (pressed, with a tick) and switches it, so a task
  started from dropped files can have it too. The page gives the created task its setting as before
  (`newTaskSettings.js`, hearing WebODM's request that creates the task).
- **The options such a task starts with** are the administrators', on the SplatMe page's "New Task With
  Splats" section (what was the default's options, without the on/off). They are copied to the task when it is
  created; changing them later is for later tasks.
- **A task's panel keeps "Train Splats When Completed" with Change**, on every task: where the options of a
  button's task are changed and the training switched off, and where any existing task can be switched on.

Checked in a headless browser on the dev stack at desktop and phone width, with the creation, the setting and
the uploads answered by the check (nothing created): a panel from WebODM's button is not marked, nor after
SplatMe's picker was canceled; the button switches an open panel; a panel from the button is marked and
Start Processing sends the task's setting (`enabled`, `new_task`); the SplatMe page and the task's dialog.
Not checked: a real task created with the button and trained when it completes; both plugins installed.

### Denser starting cloud (dropped)

`prepare_export` samples the point cloud to about 125,000 points, a fixed number. The plugin writes
`points3D.bin` itself from the same `.laz` with more points (the cloud has millions), so training starts closer
to the surface and needs fewer steps. Costs GPU memory. An option, with its default chosen by measuring on an
RGB task with oblique photos ("HomerunObliqueRGB" on the dev stack): quality and time against the number of
points, and how far the gaussians end up from the task's point cloud.

**Measured (2026-11-14); dropped on these numbers.** HomerunObliqueRGB: 959 photos exported at 1600 px, a cloud of 12.8
million points, the dev stack's RTX 5060 Laptop GPU (8 GB), one photo held out (`--val`). Gaussians are counted
from the `.ply`'s size.

| Starting points | Steps | Time | GPU memory, peak | Held-out PSNR | Gaussians at the end |
|---|---|---|---|---|---|
| 503,860 (WebODM's export) | 2,000 | 246 s | 5.3 GB | 17.44 | 0.50 million |
| 2,070,489 | 2,000 | 327 s | 6.6 GB | 17.48 | 2.07 million |
| 503,860 (WebODM's export) | 7,000 | 301 s | 6.5 GB | 20.84 | 0.27 million |
| 2,070,489 | 7,000 | 762 s | 7.7 GB | 20.80 | 0.67 million |
| 3,809,670 | 7,000 | 2,342 s | 7.8 GB | 21.00 | 0.99 million |

- WebODM's "about 125,000 points" is a spacing worked out from the cloud's ground area: on a scene with walls
  it gives four times as many (503,860 here).
- More starting points did not improve the held-out photo (within 0.2 dB, one photo) at 2,000 or at 7,000
  steps, cost 2.5 to 8 times the time, and filled the GPU's memory. Training prunes most of them: 2.07 million
  became 0.67 million by step 7,000.
- 6.1 million starting points had not left the trainer's preparation after three minutes; stopped.
- Not measured: the gaussians' distance from the point cloud; a GPU with more memory; 30,000 steps.

### Continue training (built)

Decided with the user (2026-11-14): the model to continue from is kept in the task's folder at WebODM, not
only on the node; continuing is a choice in the Train Splats dialog (Start Over / Continue From Step N, then
More Steps), not a button of its own.

- OpenSplat 1.2.2 continues only from a `.ply` (`--resume`; a `.rad` is refused), whose header holds its steps
  (`comment Generated by opensplat at iteration N`); `-n` is the total; the photos are needed again. So the
  node's result is now the `.ply`, and the plugin makes the viewer's `.rad` with WebODM's `splat-tools`, as
  WebODM's own upload does (a level-of-detail `.rad`).
- The `.ply` is `assets/splats/splatme-model.ply` (about 250 bytes per gaussian). Processing the task again
  deletes it with the task's assets. A model uploaded since in WebODM's Splats dialog is newer than it, and
  then nothing is continued. Its steps are read from its header, not from the plugin's record.
- Continuing keeps the earlier training's options (from the task's record; the defaults when it is gone) and
  sends the `.ply` in the training zip as `resume.ply`. Automatic training always starts over.
- The trainer adds gaussians only during the first half of the total steps, so continuing mostly refines the
  gaussians the model has. `--densify-until` could change that; not tried.
- An existing 0.1.0 node is refused with "Update the node".

### Ignore Sky (built)

Decided with the user (2026-11-14): of the masks SplatMe could make, the sky first, found automatically; an
area to train is the next phase (Crop); masks uploaded with the photos and moving objects are not planned.

Checked:

- OpenSplat 1.2.2 reads a mask per image from a `masks/` folder beside `images/` (`findMaskPath`,
  `input_data.cpp`): `<image stem>.png`, a pixel above 127 is trained on, the others ignored; it resizes the
  mask to the image. `--no-masks` turns that off.
- A task keeps no masks: ODX's sky masks (its `sky-removal` option) are made in the processing node and not
  returned.
- ODX's sky model (`skyremoval.zip` v1.0.5 from ODX's GitHub release, an ONNX model with a 384 x 384 input)
  runs with `onnxruntime`, which WebODM has (through `geodeep` in its `requirements.txt`). ODX's code around
  it uses OpenCV, which WebODM lacks: the plugin does the same with Pillow, NumPy and SciPy.
- The dev task (HomerunObliqueRGB) has no sky: its cameras look 40 to 50 degrees below the horizon or
  straight down. The stack has no other task.

Built:

- **Ignore Sky**, off by default; an option of the training (`ignore_sky`), kept when continuing. The node is
  not told: the masks are in the training zip as `masks/<image's name>.png`.
- The worker makes the masks after the export, from the exported (resized) photos, in a stage of its own
  ("Finding the sky"). The sky is looked for only above each photo's horizon, from the shot's rotation and the
  camera's focal length (less a 5 degree margin); photos with nothing above it never load the model. A fisheye
  or a panorama is searched whole.
- The model is downloaded once, checked against a pinned checksum, into the plugin's persistent folder
  (`media/plugins/splatme/models`).
- A finished training says in how many photos sky was found (`sky_masks`).

Checked on the dev stack (2026-11-14), in a process of its own that left the task's model alone: the export of
959 photos with stand-in masks, sent to the real node, which logged "Found 414 masks" and trained. The real
model over the same export: before the horizon limit it masked bright patches (0.5 to 4 % of the picture) in
125 photos of a task that shows no sky, which is why the limit was added; with it, 6 photos are searched and 1
gets a mask (0.6 % of it, at its upper edge). The dialogs and the page in a headless browser, desktop and phone.

**Not measured, by the user's decision (2026-11-14): whether it improves a model.** The dev task shows no sky.
The mask's edge (the guided filter's radius at the mask's size) is untried on real sky.

Not usable from a task: the mesh, the DSM and depth maps. OpenSplat v1.2.2 has no depth or normal supervision,
and the task keeps no depth maps or undistorted photos (OpenSplat undistorts from the camera model itself).

### Crop To Boundary (built)

The user's request (2026-11-14): crop the splats with a GeoJSON file, as the model can be; the crop comes from
the task's GeoJSON.

Checked: the dev task was processed with WebODM's Boundary option (a GeoJSON polygon in the task's options,
WGS84), to which ODX cut the point cloud; `Task.crop` (the Crop button on the task's map) is something else,
empty there, and WebODM's 3D view already hides splats outside it. The trained `.ply` is in the task's
projection less WebODM's export offset (`get_rtc_offset`), so the boundary projects straight onto it. Of the dev
task's 252,780 gaussians (12,000 steps) 6,134 (2.4 %) lay outside its boundary, up to about 2 m.

Built:

- **Crop To Boundary**, a checkbox in the Train Splats dialog (only for a task with a boundary), the Train
  Splats When Completed dialog and the SplatMe page's Automatic Training form; ticked unless turned off
  (the option `crop` is stored only as false).
- The crop is made when the model is imported, on the gaussians' centres, before WebODM's converter. The
  `.ply` kept for continuing is not cropped. A boundary with all or none of the model inside crops nothing.
- The training still sees the photos whole: no masks and no cut of the starting cloud (ODX already cut it).

Checked on the dev stack: the task's real model cropped into a scratch file (246,646 of 252,780 kept, 0.1 s)
and converted by WebODM's converter; the dialogs and the page in a headless browser. Not checked: a training
from the browser, and the cropped model in the 3D view.

### Time left (built)

The user's request (2026-11-15): the estimated time left beside the current step and the total, in the task's
panel while a training runs ("Training Splats: Step 4,650 of 7,000, about 12 min left").

Design (no decision open), built so:

- **Worked out where the training is followed**: the worker's loop that asks the node for its job every few
  seconds (`training.py`, `follow`). It keeps the steps it saw with their times, in memory (the loop is one
  process), and works out the rate from the last few minutes, not from the start: OpenSplat's steps slow down
  as the model grows (it adds gaussians until well after 7,000 steps), so an average from the start would
  promise too little time.
- **Shown once it means something**: after half a minute of steps and some tens of steps; before that only
  "Step N of M". Rounded: "less than a minute left", "about 12 min left", "about 1 h 20 min left" (the panel
  already writes durations this way, `trainingView.js`'s `duration`). A continued training counts only the
  steps of this run (the node's step starts at the model's own).
- **The steps only**: the stages before (exporting, finding the sky, sending) and after (importing, cropping)
  are not in it; the text says "left" of the steps, beside "Step N of M". The node's API is unchanged.
- Tests: the estimate from a series of (time, step) samples, as a plain function (Django test), and its text.

Built: the samples are kept for the last 3 minutes plus the latest one before (`keep_window`); the estimate
shows after 30 s and 20 steps of this training; the status also has `time_left` in seconds, cleared when the
model is imported. The step numbers are now written with thousands separators. Not checked: a real training
(the worker runs a training with the code it loaded, so it shows from a training started after WebODM's
worker restarts).

### SplatMe in Administration (built)

The user's request (2026-11-15): changing the splat node's address and token moves to a SplatMe item under
Administration in the side menu, so only administrators can change it; the node's information (state, GPU,
OpenSplat, jobs) stays on the side menu's SplatMe page too, with the configured Node Address, so every user sees
it. Checked in the code: WebODM's Administration list is fixed in `logged_in_base.html` (drawn only for staff
accounts), and plugins have no hook to add to it; `main_menu()` items show to every user.

Decisions (2026-11-15, the user's):

- **Under Administration**, placed by `main.js` (every page): after WebODM draws the side menu, a "SplatMe"
  item is added at the end of Administration's list (found by its Plugins link, `/admin/app/plugin/`). Not an
  official hook: if a WebODM changes the menu, the item is missing and the page still works by its address.
- **New Task With Splats defaults: each user their own.** On the side menu's SplatMe page every user saves their
  own set, which fills their New Task With Splats panel (and an Edit Task panel of a task with no setting yet).
  The administrators' set, edited on the admin page, is the starting point for users who have not saved one;
  "Use The Administrators' Defaults" drops a user's own set.

Design:

- **The admin page** (`/plugins/splatme/admin/`, new mount point, title "SplatMe"): the node's information, the
  Node Address and Token form with Save and Test Connection (moved from the SplatMe page), and the
  administrators' New Task With Splats defaults ("for users who have not saved their own"). For superusers, as
  today's settings are; a staff account that is not a superuser sees Administration and so the link: the page
  shows it the information read-only and says only a superuser can change it. Other accounts get WebODM's 403.
- **The SplatMe page** (side menu): the node's information plus "Node Address: http://splat-node:3100" for every
  user (the token is never shown); for superusers a link to the admin page; the user's own New Task With
  Splats form.
- **API**: `node` gives `url` to every user (POST stays superusers only). `automation` reads and saves the
  user's own defaults (any user; `own` says whether they saved one; a reset drops it), kept in the plugin's
  per-user data store (`get_user_data_store`); `automation/shared` (superusers to save) holds the
  administrators' set, the store key used today, so a saved default carries over. A task's own setting is
  unchanged: it is saved on the task when created or edited, and the worker reads only that.
- Tests: Django for the address shown to a plain user, each user's defaults and the starting point, the admin
  page's permissions; the browser check of both pages as a superuser and as a plain user (writes answered by
  the check), and of the Administration item at phone width.

Built so. The admin page's 403 for other accounts is Django's own. Checked in a headless browser as the dev
superuser at desktop and phone width (the item, both pages, the saves answered by the check); a plain user's
SplatMe page was checked by answering the node and options reads as the server answers a plain user (the
server side of that is in the Django tests), not with a second account.

### SplatMe's Tasks page (built)

The bug (found 2026-11-15, when the user asked whether the button clash remains): WebODM stops listening to a
hook one moment after the first plugin's answer (`ApiFactory.js`). SplatMe answers the task panel's
`addTaskActionButton` at once, so a plugin that answers after loading its script loses its button on the first
task panel opened after each page load (its script is cached for the next). Seen in a headless browser with
Lightning's Share button (a core plugin; shown only with a Lightning key, given to its script in the check's
browser): missing on the first panel with SplatMe, shown on both with SplatMe's script blocked. Cesium ion
answers the same way (from its code, not run). DJI Thermal's panel buttons answer at once and show beside
SplatMe's, but drop those plugins' buttons by themselves too. SplatMe's own button is not at risk.

The user's proposal (2026-11-15): SplatMe stops answering that hook and manages training on its own page,
where it has complete control, through WebODM's API and its own; settings move to a Settings page.

Decisions (2026-11-15, the user's):

- **SplatMe → Tasks and SplatMe → Settings**: the side menu's SplatMe item becomes a submenu. Settings is
  today's SplatMe page (the node's state and address, the user's own New Task With Splats defaults).
  Administration → SplatMe stays as built.
- **The task panel keeps a small line**, placed by SplatMe without a hook (as the New Task With Splats button):
  "Splats: trained, 7,000 steps · Open in SplatMe" (or training, its step; or none), opening the task on the
  Tasks page. If a WebODM draws the panel differently, the line is missing and nothing else is lost.
- **SplatMe's panel above Edit Task goes**: a task's Train Splats When Completed and its options are set on the
  Tasks page only. The panel above New Task (New Task With Splats) stays.
- **Creating a task in SplatMe is a later phase**: until then the Tasks page's New Task With Splats points to
  the Dashboard's button. (Built since: "New tasks in SplatMe (built)".)

Design:

- **The Tasks page** (`/plugins/splatme/`, Settings moves to `/plugins/splatme/settings/`): the tasks the user
  can see, by project (a project filter), each with WebODM's status, its splats (none, training with the step
  and time left, trained with its steps and time, failed with the reason) and its actions: Train Splats or
  Train Splats Again (continue), Cancel, Log, View in 3D (WebODM's 3D view), and Train Splats When Completed
  with Change. Tasks that cannot be trained (failed, canceled, not JPEG) say why. `?task=<id>` opens on that
  task. Built by webpack from today's parts (`TrainSplats.jsx`, `TrainDialog.jsx`, `AutoDialog.jsx`,
  `LogDialog.jsx`, `trainingView.js`), for mobile too.
- **One request for the page**: a new `tasks` API lists the tasks the user may see (WebODM's project
  permissions, as `find-task` does) with each one's SplatMe status, so the page does not ask once per task; it
  asks again every few seconds while a task processes or trains.
- **The task panel's line**: found by the expanded panel's "Task ID" (the id WebODM prints there), not React's
  props; `task/<id>/status` for its text.
- **Removed**: `addTaskActionButton` in `main.js`, `EditTaskSplats.jsx` and `find-task`, and the Edit Task
  part of `panelSettings.js`.
- Tests: Django for the `tasks` list (permissions, statuses); Jest for what a row shows; the browser check of
  the Tasks page (desktop, phone), the panel's line, and Lightning's Share button on the first panel opened
  (with its script given a key, as in the bug's check).

As built (2026-11-15): as designed, with these details. Each row's `TrainSplats.jsx` is given its status by the
page and has no timer of its own; the page asks for the list every 3 s while a task trains and every 15 s while
one processes (`trainingView.nextRefresh`), not otherwise. A task's name opens it on the Dashboard; a task that
cannot be trained shows View in 3D when it has a model, and why. `tasks` leaves out tasks still receiving their
photos (`partial`), as the Dashboard does, and takes `?project=<id>`; it calls `training.follow` for each task,
as the status does, so a job that lost its worker is taken over from the page too. The panel's line is a row of
WebODM's info table under Task ID, following a training (3 s) or a processing task (15 s) by itself. Checked in
a headless browser: panel 1 showed Share and SplatMe's line (Share was missing there before), no Train Splats
button; the Tasks page at 1280 px and 390 px (no horizontal scroll), `?task=` marking the task, the Train Splats
and Change dialogs, a training row and a failed task (the list rewritten in the browser). Checked as a real plain
user too (2026-11-15, a dev account the user made): the menu has Tasks and Settings and no Administration item,
the Tasks page lists only their own project, Settings shows the node and its address without the form, the
admin page answers 403, and `node` sends no `token_set`. Not checked: a list of many tasks (one request, but a
data store read or two per task); a project shared with a user for viewing only (Django tests cover it).

### New tasks in SplatMe (built)

SplatMe → Tasks creates a task itself, with Train Splats When Completed, and follows its processing and
training.

Builds on: the Tasks page (one `tasks` request, asked again while a task processes or trains), SplatMePanel
(Train Splats When Completed, Quality, Ignore Sky, Crop To Boundary, Advanced, from the user's New Task With
Splats defaults), `POST task/<id>/auto`, and WebODM's own task API, which its New Task panel uses
(`ProjectListItem.jsx`): `POST /api/projects/<pid>/tasks/` with `partial: true` (name, options,
processing_node, auto_processing_node, align_to, resize_to: resizing is done by the server), then each file to
`.../tasks/<tid>/upload/` (Dropzone's chunk fields optional; WebODM's nginx has no body size limit), then
`.../tasks/<tid>/commit/`, which starts processing.

Design (checked in WebODM's and webodm-dji-thermal's code):

- **New Task With Splats on the Tasks page**: a button in each project's heading (the user needs
  `change_project`, as for training). It opens the browser's file picker (WebODM's accepted types: images,
  text files such as GCP, geo.txt and image_groups.txt, .las/.laz, video, .srt, .dng, .nef, .gpx), then a
  panel in that project's section: SplatMe's panel (as on the Dashboard today) above **WebODM's own New Task
  panel**, imported from WebODM (`webodm/components/NewTaskPanel`, as webodm-dji-thermal does), so the name,
  processing node, options and presets, resize, align to and the GCP and map previews are WebODM's, and stay
  WebODM's when it changes them.
- **SplatMe uploads the task itself**: create the partial task, save its training setting with `POST
  task/<id>/auto` *before* any file goes (so it is there whenever the task completes, with no listening to
  WebODM's requests), upload the files a few at a time with retries (as webodm-dji-thermal's `upload.js`),
  then commit. The row shows the upload's progress; leaving the page while it runs asks first (it would stop
  the upload). If a file still fails after the retries: Try Again for the files left, or Cancel, which deletes
  the partial task.
- **Processing followed in the row**: WebODM's status with its progress (`running_progress`) and, for a failed
  task, WebODM's error (`last_error`); the `tasks` answer gains both. Then the training as today. Processing
  actions (cancel, restart, delete) stay on the Dashboard, linked from the task's name.
- Tests: Jest for the upload's steps (the order, retries, cancel) with WebODM's API stubbed; Django for the new
  fields; a browser check that creates a small task on the dev stack and deletes it afterwards (a write the
  user is asked about first).

Decided with the user (2026-11-15):

- **The Dashboard's New Task With Splats opens SplatMe's**: the button (still placed by SplatMe beside Select
  Images and GCP) goes to SplatMe → Tasks with that project's new task open (`?project=<id>&new=1`). A browser
  opens a file picker only on a click on that page, so the panel there starts with Select Images and GCP.
  SplatMe's panel above WebODM's New Task panel on the Dashboard goes, and with it the saving on hearing
  WebODM's requests (`panelSettings.js`): a task made from WebODM's own New Task panel is not trained by itself,
  as today, and can be set with Change.
- **Processing actions stay on the Dashboard**: the row shows the status, the progress and WebODM's error; the
  task's name links to its panel.

As built (2026-11-15): as designed. The page's New Task With Splats opens the file picker at once; from the
Dashboard (`?new=1&name=<project>`; WebODM's page does not print a project's id, so the link carries the name
WebODM prints in `.project-name`), the box opens with Select Images and GCP, or a project choice when the name
is not one project's. The new task's name is suggested from the first photo's date ("Splats - 9/8/2026"),
without WebODM's online place lookup. A task WebODM created after a cancel is removed at once; a commit is not
sent again by itself (a second commit would process the task twice). After the commit the task shows in its
project, marked. The Tasks page's bundle is 345 KiB (WebODM's panel, with its map preview, comes with it).

Checked (2026-11-15, the user approved the writes): read only, the Dashboard's link with the project's name, the
box from it, SplatMe's panel above WebODM's (processing node, options, resize), an option out of range stopping
Review, a creation refused (the panel back, with the reason), 390 px with no horizontal scroll. Live, in admin's
First Project: 3 photos uploaded from the page, the requests in order (create, `auto`, 3 uploads, commit), the
setting saved (Standard), the row "Running, 4%" with Train Splats When Completed On; then WebODM's own Cancel and
Remove. An upload canceled after the creation: `remove/` sent, the box closed, the files still in flight
refused (404). Afterwards neither task nor its setting was left. Not checked live: a file in parts (the photos
were under 8 MB; Jest covers the fields), Try Again after a failed file (Jest), a slow connection.

### Native Windows app (dropped)

Decided with the user (2026-11-15): **SplatMe requires Docker for the splat node on Windows too.** On WebODM's
native Windows app, the administrator runs the same node image in Docker Desktop (WSL2, NVIDIA driver), as on a
Docker install: the most prebuilt and reliable way for administrators, and the same experience for users. Dropped:
a native Windows splat node (a Windows CUDA build of OpenSplat and libtorch to publish and maintain) and the
worker running the trainer itself (gigabytes of binaries outside the plugin's zip, a second backend, training
competing with processing).

What the plugin needs from the native app, read in WebODM's code but not checked on the app: its plugin build
has Windows cases (`npm.cmd`, `webpack-cli.cmd` in `app/plugins/functions.py`), so the zip's page scripts should
build. Unknown: the app's WebODM version (SplatMe needs 4.0.0), whether it has `splat-tools` on its PATH (the
trained model's conversion, `training.py`), onnxruntime and SciPy (Ignore Sky), how its worker is restarted
(`restartText.js` says `./webodm.sh restart`), and the address WebODM reaches the node at (`localhost:3108` from
the host).

To check on the user's native install (it runs on their Windows machine): the version; the zip uploaded and
enabled, its pages built; the node's address saved and tested; one training, imported and shown in 3D; a task
trained by itself after the app's restart. Then the README's install steps for Windows and the restart wording.

Checked on the user's native app (2026-11-15, a throwaway instance; writes approved), from WSL through a
temporary relay (the app listens on Windows' 127.0.0.1 only):

- **WebODM 4.0.0** on Python 3.14 (waitress, Celery with eventlet, PostgreSQL 18, Valkey), in desktop mode (the
  login page signs the local user in).
- **No Node, npm or webpack**: WebODM's plugin build skips the page scripts, so **the zip must ship
  `public/build`** (it is used as is when present). A zip with the dev stack's build installed and enabled from
  Administration → Plugins; SplatMe → Tasks, Settings, its admin page and the Dashboard's buttons all worked, with
  no errors in the page.
- **The splat node in Docker Desktop is reached at `http://localhost:3108`** from the native app: Test Connection
  showed the node and its GPU. A thermal task was refused before starting (TIFF), as on Docker.
- **A Draft training ran to the end** (export on Windows, the node's training, the model downloaded) and then
  **failed: no `splat-tools`**. The native app has none anywhere, so WebODM's own Splats import cannot convert
  there either. Splat-Tools publishes a Windows build (v1.0.3, `x86_64-pc-windows-msvc.zip`) beside the Linux
  one WebODM's Docker image installs.
- `listening` is false until the app is restarted (not done: the app is the user's); the restart wording and
  "as seen from WebODM's own containers" on the settings pages assume Docker.
- Left on the instance: SplatMe installed and enabled, the node set, one failed training.

Dropped by the user after this check (2026-11-15): WebODM's native app is not ready for SplatMe, which is
fine. Not pursued: Splat-Tools' Windows build downloaded by the plugin, the node doing the conversion, a zip
with the page scripts built for the native app.

### Less fragile page parts (built)

The release is experimental, so some fragility is accepted; this lessens it without a pull request to WebODM
(the user's request, 2026-11-15). What is fragile: the Edit Task panel's task is read from React 16's
internals; the panels and the button are placed by WebODM's page markup; the choice is saved on hearing
WebODM's own requests; New Task With Splats presses Select Images and GCP.

Decided with the user (2026-11-15), and built so:

- **Never fail silently**: New Task With Splats that opens no New Task panel says so in the project; an Edit
  Task panel whose task is not found says the training cannot be set there; a setting that could not be saved
  says which task and why (not only in the browser's console); while WebODM's worker does not hear of
  completed tasks (not restarted since SplatMe was installed or updated), SplatMe's panel and a task set to
  train say that WebODM has to be restarted once (the status then tells everyone whether the worker listens,
  not only administrators).
- **A second way to find an Edit Task panel's task**: by its name in its project's task list, used only when
  exactly one task there has that name (agreed: a task cannot be renamed while it runs).
- **SplatMe places its button itself**, after the other buttons beside Import, instead of answering
  `addNewTaskButton`: WebODM 4.0.0 stops listening to that hook shortly after the first answer, so SplatMe's
  immediate answer drops DJI Thermal's (which answers after loading its script), and any other plugin's that
  answers late. Out of the hook, SplatMe drops none. (Agreed in principle; the Import menu and the New Task
  panel's item were weighed and have the same race.)
- **Change comes back** beside "Train Splats When Completed" in the task's panel, which shows the line on every
  task (Off too), with its dialog (Train Splats When Completed, Quality, Ignore Sky, Crop To Boundary,
  Advanced): the way to set the training that uses only WebODM's hooks (`addTaskActionButton`), so it works
  when the page-placed panels do not, and shows whether a task is set to train without opening Edit.
- For the release phase: a committed browser check run against each new WebODM before supporting it, and the
  page parts turned off on a WebODM newer than tested.

Built notes:

- `listening` comes from asking the worker (`run_function_async`, up to 5 s), remembered in the data store:
  10 minutes when it listens, 1 minute when it does not (`training.listens`); the SplatMe page asks afresh for
  administrators. The task's panel asks only for a task set to train.
- A save that was not heard: the panel's save button pressed last (Review, Start Processing, Save; Cancel
  clears it) and the panel closed with no request of WebODM's heard: a notice that the setting was not saved.
- `find-task` restricts to projects the user has their own permission on (`accept_global_perms=False`, as
  WebODM's project list): every user has the global view permission.

Checked in a headless browser on the dev stack (writes answered by the check): one button, in the project's
group; the panel, ticked, and the setting sent on Start Processing; a refused setting shown as a notice (phone
width); the task's line with Change and its dialog, and the warning in it and in the Edit Task panel's panel
while the status says the worker does not listen (the check changed the answer); the Edit Task panel's task
found by names with React's props removed, its setting sent after Save; "cannot tell which task" when neither
says. Not checked: both plugins installed together.

### Only compatible tasks on SplatMe → Tasks (built)

Requested 2026-11-15 (`new.md`): in the SplatMe Tasks view, don't show empty projects or projects that don't
have any compatible tasks.

Builds on: the Tasks page (api.py's `tasks`, one request; `Tasks.jsx`), `training.problem` (why a task cannot
train: not completed, no point cloud, compacted, cameras unreadable, images not JPEG, images gone) and New Task
With Splats in each project's heading.

Today (from the code and the native check): every project the user may see is listed, an empty one with "No
tasks in this project."; every task is a row, and a completed thermal task shows Train Splats, whose dialog then
says only JPEG images can be trained on. The Project filter lists every project.

Proposed:

- **A task is compatible** when its photos are JPEG (the image files in its folder, by extension: a directory
  listing, cheap for a list; `problem` reads the task's cameras, too slow for every row), whatever its status:
  one still processing is listed, and trains when it completes. Tasks that already have splats are always
  listed. Decided by the server, in `tasks`.
- **A project is listed when it has a compatible task**; the Project filter lists only those.
- **New Task With Splats for a project not listed** (an empty one, the user's first): a New Task With Splats
  above the projects, which opens the box with its project choice (`NewTask.jsx` has it, for the Dashboard's
  link when the name is not one project's). The Dashboard's button keeps opening the box for its project, listed
  or not.
- When nothing is listed: a sentence saying no task can be trained yet, with New Task With Splats.
- Thermal tasks (DJI Thermal Analyzer's) became compatible with "Thermal tasks (built)".

Decided with the user (2026-11-15):

- **Incompatible tasks are hidden inside a listed project too, silently** (no count).
- **A completed task is compatible only if it can train or already has splats**: one with JPEG photos but no
  point cloud, compacted, or whose images are gone is hidden like a thermal task (checked from its assets and
  files, not its cameras).
- **Next, before the presets.**

As built (2026-11-15): as designed. An image file other than JPEG (TIFF, PNG, DNG, NEF, RAW, WebP, BMP, GIF)
makes a task incompatible, text files (GCP, geo.txt) do not; a task with no photo left is incompatible. A failed
or canceled task with JPEG photos is listed (it can be processed again). New Task With Splats above the list
opens the file picker for a user's only project, or the box with a project choice; the projects' own buttons
stay. A project asked for in the address that is not listed shows them all. Checked in the browser (read only):
as admin, the empty First Project not listed and in the box's choice; as testuser, the sentence for nothing to
list and the picker at once; 390 px. The dev stack has no thermal task (the Django test covers them).

### OpenSplat presets (built)

Requested 2026-11-15 (`new.md`): become an expert in OpenSplat, to choose the best presets SplatMe should offer
to guide users. Part of the plugin's refinement, before the first release.

Builds on: the Quality choice and Advanced section (Draft 2,000 steps, Standard 7,000, High 30,000; Steps,
Image Size, Max Gaussians), `training.DEFAULTS` (7,000 steps, 1,600 px), the node's option ranges
(`NODE_OPTIONS`: steps, max_gaussians, sh_degree) and the measurements in "Denser starting cloud" (dropped).

- **Study**: OpenSplat's source in `ignored/OpenSplat` (a clone of https://github.com/WebODM/OpenSplat, at
  e33f9dd, two commits after the node's pinned 62fd86f: check what they change). Every command-line option,
  its default and what it does in training (densification and pruning schedule, SH degree steps, downscaling,
  learning rates, refinement intervals, `--val`), what drives GPU memory and time, and what a resumed training
  keeps.
- **Measure** on the dev stack's tasks (an RGB task with oblique photos, a nadir-only task, a small one):
  steps against held-out PSNR, time and GPU memory, and the options the study points to, on the dev GPU (8 GB).
- **Propose** to the user: the presets (names, what each sets, the default), which options the Advanced
  section shows and their ranges, guidance in the dialogs (what a preset costs in time and memory, a warning
  when a task is likely to exceed the node's GPU), and whether the node should report its GPU so the plugin
  suggests a preset.

Open decisions (with the user, after the study): the presets themselves; new options exposed (and through the
node's `NODE_OPTIONS`); whether presets depend on the task (photo count, oblique or nadir) or the node's GPU;
moving the node to OpenSplat's newer commit.

**Study of OpenSplat's code (2026-11-15, at e33f9dd).** The trainer is FastGS-style (multi-view scored
densification and pruning), not the original 3DGS schedule.

- **The two commits after the node's pin** (688944f, e33f9dd): a CI change, and a fix to the image decoder. A
  decode failure was printed and its slot dropped, which could leave training waiting for that frame forever; it
  now fails the training with "Image decode failed". The staging buffers move from each slot to each decoder
  thread. No change to training or options: a reason to move the node to e33f9dd, nothing else.
- **The schedule follows the steps** (`-n`, default 30,000):
  - Densification (clone and split, from a score over 10 random training photos) every `--refine-every` (500)
    steps, after `--densify-from` (500) and while below `--densify-until` (-1: half the steps, at most 15,000).
    The opacity is reset every 3,000 steps while densifying.
  - After densification, a final prune every 3,000 steps (faint gaussians and the worst scored).
  - The optimiser steps every step while densifying, then accumulates gradients and steps every 32 steps, and
    every 64 after two thirds of the steps (at most 20,000): the late steps are cheaper.
  - The position learning rate decays over the steps; SH degree grows by one every `--sh-degree-interval`
    (1,000) steps up to `--sh-degree` (3).
- **Draft (2,000 steps) never densifies**: densification runs only at a step above 500, below 1,000 and a
  multiple of 500, and none is. Its model is the starting point cloud, optimised and never grown. 3,000 steps
  densifies at 1,000 only; 4,000 at 1,000 and 1,500.
- **Max Gaussians is a soft cap**: a densification stops growing only once the count is already at the cap, so
  one refine can go past it (the extra clones it allows are those that would be cloned anyway).
- **GPU memory** follows the gaussians (each carries 59 floats at SH degree 3, plus Adam's two moments and the
  gradients) and the image size (the rasteriser's tiles and per-pixel buffers). Images are decoded on demand from
  a compressed cache in RAM (90% of it), so the photo count costs RAM and preparation time, not GPU memory.
- **Other options**: `--downscale-factor` (the node's `downscale`, which SplatMe does not use: its Image Size
  resizes in WebODM's export instead), `--num-downscales` and `--resolution-schedule` (train at lower
  resolution first), `--ssim-weight` (0.2), `--loss-thresh` (0.1), `--no-edge-guidance`, `--no-masks`, `--val`
  (holds one photo out and prints its PSNR at the end).
- **A resumed training** (`--resume`, SplatMe's Continue Training) loads the gaussians and the step count from
  the `.ply` header; the optimiser's state starts over, and the schedule continues from that step against the new
  `-n`.

**Measured (2026-11-15).** OpenSplat 62fd86f (the node's pin) run by hand in `sm-splat-node` on WebODM's own
export (`prepare_export`, 1,600 px unless said), RTX 5060 Laptop GPU (8 GB, about 1.2 GB used by the desktop
before a run; the memory below is the peak above that), one photo held out (`--val`). The time includes the
trainer's preparation of the photos. HomerunObliqueII9: 217 oblique photos. Photo A is `…_0133_V.JPG`, photo B
`…_0071_V.JPG`; PSNR compares only within a photo.

| Steps | Time | GPU memory | Gaussians at the end | PSNR, photo A | PSNR, photo B |
|---|---|---|---|---|---|
| 2,000 | 82 s | 2.2 GB | 405,004 (none grown) | 16.77 | 17.69 |
| 2,000, refining every 250 from 250 | 87 s | 2.5 GB | 408,347 | 17.69 | |
| 3,000 | 119 s | 2.3 GB | 406,657 | 17.68 | 19.21 |
| 4,000 | 139 s | 2.6 GB | 208,192 | 15.58 | |
| 6,000 | 200 s | 2.7 GB | 415,057 | 19.61 | 21.49 |
| 7,000 | 270 s | 3.5 GB | 224,455 | 20.63 | 21.76 |
| 9,000 | 304 s | 3.8 GB | 206,569 | 20.95 | |
| 10,000 | 339 s | 3.8 GB | 206,308 | 21.10 | 23.32 |
| 12,000 | 500 s | 4.3 GB | 240,854 | 22.06 | |
| 15,000 | 603 s | 4.7 GB | 236,416 | 22.44 | |
| 20,000 | 1,003 s | 5.6 GB | 265,498 | 23.06 | |
| 30,000 | 1,558 s | 6.5 GB | 326,504 | 23.77 | 27.57 |
| 30,000, Max Gaussians 1 million | 1,597 s | 6.2 GB | 330,888 | 23.81 | |
| 7,000, 1,000 px | 170 s | 1.8 GB | 207,567 | 20.51 (at 1,000 px) | |
| 7,000, 2,400 px | 564 s | 6.8 GB | 233,306 | 20.23 (at 2,400 px) | |
| 7,000, SH degree 1 | 264 s | 3.3 GB | 216,526 | 19.89 | |
| 7,000, SH degree 2 | 269 s | 3.4 GB | 226,430 | 20.26 | |

HomerunObliqueRGB, 1,005 photos (the trainer's own pick of a held-out photo, `…151152_0038_V.JPG`):

| Steps | Time | GPU memory | Gaussians at the end | PSNR |
|---|---|---|---|---|
| 7,000 | 275 s | 4.9 GB | 262,024 | 19.66 |
| 30,000 | 1,252 s | 6.6 GB | 543,634 (858,204 at its peak, step 14,500) | 21.56 |

- **More steps keep paying up to 30,000**: from 7,000, each doubling of the time gave about 1 dB on photo A;
  photo B gained 5.8 dB from 7,000 to 30,000. No plateau was reached.
- **The step count interacts with the schedule.** 2,000 steps grows nothing (see the study); 4,000 steps is
  worse than 3,000, because its final prune at 3,000 halves a weak model and the optimiser then steps only
  every 32 steps. 6,000 has no final prune, 7,000 one at 6,000, and 7,000 is still better: a prune late in a
  longer training does no harm.
- **Time and memory follow the steps and the image size, hardly the photo count**: 1,005 photos at 30,000
  steps took less time than 217 (21 against 26 minutes) and 0.1 GB more memory. The photos are decoded on
  demand from RAM.
- **Max Gaussians did not matter on these tasks**: no training came near 5 million (the trainer's default) or
  1 million. Memory is driven by the image size (2,400 px: 6.8 GB at 7,000 steps) and the steps.
- **Image Size**: 2,400 px gave nothing at 7,000 steps for twice the time and nearly all of the GPU; 1,000 px
  saved half the memory and a third of the time.
- **SH degree** below 3 lost 0.4 to 0.7 dB and saved almost nothing.
- **30,000 steps on 8 GB** peaked at 6.6 GB above the desktop's 1.2 GB: it fits, with about 0.3 GB to spare.
- Earlier runs on HomerunObliqueRGB ("Denser starting cloud") measured 6.5 GB at 7,000 steps where this one
  measured 4.9 GB; not looked into (a different export, 959 photos then, and a different way of sampling).
- Not measured: a nadir-only task (the dev stack has none; the one from the spike is on the user's own WebODM),
  a small task (under 100 photos), a GPU other than the 8 GB one, OpenSplat at e33f9dd (it changes no training
  code).

**Decided with the user (2026-11-15).**

- Quality: Draft 3,000 steps (was 2,000, which grows nothing), Standard 7,000 (the default), a new Fine 15,000,
  High 30,000. No node change.
- Advanced: the hints change (Image Size is what to lower when the GPU runs out of memory; Max Gaussians is a
  limit for very large scenes), and a custom step count the trainer handles badly gets a note. Max Gaussians
  stays.
- No GPU warning for now: each preset's hint gives the measured time and GPU memory instead. (Found while
  building: the node's `GET /info` already reports its GPU's name and memory, so a warning later needs no node
  change.)
- The node moves to OpenSplat e33f9dd (it holds all of 62fd86f, plus the decoder's fix).

**As built and checked.**

- `public/trainingView.js`: `PRESETS` (four, each hint with its time and GPU memory on a laptop GPU at Image
  Size 1,600) and `stepsNote(steps)`: up to 2,000 steps grows nothing; 3,001 to 5,999 trains worse than 3,000
  (the final prune at 3,000 with too few steps left). `OptionsFields.jsx` shows the note under Quality when it
  is Custom, and the new Image Size and Max Gaussians hints. `templates/options.html` (SplatMe → Settings and
  its Administration page) has the same presets, note and hints in plain script. A setting saved at 2,000 steps
  now shows as Custom, with the note.
- `node/Dockerfile`: OpenSplat at e33f9dd (still v1.2.2).
- Tests: `trainingView.test.js` (the presets, no preset has a note, both notes' bounds, values that are not
  steps): Jest 52, ESLint, Ruff, the node's tests and the 70 Django tests pass.
- Browser (headless, admin, every request but a GET blocked): New Task With Splats on SplatMe → Tasks (two
  scratch photos picked, nothing uploaded) and SplatMe → Settings show the four presets with their hints, the
  notes at 4,000, 2,000 and 1,500 steps and none at 12,000, 3,000 back to Draft, the new hints, no page error,
  no horizontal scroll at 390 px.
- The dev node rebuilt from e33f9dd (`dev/webodm.sh up --build splat-node`): `GET /info` names it, and a
  3,000-step job sent to its API with HomerunObliqueII9's export trained in 103 s, densified at step 1,000 and
  returned a 406,628-gaussian model; the job was deleted. Not trained through SplatMe, which would have
  replaced a dev task's splats: the pin changes only the node.

### Thermal tasks (built)

WebODM's export refuses images that are not JPEG, and a thermal task's are TIFFs.

**Found (2026-11-15, reading only, on the user's DJI Thermal Analyzer stack at :8002):**

- **No conversion is needed.** A task made by DJI Thermal Analyzer's Thermal Task button holds TIFFs of
  temperatures, not R-JPEGs: single-band float32, degrees Celsius, 640 × 512 on the M4T (`converter.convert`,
  dji-thermal-cli's `temp_c` TIFF). The R-JPEGs are not kept. Each TIFF's XMP has `Camera:BandName="LWIR"` (what
  ODM goes by) and DJI Thermal Analyzer's own namespace `urn:dji-thermal-cli:xmp:1.0` (`dtc`), after the pixels,
  which the TIFF's tag 700 points to. Drawing the temperatures needs only numpy and Pillow (WebODM's): neither
  that plugin nor DJI's SDK has to be installed.
- **One range for the whole task.** A photo stretched to its own range (as DJI's previews are) shows the same roof
  in a different shade in each view, and the model blurs.
- **The task's point cloud is grayscale** (ODM's thermal colouring), the starting colours of every palette.
- **WebODM 4.0.0 ships matplotlib's colour maps** (`app.vendor.rio_tiler.colormap.cmap`: gray, magma, inferno,
  plasma, viridis, cividis, jet and their `_r`), which its map layers offer; DJI's own palettes (Iron Red,
  Arctic...) exist only inside DJI's photos and cannot be bundled.
- **The export can be reused whole**: `prepare_export` reads the shots' names from `odm_report/shots.geojson` and
  each image from `task.get_image_path`. Given a stand-in for the task that answers both with the drawn JPEGs
  (and everything else as the task), it writes the cameras, the images and the sampled point cloud as for any
  task: nothing of WebODM is copied.

**Decided with the user (2026-11-15):**

- **Only DJI Thermal Analyzer's tasks**: every photo a TIFF with its `dtc` metadata. Other thermal TIFFs (in
  hundredths of a kelvin, or raw counts, and none at hand to test) stay unlisted, as today.
- **Thermal Colours chosen per training**: Grayscale (white is hot, the default), Black Hot, Iron (SplatMe's own,
  from colour stops: black, purple, red, yellow, white), Magma, Inferno, Plasma, Viridis, Cividis, Jet (WebODM's
  own maps). The hottest is the right-hand end, as WebODM's map layers draw them.
- **The test task**: a thermal task on the dev stack (:8008) from ThermalTest's 218 TIFFs (copied from :8002,
  reading only there), processed and trained, and kept for later checks.
- **Released with SplatMe's own** (not tied to webodm-dji-thermal any more: nothing of it is used).
  webodm-dji-thermal is still not touched from here. Reading a temperature back from a trained model (its 3D
  page) would be a change in that repo, raised with the user there.

**The design:**

- `thermal.py`: whether a task is DJI Thermal Analyzer's (`is_thermal`: its first TIFF's tag 700, read without the
  pixels), the palettes (`PALETTES`: key, name, 256 colours from WebODM's maps or Iron's stops), and `draw(task,
  palette, folder, progress)`: a first pass over every photo for the task's range (low and high percentiles of
  all pixels, so the cold sky and a few hot pixels do not flatten the rest), a second writing each photo as
  `<name>.jpg` in the palette, and a stand-in task for `prepare_export`. Returns the range in °C.
- `training.py`: `compatible` and `problem` accept a thermal task; `export_and_send` draws before exporting (its
  own stage, "Drawing the thermal photos"); the option `palette` (default `gray`) checked like the others,
  saved in automatic training's options and the user's and administrators' defaults; a continued training keeps
  its palette, as it keeps the other options. Ignore Sky is not applied to a thermal task (the sky model is for
  colour photos). The job's record keeps `thermal: {palette, low, high}`.
- `api.py`: `check` says `thermal`, `status` passes the job's `thermal`.
- The pages: **Thermal Colours** under Quality in the Train Splats and Change dialogs of a thermal task, in the
  New Task With Splats panel when the photos picked are TIFFs, and on SplatMe → Settings (and its Administration
  page) with the hint "For DJI Thermal Analyzer's tasks"; Ignore Sky hidden for a thermal task. The task's row
  says "Thermal Colours: Grayscale, 10.3 °C (black) to 43.5 °C (white)", in WebODM's unit system as DJI Thermal
  Analyzer shows temperatures.
- The README and the API table.

**Build order:** `thermal.py` with Django tests (TIFFs made in the test, with and without the `dtc` metadata;
the range; the drawn JPEGs; the stand-in export); then `training.py` and `api.py` with their tests; the pages
with Jest (`trainingView.js`: the palettes, the row's text); the test task on :8008 and a training of it,
measured (the presets' times on 640 × 512 frames), and a check in the browser.

**As built and checked (2026-11-15, branch `thermal-tasks`):**

- As designed, with: the range from the 1st and 99th percentiles of every 4th pixel across and down; the Drawing
  stage has no share of the progress bar (it takes seconds); `palette` is kept in the options only when it is
  not `gray`, as `ignore_sky` and `crop` only when not their default.
- The test task on :8008: project Thermal, task ThermalTest (218 TIFFs copied from :8002's ThermalTest, uploaded
  in parts through WebODM's API with that task's options), processed on the dev node, kept. Recognised, no
  problem, range 14.88 to 47.27 °C (the pixels themselves -17.5 to 55.4: the cold 1% is sky). A contact sheet of
  four photos in Grayscale and Iron: the roofs, the ground and the vegetation the same shade from photo to photo.
- Trained through SplatMe with Standard and Iron: drawing and export 7 s, training to completed in 72 s, GPU
  peak 1.85 GB (with about 0.9 GB the desktop holds). **WebODM's worker ran the old code** (its pool process had
  imported SplatMe before the change) and failed the first try with the export's "not a JPEG"; the worker was not
  restarted (the user's stack), and the job ran instead through the same `training.run` in `sm-webapp`. Anyone
  updating the plugin restarts WebODM, as the README says.
- Measured on the node with the task's export in Grayscale (as for the presets, photo 0102 held out):

  | Quality | Time | GPU memory | Gaussians | PSNR |
  |---|---|---|---|---|
  | Draft 3,000 | 35 s | 0.9 GB | 278k | 29.06 |
  | Standard 7,000 | 74 s | 1.0 GB | 56k | 29.77 |
  | Fine 15,000 | 136 s | 1.0 GB | 84k | 33.13 |
  | High 30,000 | 288 s | 1.1 GB | 113k | 33.84 |

  About a quarter of the RGB times. The final prune leaves few gaussians on these smooth frames (Standard: 29k
  of 176k in the Iron training). The PSNRs are not comparable with the RGB ones (one channel, smooth pictures).
  The README says so; the presets' hints, measured on RGB photos, are unchanged.
- Browser (admin, GETs only): the row reads "Splats trained (7,000 steps) in 1 min 9 s. Thermal Colours: Iron,
  from 14.9 °C to 47.3 °C."; Train Splats Again → Start Over shows Thermal Colours with the nine palettes and no
  Ignore Sky; Settings shows Thermal Colours (Grayscale); no horizontal scroll at 390 px; no page error (only the
  dev livereload, and WebODM's 3D page asking for the task's point cloud). The 3D view draws no splats in
  headless Chromium, for an RGB task alike: the model was not looked at in 3D.
- Checks: Django 77 (SplatMe's with WebODM's `test_plugins` and `test_splats`), Jest 56, ESLint, Ruff.

### Training defaults and the form's tables (built)

Asked by the user (2026-11-15), built on branch `defaults-full-size`:

- **Defaults: 30,000 steps at Image Size 1,600.** The user first chose 30,000 steps on the photos as they are
  (Image Size 0), OpenSplat's own defaults: the trainer grows the model until half the steps (at most 15,000),
  so 30,000 grows it for half its steps. A measured training at full size (HomerunObliqueII9, 217 photos at
  4,032 x 3,024, 30,000 steps) reached step 5,800 in 75 minutes, about 15 times slower than at 1,600 (26
  minutes for all 30,000), with 7.8 of the GPU's 8 GB in use and 420,000 gaussians, still growing; it was
  stopped there and the user chose Image Size 1,600. In `training.DEFAULTS`, the Train Splats dialog's
  starting values and `formFromOptions`. Options already saved (the administrators' defaults, a user's own, a
  task's setting) keep their values.
- **Steps' hint** says what the steps do: the model grows in the first half (up to step 15,000), then is
  refined; steps beyond 30,000 only refine it.
- **Under Steps, a table of the trainer's stages**: the share of the steps in Warm-up, Growing (with its
  rounds), Refining and Polishing, from OpenSplat's schedule at the node's pinned commit (`trainingStages` in
  `trainingView.js`, `StagesTable.jsx`, Settings' copy in `options.html`); each heading's hover tip says what
  the stage does; under More Steps for the more steps of a continued model.
- **Under Image Size, a table of the photos**: each camera's photo size, its size at the Image Size entered (as
  WebODM's `compute_target_size` computes it), and the change of the longer side and of the pixels
  (`imageSizeRows`, `ImageSizeTable.jsx`; `api.py`'s check gives `photo_sizes` from `cameras.json`; the New
  Task panel reads the first JPEG's). Settings has no task, so no table.
- Both tables are of fixed size, directly under their values.
- **Image Size's hint** says larger photos are scaled down whole, each keeping its full view: nothing is
  cropped, only fine detail is lost.
- From `new.md` (2026-11-15): **no "laptop GPU"** in the hints or the README, just "a GPU". The Quality hints
  keep the times and memory measured at 1,600 px; High says it is the default, and Standard is no longer "the
  place to start".
- **Not built (the user's decision)**: a memory column in the Image Size table. Memory is roughly a fixed part,
  a part per pixel and a part per gaussian (1.8, 3.5 and 6.8 GB at 1,000, 1,600 and 2,400 px, 7,000 steps),
  so a percentage would be an estimate, unmeasured beyond 4.3 megapixels, and would hide whether it fits.

### Install, upgrade and uninstall (built)

From `new.md` (2026-11-15): install, upgrade and uninstall are automated as far as is sensible and helpful, for
both the plugin and the splat node. The user (2026-11-15): automate the install before the docs, which then
describe it.

Found in WebODM 4.0.0:

- **Administration → Plugins has an Install Plugins browser** (`PluginBrowser.jsx`): it reads
  `https://plugins.webodm.org/index.json`, built from WebODM-Plugins' `directory.json` on each merge there,
  and installs or updates a listed plugin in one click (an Update button when the listed version differs from
  the installed one). An external plugin is listed by a pull request adding its release zip's URL and SHA-256
  to `directory.json`; each release changes both. The directory also builds a `-prebuilt` zip for WebODMs that
  cannot build page scripts.
- **Upload Plugin** (`admin.py`'s `plugin_upload`) installs a zip with a single root folder, and with
  `upgrade` replaces an installed one ("restart WebODM to apply the changes"). **Delete** removes the plugin's
  folder and its row (`delete_plugin`), calling nothing in the plugin: its data store rows stay.
- **A Docker install builds a plugin's page scripts itself**: the webapp image has `webpack` (`can_build`), so
  the zip need not ship `public/build`. (The native Windows app cannot, and is not supported.)

Decided with the user (2026-11-15):

- **The plugin**: listed in WebODM's plugin directory (one-click Install and Update), and the zip attached to
  each GitHub release for Upload Plugin. Each release's directory entry is a pull request to WebODM-Plugins,
  opened only with the user's approval of that change.
- **The splat node**: a one-command script with install, upgrade and uninstall. Install checks Docker,
  Compose and the GPU runtime, generates the token, writes the compose file and its `.env` (token readable by
  its owner only), pulls the published image and starts it, and prints the address and token. Upgrade pulls the
  new image and restarts, keeping the jobs. Uninstall stops and removes it, and asks before deleting its data.
  The plain `docker compose` commands stay documented.
- **Connecting**: when the node is installed on WebODM's machine, the script finds WebODM's webapp container,
  puts the node on WebODM's Docker network and saves the address and token in SplatMe's settings (its own data
  store, through WebODM's `manage.py`), then says to restart WebODM once if the plugin is new. On another
  machine it prints the address and token to enter on SplatMe's page in Administration.
- **The repository is made public now**, after a check of its files and history for anything private, so the
  published image and the script are tested end to end as an administrator would use them (and Actions
  minutes are free). The user makes it public.

Checked on a throwaway production WebODM 4.0.0 (2026-11-15; the pinned images without the dev files, port
8018, its own volumes, removed after):

- **`dev/build-zip.sh`'s zip installs with Upload Plugin** in 8 s, enabled, and WebODM builds its page scripts
  itself (`public/build` appears). SplatMe's pages, menu and API answer, without console errors.
- **Until WebODM restarts, SplatMe works only in part**: gunicorn's other processes have not loaded it, so its
  scripts and API answer 404 now and then (2 of 10 requests for `Dashboard.js`); after the restart all answer
  and the worker listens. The README said Train Splats works without a restart: corrected.
- **Upload Plugin refuses a plugin that is installed** ("Please remove it before uploading one with the same
  name"): only the Install Plugins browser sends `upgrade`. Upgrading by zip is Delete, Upload, restart, and
  keeps SplatMe's settings (its data store rows are keyed by name, not tied to the plugin's row): a saved node
  address survived an upgrade to a 0.1.1 zip.

Built (2026-11-15): `dev/build-zip.sh` (the zip and its SHA-256, reproducible from a commit, the manifest's
version checked); `.github/workflows/release.yml` (a `v*` tag or by hand: the zip on a GitHub release, the node's
image on ghcr.io tagged with the node's version and `latest`, not rebuilt when that version is published; only
`actions/checkout`, pinned by commit; not yet run on GitHub, and actionlint not run: the sandbox refused its
image); `node/splatnode.sh` (install, upgrade, status, connect, uninstall). Checked with the image built here
(`splatme-node:dev`) in a scratch folder and project, standalone and connected to a throwaway production WebODM
with SplatMe installed from the zip:

- install checks Docker, Compose and the GPU (`nvidia-smi -L` in the node's image), writes `compose.yml` and
  `.env` (mode 600, a 64-hex-digit token), starts the node and waits for `/health`; a second install is refused.
- **WebODM is found by each container's configured image and Compose service** (`webapp`): `docker ps` shows an
  image pinned by digest only by its ID. With several WebODMs (this machine has two, three with the throwaway
  one) install refuses and names them, writing nothing; `--webodm <container>` picks one.
- Connected: the node joins WebODM's network as `splat-node`, its port bound to 127.0.0.1, and SplatMe's settings
  get `http://splat-node:3100` and the token (passed to `docker exec` in the environment, not on a command line);
  SplatMe reached it (version 0.2.0). Standalone: every address, and the address and token printed.
- upgrade keeps the jobs and token; uninstall without a terminal says no to every question (the jobs' volume
  kept, and said so); with `--yes` it cleared SplatMe's setting, deleted the volume, and kept an image another
  container uses, saying so.

- **With the published image** (2026-11-16, after the run by hand): pullable without a login (the package
  inherits the public repository's access, the account's default); install downloaded it and started the node
  in 4 minutes, connected to a throwaway WebODM whose SplatMe then reached it (0.2.0, OpenSplat 1.2.2 at
  e33f9dd, the GPU and its memory); status, upgrade and uninstall `--yes` (the image deleted) worked. The image
  is 6.6 GB; the runner had 86 GB free after the build, so the clean-up step is a margin.
- The script fetched with `curl` from `main` and piped to `bash` runs (2026-11-16, its usage message).

Build order (as planned):

1. The privacy check; the user makes the repository public.
2. Something that builds `splatme.zip` (the `splatme/` folder as its single root, without `public/build`,
   `__pycache__` or tests' caches) and its SHA-256.
3. The release workflow, run by a pushed `v*` tag or by hand, never by an ordinary push: the zip and its SHA-256
   attached to the GitHub release, the node's image built and pushed to ghcr.io (versioned and `latest`). The
   package's visibility is set to public once, by the user.
4. The node's script (install, upgrade, uninstall, status), tested on the dev machine with a locally built image
   first, then with a published one (which needs a tag the user pushes).
5. The directory entry, at the release (phase 1, Docs and first release).

### Documentation on GitHub Pages (built)

Asked by the user (2026-11-16), before 0.2.0's tag: the documentation moves to GitHub Pages (the repository is
public); the README still introduces the plugin and links to the documentation. A **Getting Started** section
walks through a fresh install and an upgrade, linked from the README directly under its first section (the
description and the banner image).

This changes an earlier decision: "The docs are the README (no `docs/` folder)" (2026-11-16, in "1. Docs and
first release"). It is kept there as history.

What there is now: the README (293 lines) holds everything: Requirements, Install, Upgrade, Uninstall, Using it,
The splat node (and HTTPS to a node on another machine), The plugin's API, Development, Licence; four
screenshots in `screenshots/`. Links into it: Administration → SplatMe's Set Up a Splat Node
(`templates/node.html`: `#install`, `#https-to-a-node-on-another-machine`); the manifest's `homepage` is the
repository.

Design:

- **A `docs/` folder of Markdown pages**, built into a site at `https://winuxnomacs.github.io/webodm-splatme/`:
  - **Home**: what SplatMe does, the banner image, the requirements, where to go next.
  - **Getting Started**: a walk-through in order, each step with what to expect and how to check it worked.
    *Fresh install*: check the requirements (the GPU in a container: one `docker run --gpus all … nvidia-smi`),
    the plugin (Install Plugins, or Load Plugin (.zip)), restart WebODM with its options, the splat node
    (Administration → SplatMe's Set Up a Splat Node: the tab for WebODM's machine or another), the node shown
    ready, a first training on SplatMe → Tasks, the model in the task's 3D view. *Upgrade*: from 0.1.x to 0.2.0
    (delete and Load Plugin (.zip), or Update in Install Plugins; restart; `splatnode.sh upgrade`; what is kept;
    check the node's version on Administration → SplatMe), then any later version the same way.
  - **Install, Upgrade, Uninstall** (the reference, as the README has it now), **Using SplatMe** (the README's
    "Using it"), **The Splat Node** (with HTTPS to a node on another machine), **The Plugin's API**,
    **Development**, **Changelog** (from `CHANGELOG.md`).
  - The screenshots move to `docs/`, used by the pages; Getting Started may want one new one of Set Up a Splat
    Node (shown to the user before it is committed, as before).
- **The README**: the title, the description, the banner image, then right under them **Getting Started** and
  **Documentation** links, then the status line (releases, issues, the plan) and the licence. Its other
  sections move to the docs, nothing dropped.
- **Links**: Set Up a Splat Node's links go to the docs pages; the plugin's other pages have none. The
  manifest's `homepage` stays the repository (the directory and WebODM's plugin list point there, and the README
  links on to the docs).
- **Publishing**: a workflow builds the site and deploys it with GitHub's Pages actions. Pages is turned on in
  the repository's settings (Source: GitHub Actions) once, by the user or with their approval.
- **0.2.0**: the docs site goes up with the 0.2.0 release; the zip is rebuilt (the admin page's links); the
  CHANGELOG says where the docs are. Repo `CLAUDE.md`: "keep the README current" becomes the docs, and where
  they live.

Checks: the site built locally and read headless (every page, the navigation, the search if the tool has one,
phone width, dark mode if it has one), every internal link and anchor followed, the commands in Getting Started
compared with `splatnode.sh` and WebODM's labels, the admin page's links; after the release, the live site.

Decided with the user (2026-11-16):

- **The site is built with Zensical** (the user's choice, 2026-11-16, after the assessment below and a second
  look at its risks): pinned exactly in `requirements-dev.txt` and in the release job, upgraded only on purpose;
  `font = false` (no Google Fonts: system fonts, no outside service); link and anchor validation on, in strict
  mode, so a broken link fails the build; the theme's search, navigation, Copy buttons on code blocks, and light
  and dark following the system. The pages stay plain Markdown in `docs/`, so leaving Zensical later costs
  little.
- **The site is published with each release tag**, and by hand: a job in `release.yml` (no push trigger), so
  the docs describe the released version, whose commands fetch `releases/latest`.
- **Pages is switched on by Claude** (Settings → Pages → Source: GitHub Actions, with `gh api`) just before the
  0.2.0 tag, after the user confirms at that moment.

#### The docs site's tool: assessment (2026-11-16)

Checked on 2026-11-16 from GitHub's API (each repository, its releases, contributors and the last 3 months of
commits) and PyPI's JSON. Our need is small: about eight Markdown pages, navigation, heading anchors, tables,
code blocks with a Copy button, light and dark, built in a release job.

| Candidate | Last release | Releases, 12 months | Commits, 3 months | Status | What it pulls in |
|---|---|---|---|---|---|
| MkDocs (`mkdocs/mkdocs`) | 1.6.1, 2024-08-30 | 0 | 0 | unmaintained: 183 open issues and PRs | — |
| Material for MkDocs | 9.8.1, 2026-11-07 | 9 | 29, 3 authors | PyPI "7 - Inactive": maintenance mode, fixes until 2027-05-05 | MkDocs <2 and 10 more |
| Zensical (`zensical/zensical`) | 0.1.1, 2026-11-10 (0.1.0 on 11-05) | 67 (about weekly) | 100, 3 authors: squidfunk 56, pawamoy 43, one other 1 | PyPI "4 - Beta", 0.x; 4 open issues and PRs; MIT | 9 packages (click, jinja2, markdown, pathspec, pygments, pymdown-extensions, pyyaml, tomli, zensical-ui pinned exactly) |
| Jekyll (`jekyll/jekyll`) | 4.4.1, 2025-01-29 | 0 | 7 | slow: 267 open issues and PRs | Ruby, Bundler, gems |
| GitHub's own builder (`pages-gem`, `jekyll-build-pages`) | pages-gem v233, 2026-11-03; the action 1.0.13, 2024-08-06 | 1; 0 | 7; 1 | still runs Jekyll 3.10.0 and its old Sass converter | Ruby, inside GitHub's action |
| Just the Docs (theme) | 0.12.0, 2026-01-23 | 5 | 35, 3 authors | active, small team; 99 open issues and PRs | Jekyll |
| Python-Markdown (for our own) | 3.11.3, 2026-11-05 | 7 | 51, 17 authors | PyPI "5 - Production/Stable", since 2008; BSD-3 | nothing |
| markdown-it-py (for our own) | 4.3.0, 2026-11-10 | 3 | 42, 24 authors | PyPI "5 - Production/Stable"; MIT | mdurl |

Every option deploys with GitHub's Pages actions (`actions/configure-pages` 6.0.0, 2026-03;
`upload-pages-artifact` 5.0.0, 2026-04; `deploy-pages` 5.0.1, 2026-09), GitHub's own and the supported way.

Reading:

- **MkDocs and Material for MkDocs**: out. One is unmaintained, the other inactive with an end date.
- **Zensical**: active and well run, but young: 0.1.0 came out 11 days ago, releases come weekly in 0.x (so
  changes that break a site are to be expected), nearly all work is two people's, and it brings nine packages
  and a binary UI package pinned exactly. We would inherit its churn while it settles.
- **Jekyll**: slow, and GitHub's own builder is stuck on Jekyll 3.10; Just the Docs is active but small. It
  adds Ruby to a Python and JavaScript repository.
- **Our own**: a short Python script in `dev/` (about 200 to 300 lines with its template and CSS) on
  Python-Markdown, which is stable, depends on nothing, and has many maintainers. It reads `docs/*.md` and a
  page list, writes HTML pages with navigation, GitHub-style heading anchors, tables, code blocks with a Copy
  button, light and dark following the system, and checks every internal link and anchor while building. No
  search at first: eight pages and a side menu do without it (a small index later if wanted). We maintain the
  script and its look ourselves, and the docs stay plain Markdown that any later tool reads.

Recommendation: our own on Python-Markdown. Zensical is the one to look at again once it is past 0.x.
The user first chose our own on Python-Markdown, then Zensical (2026-11-16), on a second look: the parts that
render the content are mature (Python-Markdown and pymdown-extensions, as Material for MkDocs used, and
Material's theme by the same team); issues get answered within a day (median of the last 100 closed: 0 days);
leaving costs little, as the docs stay plain Markdown. The risks taken on, with what answers them: weekly 0.x
releases (one breaking change in the last 20: two musl builds dropped; Python 3.10 dropped), answered by an
exact pin and deliberate upgrades; Google Fonts by default, answered by `font = false`; its validation settings
"deprecated in their current form" (to move to a new parser), checked at each upgrade; two main maintainers and
a commercial side (Zensical Studio), answered by the low cost of leaving; a compiled wheel (Linux, macOS,
Windows), which we cannot patch.

Built (2026-11-16) on branch `docs-site`:

- `docs/`: `index.md` (Home: the introduction, the requirements, where to go next), `getting-started.md` (new:
  check what you need, with `docker run --rm --gpus all ubuntu nvidia-smi -L` before the 6.6 GB download; the
  plugin; the restart; the splat node in two tabs, quoting the script's own messages; a first Draft training;
  the upgrade from 0.1.x to 0.2.0 with its expected output; later versions), and `install.md`, `using.md`,
  `splat-node.md`, `api.md` moved from the README by a script (each section's boundary asserted, nested lists
  re-indented for Python-Markdown, links rewritten), `development.md`, `changelog.md` (includes `CHANGELOG.md`
  with pymdownx.snippets, the path checked). The screenshots moved to `docs/assets/screenshots/` (git mv).
- `zensical.toml`: strict, link and anchor validation, `font = false`, the theme's search, Copy buttons,
  instant navigation, light/dark/system toggle.
- `docs/requirements.txt`: Zensical 0.1.1 and what it pulls in (click, jinja2, markdown, markupsafe, pathspec,
  pygments, pymdown-extensions, pyyaml, tomli, zensical-ui) locked with hashes for Python 3.12, the runner's.
  Their health checked on 2026-11-16 (GitHub's API, 6 months of commits): pymdown-extensions 100 commits by 6
  (licence MIT on PyPI; GitHub reads it as NOASSERTION for its added notices), pathspec 100 by 19, tomli 14 by
  3, click 100 by 4, Pygments 91 by 30, PyYAML 2 by 2 (slow but stable and everywhere: accepted), Python-Markdown
  as in the assessment.
- `release.yml`: `docs` builds the site on every run (the runner's `python3 -m venv`, which its image provides
  with `python3-venv`; `pip install --require-hashes --no-deps`; `zensical build --clean`) and uploads it with
  `actions/upload-pages-artifact` (pinned by SHA, v5.0.0); `docs-deploy` (after `docs` and `plugin`, for a tag
  or with the new input "Publish the documentation") deploys with `actions/deploy-pages` (pinned by SHA,
  v5.0.1) to the `github-pages` environment. No `setup-python` or `configure-pages`: not needed. No new trigger.
- README: the description, the banner, then Getting Started and Documentation, Requirements (two lines),
  Status, Licence. Admin page: the HTTPS link to `splat-node/#https-to-a-node-on-another-machine`, the upgrade
  and uninstall line to `install/`. CLAUDE.md: where the docs are and how they are built and published.

Checked: strict build clean, and a deliberately broken link and anchor failed it (exit 1); the CI steps run in
a fresh Python 3.12 venv from the hashed lock; the built site served on a scratch port under
`/webodm-splatme/` and read headless: every page loads with its images, 46 internal links and their anchors
resolve, Copy buttons on the 10 code blocks (8 in Getting Started), Getting Started's tabs switch and Copy
copies the shown tab's command, search finds "Ignore Sky" in 5 pages (desktop and phone), dark scheme follows
the system, no page scrolls sideways at 320 px, no console errors, no request leaves the site (no fonts or
scripts from outside).

**For the tag** (with the user's confirmation then): Pages switched on with Source: GitHub Actions; the
`github-pages` environment allows deployments only from the default branch by default, so a deployment rule
for tags `v*` is added, or the tag's `docs-deploy` is refused. Until the release publishes it, the README's and
the admin page's links to the site do not answer.

### Guided splat node setup (built)

Asked by the user (2026-11-16, before 0.2.0's tag): on Administration → SplatMe, under Splat Node, concise
copy-paste steps to install a splat node. With no node set they stand where the node's health box is; with a
node set they are behind a collapsible link under that box.

What is there now: `templates/node.html` (shared by Administration → SplatMe and SplatMe → Settings) shows the
health box (`#splatme-state`: ready, or the error with "Node Address: not set"), then the Node Address and Token
form for superusers on the admin page. The steps are in the README's Install (step 3) only.

Design:

- **Administration → SplatMe only** (the `editable` page, for superusers). SplatMe → Settings is unchanged: its
  readers cannot install anything.
- **No node set** (`url` empty): a panel **Set Up a Splat Node** in place of the red box. **A node set**: the
  health box as now, then a link **How to Install a Splat Node** that opens the same panel below it.
- **The panel**, in the README's words, shortened:
  1. What the machine needs: an NVIDIA GPU (GTX 16 or RTX 20 to RTX 50 series), its driver, Docker with
     Compose v2, and the NVIDIA Container Toolkit (linked).
  2. **On WebODM's machine**: the `curl … | bash -s install` command in a box with a **Copy** button; the node
     joins WebODM's network and fills this form itself; reload the page. With several WebODMs:
     `--webodm <webapp container>`.
  3. **On another machine**: the same command with `--standalone` (port 3100, `--port`); it prints the address
     and token to enter below, then Test Connection and Save; only WebODM's machine should reach that port
     (plain HTTP, see phase 3).
  4. A node installed before SplatMe: `… | bash -s connect`.
- **Copy** uses `navigator.clipboard` where the page is a secure context, else a selected text area and
  `document.execCommand("copy")` (a WebODM on plain HTTP by its IP is not a secure context); the command stays
  selectable either way.
- Plain script in `node.html`, as the page is now; WebODM's theme classes (`panel`, `well`/`pre`), no colours;
  works at phone width (the command box scrolls sideways, not the page). Title Case for its name and buttons.
- README: a line under Install that the steps are also on Administration → SplatMe; the admin screenshot
  retaken only if the user wants it.
- 0.2.0 is not tagged yet: the panel goes into 0.2.0 (CHANGELOG, the zip rebuilt). The node is unchanged, so no
  new node VERSION.

Checks planned: headless on the dev stack, reading only (GET): with the node set (link closed, opens, Copy
fills the clipboard), and with no node set; phone width (320 px), no sideways scroll.

Decided with the user (2026-11-16):

- **With a node set but not answering**, the link stays closed (as with any node set): the node is usually
  down or its token wrong, not missing.
- **The README's admin screenshot is kept**; the README says the steps are also on Administration → SplatMe.
- **HTTPS goes into 0.2.0 as docs only** (option A of phase 3): a README section on a TLS proxy in front of a
  standalone node, built on this phase's branch.

Built (2026-11-16) as designed, on branch `node-setup`. Checked headless on the dev stack, reading only: with
the node set, the state then the closed link, which opens and closes the steps (`aria-expanded` follows); Copy
put the command in the clipboard, through the Clipboard API on localhost and through the fallback with
`isSecureContext` forced false (no text area left behind); with no node set (the page's GET answered with no
address by the browser, not by clearing the dev stack's setting, so no throwaway WebODM was needed), the steps
in the state's place, no link, the form below them; SplatMe → Settings has none of it; 320 px, no sideways
scroll. The first screenshots showed each command cut off before its end, the part that differs: the commands
now wrap. `splatnode.sh`'s `write_files` checked in a scratch folder: a hand-set `SPLATNODE_BIND` survives an
upgrade, a node on WebODM's network gets `127.0.0.1:`, a fresh standalone install every address. The HTTPS
proxy docs were not tried with a real domain and certificate. Ruff, ESLint, Jest 73, Django 88.

Changed with the user (2026-11-16): the three sections are tabs (On WebODM's Machine, the default; On Another
Machine; A Node Installed Before SplatMe), one shown at a time, with the upgrade and uninstall line under them
for all three. Bootstrap's `nav-tabs` look with the page's own switching (`showTab`), tab roles and arrow keys.
Checked headless: the default tab, a click, ArrowRight moving and wrapping with the focus, Copy in a tab
(the Clipboard API and the fallback); at 320 px the tabs stack, no sideways scroll. Django 88.

### 4. HTTPS to the splat node (proposed)

Asked by the user (2026-11-16): what it takes to connect to the splat node over HTTPS/TLS, and whether it
belongs in 0.2.0.

What matters: on WebODM's machine (the default install) the node is on WebODM's Docker network and bound to
127.0.0.1, so nothing crosses a wire and TLS adds nothing. A node on another machine (`--standalone`) is
reached over plain HTTP: the token, the task's photos (the training zip) and the trained model cross the
network in clear. The README says to let only WebODM's machine reach the port.

What already works: SplatMe takes an `https://` Node Address (`api.py` accepts it) and `node.py` uses
`requests`, which verifies the certificate against its bundled CAs. So a node behind a TLS proxy with a
publicly trusted certificate (Caddy, nginx, a tunnel) works today with no code change; it is just not
documented, and a self-signed certificate is refused.

Ways to add it, smallest first:

- **A. Docs only** (an hour): a README section with a Caddy example in front of the node, with a real domain
  name; bind the node to 127.0.0.1. Covers administrators with a domain.
- **B. Self-signed TLS in the node, pinned in SplatMe** (about two days with tests): `splatnode.sh install
  --standalone` makes a certificate (openssl, in the script or the image), `splatnode.py` serves HTTPS with
  `ssl.SSLContext` (stdlib; a new node VERSION and image), the script prints the certificate's SHA-256
  fingerprint beside the address and token; Administration → SplatMe gets a **Certificate Fingerprint** field,
  and `node.py` checks the server's certificate against it instead of a CA (a `requests` adapter). Works without
  a domain, no CA to trust in WebODM's containers (which SplatMe must not change). Upgrade: existing standalone
  nodes stay HTTP until reinstalled or upgraded with a flag.
- **C. A Caddy sidecar in the node's compose file** (`--tls <domain>`, automatic certificates): needs a domain
  and port 80/443 reachable from the internet for the certificate; more moving parts than B.

Decided with the user (2026-11-16): A (docs) goes into 0.2.0 with phase 1; B stays proposed here (Later 2), a
phase of its own after the directory entry if the user wants it. The recommendation it was decided on: not in 0.2.0. B touches the node's image, the script, the plugin's settings and the upgrade of
existing nodes: a new node release and its own testing on two machines, which would hold 0.2.0's fixes back.
0.2.0 can carry A (docs) at no risk; B is a phase of its own after the directory entry.

### 1. Docs and first release

README, docs, the zip, the splat node's image, the entry for WebODM-Plugins' `directory.json`. The docs describe
the install, upgrade and uninstall automated in "Install, upgrade and uninstall (built)", and what an uninstall leaves (the plugin's data store
rows, the trained models in tasks).

Decided with the user (2026-11-14):

- The splat node is published as a prebuilt image on GitHub's registry (ghcr.io), so an administrator runs it
  with one `docker run`: no clone, no compile. Built and pushed by a workflow that runs only for a pushed
  release tag (and by hand), never for an ordinary push. The user makes the repository public before the
  release, and pushes the tag. A new package starts private on ghcr.io: its visibility is set to public once.
- The administrator's steps the release must make true: run the node's image; upload `splatme.zip` in
  Administration > Plugins and enable it; restart WebODM once; enter the node's address and token on the
  SplatMe page.

Already built in "Install, upgrade and uninstall (built)": the zip, the release workflow, the published image
(0.2.0), the node's script, and the check that a production WebODM builds an uploaded plugin's page scripts.

Decided with the user (2026-11-16):

- **The first release is 0.1.0**, and the manifest stays `"experimental": true`.
- **The docs are the README** (no `docs/` folder): install (the node's script, then the plugin from Install
  Plugins or Upload Plugin, then one restart of WebODM), upgrade (Update in Install Plugins, or Delete and
  Upload; `splatnode.sh upgrade`), uninstall and what it leaves (SplatMe's settings in WebODM's database, the
  trained models in their tasks, the node's jobs and image).
- **The zip is named with its version** (`splatme-0.1.0.zip`), as the user's other plugins' are, so each
  directory entry points at its own file.
- **The node's script is attached to each GitHub release**, and the docs fetch it from
  `…/releases/latest/download/splatnode.sh`, so administrators get the released script, never `main`'s.
- **Screenshots in the README**, taken headless on the dev stack from tasks the user names, each shown to the
  user before it is committed (they may show places or imagery).

Build order: the zip's name and the script on the release (workflow, `dev/build-zip.sh`, the script's own
`SELF`); the README; the screenshots; `release/0.1.0` (changelog, merged); the user pushes the tag `v0.1.0`; the
release checked (the zip from Load Plugin (.zip) on a throwaway WebODM, the script from
`releases/latest`); the directory entry, a pull request to WebODM-Plugins opened only with the user's approval.

Built (2026-11-16): the zip named `splatme-<version>.zip` and the script attached to the release
(`dev/build-zip.sh`, `release.yml`, the script's `SELF` and usage); the README's Install, Upgrade and Uninstall
(WebODM's own labels checked: Install Plugins, Install, Update, Load Plugin (.zip), the row's bin; the database
rows' clean-up command matched SplatMe's 8 rows on the dev stack and nothing else, counted, not run); four
screenshots of ThermalTest in `screenshots/`, approved by the user (the 3D view renders headless once HEAD
requests are let through: the viewer asks for the model with HEAD first); `CHANGELOG.md`; all checks passed
(Ruff, ESLint, Jest 67, the node's tests, Django 72).

Released (2026-11-16): `v0.1.0`, pushed with the user's approval; the workflow made the release (the zip, its
`.sha256`, `splatnode.sh`) and skipped the node's image (0.2.0 published). Checked: the release's zip matches a
local build of the tagged commit once built in UTC (zip times are local: `dev/build-zip.sh` now builds in UTC);
`releases/latest/download/splatnode.sh` runs; the zip installs with Load Plugin (.zip) on a throwaway WebODM.
There the first Dashboard after the restart threw in `Dashboard.js` (`observe` on a missing `document.body`:
`main.js`, in the page's head, imported it at once), so that page had no SplatMe button or line; not
reproduced in 25 more loads. Fixed in **0.1.1** (`main.js` starts the Dashboard's parts once the page is
parsed), checked on the dev stack and by upgrading the throwaway WebODM by delete and load (10 Dashboards, the
pages, no errors). `v0.1.1` pushed with the user's approval and released (the zip's SHA-256
`c4eb9592d5a5d05026b9078a41c314fdd4f7be0463668f35ed7454cc86981c7b`, the same as a local build of the commit;
`releases/latest` is 0.1.1).

Left: the directory entry (0.1.1's URL and SHA-256 appended to WebODM-Plugins' `directory.json`, from the user's
fork, as TweakUI's was). Its change and description were drafted and shown; the user chose "Not now"
(2026-11-16), so nothing was sent. It is opened only when the user approves it.

**0.2.0 released (2026-11-17).** Pages switched on by the user (source GitHub Actions; the `github-pages`
environment allows `main` and tags `v*`). The site is served at https://winuxnomacs.com/webodm-splatme/: the
user's site `winuxnomacs.github.io` has that custom domain, so the `github.io` addresses redirect there. Enforce
HTTPS was off on that site's repository and is now on. `v0.2.0` pushed with the user's approval on e88386c; the
run published node 0.2.2 on ghcr.io (`latest` moved to it; its inputs label the hash of `node/`), the release
"SplatMe 0.2.0" (the zip's SHA-256 `d2e6443eb95fde59f5196643848afd3b63c843b28333ac761c365233208221a4`, the same
as a local build of the tag; `releases/latest/download/splatnode.sh` the tag's) and the docs. The directory
entry (0.2.0's URL and SHA-256 appended to `directory.json`) is commit f103215 on branch `add-splatme` of the
user's fork, pushed with the user's approval; the user opened it as WebODM-Plugins #9 (2026-11-17).

Considered and dropped (2026-11-17, the user's decision): changing WebODM so that SplatMe trains without its own
splat node. The three ways (the splat node started by `webodm.sh --gpu`; a GPU worker image training in WebODM's
worker; a splat stage in ODX's processing) each lose something the separate node gives: a GPU on another machine,
trainings that survive WebODM's restarts, and SplatMe's own options and continuing.

### 5. Pull requests to WebODM (a SplatMe section in Task Options, the New Task panel's row)

Decided (2026-11-14): the plugin ships first, as it is built on WebODM 4.0.0's own hooks, the new task's
setting through the page's requests included. Once it is close to feature complete, the user and Claude review
which features would be better with a small, targeted pull request to WebODM; a plugin already in use shows
the maintainer what each one is for. Nothing is sent or opened before the user approves that specific change.
The candidates so far, each small and separate:

- **A fix**: `ApiFactory.js` keeps listening until every plugin registered for a hook has answered (today the
  first answer wins, so two plugins cannot both add an item to the New Task panel, a task's buttons or the
  options dialog). With it SplatMe's row in the New Task panel ("Train Splats When Completed", Quality,
  Advanced) can be built.
- **A section of a plugin's own options in the Edit Task Options dialog**, saved with the task's options
  (`Task.options`) and in presets. Frontend only: `presetDialogOptionsReady` may answer with a section and its
  options, and `EditTaskForm.getAvailableOptionsOnly` lets those names through. The server needs no change:
  `Task.options` is checked for its form only, and the processing node ignores option names it does not know
  (NodeODX's `odmInfo.js` `filterOptions`). SplatMe then reads its options from the task when it completes,
  and the setting kept in the plugin's data store becomes the fallback for WebODM versions without the section.
- Or, smaller: the New Task panel tells plugins of the task it created (then the page need not listen to
  WebODM's requests).

### 6. Steps for an Image Size (proposed)

Asked by the user (2026-11-15): recommend the steps for the Image Size entered, so they see what resolution and
steps trade before starting. Neither OpenSplat's code nor its README recommends either value or links them, so
the numbers must be measured: a grid of Image Size (1,000, 1,600, 2,400, 3,200, full) against steps (7,000,
15,000, 30,000) on two kinds of task, each scored on one held-out photo rendered at full resolution, with time
and peak GPU memory (about 25 to 30 trainings, a night of the GPU). Then the node gives its GPU memory in
`/info`, and the fields show the recommended steps, the time and memory, and warn when a choice will not fit.
Also worth trying: a later end to the growing for large photos (`--densify-until`), as the growing stops at step
15,000 however many steps. No percentage of quality is shown: it depends on the scene and the steps. Not yet
decided by the user.

### 7. OpenSplat's other training options (dropped)

Dropped by the user on 2026-11-19, before any testing: SplatMe keeps OpenSplat's defaults. Checked first
(2026-11-18, OpenSplat at e33f9dd): OpenSplat offers no advice on these options beyond `--help`'s one-line
descriptions and the README's memory figure (about 2 GB of GPU memory per million gaussians); the maintainers'
issue replies are about memory and bugs; WebODM's docs advise only on the photos (oblique or orbit shots).
The one gap noted for later: a continued training past step 15,000 may no longer densify (`--densify-until`
defaults to half the steps, at most 15,000), not checked against how `--resume` counts steps.


Asked by the user (2026-11-17): review OpenSplat for further quality options SplatMe could offer. Recorded to be
evaluated again before the next release after 0.2.0, likely with quality testing first.

Builds on: "OpenSplat presets (built)" (the study of every option, and the measurements of steps, Image Size,
SH degree and Max Gaussians on the dev GPU) and "Continue training (built)".

**Review (2026-11-17, OpenSplat at e33f9dd, the node's pin and still upstream's latest commit).** No new field
in Advanced is recommended: what is left either belongs inside a preset or an Image Size, or means nothing to
someone choosing a training.

- **Worth measuring**:
  - `--densify-until` (default half the steps, at most 15,000): the step after which the trainer only refines
    the gaussians it has. High (30,000) stops growing at 15,000, and a continued training past that step grows
    nothing. A later end could add detail to large scenes and continued trainings, for more GPU memory.
  - `--num-downscales` (default 0, off) with `--resolution-schedule` (3,000): train on smaller copies of the
    photos first, doubling their size every few thousand steps. 2,400 px gave nothing at 7,000 steps for twice
    the time; starting small is the usual remedy, and saves time early on. The scoring that chooses where to
    add detail uses the same smaller photos.
  - Either would be set by a preset or by the Image Size, not shown as a field.
- **Smaller extras**: `--refine-every` and `--densify-from` (500 each) earlier for Draft, which densifies once
  (at step 1,000): 250 from 250 gave 0.9 dB at 2,000 steps. `--val` as a quality score in the training's log
  (one photo held out and scored by PSNR at the end, at the cost of not training on it).
- **Not worth exposing**: `--ssim-weight` (0.2, the usual mix of pixel and structural loss), `--loss-thresh`
  (0.1) and `--no-edge-guidance` (internal to the multi-view scoring), `--sh-degree-interval` (1,000),
  `--no-masks` (Ignore Sky needs the masks), `--downscale-factor` (Image Size resizes in WebODM's export).

**Quality testing first.** On the dev GPU (8 GB), each scored on held-out photos at full resolution, with time
and peak GPU memory: `--densify-until` later on High and on a continued training; coarse-to-fine at 2,400 px and
full size; optionally Draft refining every 250. About 12 to 16 trainings (30,000 steps takes about 26 minutes),
an evening; one night with phase 4's grid. Also a nadir-only task and a small one, which the presets' study
lacked.

**What adopting one needs**: new node options (node 0.2.3: a new `VERSION`, as the image is built once per
version), sent only to a node that has them (as `REF_VERSION` gates `ref`: an older node refuses an unknown
option), the presets' hints measured again, and Continue keeping the options a model was trained with.

Open decisions (with the user, after the testing): which options a preset or Image Size sets, and whether `--val`'s
score is shown.

### 8. Splat editing

Asked 2026-11-18: tools in a task's 3D view to crop a model to a chosen area and remove unwanted splats. Builds on
the trained `.ply` SplatMe keeps (`training.TRAINED_MODEL`, next to `model.rad`) and on the finishing step that
already crops it to the boundary and converts it (`crop.crop_ply`, `training.convert`).

**Decided with the user (2026-11-18)**: first, our own tools in WebODM's 3D view; then, the same day, an editor
page of SplatMe's own instead (Edit on a row of SplatMe → Tasks), so the whole model can be loaded and edited
exactly, without reaching into WebODM's 3D view; its renderer is upstream Spark with a current three.js, vendored
(approved after the vetting below). The first tools
are Box crop, Polygon crop seen from above, a Lasso, and automatic Floater removal; a Lasso stroke removes
everything behind it on screen (the user turns the view to isolate what to cut); edits are applied again after a
retraining (Continue From Step or a new training), and Clear Edits drops them.

**What the design follows from (checked 2026-11-18)**:

- WebODM 4.0.0's 3D view (`ModelView.jsx`, `toggleSplats`) shows `assets/splats/model.rad` with a vendored, trimmed
  build of World Labs' Spark 2.x (`vendor/threedgs.umd.min.js`, global `THREEdgs`, loaded `paged: true`). In the
  bundle: no `SplatEdit`, `raycast` or `writeSpz`; still there are `dyno` with `objectModifier`/`worldModifier`,
  `forEachSplat` and `PagedSplats`, and WebODM's own `cropVertices` (the boundary, hidden on screen only), a patch
  in no public Spark repository. Its base is Spark's `main` of about 2026-08-24 (`uav4geo/spark`, a fork 0 commits
  ahead). Upstream: https://github.com/sparkjsdev/spark, MIT, v2.4.0 of 2026-10-20, a release every 2 to 5 weeks
  since 2.0.0 (2026-04-14), one npm maintainer, mixed issue response; its paged raycast is imprecise (#468).
- So in WebODM's 3D view a plugin could only hide splats (a `dyno` modifier, as upstream's
  `examples/splat-painter`): a paged `.rad` cannot be edited or exported, and its level-of-detail splats are not
  the `.ply`'s. That, and its only hook being a button (`PluginsAPI.ModelView.addActionButton`, which gives
  Potree's `viewer`), is why the editor is a page of SplatMe's own. Either way edits are kept as shapes and applied
  on the server to the `.ply`, which `splat-tools` converts again as now. Only SplatMe's trainings can be
  edited: WebODM's own Splats import deletes the `.ply` it converts.
- WebODM 4.0.0 pins `numpy==2.5.4` and `scipy==1.18.1` (no plyfile, open3d or scikit-learn): enough for the filters
  and a statistical outlier removal with `scipy.spatial.cKDTree`.
- Not chosen as the editor: SuperSplat (https://github.com/playcanvas/supersplat, MIT, v3.9.0 of 2026-11-17, very active, the
  richest tools, but an app: WebGPU only since 3.0.0, and no way to send its result back), splat-transform (MIT,
  v3.11.2 of 2026-11-12, good filters but 53 MB with `webgpu` and `playcanvas`, Node 22), GaussianSplats3D (no
  longer developed, its README says), gsplat.js (little activity), Splat-Tools (no crop or filter options).
  3dgsconverter (MIT, needs Taichi) is the model for the floaters' order of filters (box, opacity, density,
  statistical outliers), written again in numpy.

**The renderer (vetted 2026-11-18, npm registry, GitHub API and the package)**: `@sparkjsdev/spark` 2.4.0 (MIT,
2026-10-20; 2.3.1 2026-10-01, 2.3.0 2026-09-30, 2.2.0 2026-09-11; last commit 2026-10-20, about four active
contributors, one npm maintainer; 120 open issues, mixed response; no advisories in GitHub's database). No
runtime dependencies, peer `three` >= 0.180. `dist/spark.module.min.js` (2,852,378 bytes) is self-contained (its
WebAssembly inlined, its worker made from a blob) and imports only `three`; it has `SplatEdit`, `raycast`,
`writeSpz` and a PLY reader. three.js 0.187.0 (MIT, 2026-10-30): WebODM's own (Potree's) is revision 124, too old
for Spark. WebODM sets no Content-Security-Policy, so the blob worker runs. Risks: one npm maintainer; paged
raycasts are imprecise (#468; the editor loads the model whole). Shipped as files in `splatme/public/vendor/` with
their licences, versions and SHA-256 (no `npm install` on the user's server, no WebAssembly through webpack);
loaded by an import map on the editor page; checked again when upgraded.

**Design**:

- The editor page (`templates/editor.html`, an app mount point like the Tasks page): the trained `.ply` served by
  SplatMe's API (permission as for viewing the task), loaded whole by Spark (not paged), orbit, pan and zoom with
  touch; the 3D code a plain ES module (`public/editor/*.mjs`, importing `three` and Spark through the import
  map), the panel React. Box, Polygon and Lasso shown live with `SplatEdit` shapes (opacity 0); Floaters shown
  after Apply. The 3D view, the download and the share links show the edited model after Apply, as now.
- One list of edits per task in the plugin's global store, in the `.ply`'s coordinates: Box (centre, size,
  rotation; keep or remove inside), Polygon (a ring seen from above, all heights; keep or remove inside, with
  `crop.inside`), Lasso (a screen polygon and the camera's view-projection matrix: removes every splat whose centre
  falls inside it, in front of the camera), Floaters (one entry with a strength). Shapes, not splat numbers, so a
  retraining can apply them again.
- `splatme/edits.py`: which splats a chunk keeps; `crop.crop_ply` takes a function of the chunk, so the boundary and
  the edits share one writer. The finishing step applies the boundary, then the edits. Apply Edits is a short job
  (same record and log) that only crops and converts from the kept `.ply`; refused while a training runs.
- API: the `.ply` (read), a task's edits (read, replace) and Apply, for those who may change the project (as
  training); Edit on SplatMe → Tasks for a task SplatMe trained.

**Steps**:

- 2a. The renderer test, on a throwaway branch: the vendored files on a bare SplatMe page, the check task's trained
  `.ply` loaded whole; measured: its size and splat count, load time, the browser's memory, frame rate; then a
  `SplatEdit` box hiding what is outside, and a raycast pick. Too heavy for the check task: bring the options to the
  user (a lighter edit copy made on the server, or the paged `.rad`).
  **Done 2026-11-18** (branch `spike-editor-renderer`, kept, not merged: `templates/editor_spike.html`, a mount
  point, the vendored files). The check task's `.ply` (216,865 splats, 53,784,100 bytes: 248 bytes a splat, as
  OpenSplat writes 62 floats) loaded whole by `SplatMesh({url})` from WebODM's asset URL
  (`/api/projects/<p>/tasks/<t>/assets/splats/splatme-model.ply`, which serves any file under the task's `assets`
  to those who may view the task) in 0.42 to 0.61 s from the dev stack, the JS heap up 9 to 11 MB (GPU memory not
  measured), 60 fps at 1280 x 800 (the display's limit) on the dev GPU; `forEachSplat` over all of it in 28 to
  37 ms; a raycast pick in 14 to 17 ms, hitting the roof; a `SplatEdit` BOX with `invert` and opacity 0 hid
  everything outside it at once. Learned: Spark also imports `three/addons/postprocessing/Pass.js` (vendored with
  `three.module.js`, `three.core.js` and `OrbitControls.js`; three.js 0.187.0 ships no minified build, about
  2.2 MB unminified); a BOX SDF's size comes from its object's `scale` (the exact convention, half or whole size, to
  pin in 2b); the centres' bounding box is useless for framing (floaters reach 194 m out on a 27 m scene): frame on
  the middle 90% of the centres. Not yet measured: a larger model (a High training), a phone, Firefox and Safari.
  Headless Chromium draws nothing at a usable speed with its software renderer; live checks need the GPU.
- 2b. The edits' pipeline, Apply Edits, the API, edits applied again after a training, the page with Box and
  Polygon, a docs page "Editing Splats".
  **Done 2026-11-18** (branch `splat-editing-2b`): `edits.py`, `training.py`'s `shown_model` and Apply Edits (its
  own record, `apply::<task>`, not the training's, so a failed Apply does not show as a failed training; no log of
  its own), the API (`task/<id>/edits`, `task/<id>/apply`), the page (`templates/editor.html`, `Editor.jsx`,
  `editor/viewer.js`, `editShapes.js`), Edit on SplatMe → Tasks, `docs/editing.md`. Tests: Django (each edit kind,
  the boundary first, re-applied by a training, edits removing everything, splat-tools failing, Apply and a
  training refusing each other, a lost Apply, unreadable stored edits, permissions, deletion), Jest (the shapes'
  rule, matching the server's tests). Live (a duplicate of the check task, deleted after): loads in 1.0 to 1.6 s,
  box and polygon hide live, Apply removed 203,204 of 216,865 splats in 0.25 s, Continue From Step still offered.
  Learned: the view hides what Crop to Boundary removes (10,030 against the server's 10,028: Spark keeps centres
  less precisely); a WebODM duplicate hard-links the task's files (Apply touches the `.ply`'s time, harmless); the
  worker must be restarted to run a new job function (`apply_job` failed until it was). The large-model limit is
  400 MB, not measured on a large model yet.
- 2c. Lasso. Decided with the user 2026-11-18: drawn freehand (a drag, one finger on a phone; letting go closes
  it; the view does not turn while drawing), the Lasso only (a brush later, if the Lasso feels coarse). Stored as
  `{"type": "lasso", "keep": false, "view": [16 numbers: the camera's view-projection matrix, column-major],
  "ring": [[x, y], ...] in normalised device coordinates, "camera": {"position", "target"}}`; it removes every
  splat in front of the camera whose projection falls inside the ring (Keep Inside also offered, as for the
  others). Kept in the task's projection: the matrix times a translation by the offset. In the list "Lasso, N
  corners" with Go to Its View (the camera where it was drawn); drawn in 3D at the depth of that view's target.
  **Done 2026-11-18** (branch `splat-editing-2c`): `edits.py`'s lasso, `editShapes.js`'s `insideLasso` and
  `strokeRing`, the viewer's lasso mode (a flat canvas over the view for the stroke; the outline in 3D at the depth
  of the model's middle) and Go to Its View; tests in Django (the projection rule, behind the camera, perspective,
  the offset round trip, bad input) and Jest. Live (a duplicate of the check task, deleted after): a 125-corner
  lasso removed 64,429 splats through to the ground, Apply in 3.2 s. Learned, and changed: a worker running
  older code could not read the lasso and set the edits aside, which the page would then have overwritten; edits
  that do not read now stay where they are, Apply fails and a training goes on without them, both saying why, and
  the page warns (`unreadable`).
- 2d. Floaters. Decided with the user 2026-11-18: a floater is a splat far from its neighbours or oversized (no
  opacity filter: OpenSplat already prunes transparent splats, the check task's least opaque is 0.09); the
  strength is Light, Medium or Strong, chosen in the list; the page hides them before Apply. Measured on the check
  task (216,865 splats): a `cKDTree` search of 16 neighbours over all of them takes 0.12 s; far (mean distance over
  the model's mean plus 3, 2 or 1 standard deviations) 382, 638 or 1,634, oversized (largest axis over 20, 10 or 5%
  of the largest side of the middle 90% of the centres) 107, 246 or 563.
  **Done 2026-11-18** (branch `splat-editing-2d`): `{"type": "floaters", "strength"}`, at most one;
  `edits.floaters` judges the whole trained model (so the shapes do not change which splats are floaters), and
  `shown_model` removes them with the shapes; the API's `task/<id>/floaters` gives their numbers in the `.ply`,
  which the page hides (`keepMask`'s `floaters`); `crop_ply`'s rule is given each chunk's first row. A floaters
  search that fails (an unreadable `.ply`, out of memory) is handled as unreadable edits: Apply fails, a training
  goes on without the edits, both saying why. Tests: Django (found far and oversized on a planted model, the
  preview's numbers, Apply and a retraining, refused strengths, the search failing) and Jest. Live (a duplicate
  of the check task, deleted after): Medium 669 and Strong 1,755 floaters on the whole model, of which 79 and 371
  inside the boundary; the list said 371 and Apply removed 371 (in 6.4 s); the server's splat numbers are Spark's
  (300 compared: the same centres within 0.062 m, Spark's precision far out, against 0.31 m to the next splat in
  the file); Continue From Step still offered. Learned, and changed: the list first counted all the floaters
  (1,755) while Apply removed 371, the rest being outside the boundary; it now counts those the boundary leaves.

**What can fail, and the tests that make it happen**: edits in the store that do not read (left as they are and skipped, not fatal),
`splat-tools` failing or running out of time during Apply (the shown model stays), Apply while a training runs
(refused), an edit that removes everything (refused, nothing written), the `.ply` missing (Edit Splats not shown).

**2b in detail (decided with the user 2026-11-18)**:

- The page, Edit Splats (`templates/editor.html`, mount point `edit/<task id>/`): WebODM's own page (top bar and
  menu, as SplatMe → Tasks), the 3D view with the tools panel to its right, below it on a phone. Panel: Box,
  Polygon, the list of edits (each with Keep Inside or Remove Inside, and Delete), Undo, Clear Edits, Apply. Edits
  are saved as they are made; Apply starts the job and shows its progress, as a training's.
- Box: drag handles in the 3D view (three.js's `TransformControls`, from the vetted 0.187.0: move, scale, turn
  about the vertical) and number fields for its centre, size and turn. Polygon: drawn in a view from above, a
  click a corner, closed on the first corner or a double click.
- A large model: loaded whole, after a warning with its size and splat count, above a limit measured in 2b (a High
  training on the check task, and a phone if one is at hand).
- Edits are stored in the task's projection (as the boundary is), so they line up again after the task is
  processed again; converted to the `.ply`'s frame with `get_rtc_offset` when applied and when the page loads.
- Edit is offered only when the shown model was made from the kept `.ply` (the check `trained_steps` makes:
  a model uploaded in WebODM's Splats dialog is newer). Apply Edits writes only `model.rad` and then touches the
  `.ply`'s time, so Continue From Step still works; it applies the boundary first when the model was trained with
  Crop to Boundary (`splatme-model.json`).
- The job: a new state `applying` in the task's record (an active state, so Train Splats, Cancel and Show Log
  behave as for a training), run by `run_function_async`; a training refuses to start while it runs, and Apply is
  refused while a training runs.

### 9. More splat editing

Asked 2026-11-18, from a list of ideas the user was given: the Brush, Colour Adjust and Download Edited Model, on
Edit Splats. Builds on splat editing (8, built): edits stored with the task and applied on the server to the
trainer's `.ply` (`edits.py`, `crop.crop_ply`, `training.shown_model`, Apply Edits), previewed in the browser
(`public/editor/viewer.js`, `editShapes.js`), and Spark's splat numbers matching the `.ply`'s rows (checked in 2d).
Each step on its own branch, merged when tested, the Edit Splats docs page updated with it.

**2a. Brush (built).** Decided with the user (2026-11-18): a stroke removes everything under it on screen,
through to the back, as the Lasso (stored as geometry, so a retraining applies it again); the strokes painted in one
session (until Done) are one edit, "Brush, N strokes", Undo taking back the last stroke; it only removes (no Restore:
that would make the edits' order matter); its Size is a slider in screen pixels, 5 to 100, with the [ and ] keys.

- Stored as `{"type": "brush", strokes: [{size, points}], view, aspect, camera}`: points on the screen (-1 to 1),
  size in half the screen's height, distances with x times the aspect, so the brush is round on screen. Rule in
  `edits.brushed` and `editShapes.js` (`insideBrush`, and a quick pass over the whole view for the preview): the
  points sorted across the screen once, each piece of a stroke looking only at those beside it. Limits: 500
  strokes and 20,000 points an edit, size at most 4.
- Code: `edits.py` (`clean_brush`, `brushed`, the view shared with the lasso), `public/editShapes.js`
  (`insideBrush`, `brushStroke`, `addStroke`), `public/editor/viewer.js` (`startBrush`, `setBrushSize`,
  `endBrush`, the stroke and circle on the overlay, the strokes' lines when picked), `public/Editor.jsx` (Brush
  button, Size slider, Done). Tests: 3 Django (what it removes, the aspect, a one-point stroke, behind the camera;
  the projection and offset; 11 refusals), 8 Jest (the same cases, the quick pass against the one-splat rule on
  3,000 random splats in perspective, the stroke's points and size, the session's strokes in one edit).
- Live check (2026-11-18, on a copy of the check task, deleted after; `sm-worker` restarted with the user's
  approval): two strokes kept in one edit after a third was undone; the browser's rule on the `.ply`'s own
  centres removed 30,284 splats in 86 ms, and Apply removed 30,284 (6.4 s); Continue From Step still offered;
  the edit back after a reload; the panel fits a phone.

**2b. Colour Adjust (built).** Decided with the user (2026-11-18): four sliders, Brightness, Contrast, Saturation
and Warmth; the whole model only (not inside a shape), one entry in the list, as Remove Floaters.

- Measured first (2026-11-18, the check task's 216,865 splats in the headless browser): Spark's packed colours
  rewritten for every splat in 8 to 12 ms, so the view recolours on each slider move, as it hides splats.
- Stored as `{"type": "colour", brightness, contrast, saturation, warmth}`, each -1 to 1 (two decimals), 0 for no
  change. The change is one matrix and offset on a colour (`edits.colour_matrix`, `editShapes.colourMatrix`):
  warmth red times 1 + 0.2w and blue times 1 - 0.2w, brightness a gain of 1 + 0.5b, saturation 1 + s away from
  the colour's grey (Rec. 709 weights), contrast 2^c away from 0.5. Being linear, it is exact on the view-dependent
  light too: Apply changes `f_dc_*` by the whole change and each `f_rest_*` triple (red's, green's, blue's) by the
  matrix. The view changes only the base colours (Spark has no setter for its packed spherical harmonics), which
  the docs say.
- Code: `edits.py` (`clean`'s colour, `colour`, `colour_matrix`, `colour_change`), `crop.crop_ply`'s `change` (the
  kept rows of each chunk, a copy, changed before they are written; written even when every row is kept),
  `training.shown_model`; `public/editShapes.js` (`colourMatrix`, `colourEdit`, `colourText`, `newColour`),
  `public/editor/viewer.js` (`recolour`, `setColour`: a slider recolours without hiding again), `public/Editor.jsx`
  (Colour Adjust button, sliders under the list while it is picked, one Undo step per slider's drag). Tests: 3
  Django (each slider on f_dc and f_rest, with a brush, no change, a model without colours; refusals), 4 Jest (the
  same numbers as the Django test, the list's words).
- Live check (2026-11-18, a copy of the check task, deleted after; `sm-worker` restarted with the user's approval):
  the view's mean colour went from (52, 48, 42) to (62, 58, 50) at Brightness +40 and to (60, 59, 61) at
  Saturation -100; Undo took back the saturation drag only; Apply took 6.4 s, Continue From Step still offered;
  the server's rule on the trained `.ply` gave the same opacity-weighted mean colour as the browser's
  ((0.523, 0.502, 0.465) from (0.451, 0.413, 0.352)); the edit back after a reload; the panel fits a phone.

**2c. Download Edited Model (built).** WebODM's own download already serves `model.rad`, which is the edited
model, but only in that format (`splat-tools` writes `.rad` only: its `--help`, 2026-11-18). Decided with the user
(2026-11-18): the `.ply` only (no `.spz` writer); the edited model only (not the unedited trained one); a
**Download .ply** button beside Apply on Edit Splats and on the task's row on SplatMe → Tasks.

- Measured first (2026-11-18, the check task's 216,865 splats in `sm-webapp`): `crop.crop_ply` wrote the cut and
  recoloured `.ply` (54 MB) in 0.34 s, so the file is made on each request, nothing kept.
- Made from the task's saved edits (nothing records which edits were last applied), so it is what Apply would
  make, the same model Edit Splats shows; on Edit Splats the button waits for the edits to be saved. Anyone who
  may see the task may download it, as WebODM's own download.
- `GET task/<id>/download` (`api.Download`, `training.edited_model`): `shown_model` into a folder of its own
  under the plugin's persistent `downloads/`, the file opened and the folder removed before it is sent (Linux
  keeps the open file), the trained `.ply` itself when nothing changes; folders older than an hour (a server
  stopped while making one) are removed by the next download. A model that cannot be made answers 400 with the
  reason as plain text (the browser follows a link). Named `<task name slug>-splats.ply`.
- Tests: 3 Django (the saved edits cut and recoloured without the task's model or the trained one changing, the
  leftover folders; refusals: edits removing every splat, unreadable edits, floaters failing, a full disk, a task
  SplatMe did not train, each leaving no folder; who may download), 1 Jest (the link).
- Live check (2026-11-18, a copy of the check task, deleted after; no worker restart, the view runs in
  `sm-webapp`): unedited, 206,837 splats (the boundary cut, as trained with Crop to Boundary); with Remove
  Floaters (Light) and Brightness +40 saved, not applied, 206,791 splats in 1.1 s, colour means and the
  view-dependent light 1.2 times the unedited file's; the same file from the Tasks row; the button disabled while
  a slider's change saved; no folder left; no horizontal scroll on a phone.

### 10. UX review (asked 2026-11-19)

Asked by the user: review SplatMe's UI with a UX designer's eye (more intuitive, easier to use) and propose
editing tools for a polished product. Looked at on 2026-11-19 in the dev stack (headless, writes blocked):
SplatMe → Tasks, its Train Splats and Change dialogs and New Task With Splats, SplatMe → Settings, the
administrators' page, Edit Splats with each tool, the Dashboard, and both pages at phone width.

**Findings, most important first:**

1. Edit Splats does not say whether the task's model matches the edits. "Edits applied. 34,308 splats removed."
   stays after the edits change, even with "No edits yet" above it (`applyText(apply)` is the last Apply's result).
   Saved and applied are two states the user must track. Proposal: a line under Apply that says "The 3D view shows
   these edits" or "Changed since the last Apply", and Apply named "Update the Model".
2. Side View (`frameView`) is the starting oblique view, not a side view: rename to Reset View, and add a real side
   view or leave it out. There is no way to set the orbit's centre (double-click to focus) and no hint of how to
   orbit, pan and zoom.
3. While a tool is active, every tool button looks disabled, and the active one is not marked. Proposal: the
   active tool highlighted (btn-primary or `active`), the others plainly available or hidden behind its panel.
4. Add Box starts as Keep Inside: a small box in the middle, so almost the whole model disappears on one click.
   Proposal: a box sized to the view's middle third, or Remove Inside first.
5. Edit Splats has Undo but no Redo, and keyboard shortcuts only inside a tool (Esc, Enter, `[` `]`). Proposal:
   Ctrl+Z, Ctrl+Shift+Z, Delete for the selected edit, B, L, P for the tools, shown in the buttons' titles.
6. SplatMe → Tasks: View in 3D, Edit and Download .ply are WebODM's grey buttons, which read as disabled next to
   the dark Train Splats Again; the status sentence wraps beside them. Proposal: the row as a header line (name,
   state, photos), a status line, then the buttons; Edit as the second strong action; a dropdown for the rest
   on a phone.
7. The training summary is hard to trust: "60,000 steps in 2 min 38 s" (ThermalTest) and "7,000 steps in 44 min
   27 s" (HomerunObliqueII9, where 7,000 steps takes about 4.5 min). Not checked: probably the last continuation's
   time, and time spent waiting or finding the sky. Proposal: the total steps, the date trained and the training's
   own time, with Ignore Sky's and waiting time apart.
8. Continue in the Train Splats dialog shows the stages table at Warm-up 0%, Growing 0% and 0 rounds, which reads
   as an error. Proposal: hide the table when continuing; the sentence below already explains.
9. Pages open with long paragraphs (Tasks, Settings, the administrators' page) that repeat the docs. Proposal: one
   sentence and a "Learn more" link into the docs.
10. Settings: Image Size shows `0` for "keep the photos as they are"; Max Gaussians already uses a placeholder.
    Proposal: an empty field with the placeholder "Full size".
11. Three ways to start New Task With Splats on the Tasks page (the top button, each project's button, the
    inline panel) and one on the Dashboard; at phone width the projects' buttons are icons with no label.
    Proposal: keep the top button and the Dashboard's, drop the per-project ones or label them.
12. No picture of the model on the Tasks rows. Proposal: a thumbnail, taken from Edit Splats' view after an Apply
    or a training.

**Editing tools proposed for a polished product** (from what splat editors commonly offer, training knowledge,
not checked against a specific tool):

- Highlight before removing: the splats a shape or the brush would remove shown in colour, with a count, before
  the edit is kept; and a Before/After toggle that shows the trained model without the edits.
- Restore Brush: paint back what the Brush, the Lasso or a shape removed.
- Front-only brush: an option to remove only the surface under the brush, not through to the back.
- Select by size and opacity: remove nearly transparent or very large splats (the haze and the blobs), with sliders
  and a live count.
- Hide and isolate (view only): hide what is in front to reach what is behind it, without editing.
- Local Colour Adjust: Colour Adjust inside a box or polygon, not only the whole model.
- Set the ground level and north: level a model whose ground is tilted, and turn it, for the 3D view and the
  download.
- Saved views: a start view for the task's 3D view and share links.

**Chosen by the user (2026-11-19):** Restore Brush, Level Ground and Set North, and Saved Start View; the rest
of the findings and tools above are possible for later, not planned.

- **Restore Brush**: built (the phase below). It brings back what any edit listed before it removed, Remove
  Floaters included (the user's answer); the boundary cut of Crop to Boundary stays, as a training option.
- **Level Ground and Set North: dropped**, on the user's condition that the download opens upright, which it
  does. A task's splats are in its projection, already level and north-up; turning them would part them from the
  task's point cloud, mesh and boundary in WebODM's 3D view. Checked on the check task's trained `.ply`
  (2026-11-19): z is up (5th to 95th percentile extent 27.0 by 18.9 m across, 9.6 m high), as in Blender, which
  is z-up too; z is the height above sea (about 201 to 211 m), so the model sits that far above Blender's
  origin. PLY has no orientation field: a tool reads it from the axes. Not tried in Blender (not installed). The
  docs say so under "Downloading the Edited Model".
- **Saved Start View: WebODM's own**, docs only (the user's answer). WebODM's 3D view has "set initial camera
  view" (`ModelView.jsx`'s `SetCameraView`, saved in the task's `potree_scene`), not shown in public views. Checked
  live before the docs point to it.

**Restore Brush, the design:**

- The Brush's panel gets Remove and Restore (a toggle); a restore is a Brush edit with `restore: true`, listed as
  "Restore Brush", "Brings back what it painted over", drawn in the keep colour.
- The edits apply in their list's order, on the server (`edits.keep_mask`, with the floaters at their place in
  the list) and in the preview (`editShapes.keepMask`): a removing shape or stroke takes out what it covers, Keep
  Inside takes out the rest, a restore puts back what it covers, through to the back as the Brush. A list without
  a restore keeps exactly what it kept before (removals in any order give the same result).
- Tests: a box's removal restored; a restore before a removal brings nothing back; floaters restored; a Keep
  Inside box's outside restored under a stroke; the same cases in Jest for the preview; `restore` that is not
  true or false refused.

**Built (2026-11-19)** as designed. Tests: Django's restore test (a box's removal restored, a restore before a
removal, a Keep Inside box, floaters before and after it, kept as a restore) and the brush refusal of a bad
`restore`, both seen failing on the old code; Jest's for the preview (the same cases, and the boundary never
restored, as on the server where the boundary is cut apart from the edits). Checks: Ruff, ESLint, Jest 120,
Django 137, the node's tests, the docs build and the rendered page. Live, on a copy of the check task (deleted):
a 100 px Brush stroke across the view took the download from 206,837 splats to 147,760, and a Restore stroke over
it brought it back to 206,837; the list read "Brush, 1 stroke" and "Restore Brush, 1 stroke"; the panel at phone
width with no horizontal scroll. Apply was not checked live: it runs in `sm-worker`, which keeps the old code
until it restarts; Download .ply makes the same model in the web server. WebODM's start view, on another copy
(deleted): **set initial camera view** under **Scene** saved the turned view, which came back after a reload with
Splats shown and in the public share view (`/public/task/<id>/3d/`).

### 11. Grow Until (built)

Asked by the user (2026-11-21): an OpenSplat option that adds gaussians beyond step 15,000.

**OpenSplat (e33f9dd, the node's pin).** `--densify-until` (default -1: `min(15000, num-iters / 2)`,
`opensplat.cpp:45,107`) ends the growing; an explicit value has no 15,000 cap. While growing, gaussians are
added and pruned every 500 steps after step 500 and opacity is reset every 3,000 steps; after it, faint and
redundant gaussians are pruned every 3,000 steps (`model.cpp:592-622`) and the optimizer steps every 32, then
every 64 photos (from `min(20000, 2/3 of the steps)`, `optimizerStepCadence`). `--max-gaussians` still caps the
growth. On `--resume` the step count continues from the model's (`opensplat.cpp:207`) and the node passes the
total as `--num-iters`: a continued training past step 15,000 never grows (the gap "7." noted, now checked).

**Decisions (the user, 2026-11-21).**

- Exposed, **unset by default** (OpenSplat's own rule applies when blank). Named **Grow Until** in the UI (the
  Stages table's "Growing"), `densify_until` in the plugin's and the node's API. In Advanced under Max Gaussians
  (Train Splats, Change, New Task With Splats, SplatMe → Settings).
- **Valid range: 1,000 to the steps - 3,000**: at least one growing round, then time to recover from the last
  opacity reset and at least one final pruning. It needs 4,000 steps or more.
- **Continue has an optional Grow Until**, from the model's steps + 1,000 to the new total - 3,000; blank keeps
  the value the model was trained with.
- No quality testing first ("7."'s plan): the user sets it.

**Build.** Node 0.2.3 (`OPTIONS`, the steps - 3,000 check; a new `VERSION`, as the image is built once per
version); a node without the option is refused only when the field is set ("Update the node"). The plugin's
`NODE_OPTIONS`, `parse_options` and Continue's bounds in `training.start`; the field, its checks and the Stages
table following it in `trainingView.js` (refining empty when growing ends after polishing would start),
`OptionsFields.jsx`, `TrainDialog.jsx` (Continue) and `options.html`; the docs (Using SplatMe, How It Works, the
APIs).

### 12. UX review, the rest (asked 2026-11-22)

The user chose all twelve findings of "10. UX review", to build without further questions unless one is needed.
The choices made for them (the user can change any): Apply renamed Update the Model; Add Box starts as Remove
Inside; the per-project New Task With Splats buttons go; thumbnails are taken by Edit Splats in the browser.

**What the code does now (read 2026-11-22):**

- Edit Splats already knows whether the task's model has the saved edits: `edits.fingerprint` of the edits a
  model was made with is kept under `shown::<id>` and compared by `training.shown_current`, served as
  `info.applied`; the page shows a warning when it is false, but also the last Apply's "Edits applied." line.
- Tool state is three keys (`drawing`, `lassoing`, `brushing`); while any is set, every tool button is
  disabled. Undo is `this.history` in `Editor.jsx`, whole edit lists, with drags and typing merged within 1 s;
  no Redo, no shortcuts outside a tool (`viewer.js` `onKey`). Navigation is three.js `OrbitControls`; Side View
  is `frameView` (`place([0, -0.8, 0.8])`), the oblique start view. `newBox` starts as Keep Inside at half the
  model's width.
- The training summary is `trainingView.resultText`: `job.finished - job.started`, where `started` is the API
  request's time, so it counts WebODM's queue, export, Ignore Sky, upload, the node's queue and the import; a
  Continue writes a new job record, so the time is the last continuation's while the steps are the total. No
  stage keeps its own time.
- Continue's Stages table already counts only the added steps (`stagesCells(total, from)`), yet reads as
  0% when they are all refining.
- No page links to the docs; Image Size's 0 means "as they are" (`parse_options`); the top New Task With Splats
  button already asks for a project (`newTaskAnyProject`).

**A. Edit Splats** (branch `ux-editor`)

1. Under **Update the Model** (was Apply), one line from `info.applied` and the Apply's state: "The task's model
   has these edits." or "The edits changed since the task's model was made." (no record: nothing said); the
   last Apply's count stays only while it is current; failures and Cancel as now.
2. **Reset View** (was Side View); double-click on the model (no tool active) moves the orbit's centre to the
   nearest splat under the pointer; a line under the views: "Drag to turn, right-drag to move, scroll to zoom,
   double-click to centre."
3. One `tool` in the page's state; its button `btn-primary active`; the other tools stay available, and
   choosing one ends the current tool as Esc would (a Polygon's corners are dropped).
4. Add Box starts as Remove Inside, a third of the model's width.
5. `editHistory` in `editShapes.js` (pure, Jest): undo and redo stacks, merging, a new change clearing redo.
   Keys: Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y, Delete (the selected edit), B, L, P, X (Brush, Lasso, Polygon, Box),
   ignored while typing in a field; each button's title names its key.

**B. SplatMe → Tasks and its dialogs** (branch `ux-tasks`)

6. The row: a head line (name, WebODM's state, images), the status line, then the buttons: Train Splats
   (Again) primary, Edit the second strong action, View in 3D and Download .ply after it; under 768 px the last
   two in a dropdown. Theme variables only.
7. The job keeps `times` (seconds per stage: waiting, export, sky, upload, node queue, training, import) and,
   on Continue, the trained model's earlier training time (`splatme-model.json` keeps `trained_seconds`).
   Summary: "Splats trained (7,000 steps) on 22 Nov 2026: 4 min 30 s of training." then "Ignore Sky took 2 min;
   waiting and transfers 3 min." Records without `times` keep today's sentence.
8. Continue in Train Splats: the Stages table hidden; the sentence below stays.
12. A thumbnail: Edit Splats sends a 320 px JPEG of its view (after loading and after an Update) to
   `task/<id>/thumbnail` (PUT: change permission, at most 200 kB, JPEG checked; GET: view permission), kept as
   `data/splatme/thumbnail.jpg`; a training deletes it. The row shows it when there is one.

**C. The pages** (branch `ux-pages`)

9. SplatMe → Tasks, SplatMe → Settings and Administration → SplatMe: one sentence and "Learn more" into the
   docs page for it.
10. Image Size empty with the placeholder "Full size", sent as 0; 0 loaded as empty (stored value unchanged).
11. New Task With Splats: the top button and the Dashboard's (the latter labelled on a phone); the projects'
    buttons go.

**Docs** with each branch (Editing Splats, Using SplatMe, the API), and the changelog's next version.

**Built (2026-11-22)** as designed, except:

- Finding 1 needed no new server state: `info.applied` already says it (`modelText` in `editShapes.js`).
- Finding 8: the stages table is hidden only when the added steps do not grow the model (`stepsGrow`); with
  Grow Until set past the model's steps, it shows the growing.
- Finding 11: the Dashboard's button stays icon-only on a phone, as WebODM's own buttons beside it are.
- Finding 7: the earlier training time is kept in `splatme-model.json` as `_training_seconds`
  (`trained_options` leaves it out); a model trained before keeps "not known", and its summary gives the last
  part's time only.
- Finding 6: secondary buttons use WebODM's `btn-secondary` (its task panel's action menu), which reads as
  available, not as disabled.

Code: `splatme/public/Editor.jsx`, `editor/viewer.js` (`centreOn`, `capture`), `editShapes.js` (`newHistory`,
`recordChange`, `undoChange`, `redoChange`, `modelText`, `newBox`), `trainingView.js` (`resultText`, `stepsGrow`,
Image Size blank), `TrainSplats.jsx`, `Tasks.jsx`, `TrainDialog.jsx`, `OptionsFields.jsx`, `api.js`
(`thumbnailUrl`, a Blob body), `training.py` (`enter_state`, `trained_seconds`, the thumbnail), `api.py`
(`Thumbnail`), the templates. Tests: Django 155 (4 new: the stage times and Continue's earlier time, a model
without it, the thumbnail's rights and its drop by a training, a thumbnail that is not a small JPEG), Jest 144.
Live (headless, GPU), on copies of the check task (deleted): the keys, tool states, Undo and Redo, the new box
removing its inside, double-click centring, Reset View, the hint, phone width; the thumbnail taken (320 px,
11 kB) and shown on its row; the row at desktop and phone width with its menu; Continue without the table and
with it once Grow Until is set; the three pages' intros; Settings' Image Size round trip (the options restored
after). Then, with `sm-worker` restarted, on another copy (deleted): Update the Model with a Remove
Inside box, 13,841 splats removed, the line "The task's model has these edits (13,841 splats removed).", the
thumbnail taken again; a real training on node 0.2.3 (5,000 steps, Image Size 800, Grow Until 2,000: the node got
`densify_until=2000`), completed with `times` (training 155.8 s, exporting 20.6 s, importing 3.4 s), the
thumbnail dropped, the row reading "Splats trained (5,000 steps) on 22 Nov 2026: 2 min 36 s of training.
Preparing, transfers and waiting took 24 s. Cropped to the task's boundary."

### 13. Model editing (built 2026-11-22, branch model-editing)

Asked by the user (2026-11-22, from `new.md`): a major update of SplatMe's own editor so its users can touch up
WebODM's 3D models as well as the splats, approached the way DJI Modify does: fill and repair holes, remove
objects such as trees and cars with the removal blended in as if never there, straighten overhangs that come
out curved with many odd edges, and more. An intuitive editor for cleaning up models, not an advanced one like
Blender.

**What it builds on (read 2026-11-22):**

- Edit Splats (`templates/editor.html`, `Editor.jsx`, `editor/viewer.js`): a three.js view, shapes kept as an
  edit list in the task's projection (`edits.py`), applied on the server by Update the Model, the original kept
  (`data/splatme`) so edits stay non-destructive. The tools (Box, Polygon, Lasso, Brush), Undo and Redo and the
  selection's rule (`editShapes.js`) can select a model's faces as they select splats.
- WebODM's textured model: `odm_texturing/` (OBJ, MTL and texture images; the `textured_model.zip` asset) and
  `odm_textured_model_geo.glb` (the `textured_model.glb` asset), which WebODM's 3D view prefers
  (`ModelView.jsx`); `Task.get_safe_textured_model` makes a smaller copy for large models. A model editor would
  write an edited GLB (and OBJ) the way Update the Model writes the splats, keeping the original.
- The task's photos and cameras are on the server: texture for filled or repaired areas can be projected from
  the photos that see them, which is what makes a hole's repair look as if it were never there.
- Limits: plugin Python only from WebODM's `requirements.txt` (numpy, scipy, pillow, rasterio: no mesh
  library); vendored three.js has no GLTF loader yet (`public/vendor`). The splat node, a container SplatMe
  owns with a GPU, can carry other software (vetted first).

**DJI Modify's tools** (training knowledge, not checked against DJI's current documentation: to look up before
the plan): hole filling, flattening a selected surface, removing floating pieces, smoothing, water surfaces
made flat, and texture repair of the edited areas. The list to match is the user's call once checked.

**Proposed phases** (each planned with the user before it is built):

1. Spike: the check task's textured model in Edit Splats' view (a GLTF loader vendored and hashed, the GLB's
   size and face count measured, the time to load it on the dev GPU and on a phone), and a measured try of
   each tool's core on it (a hole filled, a region flattened, a component removed) in numpy and scipy, then on
   the splat node with a candidate library, to decide where the work runs.
2. A Model view in the editor: Splats or Model, the same tools selecting faces, Delete (remove faces) and Remove
   Floating Pieces, kept as an edit list and applied to make the task's model again (the original kept).
3. Fill Holes: the holes found (open edges) and listed, each filled with a surface fitted to its rim, its
   texture projected from the photos.
4. Remove Object: a region's faces removed and the ground or wall under them rebuilt from the surrounding
   surface, its texture projected from photos where the object does not hide it, or filled in where every photo
   shows it.
5. Flatten and Straighten: a selected roof, wall or ground fitted to a plane, and edges straightened (the
   curved overhangs).
6. The same region edits applied to the splats where they apply (removing a car from both).

**Open decisions (the user's):**

- Where the mesh work runs: WebODM's worker with numpy and scipy only (slower, built here) or the splat node
  (a vetted library, a GPU; the model sent there and back), or both by tool.
- Which DJI Modify tools are in scope, and their order (after looking up its current documentation).
- How texture is made for filled and rebuilt areas: projected from the task's photos, filled in from nearby
  texture, or an inpainting model on the splat node (a dependency to vet).
- Whether the point cloud is edited with the model, or only the textured model.
- The page's name ("Edit Splats" becoming "Edit Model and Splats", or a separate "Edit Model").

**Checked 2026-11-22.**

- DJI Modify, from DJI's pages (https://enterprise.dji.com/modify/faq,
  https://enterprise-insights.dji.com/blog/dji-modify-top-features): Fill Holes, Flatten (a nearly flat surface
  fitted to the surrounding mesh, not levelled to the ground), Remove Floating Parts, Water Surface Repair and
  Texture Repair (erase, clone, repair); its hole fill textures from the aerial photos, a solid colour without
  them.
- The check task's model: `odm_textured_model_geo.obj` 106 MB (566,173 vertices, 854,042 faces, 271 PNG
  textures), `odm_textured_model_geo.glb` 40 MB (`KHR_draco_mesh_compression`, `CESIUM_RTC`,
  `KHR_materials_unlit`, 271 JPEG textures, one mesh of 271 primitives).
- No new dependency: WebODM's container runs Node with `@gltf-transform/*` ^4.2.1, `draco3dgltf` ^1.5.7 and
  `sharp` (WebODM's `package.json`, used by `app/scripts/glbopti.js` for `get_safe_textured_model`); WebODM
  serves its Draco decoder (`app/static/app/js/vendor/draco`); `GLTFLoader` and `DRACOLoader` come with the
  vendored three.js 0.187.0 (examples, same release and licence).

**Decisions (the user, 2026-11-22).**

- In this release: Remove Floating Pieces, Flatten, Fill Holes and Remove Object (with deleting a selection,
  Undo and Redo, and Update the Model).
- New surfaces are textured from their surroundings (built here); projecting the task's photos may follow.
- One plain JS module of mesh edits, used by the browser for the preview and by Node in WebODM's worker for
  Update the Model, reading and writing the GLB with WebODM's own gltf-transform and Draco.
- Update the Model rewrites the GLB (the 3D view, share links) and the OBJ (the Textured Model download), the
  originals kept in `data/splatme` so edits stay undoable, as the trained splats are.

**Steps.**

- M0. Spike: the GLB in Edit Splats' view (load time, memory, frame rate on the dev GPU), the OBJ and GLB
  frames against the splats' (the task's projection), a Node round trip of the GLB in `sm-worker` (time), and
  the core of each tool on the check task's model.
- M1. A Model view in the editor: Splats or Model, the shapes selecting faces, Delete and Remove Floating
  Pieces, the edit list saved, Update the Model writing GLB and OBJ.
- M2. Flatten. M3. Fill Holes (textured from the surroundings). M4. Remove Object.

**Built so far (branch `model-editing`):** M1 (commit 88a8966) and M2: Flatten is `op: "flatten"` on any shape
(Flatten Inside in the edit's list, Flatten in the Brush's modes). The selection's vertices but its rim move
along the normal onto the least-squares plane of the rim (`fitPlane`, Jacobi on the covariance); a selection with
no rim (a whole piece) uses its own vertices' plane. The preview moves the meshes' corners; the update reports
`flattened` (points). Live on a copy of the check task: a default box flattened 29,319 points in the preview and
the same in the update (5 s).

M3 and M4: Fill Holes (`{type: "holes", size}`, Small/Medium/Large: up to 10, 50, 200 edges), Fill Holes Inside
(`op: "fill"`: holes whose whole rim the shape covers) and Remove Object (`op: "object"`: delete, then fill the
holes the delete touched), also as Brush modes. A hole is a loop of open edges turning clockwise around the
triangles beside it (an outer rim turns the other way; the longest-loop rule failed once pinched rims split the
outer rim). `loops()` walks open edges regardless of direction (WebODM's mesh has inconsistently wound triangles:
the directed walk lost the box's rim) and splits pinched rims. Fills: ear clipping on the rim's plane, at most 5,000
edges. Texture: rim colours sampled from 256-pixel copies of the textures, blended by inverse distance into an atlas
(`fillAtlas`), the same in the preview (a DataTexture) and in the update (PNG beside the textures,
`odm_textured_model_geo_splatme_fill_map_Kd.png`, material `splatme_fill` after the model's; JPEG in the GLB).
On the check task: Fill Holes Small fills 3,900 to 5,000 holes in 0.5 to 0.8 s; Remove Object on a default box
fills its 2,692-edge hole; the update takes 7 s. Known limits, for the docs: the fill is smooth colour (no grain),
and a hole merged with older holes beside it can spread over neighbouring ground; detail from nearby texture or
photo projection could follow.
- M5. Docs, changelog with the headlines, then the release.

**M0, the spike (2026-11-22), on the check task's model:**

- The GLB is in the OBJ's frame: the task's local coordinates, z up, offset by `CESIUM_RTC` (410977, 4661816,
  0), which is `coords.txt`; edits can be kept in the task's projection, as the splats' are.
- Node in `sm-worker` (v20.20.2) reads it with WebODM's gltf-transform in 0.7 s and writes it back Draco-encoded
  in 1.4 s (39.2 MB), 324 MB of memory; it loads a plain `.js` ES module from an `.mjs` script.
- In the browser (headless Chromium, the RTX 5060): the GLB through `/api/projects/<p>/tasks/<t>/textured_model/`
  in 1.4 s, 271 meshes, 854,042 triangles, 45 frames a second turning, 225 MB of JS heap. WebODM's own Draco
  decoder fails with three.js 0.187's DRACOLoader ("Unexpected geometry type"): the decoder from the same
  three.js package is vendored (`public/vendor/draco`, Apache-2.0).
- `meshEdits.js` (weld, open edges, loops, components) in Node: weld 0.5 s (463,483 surface vertices), open edges
  0.35 s (85,771), loops 0.05 s (3,521 holes and the rim; 2,702 of 10 edges or fewer), components 0.03 s (458:
  738,524 and 112,890 triangles, then 453 under 100 triangles, 2,024 triangles in all). The OBJ's exact topology
  has 85,790 open edges and no non-manifold edge: the holes are real (texturing drops faces no photo saw), and
  the weld's tolerance (1 mm to 2 cm) hardly changes them.
- WebODM caches smaller copies of a large GLB for its 3D view (`get_safe_textured_model`, in the task's assets
  cache, never checked against the GLB's time): Update the Model deletes them. The Textured Model download is
  zipped from `odm_texturing/` as it is when asked for: the originals are kept in `data/splatme`, not there. A
  task's 3D Tiles model (`3d_tiles/model`) is not edited.

### 14. Model repair tools (asked and built 2026-11-22, branch model-repair)

**The request** (the user, with a close-up of a real model: a dormer window under a shingled roof). What users see
and need to correct:

- holes in the windows and in the shingles;
- shingles clear in places but broken and curved in others;
- part of the shingled eave sits in front of the siding below it, where it should be raised above it;
- the roof sits lower than it should.

Tools asked for: select areas to fill in; raise, shift, align, stretch, straighten and smooth them; copy texture
from a known good area, tiled and blended into others (windows, shingles, lawn, objects); adjustments made in steps.
For example: select the gutter, draw a line inside the selection to show how straight it should be, then press + or
- to pull the selection toward the line in steps, or let it go back.

**What it builds on:** section 13's edit list (shape + `op`, the same rule in the preview and in Update the Model,
originals kept). Each new tool is one more `op` with its parameters, so a step is a parameter change in the list:
it can be undone, stays editable, and never piles up.

**Proposed tools, as ops:**

- **Move** (raise, shift, stretch): what the shape covers moved by an offset, scaled or turned with the box's
  handles, the move fading to nothing across a soft edge (a width in metres), so the surface stretches instead of
  tearing. Steps: the offset in centimetres (+/-). This raises the roof, and lifts the eave above the siding.
- **Smooth**: the covered vertices moved toward their neighbours' mean (Laplacian), the rim fixed. Steps: the number
  of passes (+/-). This settles curved and broken shingles and lumpy walls.
- **Straighten**: a line drawn inside the selection (two points on the surface); the covered vertices pulled toward
  it, the pull fading with distance from the line. Steps: the strength, 0 to 100% in tens (+/-). This straightens
  gutters, eaves, ridges and window frames. Flatten (built) is the same idea for a plane.
- **Clone Texture**: a source shape (the known good area) and a target shape. The source's texture, rendered flat on
  its plane at its own resolution, is tiled across the target on the target's plane (rows kept level: each plane's v
  axis is its most upward direction) and blended into the target's own texture across a feathered edge. Steps: the
  feather width, and an offset or turn of the tiling. The target's triangles get new uvs into a texture made for
  them, as fills do. This repairs shingles, siding, lawn and windows.
- **Fills with detail**: Fill Holes and Remove Object filling with Clone Texture from a ring around each hole,
  instead of the smooth blend.

**Technical notes:**

- Clone Texture needs the full-resolution textures. In Node: sharp decodes only the textures the source touches. In
  the browser: those textures read once into a canvas (`getImageData`; Brave's noise does not matter for a preview).
  The source is rasterised in plain JS (barycentric, in `meshEdits.js`), so the preview and the update share it.
- Moving vertices never changes uvs, so the texture stretches over a moved area's soft edge. Clone Texture is the
  repair where that shows.
- The eave in front of the siding may be geometry (fixed by Move) or texture (shingles painted on the siding's
  triangles, fixed by Clone Texture from the siding); both tools cover it.

**Proposed phases:** R1 Move and Smooth, with the list's step controls (+/-) for any op with a strength. R2
Straighten, with the line drawn on the surface. R3 Clone Texture. R4 Fills with detail (R3's renderer). R5 docs.

**Built:** R1 (branch `model-repair`): Move Inside (`op: "move"`, `offset`, `scale`, `soft`) and Smooth Inside
(`op: "smooth"`, `passes`), as list actions, Smooth also as a Brush mode; the selected edit's settings under the
list, each with - and + (Up, East, North in 5 cm steps; Stretch in 5%; Soft Edge in 0.25 m; Passes one at a time),
each step one Undo. Live on a copy of the check task: four Up steps raised a default box's surface 0.2 m (40,167
points), a Smooth brush stroke, and the update moved the same 60,061 points as the preview, in 9 s.

R2: Straighten Inside (`op: "straighten"`, `line`, `strength` 0 to 1, `reach` m): choosing it starts the line (two
clicks on the model, a line tethered to the pointer after the first; the edit is left out of the view meanwhile, so
what it hid can be clicked); the vertices inside the shape but its rim pulled toward the line, fading to nothing
at the reach; Strength in 10% steps, Reach in 0.05 m; either end dragged on the model; Draw the Line Again. The
line is shifted with the shape between the task's projection and the model's frame.

R3: Clone Texture Inside (`op: "clone"`, `source` point, `patch` m, `feather` m, `spin` degrees): choosing it asks
for one click on a good area; the source patch (the triangles within reach of the point, drawn flat on their
plane at 1 cm texels, at most 1,024 across, gaps filled from neighbours) is tiled mirrored across the target's
plane (v the most upward direction, north for level ground), turned by spin, and blended into the target's own
texture over the feather (chamfer distance to the target's edge). The target's triangles move to a piece of their
own (material `splatme_clone`, `odm_textured_model_geo_splatme_clone_map_Kd.png`); the last clone over a triangle
wins; applied after all other edits. Only the texture regions involved are read at full size (sharp `extract` in
Node, a canvas `drawImage` of the sub-rectangle in the browser). Live: a default box retextured with lawn from a
1 m source (55,375 triangles; preview 1.7 s; update 8 s).

R4: fills with detail: a fill 0.1 m or more from its middle to its rim (`FILL_DETAIL`) is textured as a clone is,
from a patch as wide as it beside it (of four, one fill-width along its plane's directions, the one with the most
surface facing as the fill does, found through a grid of triangle centres), blended from the rim's colours over
half its width; narrower fills keep the smooth blend. Both textures' parts go in the clones' texture
(`splatme_clone`). Live: Fill Holes Small and Remove Object over the round flower bed: the bed is lawn with grass
detail where it was a smooth patch; Fill Holes' preview 2.2 s, the update 10 s.

**The user's decisions (2026-11-22):** the release waits for all of them (R1 to R5, in that order). Straighten's
line: two clicks on the model, the first dropping a point with a line tethered from it to the pointer (so the line's
area shows while placing the second), then either end draggable.

**Repair buttons (built 2026-11-22, merged):** the tools were only in a drawn shape's list, so the user did not find
them. A Repair row under the tools: Flatten, Smooth, Move, Remove Object (a box doing it), Straighten (its line
first, then a box around it, Reach each side), Clone Texture (now the stamp, below).

**R6, Clone Texture as a stamp (asked 2026-11-22, the user trying it on their roof).** The request: Clone Texture
should work like a brush: the pointer becomes the shape and size of the source area, a left click drops the texture
under it, and the wheel turns the pointer's shape clockwise or counter-clockwise to line it up.

Design: Repair's Clone Texture asks for the good area (one click), then stamps. The pointer is a square, Source Size
across, laid on the surface's plane under it (the plane fitted to the triangles near it, through a grid of their
centres built when stamping starts), its rows level as the source's (`planeFrame`), turned by the stamp's turn. A
click drops a stamp; each stamp's patch is centred where it lands (not tiled from a region's corner, which would put
a seam inside a stamp). The stamp covers the triangles whose centres are inside that square (within half its size of
the plane). Later stamps win over earlier ones; stamps apply after all other edits, as Clone Texture Inside does.

**The user's decisions (2026-11-22):** one edit per stamping session (`type: "stamps"`, `op: "clone"`, `source`,
`feather`, `stamps: [{center, normal, size, spin}]`), each stamp one Undo; the view keeps moving while stamping (a
click stamps, a drag turns the view, a right-drag moves it, the wheel turns the stamp 15 degrees a notch, Shift+wheel
zooms, Done or Esc ends); Clone Texture Inside stays in a shape's list for large areas; the stamp's size changes with
both Ctrl+wheel and the bracket keys (0.25 m steps). Each stamp keeps the size and turn it was dropped with, so a
later size change does not change the stamps already down.

**R6 built (branch `clone-stamp`):** `meshEdits.js` `stampAxes`, `insideStamp`, stamps expanded into clones with
an `anchor` and `normal` (renderPart centres the patch on the anchor, in the stamp's own frame), sources and
patches shared between stamps (`clonesSources`); `meshes.py` `clean_stamps` and `shift`; `viewer.js` `startStamp`,
`setStamp`, `endStamp`, the wheel caught before OrbitControls; `Editor.jsx` `startStamping`, `handleStamp`,
`renderStamping`, Add Stamps. Tests: Jest (coverage, a later stamp winning, the patch centred and turned with the
stamp, seen failing without the anchor), Django (checks, shift, an update). Live on a copy of the check task:
lawn stamped onto the driveway, turned 45 degrees and 2.75 m, a drag turning the view without stamping, Undo per
stamp, the update retexturing 7,641 triangles in about 6 s.

R6 follow-up (asked 2026-11-22, the user's roof showing holes left inside stamps): the cursor shows the source's
patch (`stampSource` through the stamping's grid, `stampRegions`, `stampPatch`; a DataTexture on the square, made
once a size; pointer moves handled once a frame), and a stamp fills the holes whose whole rim it covers, every
fill inside it textured from it with the stamp's anchor and no feather (`fill.clone`; `splitFills` counts it as
detailed). Live on the check task's roof: one 2 m stamp filled 16 holes (136 triangles) and retextured 2,437; the
update matched. The cursor's first picture at a size takes about 0.7 s (the texture region read once), then about
50 to 90 ms a move.

**Bug (reported 2026-11-22): stamps did not fill the holes on the user's roof.** The cause found: the editor's
plain ES modules (`editor/viewer.js`, `meshEdits.js`, `editShapes.js`) were served with no Cache-Control and loaded
by a dynamic `import()`, so the browser kept an earlier copy (the stamps without hole filling) after the update.
Fixed: the page's import map gives them URLs with a version made from each file's modification time and size
(`plugin.py`'s `editor_modules`); a Django test checks the map and that the version changes with the file. Also
matters for users upgrading SplatMe: the new panel would otherwise run with the old 3D view.

**R7, the tools reviewed (asked 2026-11-22).** The request: the tools are cumbersome and don't work well; they all
revolve around a box, which suits some things but not all. Hole filling needs a brush: a selectable size, painting
over areas, the gaps filled from the surrounding texture. Review the tools for their purpose and make them
intuitive and fast.

Measured (Node, the check model, 854,042 triangles; the browser is slower): weld on load 0.94 s; with no edits
24 ms; a Remove box 71 ms; a Move box 677 ms (its soft edge scans every vertex); Smooth 101 ms; Fill Holes Large
640 ms for the geometry, then 4.7 s to texture its 1,200 wider fills; any clone stamp 0.8 to 1.3 s (each stamping
scans the whole model for holes). Every change recomputes the whole list from scratch, so a list holding Fill Holes
Large spends over 5 s on each later change, a stamp click included.

Review, tool by tool:

- The Brush paints a flat circle on the screen, through to the back: painting a roof also takes the walls and
  ground behind it. Its size is in pixels, so its size on the model changes with the zoom. The view holds still
  while it paints. Fill Holes under it fills a hole only when its whole edge is painted, and a narrow hole is
  coloured with a blend of its edge's colours (a smooth blotch), not texture.
- Boxes do Flatten, Smooth, Move, Straighten, Clone Texture and Remove Object: one box per repair, moved and sized
  with 3D handles. Right for a large straight area (a roof face to lift, a car to remove); clumsy for a repair here
  and there, which is most of them.
- Straighten needs a box and a line; the line alone (with its Reach) says where it acts.
- The Clone Texture stamp works, but one click a square, each recomputing everything.
- Fill Holes (whole model) and Remove Floating Pieces are right as they are, but slow everything after them.

Proposed phases:

- R7a Fast preview: each edit's result kept, so a change recomputes only from the edit changed (a stroke added to
  the last edit, only that stroke); the holes found once and kept up to date; each fill's and clone's texture part
  made once and kept; the work in a Web Worker so the view never freezes; triangles found through a grid, never a
  scan of the whole model per stroke. Aim: a brush dab shown within about 100 ms on the check model (to be
  measured, not promised).
- R7b A surface brush for the 3D model: the pointer a circle lying on the surface, its size in metres (wheel or
  [ and ]); it paints only the surface within that circle around the point under the pointer, not what is behind;
  dragging paints, and the view turns between strokes. Modes: Fill (the holes under the paint filled with texture
  from the surface beside them, any size), Smooth, Flatten, Raise and Lower (a step per dab), Remove, Restore, and
  Clone (a source picked, then painting copies its texture at that offset, as photo editors' clone brushes do).
- R7c The rest simplified: boxes, polygons and lassos for Remove, Keep and Move of large areas; Straighten as a line
  with a reach, no box; the Repair row becomes the brush's modes plus Straighten; the step controls kept.
- R7d Docs, and a live check on a roof with the user.

**The user's decisions (2026-11-22):** a clone brush (pick the source, then paint, copying at that offset; holes
under the paint fill too) replaces the stamp; shapes keep only large-area work (Remove Inside, Keep Inside, Move
Inside, Remove Object), with Flatten, Smooth, Fill Holes and Clone moving to the brush and Straighten becoming a
line with a reach; the brush's size is in metres on the surface; performance first (R7a, then R7b, R7c, R7d).

**R7a built (branch `tools-rework`):** `meshEdits.js` `startEdits`, `applyEdit`, `finishEdits`, `copyEdits` and
`createPreview` (the state before the first changed edit kept, at most PREVIEW_STATES besides the start; Jest checks
it answers as applyEdits through a sequence of changes); clones keep face lists, not masks; Move's soft edge looks
only near the selection; `cloneParts` and `packParts` (cloneAtlas is both) with a part cache keyed by a part's
settings, triangles and corners' places; the wide fills' sources, rim colours and grid made only for parts being
made (the grid only around them); `cornersOf` once a surface. `editor/modelWorker.js`, a module Web Worker: the
weld, the preview, the atlases, each piece's triangles; textures read as 256-texel tiles when first needed (bilinear,
clamped, as meshApply reads them); answers carry only the pieces and 8 m chunks of the clones' texture that changed.
The worker imports the versioned module URLs the page's map gives (`import.meta.resolve`); `editor/modelWorker.js`
is in `EDITOR_MODULES`. The panel says "Showing the edits…" while the worker works.

A cached wide fill's texture is kept while its rim is where it was: when surface beside it changes (a removal near
its source patch) the preview keeps the old texture, Update the Model picks a fresh source. Rare and small.

Measured live (the check task with Fill Holes Large, before another WebODM stack on the machine started using 1.5
to 2.5 CPUs; later runs were 3 to 6 times slower and are not comparable): changes after the heavy edit 0.6 to 1.2 s
end to end, the worker's edits step 90 to 140 ms, the clones step 250 to 450 ms (16 fills re-made a Move step, about
50 ms of it in Node: the rest was texel reads, since made faster but not measured on a quiet machine); the page's
long tasks from several of 150 to 490 ms to one of about 110 ms. The first preview with Fill Holes Large takes about
12 s in the browser (4.9 s in Node), now in the worker with the view usable. To measure again on a quiet machine.

**R7b built (branch `tools-rework`):** the edit `{"type": "paint", "op", "strokes": [{points, radius, view}]}`
(`meshes.py` `clean_paint`, moved with the task in `shift`); `meshEdits.js` `strokeFaces` (a static grid of the
surface, 0.25 m cells, with how far the edits before moved it as slack; only faces facing the view), `paint`
(delete, restore, smooth, flatten, raise with a smoothstep fall-off; fill and clone over the union of the strokes,
`holes` looking only near the painted vertices; one clone per stroke, `sourceNormal` from the picked point).
`viewer.js`: the circle on the surface, picked on the GPU (a 7x7 float target of world positions, `PICK_LAYER`;
the raycast against 850,000 triangles took about 2.4 s a stroke), the wheel sizing, Alt or the middle button
turning the view; `checkShaderErrors` off (0.9 s of program checks). `Editor.jsx`: the Brush on the model and the
Repair row's Fill, Clone Texture, Smooth and Flatten start it; a mode's strokes are one edit until the mode, step
or source changes. The stamp's code stays until R7c. Docs: Editing the 3D Model's The Brush, the API page.

Measured live on the check task (another WebODM stack's webapp idle this time; sm-webapp at about 65%): a stroke to
its result shown, Fill 1.2 to 1.5 s, Smooth 1.1 s, Raise 0.3 to 0.5 s, Clone 1.9 to 2.2 s (from 3 to 5 s before the
fixes); the worker's clones step about 1 s for a stroke whose clone chunk is 891x456 texels. The page's long tasks:
one of 1.6 s around the first clone (a program compile and the pick's `readPixels`), the rest under 0.6 s. Update
the Model applied the same edits as shown (1,872 points moved, 44 holes filled) in 7.3 s. Still above the 100 ms
aim: the remaining time is to be profiled in R7c (the stroke's end to the worker, and the clone chunk's size).

**R7c built (branch `tools-rework`):** shapes keep Remove or Keep Inside, Remove Object and Move Inside (`meshes.py`
`OPS`, `meshEdits.js` `OPS`); Flatten, Fill Holes, Smooth and Clone Texture Inside and Clone Texture's stamps are gone
(the server refuses them: no saved edits on the dev stack used them, and none was released). Straighten is its own
edit, `{"type": "straighten", line, strength, reach}`: the kept surface within reach of the line, no box (a vertex
on the line counts as no move). The viewer's stamp code, the one-point line, `boxAroundLine` and the screen
brush's model ops went with them. Fixed on the way: `meshes.shift` broke on a brush or Straighten edit listed after
a shape (a shape's moved copy took the helper's name).

Found and fixed in R7c's live checks:
- A Clone stroke is cut into cubes of 3 brush radii (0.5 to 4 m), each a clone of its own with the same offset and
  frame: one clone a stroke needed a patch as wide as the stroke was long (Clone 1.7 s to 0.5 s).
- A clone whose source has no surface near it after all the edits is left out in `finishEdits` (its triangles
  keep their texture; its fills are textured from beside them): its triangles had vanished.
- The brush's Fill and Clone fill a hole whose rim is all within the radius and borders a triangle facing the
  strokes (the far side of a gap is often crumpled, facing away), and a loop no wider than 0.5 m (or the brush)
  whichever way it turns (pinched rims): a 1.9 m stroke across the check roof filled 421 holes instead of 153, the
  black left in its band 395 pixels instead of 855. The check model's black specks are gaps (0.03% of its roofs'
  area is textured black); of its 7,459 open loops, 3,499 turn as rims do, most of them flaps joined at a vertex.
  `__tests__/speck.json` is one real rejected speck, moved to its own middle.
- A wide fill with no surface beside it to copy takes its rim's colours (it had been left undrawn).
- The fills' and clones' material and the GPU pick are compiled while the model loads (`warmUp`).

Measured live on the check task, from the mouse's release to the result shown (sm-webapp at about 70%, the other
stack idle): Fill 0.2 to 0.4 s, Clone 0.5 s, Straighten 0.3 s, a step 0.3 s; the page's long tasks during the
strokes at most 170 ms. Update the Model matched the preview (2,055 points moved, 122 holes filled, 781
retextured, 854,797 triangles) in about 8 s. One long task of about 2 s remains while the model loads (at 5 s on
the page's clock, before it shows). The editor-check skill now prints when each step and long task happened, and
takes `VIEWPORT`.

**Bug (reported 2026-11-23, R7d's live check on a roof, task HomerunObliqueII9): the brush's Fill left most of the
black specks.** The specks are holes (none textured black), but most are long and thin: chains of specks joined by
slits, 1 to 12 m round their rim yet 0.02 to 0.13 m2 in area, wider than the brush. Wider than the speck limit
(PAINT_SPECK or the brush's radius), a loop was filled only if it turned as a hole does, and these crumpled rims
turn as an outer rim does. Fixed (branch `fill-long-holes`): under the paint, a loop is a hole whichever way it
turns when the surface beside it goes on past the paint (a piece's outer rim encloses the piece, so one whose rim is
all painted lies under the paint too, and keeps the winding test). Replayed on the user's saved strokes (the
surface rasterised along the strokes' view, 1 cm pixels): the first Fill edit's see-through area 3.19% before, 1.09%
after with the old rule, 0.41% with the new; the specks in the others nearly all gone, what stays is where a hole
runs on past the paint. No measurable cost (a Fill edit 0.5 to 0.9 s in Node either way). Test: `thinhole.json`, a
real 15-edge hole from that roof, seen failing before the fix.
Reviewed after (branch `fill-flaps`): "the surface beside it" was a piece as `components` joins them, at a vertex
too, so a flap touching the surface at one vertex, painted over, was capped (which the winding test had stopped).
Pieces there are now joined across shared edges only. On the user's current Fill edit (6 strokes, radius 0.39 m)
that leaves 402 holes filled of the 403: the one left is a 41-triangle island 0.42 m across, attached at a vertex.
Test: a flap on a grid, seen failing before.

**Bug (reported 2026-11-23, R7d): a hole well inside the brush that neither Fill nor Clone fills.** The one shown
(edit 6's dabs on HomerunObliqueII9, 0.3 m across) has no loop of its own: its rim goes on down a wall 0.64 m deep
and away as a seam under the surface, one loop of 912 edges and 75 m. Only seen along the stroke's view does the rim
come back to itself (two of its vertices 2.7 cm apart across the view, 18 edges apart along it). Fixed (branch
`fill-necks`, `neckHoles` in meshEdits.js): after the holes as before, Fill and Clone follow the rims from the painted
vertices along the open edges while they stay under a stroke seen along its view (within its radius across, within
1 m or two radii along); where a rim comes within PAINT_NECK (5 cm) of itself across the view, the stretch between
is a hole if what it encloses is mostly not covered by a triangle facing the view; it is filled laid out across the
view (`fillHole`'s normal). On the user's 8 edits: 62 such holes more, the reported one among them; each Fill edit
3 to 170 ms longer in Node (170 for the one with a 345-point stroke); in the browser the first preview of all 8 took
1.07 s, no errors. Test: `neckhole.json`, the real hole's surroundings, seen failing before.

R7d done (2026-11-23): the user checked the brush on that roof ("That hole is filled now. The tool is much more
effective now as well.") and called the check finished; R7 merged into main.

### 15. Trainings of 2 to 4.29 GB datasets (found and planned 2026-11-23, branch node-zip-folder)

Found on a production install: "Krotiak Road" (2,727 photos; 30,000 steps, image size 2600) failed with "The trainer
ended with code 1: Invalid zip archive: .../dataset.zip". The upload was whole (the node checks its length, and
`check_dataset` read the zip).

Cause, reproduced with that dataset rebuilt by SplatMe's export steps (3.4 GiB, 2,668 entries):

- WebODM's export (`app/splats.py`, `zipstream-ng`) writes a ZIP64 extra field for each entry whose local header starts
  at 2^31 bytes or later, with 0xFFFFFFFF in the central directory's offset field, even in an archive under 4 GiB. Valid
  ZIP (Python's `zipfile` does the same: `ZIP64_LIMIT` = 2^31-1).
- OpenSplat (the node's pinned commit `e33f9dd`) reads zips with its vendored miniz (`MZ_VERSION "11.3.2"`; miniz's
  master and 3.1.2 have the same code). In `mz_zip_reader_read_central_dir`, when the compressed size isn't 0xFFFFFFFF
  it checks `MZ_READ_LE32(p + MZ_ZIP_CDH_LOCAL_HEADER_OFS) + MZ_ZIP_LOCAL_DIR_HEADER_SIZE + comp_size` against the
  archive's size with the raw 32-bit field, not the ZIP64 offset: 0xFFFFFFFF + ... is past the end of any archive under
  about 4.29 GB, so the whole archive is refused. Larger archives pass by accident (a synthetic 8.6 GiB one trains).
- In Krotiak Road the first refused entry is `images/DJI_20260924122700_0174_V.JPG`, at offset 2,148,967,850.
- Not reported in miniz's or OpenSplat's issues (searched 2026-11-22).
- OpenSplat (`opensplat.cpp`, `zip_utils.cpp` `extractZipToCache`) extracts a zip into `opensplat-<crc32>` beside it and
  then reads that folder through `inputDataFromX`; a folder given as the input is read the same way (COLMAP: `sparse/`),
  and masks are looked for in the folder it reads (`findMaskPath`). Its default outputs and temporary folders go beside
  the input, which is the job's folder either way.

Decided with the user (2026-11-23):

- The node unpacks the dataset with Python's `zipfile` and gives OpenSplat the folder; no patch to OpenSplat or miniz.
- It ships with the next release (node 0.2.3), not a patch release.
- Reports to miniz and OpenSplat: Claude drafts them (the code, a small reproducer); nothing is posted until the user
  approves the text.
- The user retrains Krotiak Road after the upgrade.

Build (`node/splatnode.py`):

- `run_job`, before the trainer starts: `unpack` extracts `dataset.zip` into `dataset/` (every entry but `resume.ply`,
  taken out at upload), names checked again against the folder, a chunk at a time with a heartbeat; between entries
  a cancel, a delete or the node stopping ends the job before the trainer starts. Then the zip is deleted and the
  trainer is given `dataset/`. The job's log starts with the node's own lines ("[splat node] Unpacking the dataset:
  N files, X MB", "Unpacked in N s").
- A failed extraction fails the job with its reason: a full disk ("Not enough disk space on the splat node to
  unpack the dataset"), a damaged entry ("The dataset could not be unpacked: Bad CRC-32 ..."). The folder goes with
  the job's other files when it finishes (`transition` keeps only `job.json`, `log.txt` and the model).
- No staging folder: a restart fails a running job anyway (`load_jobs`), unpacking included, so a half-unpacked
  folder is never used.
- `DISK_FACTOR` (2.5) still covers the zip and its unpacked copy side by side; the zip is deleted as soon as the
  folder is complete, so a job then uses less disk than when OpenSplat kept both.
- Tests (`node/tests`, 54): the stand-in trainer refuses a zip, a folder without `sparse/0/cameras.bin`, and a folder
  whose zip is still there; a zip with ZIP64 offsets (written with a lowered `zipfile.ZIP64_LIMIT`) trains; a damaged
  entry and a full disk while unpacking fail their job and the next one trains; a cancel, a delete and a stop while
  unpacking end the job before the trainer starts. Run against the old `splatnode.py`, every new test fails.
- Checked for real (2026-11-23), the image built from this branch in a throwaway container (its own volume and
  port, removed after): the Krotiak Road export rebuilt by SplatMe's steps (3.4 GiB, 2,668 photos at 2600 px, the
  zip OpenSplat refused) unpacked in 24 s and trained 100 steps on CUDA (224,288 points read); Brighton Beach (69 MB)
  trained 300 steps.
- Upstream reports drafted, with a 728-byte reproducer (Python writes it, OpenSplat's vendored miniz refuses it, a
  one-line change to the check opens it): `ignored/upstream-reports/` in the main checkout. The OpenSplat issue,
  reworked with the production failure and the pinned binary's own error, was approved and posted on 2026-11-23:
  https://github.com/WebODM/OpenSplat/issues/254. The miniz report is not posted.
- CHANGELOG's Unreleased: the fix. Drafts of the two upstream reports kept in `ignored/` for the user.

### 16. Remove Object reworked (reported and planned 2026-11-23)

**Bug report (the user, HomerunObliqueII9):** a Remove Object box placed around an exhaust pipe on the roof left the
pipe; placing the box was tedious, and a box will almost never fit an object's shape. Found: the box did remove the
pipe's upper part (185 triangles), but its floor sat a little above the roof, so a stub of the base stayed; and the
pipe's white is in the roof's texture round its foot (photo texturing paints a tall object onto what is behind it),
so a white patch stays even with the pipe gone. Polygon and Lasso cannot stand in today: on the model a polygon is
all heights and a lasso through to the back, so set to Remove Object they cut through the roof and the house.

**Design (agreed 2026-11-23):**

- The object is marked on the screen, as seen from the view: painted over with a Remove Object brush, or outlined
  with a lasso or a polygon. The Repair panel's **Remove Object** starts the brush (its size in metres, as the
  other brushes); Lasso and Polygon beside it outline instead (the user's decision: "Brush first, all three").
- The rule: the surface the object stands on is fitted to the triangles just outside the mark (a band round it).
  Inside the mark (along the view), the triangles that rise above that surface (toward the view) by more than a
  small tolerance are removed, whatever their height: the whole object, its base included; the surface stays. The
  holes it leaves are filled on that surface, and the footprint and a margin round it are retextured from the
  texture round it (as Fill's colours), so no smear stays. Clone can go over it after.
- The box Remove Object goes (the user's decision): never released; the server refuses it, as R7c did the removed
  box kinds. Only the dev task has one saved.
- Stays as it is: Remove Inside with a box, polygon or lasso, the Remove brush, Move, Straighten.

**Built (2026-11-23, branch remove-object).** `meshEdits.js`: `paintedObject` (the brush's mark: the triangles under
the strokes seen along their views, within OBJECT_DEPTH 5 m, reached across corners from those painted),
`removeObject` (per piece: the surface fitted to OBJECT_BAND rings round it, the farthest dropped and fitted again;
what is above it or within OBJECT_ABOVE 5 cm below removed) and `objectHoles` (the loops there when they close all
it opened; else one hole through the footprint's outermost corners in up to 64 directions, since on that roof the
hole's rim ran on into a 961-edge loop). A polygon or lasso takes the triangles it covers within OBJECT_DEPTH of the
nearest, and of them the pieces whose top is within OBJECT_LAYER 1 m of it (not a surface below). Editor.jsx: the
Remove Object button starts the brush in its mode, with Lasso and Polygon beside Done; the list offers Remove
Object for polygons and lassos only. meshes.py refuses a box Remove Object; the user's one saved box on the dev task
was cleared, as they chose. On the pipe (Node): a stroke from its top to its foot removes 549 triangles and fills
one hole in 82 ms, a polygon round it 1,134 in 196 ms; live on a copy, the stroke previewed in 274 ms, no errors.
Tests: Jest (a cube on a grid with a floor below: brush, polygon, at the grid's edge; seen failing before) and
Django (a Remove Object brush applied, the box refused).

**Bug (reported 2026-11-23, after R8): a lasso round a chimney's stack took only a rim at the chimney's top.** The
lasso was drawn from nearly level (its camera 0.18 up). The surface was fitted right (the chimney's top, its normal
0.98 up), but was turned to face the camera, and with both nearly across each other the sign came out wrong (their
dot product about 0.001): the normal pointed down, and what was "above" it was below. Fixed (branch
`object-on-walls`): the surface faces the side the marked triangles are on, on the whole (the camera only when they
are about even, OBJECT_SIDE 1 cm), and what lies below it is removed down to at most OBJECT_BELOW (20 cm) however
rough the band. On the user's lasso: all 238 marked triangles removed (89 before). Test: a stack on a chimney 2 m
across, by polygon and painted from a little below its top, seen failing before.

### 17. Straighten reworked (asked and planned 2026-11-23)

**The request (the user, HomerunObliqueII9's warped roof corner):** Straighten is not effective enough. The broken
gutter should be straight and connected: draw a line as a series of points along the whole broken length until the
straighter part, then snap the highlighted area straight between the two farthest points, with a +/- control to
adjust it in steps. Found: today's Straighten pulls every vertex within Reach of a two-point line onto the line, so
a gutter's width is squashed onto it, and where the broken gutter lies farther than Reach from the line nothing moves.

**Design (agreed 2026-11-23):**

- Straighten traces the edge: clicks on the model add points along it as it is (a line follows the pointer from the
  last); a double-click or **Finish** ends it (at least 3 points), Backspace takes back the last point, Esc cancels.
  Picked in the list, its points can be dragged, or **Draw the Line Again**.
- The straight line runs between the first and last points. Each place on the traced line moves to the place as far
  along the straight line (by length along each), and the surface near it moves with it, by the same amount: the
  gutter keeps its shape and moves whole, and the roof behind stretches. Fully within **Reach** of the traced line
  (30 cm at first), fading to nothing over a **Soft Edge** past it (50 cm at first): the user's choice of the two
  settings over one fading Reach. **Strength** starts at 100% (fully straight; the user's choice), each with - and +
  (Strength 10% a step). The view shows the traced line and the straight one.
- The edit is `{"type": "straighten", "points": [[x, y, z], ...], "strength", "reach", "soft"}`; the two-point `line`
  goes (never released; no task has one saved).

**Built (2026-11-23, branch straighten-trace).** `meshEdits.js`'s `straighten`: each kept vertex within reach + soft
of the traced line (its box first) moves as its nearest place on it does, from there to as far along the straight
line (by length along each), fully within reach and by a smoothstep over soft past it, strength of the way.
`viewer.js`: tracing (clicks add points, a double-click, Enter or `finishLine` ends at 3, Backspace `undoLinePoint`,
Esc stops), the straight line drawn dashed between the ends, any point dragged. Editor.jsx: Finish in the tracing
panel, Strength 100% at first, Reach 0.3 m and Soft Edge 0.5 m with - and +. meshes.py takes `points` (2 to 200) and
`soft`, and refuses the old `line`. Live on a copy: four points traced across the model, the preview in 172 ms, a
Strength step in 322 ms, no errors. Tests: Jest (a bent row snapped straight, reach and soft edge, strength; seen
failing before) and Django (a traced line over the test model's bump, kept in the projection, snapped flat).

**Asked and built (2026-11-23, branch straighten-heights): Straighten's ends raised or lowered.** The user, after
trying R9 on the roof corner: raise the left side level with the right, or to a chosen angle, each end on its own (a
line between two hinges, not a see-saw). Dragging an end can't (it stays on the surface) nor can a Move box (it
raises all it covers), so the edit got `lift: [start, end]` (metres, -20 to 20; `[0, 0]` when left out), which raises
the straight line's first and last ends; the panel's **Start Height** and **End Height**, 5 cm a step. Live on a copy:
two steps of End Height, each previewed in 0.2 to 0.7 s. Tests: Jest (an end raised, the other staying; seen failing
before), Django (the heights checked).

### 18. The model matched to its splats (asked and planned 2026-11-23)

**The request (the user, HomerunObliqueII9):** the goal of editing the model is that it look like the finished
splats. Could (1) a tool compare the model with the splats and adjust it until it resembles them (closing holes,
correcting geometry), and (2) Claude try to match the model to its splats with the tools there are, to find which
tools are missing and which need fixing or changing?

**Found (2026-11-23):** the splats and the model share the task's local frame (the trained `.ply`'s and the GLB's
extents agree within centimetres), and the trained model is kept as `data/splatme/splatme-model.ply` (216,865 splats,
each with its centre, normal, colour (spherical harmonics), opacity, scales and rotation), readable in Node without
a GPU. So geometry (moving the surface toward what nearby opaque, small splats describe) and holes (filled with
surface shaped by the splats over them) can be worked out on the server; the texture (the splats' look painted onto
the model) needs the splats rendered onto it, on a GPU (the editor's browser or the splat node): a later, larger step.

**Plan (the user's choices: the exercise, then the measurement; before the release):**

- R10a, the comparison: the splats and the model shown from the same viewpoints round the house in the headless
  browser (a camera hook for checks, as `window.__splatmeTiming` is for timings), on a throwaway copy, and scored:
  how different they look per view, where the model shows through (holes) where the splats do not, and how far the
  splats' opaque points lie from the model's surface.
- R10b, the exercise: the model edited with the tools there are toward the splats, scored after each step; each
  tool's effect, cost and friction written down; the report (before and after images, what is missing or needs
  changing, ranked) to the user, who decides what is built.
- R10c, the measurement for a Match the Splats tool: how close and how noisy the splats' points are about the
  surface (roof, walls, eaves), how many are floaters, and whether moving the surface toward them improves the score.

**Results (2026-11-23, HomerunObliqueII9; the harness is `compareSplats.mjs` and `scoreCompare.mjs` in the
editor-check skill, on viewer.js's `window.__splatmeCamera` hook):**

| Edits | Difference (mean colour, 0 to 255) | Holes (of the model's area) |
|---|---|---|
| None | 25.36 | 0.86% |
| Remove Floating Pieces + Fill Holes Large (200 edges, the panel's largest) | 25.19 | 0.37% |
| Remove Floating Pieces + Fill Holes 5,000 edges (only by API) | 25.21 | 0.27% |

- Fill Holes takes most holes away but hardly changes how the model looks: what is left between the model and the
  splats is its texture (colour, blur, photo seams), not its shape or holes.
- Fill Holes at 5,000 edges filled 3,958 holes and took about 39 s to show on load (about 10 s of it the fill
  textures); at 200, about 5 s. The holes left at 200 are the roof's scattered specks, which the Fill brush does.
- The Holes and Pieces lists show **Small** for a saved size that is none of theirs (one saved by API).
- The splats are not better everywhere: behind the house they are blurred with haze where the model is sharper.
- The measurement: of 216,865 splats, 47,882 are opaque, 9,448 opaque and flat (discs on a surface). On the roof,
  1,643 flat centres lie a median 10.5 cm from the model (90% within 28.5 cm); along the roof's normal, a median
  +3 cm, half within -3.8 to +12.2 cm, 80% within -12.5 to +19.7 cm. No offset to correct, but their spread
  (about 16 cm between the 25% and 75% marks) is larger than the roof's bumps: moving the surface toward them would
  add bumps, not take them away. A Match the
  Splats tool for geometry is not worth building on this data; the visual gap is texture, which needs the splats
  rendered onto the model's texture on a GPU (the browser or the splat node), a larger step for after the release.

**Built after the report (the user's choice, 2026-11-23: the list fix and a larger Fill Holes):**

- Fill Holes gets **Very Large** (1,000 edges). Between 200 and 2,000 edges the model's fills grow by only 18, its
  widest holes, which take most of the texturing time.
- The Holes and Pieces lists show a saved size that is none of theirs as **Other** (up to or under its number).
- The wide fills' and clones' textures (meshEdits.js `cloneParts`) made faster, texel for texel the same (a
  checksum of every part's texels compared on the check task at 200, 500, 1,000, 2,000 and 5,000 edges): the source
  patch's gaps filled layer by layer instead of passes over the whole patch, a face's corner uvs read once, not at
  every texel, the part's own colour worked out only where the feather shows it, a fill's source found once, the
  face grid's cells keyed by number. In Node (Update the Model's path), `cloneParts` went from 3.9 s to 2.7 s at 200
  edges, 7.6 to 5.1 s at 1,000 and 8.5 to 5.6 s at 5,000; in the editor's worker at 5,000, 10.4 to 8.1 s (its
  texture reads, through canvas tiles, are now most of what is left).
- Then (the user's request, 2026-11-23): Fill Holes' and Remove Floating Pieces' sizes are a field (SizeField.jsx:
  a number typed, taken on Enter or when left, 1 to 5,000 edges or 100,000 triangles, or a suggestion picked from
  the menu beside it, which opens upward when the panel has no room below), replacing the lists and their Other. While
  the view works out the edits, the edit's name says "filling…" or "finding them…", and after 400 ms a badge over
  the view's top says "Showing the edits…" (quicker changes, a stroke's, show none).

### 19. Other trainers (research, 2026-11-24)

Asked: OpenSplat's results trail LichtFeld Studio's, Brush's and Nerfstudio's; could SplatMe train with other
trainers from WebODM's data, and what would it take? That claim is the user's; no comparison on aerial data was
found in any primary source, so it is to be measured on the check task before anything is built.

What a trainer gets today: WebODM's export (COLMAP binary model in `sparse/0`, JPEGs in `images/`; camera models
RADIAL, SIMPLE_RADIAL, OPENCV, FULL_OPENCV, OPENCV_FISHEYE, distorted), SplatMe's sky masks (`masks/<image
name>.png`) and, to continue, `resume.ply`. The node's HTTP API is trainer-neutral. What is OpenSplat's: the node's
command line, OPTIONS and step-line parser (`node/splatnode.py`), the Dockerfile, and in the plugin the Quality
presets and their times, the stage table and Grow Until (OpenSplat's schedule), and the trained steps read from
the `.ply`'s "Generated by opensplat" comment (`training.py` TRAINED_STEPS).

Findings (subagents read each repo at its current commit through `gh`; licences, releases, last commits and
LichtFeld's flags checked again 2026-11-24; nothing was built or run):

- **LichtFeld Studio** (MrNeRF/LichtFeld-Studio, GPL-3.0 with an NVIDIA library exception): v0.5.4.3 released
  2026-11-23, about weekly releases, 1,572 commits since 2026-08-24, mostly by its owner; issues answered. Headless
  (`--headless -d <dataset> -o <out> --export ply`), handles SIGTERM, retries an iteration that runs out of memory,
  exits 1 on failure. Reads the model at the dataset's root, `sparse` or `sparse/0`, all COLMAP camera models;
  distorted cameras need `--gut` (trained as they are) or `--undistort`. Masks: `--mask-mode ignore`, white kept,
  `<image name>.png` matches ours. Continues from a `.ply` with `--init` (a new schedule, not a true resume). Writes
  an INRIA `.ply` (with normals, and a provenance comment unless `--no-provenance`). Exposure handling for drone
  surveys: `--bilateral-grid`, `--ppisp`, `--exposure-correction`; strategies mcmc, mrnf (default), igs+; Gaussians
  capped by `--max-cap` (the research read 1,000,000 as its default; the spike's default run, strategy mrnf, grew to 5,000,000). Against it: no Linux binaries or image (build from a pinned commit:
  C++23, GCC 14, CMake 4, vcpkg with about 30 ports), a default build targets only the GPU it sees (a Docker build
  needs `-DBUILD_CUDA_PTX_ONLY=ON` or `-DBUILD_PORTABLE=ON`), a TTY-style progress bar every 100 steps, a fast-moving
  CLI (output samples to capture again on every pin), Blackwell reports but no test matrix, `--max-width` 3840 by
  default. Unknown until tried: whether its `.ply` stays in the dataset's coordinates.
- **gsplat** (nerfstudio-project/gsplat, Apache-2.0, mostly NVIDIA engineers): last release 1.5.3 (2025-07-04),
  4 commits since 2026-08-24, the last 2026-09-19. Its `simple_trainer.py` is an example, not a service: no resume,
  no mask files, FULL_OPENCV refused, world space normalised unless told not to, no wheels for sm_120 (build the
  kernels for 12.0). As a library it has MCMC, anti-aliasing and bilateral-grid/PPISP exposure handling: our own
  small trainer on it would be the option with the most control, and the most code to own.
- **Nerfstudio / splatfacto**: no commits since 2025-07-29, last release v1.1.5 (2024-11-11), official image CUDA
  11.8 (no RTX 50). Not a candidate.
- **Brush** (Apache-2.0): last release v0.3.0 (2025-09-14); distortion, masks and the headless binary only on
  `main`, dependencies on the author's git forks, out of memory is a panic, no per-step output without a TTY, a
  silent fall back to the CPU's Vulkan, one maintainer mostly not answering. Not a candidate now.

The lift, if LichtFeld Studio is chosen (each a phase, planned with the user first):

1. A spike: LichtFeld built headless in a container on this machine, trained on the check task beside OpenSplat
   (same photos and Image Size), compared in the 3D view, with times and GPU memory; its `.ply` checked in
   `splat-tools`, Crop to Boundary and the editors, and its coordinates against the task's. Decides the rest.
2. A trainer-neutral node: `/info` says the trainer and what it supports (options, masks, continuing); the job
   record carries the trained steps; the plugin reads them instead of OpenSplat's comment and shows only the
   options the node's trainer has. No change for OpenSplat nodes.
3. A LichtFeld node image beside the OpenSplat one (its Dockerfile, its adapter in `splatnode.py`: command,
   options, masks, `--init`, output parser against captured samples, failure tests; the exposure correction is not baked: section 22's 3a), built and pushed by the
   release workflow, chosen in `splatnode.sh install`. GPL-3.0 binaries in a published image need its source
   offered (the pinned commit and build recipe).
4. The plugin's per-trainer Quality presets and times, measured, and the docs.

Open decisions: one trainer per node (chosen at install) or several nodes, one per
trainer, chosen per training; whether OpenSplat stays the default.

#### The spike's plan (decided with the user, 2026-11-24)

- **Dataset:** the training zip SplatMe sends for the check task (217 photos, Image Size 1,600, sky masks), made
  with the plugin's own code on the dev stack, which runs only for that; the check task is read, not changed.
- **Build:** LichtFeld Studio v0.5.4.3 (its commit pinned), headless, `-DBUILD_CUDA_PTX_ONLY=ON`, CUDA 12.8, in a
  scratch container; the Dockerfile kept on the branch in `dev/lichtfeld/` for phase 3. No change to `splatme/` or
  `node/`.
- **Runs** (the user's choice: LichtFeld's defaults only): 30,000 steps each, one at a time on the RTX 5060, same
  photos and masks, every 8th photo by name held out of both. OpenSplat at the node's pin on a copy of the dataset
  without those photos; LichtFeld with `--eval` (its every-8th split, checked to be the same photos), photos
  undistorted (`--undistort`, as OpenSplat does). Recorded for each: time, peak GPU memory, Gaussians.
- **Comparison** (the user's choice: visual and numeric): both `.ply` scored by `LichtFeld-Studio eval` on the
  held-out photos (PSNR, SSIM, LPIPS, same settings for both, calibration correction off or both scores given),
  and screenshots from the same views in a headless browser.
- **Checks:** each `.ply` through `splat-tools`, uploaded to a throwaway copy of the task (deleted afterwards):
  where it sits against the point cloud, Crop to Boundary, Edit Splats.
- **Result:** recorded here, with a recommendation on phases 2 to 4.

#### The spike's results (2026-11-24)

The image: `dev/lichtfeld/Dockerfile` (LichtFeld's own CI steps, PTX-only from SM 7.5) built in 12 minutes of
compiling, 22.8 GB unslimmed. The dataset had no sky masks (the sky model found no sky in the check task's
photos). The machine was idle (GPU 1,135 MiB used before each run). Scored by `LichtFeld-Studio eval` on the 28
held-out photos; the page with every photo side by side is `ignored/spike-lichtfeld/index.html` (local only:
aerial photos of a real site).

| | OpenSplat | LichtFeld .ply | LichtFeld + PPISP |
|---|---|---|---|
| PSNR (higher is better) | 27.01 | 24.45 | 27.76 |
| SSIM (higher is better) | 0.753 | 0.767 | 0.775 |
| LPIPS (lower is better) | 0.340 | 0.257 | 0.255 |
| Best LPIPS, of 28 photos | 0 | 7 | 21 |
| Training (30,000 steps) | 25 min 38 s | 50 min 17 s, its two evaluations included (about 12.5 and 4 min) | same run |
| Peak GPU memory above idle | 5,615 MiB | 5,148 MiB | same run |
| Gaussians, model file | 303,981, 75 MB | 5,000,000 (its cap), 1,240 MB | same, plus PPISP data |

- "LichtFeld .ply" is the exported model scored as it is: what SplatMe would show. "+ PPISP" is LichtFeld's own
  evaluation, which applies its learned exposure correction to each held-out photo (from the nearest training
  photos); a plain .ply viewer does not. Without it the model renders about 2.4% brighter than the photos (mean
  bias +0.024, -0.007 with it), which costs PSNR (sensitive to colour shifts) more than SSIM and LPIPS (structure,
  perceived detail): on those it beats OpenSplat even as a plain .ply.
- Its model is 16 times OpenSplat's in Gaussians and file size. A lower `--max-cap` trades some of the detail
  for size: not measured.
- Images: both trained on the export's 1,600 px JPEGs, neither scaled them further (OpenSplat's downscale 1 and
  no downscale schedule at the pin; LichtFeld's resize 1, max width 3,840), both undistorted them. OpenSplat then
  re-encodes each photo as a JPEG at quality 95 for its image cache (`image_store.cpp`), so it trains on a second
  JPEG; LichtFeld caches the decoded pixels (read in its loader, not run).

In WebODM, on a throwaway copy of the check task (deleted afterwards), with SplatMe's own code:

- **Coordinates kept:** LichtFeld's Gaussians sit in the same frame as OpenSplat's and the point cloud (medians
  within about a metre, the same extents): no normalisation to undo.
- **Crop to Boundary:** 2.3 s, 2,172,363 of the 5,000,000 outside the boundary (OpenSplat's: 0.3 s).
- **splat-tools:** 59 s, a 189 MB `.rad`, about 1.8 GB of memory at its peak (OpenSplat's: 5 s, 13 MB).
  WebODM's 3D view shows it, where the point cloud is.
- **Edit Splats:** SplatMe's large-model notice asks first (1.2 GB, 5,000,000 splats); with Load Anyway it loads
  in 57 s (16 s downloading), 1.9 GB of JavaScript heap, and hides the cropped splats as it should.
- **Found:** SplatMe reads a model's steps only from OpenSplat's header comment (`TRAINED_STEPS`), so a LichtFeld
  model is not offered to Edit Splats or Continue (`training.editable`, `trained_steps`). LichtFeld's own comment
  (`comment lichtfeld_provenance {...}`) carries `"iteration":30000`: phase 2 reads either, or the node says it.
  For the check, the copy's header comment was rewritten to OpenSplat's form.
- Kept, local only: `ignored/spike-lichtfeld/samples/` (both trainers' output as captured, LichtFeld's
  `training_config.json`, the timings).

**Recommendation:** LichtFeld Studio as a second trainer (the user, 2026-11-24: "a great candidate, proceed").
Phases 2 to 4 as listed above, with these to decide when phase 2 is planned: its default `--max-cap` (5,000,000
makes a 1.2 GB model and a slow Edit Splats; a lower cap to be measured against its scores), whether PPISP's
correction can be baked into the exported `.ply` (WebODM's viewer cannot apply it; without it the model is about
2.4% brighter than the photos), one trainer per node or a choice per training, and whether OpenSplat stays the
default.
- Its progress bar needs a terminal (`-t`) to print while it trains; its first 200 steps include compiling its
  GPU code (PTX); LPIPS needs its weights downloaded once (not with `--no-download`).

#### Decisions after the spike (the user, 2026-11-24)

- **One trainer per node**, chosen when the node is installed. **OpenSplat stays the default** for now.
- **LichtFeld's Gaussian cap is to be measured** (the user: the comparison is skewed, OpenSplat's model has only
  303,981). Why OpenSplat's is small, from its code at the pin (`model.cpp` `densifyAndPrune`, not measured further):
  it started from the export's 405,004 points and ended with fewer. WebODM's fork clones or splits a Gaussian only
  when its gradient passes the threshold *and* more than 5 photos' high-error pixels point at it (an importance
  score, hard-coded at 5), once every 500 steps (`--refine-every`) until step 15,000, and each round removes half
  of the near-transparent ones. Its own cap (`--max-gaussians`, 5,000,000) was never reached: the growth rule is
  conservative, not capped. Its knobs: `--loss-thresh` (0.1; lower counts more pixels as high-error),
  `--refine-every`, `--no-edge-guidance`. A fair comparison: LichtFeld capped at about OpenSplat's count and at a
  few sizes above it, and OpenSplat grown more (a lower `--loss-thresh`), each scored as the spike was. The user
  (2026-11-24): one LichtFeld run at 300,000 first; every run's numbers (not its images) are kept in
  `dev/benchmarks/check-task.json` for the presets, made with the `trainer-benchmark` skill.

  **The 300,000 run (2026-11-24)**, scored as the spike was (same 28 held-out photos):

  | | OpenSplat | LichtFeld 5M | LichtFeld 300k |
  |---|---|---|---|
  | PSNR, the `.ply` as shown | 27.01 | 24.45 | 22.77 |
  | SSIM | 0.753 | 0.767 | 0.664 |
  | LPIPS (lower is better) | 0.340 | 0.257 | 0.446 |
  | PSNR / LPIPS with its exposure correction | | 27.76 / 0.255 | 24.56 / 0.445 |
  | Time (LichtFeld's include two evaluations) | 25 min 38 s | 50 min 17 s | 23 min 55 s (training 22 min 55 s) |
  | GPU memory above idle | 5,615 MiB | 5,148 MiB | 1,930 MiB |
  | Gaussians, file | 303,981, 75 MB | 5,000,000, 1,240 MB | 300,000, 74 MB |

  Capped at OpenSplat's size, LichtFeld's default strategy (mrnf) is much worse than OpenSplat on every score. Why,
  from its log: the export's starting cloud has 405,004 points, above the cap, so it was already at 300,000 by step
  100 and could not grow or move Gaussians to where detail is missing (the cap only stops growth; it does not
  redistribute). OpenSplat started from the same points and pruned and grew its way to 303,981. A cap below the
  starting cloud is therefore no fair test of mrnf. Not run yet: a cap well above the start (1,000,000 to
  2,000,000), and LichtFeld's `mcmc` strategy, which is built to work within a fixed budget by moving Gaussians.
  Its exposure correction still matched the photos' brightness (bias -0.007 with it, +0.023 without), as in the
  spike.
- **Editing:** a LichtFeld `.ply` already loads and edits in Edit Splats (the spike); only SplatMe's read of the
  trained steps (`TRAINED_STEPS`) keeps it from being offered. Phase 2 fixes that.
- **Continuing**, two ways in LichtFeld (its `argument_parser.cpp` at the pin; neither run yet):
  `--init <ply>` starts a new schedule from any `.ply` (SplatMe's `resume.ply` as today, so no API change, but its
  learning rates start again and the optimiser's state is lost); `--resume <checkpoint.resume>` continues with the
  optimiser's state, from the checkpoints it writes at its save steps (7,000 and 30,000 by default). The node would
  have to keep that checkpoint (several times the model's size with 5,000,000 Gaussians: not measured), and whether
  a finished run can be resumed for more steps is to be tried. Start with `--init`; `--resume` only if `--init`'s
  scores fall short.
- **The exposure correction ("PPISP")**: neither viewer applies it. WebODM's 3D view and SplatMe's Edit Splats both
  draw the Gaussians' own colours with Spark; the correction is per photo (a brightness per photo, a colour
  correction per photo, vignetting per camera), applied after rendering, so a new view has no photo to take it from
  (LichtFeld's eval uses the nearest photo). The spike's default run had it from `use_exposure_correction`
  (on by default; PPISP's machinery with the tone curve off), not `--ppisp`; `--no-exposure-correction` turns it
  off. Ways to show it:
  1. **Train with it off**: the Gaussians then match the photos' brightness themselves; nothing to bake, no code.
     What it costs in detail is to be measured.
  2. **Bake an average appearance into the `.ply`** after training (our code: LichtFeld has no such export at the
     pin): the average brightness is an exact gain on the colour coefficients; the colour correction (a homography
     in red, green and intensity, intensity kept) only approximately, as a fitted 3 x 3 matrix; vignetting, a lens
     artefact, is dropped. Needs LichtFeld's PPISP parameters read from its checkpoint or sidecar (a binary format,
     version 2 at the pin: to be read, and captured again on each pin). Works in both viewers.
  3. A colour pass in Edit Splats only: WebODM's 3D view cannot have one without a change to WebODM, so the two
     would disagree. Not proposed.
  **Decided (the user, 2026-11-24): bake (2) first**, so LichtFeld's processing is supported to the fullest, as
  OpenSplat's is. **Then dropped (the user, 2026-11-24)**, on phase 3a's finding (section 22): LichtFeld already
  keeps its model at the photos' mean exposure and colour, and the brightness is the lens vignetting it removed.

### 21. A trainer-neutral node (built 2026-11-24, branch trainer-neutral)

Phase 2 of section 19: the node and the plugin stop assuming OpenSplat, with no change for an OpenSplat node's
users. LichtFeld's own adapter, image and presets are phases 3 and 4.

**The node** (`node/splatnode.py`, VERSION 0.3.0, so the release builds a new image):
- What is OpenSplat's moves into one adapter: its command line (`--resume` for a continued job), OPTIONS, the
  step-line and out-of-memory patterns, `--version`. The node picks the adapter from `SPLATNODE_TRAINER_KIND`
  (default `opensplat`; the image sets it); an unknown kind is a start-up error that names the kinds there are.
- `/info` adds `"trainer_kind"` (`"opensplat"`) and `"supports": {"masks": true, "continue": true}`; `"trainer"` (the
  version string) and `"options"` stay as they are.
- A completed job's record carries `"trained_steps"` (the steps it ran to).
- Fails safely as before: no new loop, wait or state. The adapter's parsing is tested against the captured
  OpenSplat samples, as now; an unknown `SPLATNODE_TRAINER_KIND` has a test.

**The plugin**:
- `trained_steps` reads the steps from the trained options SplatMe keeps beside the model (`steps`, now with the
  trainer's kind as `_trainer`), and falls back to OpenSplat's header comment for models of SplatMe 0.1 to 0.4
  (and LichtFeld's provenance comment, `"iteration"`). Edit Splats is then offered for any trainer's model.
- The node's kind and what it supports reach the pages with its ranges (`check`, `automation?ranges=1`); a node
  older than 0.3.0 (no `trainer_kind`) counts as OpenSplat with masks and continuing.
- **Continue From Step** (the Train Splats dialog, SplatMe → Tasks) is offered only for a model trained by the
  node's current trainer (the user, 2026-11-24); otherwise the dialog says the model came from another trainer and
  offers a fresh training. Edit Splats is unaffected. A model with no `_trainer` (before 0.5) counts as OpenSplat's.
- **Saved options the node lacks** (SplatMe → Settings' automatic training, a task's Change dialog, a Continue's
  model options): the training runs without them, and its status line and log name each one skipped (the user,
  2026-11-24). The forms (Train Splats, Change, New Task With Splats' panel, SplatMe → Settings and Administration
  → SplatMe) hide the fields the node lacks, and saving them clears those options. A value out of the node's range
  is still refused.
- What is written for OpenSplat's schedule (the Quality presets' times, the stage table under Steps, Grow Until's
  and Steps' hints, the steps warnings) is shown only with an OpenSplat node; with another trainer, Steps shows
  without them until phase 4 gives that trainer its own.
- Ignore Sky is offered only when the node supports masks.

**Tests**: node (adapter selection, `/info`, `trained_steps` in the record), Django (`trained_steps` from the
options and from each comment; Continue refused across trainers; skipped options and the note; an old node's
`/info`), Jest (fields and texts by trainer kind). Live: an OpenSplat training and a Continue on the dev stack's
node 0.3.0, and the pages with a stand-in node whose `/info` says another trainer.

**Docs**: the API page (`/info`, the job record), Using SplatMe (Continue's rule), the node's page (the kind).

Built as planned: `node/splatnode.py` (the `OpenSplat` adapter, `TRAINERS`, node 0.3.0), `training.py`
(`trained_steps`, `trained_kind`, `node_view`, `skipped_options`), `api.py` (`check`'s and `automation`'s `node`),
`trainingView.js` (`trainerView`, `continueState`), the forms and `options.html`. Tests: node (kind, `/info`,
`trained_steps`, an unknown kind), Django (7: skipped options and Ignore Sky, the check's node, saved options
cleared, steps from options and either header, Continue across trainers), Jest (5). Live on the dev stack: an
OpenSplat training (3,000 steps) and a Continue (to 4,000) on node 0.3.0, Edit Splats offered; the Train dialog,
SplatMe → Settings and Administration → SplatMe with the node's answer replaced by a LichtFeld node's. The "log"
of a skipped option is WebODM's log (`app.logger`): the trainer's log is the node's. The plugin still asks for
node 0.2.3 at least (`CURRENT_VERSION`): 0.3.0 adds nothing an OpenSplat user sees.

### 22. The LichtFeld node (planned 2026-11-24)

Phase 3 of section 19: a second node image that trains with LichtFeld Studio, chosen when the node is installed
(one trainer per node, section 19's decisions), on phase 2's adapter (section 21). The default values for
OpenSplat and LichtFeld are set from comparisons with the `trainer-benchmark` skill before the release (the user,
2026-11-24), not in this phase.

**Decided with the user (2026-11-24):**
- SplatMe's forms offer, for a LichtFeld node: **Steps**, **Max Gaussians** (`--max-cap`), **Strategy**
  (`mrnf`, `mcmc`, `igs+`), **Exposure Correction** (on or off; not baked into the model: 3a) and **SH Degree**.
- ~~A bake that fails keeps the model as LichtFeld exported it~~: no bake (3a's finding, below).
- The release workflow builds and pushes the second image (`ghcr.io/winuxnomacs/splatme-node-lichtfeld`) under the
  same rules as the OpenSplat one: on a tag, only for a node version not yet published, its inputs' hash checked,
  `latest` moving only forward; a run by hand builds it without pushing.

**Found while planning (LichtFeld's code at the pin, not run):** its exposure correction's parameters (a brightness
and a colour correction per photo, vignetting per camera) are kept only in its project file (`project.licht`, a
binary container); the standalone `.ppisp` file is a legacy import and is not written by a headless run, and its
Python API exposes the settings, not the learned values. Its binary needs about 90 shared libraries (its own
`liblfs_*`, vcpkg's, CUDA's runtime and cuRAND); its progress prints only to a terminal.

**3a's finding (2026-11-24, from LichtFeld's code at the pin and the spike's own log; nothing new trained):**
LichtFeld already keeps its model at the photos' average appearance. During training it subtracts the mean over
the photos from every photo's exposure and colour correction (`PPISP::project_mean`, called from `trainer.cpp`),
and its log at both evaluations says so: "PPISP drift: mean_exposure_ev=-0.000000 max_abs_color_offset_mean=
0.000000". Baking the average exposure and colour into the `.ply` would change nothing. What makes the exported
model brighter than the photos is the **vignetting** it learned per camera (the lens darkening towards the edges,
which it applies to its renders when comparing them with the photos): the spike's final values (alpha0 about
-0.48, alpha1 -0.48, alpha2 -0.14 per channel, `ppisp_math.cuh`'s falloff) darken a 1,600 x 1,200 photo by 7.5% on
average (factor 0.925; 0.74 in the corners, 1.0 in the middle). At the photos' typical brightness that is the
+0.024 bias measured, so the model is the scene without the lens's vignetting, and the 2.4% is the photos'
artefact, not the model's. The per-photo part of the correction (each photo's own exposure and colour, which lifts
LichtFeld's evaluation from PSNR 24.45 to 27.76) is by nature per photo: no viewer can show it for a new view.
Its tone curve was not trained (identity). **Decided (the user, 2026-11-24): no bake.** The model is exported as
LichtFeld writes it: the scene without the lens's vignetting, which is what a viewer should show. The reader, the
bake and their failures leave the plan; Exposure Correction stays an on/off option, and the docs say why
LichtFeld's model looks a little brighter than the photos' edges.

**Steps** (each on its own branch, tested, then merged):

- **3a. Reading the exposure correction**: done, no code (the finding and decision above).
- **3b. The image**, built 2026-11-24 (branch `lichtfeld-image`): `node/lichtfeld.Dockerfile`, 1.4 GB (the
  OpenSplat node's is 10.4 GB). The build stage ends with LichtFeld's own install rules (`cmake --install`) plus the
  four libraries they leave behind (its RmlUi, OpenMesh, Vulkan) and CUDA's runtime, cuRAND and nvJPEG; the runtime
  stage is the OpenSplat node's base (CUDA 12.8.2 base, pinned) with Python and GTK's libraries. Both stages fail the
  build when `ldd` finds a library missing. Checked: a 1,000-step headless training in it as its unprivileged user,
  and `LichtFeld-Studio eval` (the benchmark skill now uses this image; `dev/lichtfeld/Dockerfile` is gone). Its GPU
  code is built on first run (207 s for 200 steps, 72 s with the cache kept), so `CUDA_CACHE_PATH` is on the node's
  volume (200 MB). LichtFeld's licence and exception are in `/opt/lichtfeld`. Not yet: the node's adapter (3c), so
  the image's node does not start until then. Planned as:
  `node/lichtfeld.Dockerfile`: `dev/lichtfeld/Dockerfile`'s build as its first stage, then a
  runtime stage from CUDA 12.8's runtime image with only the binary, its libraries (found with `ldd`), Python 3
  and `splatnode.py`; `SPLATNODE_TRAINER_KIND=lichtfeld`. Base images pinned by digest, LichtFeld and vcpkg
  by commit. GPL-3.0: LichtFeld's licence in the image, its source offered (the pinned commit and this recipe) in
  the image's labels and the docs. Its size measured.
- **3c. The adapter**, built 2026-11-25 (branch `lichtfeld-adapter`): as planned below, with two findings. LichtFeld
  prints a progress redraw only every 100 steps and no line end until the next one, so the node also reads the
  unfinished line for the step (else progress lagged one redraw); a completed job's step is set to its steps (no bar
  for the last ones). LichtFeld's home (its logs of every run) is the job's folder. Output samples in `node/tests`:
  three real runs (a training, a failure, a SIGTERM stop) and an out-of-memory sample composed from its messages,
  since this GPU under WSL spills into the computer's memory instead (two trainings at once and 4,032 px photos at a
  50,000,000 cap only slowed down). Tests: 14 against a stand-in that refuses to run without a terminal, 6 against
  the samples. Live, the node in the image on the check task: 500 steps (`mcmc`, a 500,000 cap), continued to 800
  (`--init`, 300 steps trained, progress from 600), and 200 steps with a white mask per photo ("Found 217 masks",
  mask mode ignore, nothing excluded). Planned as:
  (`LichtFeld` in `splatnode.py`): `--headless -d <dataset> -o <out> --export ply --undistort
  --log-level info`, plus `-i`, `--max-cap`, `--strategy`, `--sh-degree`, `--no-exposure-correction` from the
  options; `--mask-mode ignore` when the zip has masks; `--init resume.ply` to continue (a new schedule: the
  plugin sends the model's steps with the job, `resume_steps`, and the node trains `steps - resume_steps`). Run
  under a pseudo-terminal (`pty`, standard library) so its progress prints, parsed against output captured from
  the pinned build (progress, an out-of-memory retry, a failure); its exported `splat_<steps>.ply` becomes the
  job's model. Options gain two kinds: a choice (Strategy) and on/off (Exposure Correction), described in
  `/info`.
- **3d. `splatnode.sh`**, built 2026-11-25 (branch `install-trainer`): `install --trainer opensplat|lichtfeld`
  picks the image (`ghcr.io/winuxnomacs/splatme-node` or `-lichtfeld`, `latest`; `SPLATNODE_IMAGE` still
  overrides) and writes `SPLATNODE_TRAINER_KIND` to `.env` beside the image; `upgrade` and `connect` keep both (a
  `.env` from before gets `opensplat`); install's last line and `status` name the trainer from `/info`, or the
  installed one when the node does not answer; uninstall gives the image's size from Docker instead of "6.6 GB".
  Checked on a throwaway WebODM (`smz-*`, SplatMe 0.4.0+ installed) with the LichtFeld image: an unknown trainer
  refused before anything is written, the published image chosen when none is named (not yet on ghcr.io: the pull
  fails and the install is undone), install connecting SplatMe, upgrade and connect keeping it, status with the
  node up and stopped, uninstall. Finding: the image named its trainer "LichtFeld Studio 06c9a04 (06c9a04)", as
  LichtFeld's version comes from `git describe` and the shallow fetch had no tag; the Dockerfile now fetches the
  release tag too (`LFS_TAG`) and fails the build unless `git describe` gives it. Docs: Getting Started, Install,
  The Splat Node (a Trainers section), the admin page's setup text. Planned as: `install --trainer lichtfeld`
  (default `opensplat`), kept in `~/splatnode/.env`; `upgrade` keeps it; `status` names the trainer; another
  trainer is a new install.
- **3e. The plugin**, built 2026-11-25 (branch `lichtfeld-forms`): `training.py` knows two more option kinds
  (Strategy a choice, checked against the node's `choices`, or only its form when the node does not answer;
  Exposure Correction on/off) and sends `resume_steps` (the model's steps) on Continue when the node lists it,
  asking the node's `/info` as the job is sent. The forms (OptionsFields, `options.html`) gained SH Degree (for
  either trainer: phase 2's rule shows a field whenever the node has its option, and OpenSplat has 1 to 3),
  Strategy (the node's choices) and Exposure Correction (checked by default, LichtFeld's own; only Off is sent).
  The stand-in node now refuses an option its trainer lacks, as the real one does. Live, with a LichtFeld node
  beside the dev stack and a copy of the check task: the Train dialog's fields (no Grow Until, no steps table), a
  500-step training sent as `strategy=mcmc&exposure_correction=False&sh_degree=2&max_gaussians=300000`, Continue
  to 800 sent `resume_steps=500`, Settings' save and reload. Found and fixed: the Train dialog's check, answered
  after the user typed, reset Steps and Image Size to the defaults (a live run trained 30,000 steps for it).
  Planned as: the forms' new fields (Strategy a select, Exposure Correction a checkbox, SH Degree and Max
  Gaussians numbers), shown when the node has them (phase 2's rule), in OptionsFields and `options.html`; the
  options' new kinds checked in `parse_options` and `optionsFromForm`.
- **3f. The release**, built 2026-11-25 (branch `release-lichtfeld`), as planned below except the trainer source label is on both images (OpenSplat's commit too, from its Dockerfile's `ARG`). Checked here: the YAML parses, its shell steps pass `shellcheck`, the naming step gives both images' names, version 0.3.0 (not yet on ghcr.io, so both build), inputs hashes and source links, and a local build with the LichtFeld labels shows them. Still to measure: the first run by hand on GitHub. Planned 2026-11-25 (decided with the user: a matrix, a shared version, both must build):
  `release.yml`'s node job becomes a matrix over the two images (`opensplat`: `node/Dockerfile`,
  `splatme-node`; `lichtfeld`: `node/lichtfeld.Dockerfile`, `splatme-node-lichtfeld`), `fail-fast: false`, every
  step as today per image: the tag's version check, the published version skipped, its inputs' hash compared
  (the image's Dockerfile and `splatnode.py`), `latest` moving only forward, room made on the runner, a run by
  hand building without pushing. Both images carry `splatnode.py`'s `VERSION`: a change to either Dockerfile needs
  a new one, which builds both. The plugin's release and the docs wait for both (`needs: node` waits for every
  matrix entry), so `--trainer lichtfeld` never installs an image not yet published. The LichtFeld image's labels:
  description "LichtFeld Studio on an NVIDIA GPU", licences `AGPL-3.0-only AND GPL-3.0-or-later` (SplatMe's node
  and LichtFeld; its NVIDIA exception is in the image, `/opt/lichtfeld`), and a `splatme.trainer.source` label with
  LichtFeld's repository at the pinned commit (the source offer; the recipe is `org.opencontainers.image.source`).
  The OpenSplat image's licence label stays `AGPL-3.0`. No new trigger (the repository is public: minutes are
  free). Not checkable here (no `actionlint` or `act`): the YAML is parsed and its shell steps run through
  `shellcheck` where installed; then the user pushes and runs it by hand (no publish ticked), which measures the
  LichtFeld build on a 4-core runner (12 minutes on this machine for the spike's build; vcpkg's ports build from
  source on every run). If it is too slow or runs out of disk, a vcpkg binary cache is the follow-up, planned
  then. Docs: `CLAUDE.md`'s release rule names both images.

- **3g. The docs**, built 2026-11-25 (branch `lichtfeld-docs`), as planned below. LichtFeld's code was read at the
  pin (`ignored/LichtFeld-Studio`), and the pages checked rendered. **Found in its code, and decided with the user
  (2026-11-25):**
  1. Exposure Correction is LichtFeld's default for MRNF only (MCMC and IGS+ start from defaults with it off), but
     the forms showed it ticked for every strategy, and only Off was ever sent, so MCMC and IGS+ never had it.
     Fixed here: the box follows the strategy's default until changed (`exposureDefault`, `exposureChecked` in
     `trainingView.js`; `options.html` the same) and the value is sent when it differs from that default.
     Checked live with a LichtFeld node beside the dev stack (writes intercepted, nothing saved): Settings and the
     Train dialog untick for MCMC and IGS+, keep a changed box, and send `exposure_correction: true` for IGS+
     ticked and `false` for MRNF unticked. Tests: Jest, Django.
  2. `-i` keeps LichtFeld's 30,000-step schedule (growing until 15,000, refining until 28,500); only
     `--steps-scaler` (which `-i` excludes) rescales it, so a 7,000-step training grows to its end. **To measure
     in the comparisons before the release**: 7,000 steps with `-i` and with `--steps-scaler`, scored on held-out
     photos; the docs describe `-i` until then.
  3. `--mask-mode ignore` (Ignore Sky) drops the sky's pixels but, unlike OpenSplat, pushes nothing there towards
     transparent; LichtFeld's `segment` modes do (`segment-and-ignore` reads a three-band mask). **To measure in
     the comparisons**: ignore against a segment mode on the check task, the sky and the scores.
  4. Not LichtFeld's: libtorch's download holds no licence file, so the OpenSplat image ships libtorch (BSD-3, with
     NVIDIA's cuDNN and cuBLAS) without its notices. For the user to decide (a `node/Dockerfile` change; 0.3.0 is
     not yet published, so no new VERSION).
  Planned 2026-11-25 (decided with the user: one page, as deep as OpenSplat's, a Licences and Source section):
  - **How It Works**: one page. Its shared parts stay (1. What Comes From WebODM; the result and what SplatMe
    does with it), then **With OpenSplat** (today's sections 2 to 5) and **With LichtFeld Studio**, as deep:
    preparing the scene, the starting model, one step, the schedule, each strategy (MRNF, the default; MCMC; IGS+),
    what Max Gaussians does in each, Exposure Correction (each photo's brightness and colour, each camera's
    vignetting, learned beside the model and not in it; why the model looks a little brighter than the photos'
    edges, 3a's finding), masks, and continuing (`--init`, a new schedule over the remaining steps). Read from
    LichtFeld's code at the pin (v0.5.4.3, `06c9a04`), cloned into `ignored/` for reference; numbers only from
    its code or a run. The footer names both pins.
  - **The Splat Node**: a **Licences and Source** section per image: its licences, where the licence files are
    in the image (`/opt/lichtfeld`: `LICENSE`, `LICENSE-EXCEPTION.txt`, `THIRD-PARTY-LICENSES.md`; OpenSplat's
    `LICENSE.txt`), the source (the trainer's pinned commit, vcpkg's commit, the Dockerfile that rebuilds it at the
    release's tag) and the `splatme.trainer.source` label; a pointer, not legal advice. The API table: `/info`'s
    `trainer_kind` (`opensplat` or `lichtfeld`) and option kinds (a range, choices, on/off); `POST /jobs`'s
    `strategy`, `exposure_correction`, `resume_steps` (LichtFeld only).
  - **Home and README**: SplatMe trains with OpenSplat or LichtFeld Studio; LichtFeld Studio in the thanks.
  - Not in this phase: the Quality presets' words and times for LichtFeld (they show only with OpenSplat); they
    come with the comparisons' default values.

**How it can fail, unattended, and what then** (each with a test that makes it happen, against the stand-in
trainer):
- LichtFeld runs out of memory: it retries an iteration itself; a run that still fails exits 1, and the node's
  out-of-memory pattern (from the captured sample) words the error.
- It goes silent (a hung GPU, or a pseudo-terminal that stops being read): the stall deadline stops it, as today.
- It exits 0 without a model, or with one named otherwise: the job fails with that reason.
- A full disk while exporting: the job fails with the reason.
- The pseudo-terminal can't be opened: the job fails with the reason (no silent fall back to a pipe without
  progress).

**Docs**: Getting Started and the node's page (choosing the trainer at install, the image, the GPU it needs, the
source offer), Using SplatMe (the new options), How It Works (Exposure Correction, and why the model is brighter
than the photos' edges), the API page, the changelog.

### 20. Steps from the number of photos (research, later)

Asked by the user (2026-11-24): research estimating the training steps from a task's image count. To come after
the LichtFeld Studio spike (section 19) and the feature work then planned; not planned in detail yet.

What it builds on and must answer, when it is planned:

- The Quality presets were measured as hardly depending on the number of photos (`trainingView.js`, from the
  2026-11-15 measurements on the 217-photo check task), but only on that one task: whether a large survey (the
  2,727-photo one) needs more steps for the same quality is open. Each photo is seen fewer times in a fixed
  number of steps as the count grows.
- Section 6 (Steps for an Image Size, proposed) measures the other axis, image size; the two may be one study
  (photos x Image Size x steps), scored on held-out photos as the spike does (LichtFeld's `eval` scores any `.ply`).
- The answer may depend on the trainer, if section 19 adds one: the study is run per trainer.
- What the user sees from it (a recommended Quality, a warning, a default) is decided after the numbers.

### 23. Editing ideas from LichtFeld Studio and Splatshop (proposed)

**Asked 2026-11-24**, from a research question (can LichtFeld Studio, Brush or nerfstudio's UI be used in or in
place of SplatMe's editor): no. LichtFeld Studio (GPL-3.0, C++23 with RmlUi, NVIDIA and CUDA 12.8+) and Splatshop
(MIT, C++ with ImGui and CUDA, an academic prototype, last commit 2025-06-21) are native apps; Brush (Apache-2.0,
Rust with egui, WASM and WebGPU, Chrome and Edge only) has no editing tools; nerfstudio's viewer (viser,
Apache-2.0) needs a Python websocket server and edits only an export's crop box. Their ideas are taken, not their
code. Sources: the READMEs of https://github.com/MrNeRF/LichtFeld-Studio (v0.5.4.3, 2026-11-23) and
https://github.com/m-schuetz/Splatshop, read through the GitHub API on 2026-11-24; the tools were not seen running.

**Proposed phases** (the order is the user's: E1 first; the rest to be ordered when planned):

- **E1. Clone patches that fill holes (first).** Splatshop's way (its README, "Delete and Duplicate"): select a good
  patch, duplicate it, move it over the hole, repeat with varied patches until the hole is covered; overlapping
  lighter and darker patches blend into a near-seamless transition. The copy itself covers the hole.
  - Builds on: the model's Clone Texture stamp (section 14, R6), which retextures the triangles under it and fills
    only the holes whose whole rim it covers; Fill Holes' detailed fills (R4), textured from a ring around the hole.
    Edit Splats has no edit that adds splats: every edit removes, restores or recolours (`edits.py`).
  - On the 3D model: a stamp that fills any hole it overlaps, partly covered or not, with a surface on the stamp's
    plane textured from the source, later stamps blending into earlier ones across the feather. Copying the source's
    triangles as they are would overlap the surface (z-fighting) where there is no hole.
  - On the splats: a Clone tool on Edit Splats: a source shape (box, sphere or lasso), its splats copied and placed
    (a move and a turn about the vertical, repeated), applied on the server after the removals, as the other edits
    are. Overlapping splats blend on their own, as in Splatshop. A turn also has to turn each splat's rotation and
    its spherical harmonics (f_rest): the first is simple; for the second, rotating the coefficients or dropping
    them on the copies is to be measured.
- **E2. A spherical brush on Edit Splats** (Splatshop, LichtFeld): a sphere on the surface under the pointer, so a
  stroke takes a floater in front of a roof without the roof, or the walls and ground behind it. The Brush now is
  a circle on the screen through to the back (`editShapes.js` `insideBrush`); the model's surface brush (R7) is the
  same idea on the mesh. LichtFeld's depth box (any tool limited to a depth range, so the Lasso need not cut through
  to the back) answers the same problem for the shapes.
- **E3. Floaters by value** (LichtFeld): a ring selection for large, transparent Gaussians, and a histogram of
  opacity and scale to choose them by value, beside Remove Floaters' fixed strengths (`edits.py`, `cKDTree`).
- **E4. Selections combined** (LichtFeld): Shift adds, Ctrl removes, Alt intersects; colour and sphere selection.
  SplatMe's edits are an ordered list of shapes (Remove, Restore, Keep Inside), not a selection: whether to add a
  selection model, or map these to the list (an intersection has no equivalent there), is a design question.
- **Not proposed: three-point alignment** (LichtFeld, Splatshop): for the reason Level Ground and Set North were
  dropped (section 10, 2026-11-19): a task's splats are in its projection, already level and north-up, and turning
  them would part them from the task's point cloud, mesh and boundary.

**Open decisions (for the user, when planned):**

- E1: on the 3D model, on the splats, or both, and which first.
- E1 on the splats: the copies' spherical harmonics when turned (rotated, or dropped to the base colour).
- E2: a sphere brush only, or a depth limit for every tool too.
- E4: a selection model, or shortcuts on the edit list.
- Which of E2 to E4 to build, and in what order.

### 24. OpenSplat's growth: the Brighton Beach sweep (done 2026-11-25: defaults kept)

**Why.** High (30,000 steps) ends at 303,981 Gaussians on the check task; LichtFeld's default ends at 5,000,000.
The user wants OpenSplat's presets nearer LichtFeld's counts (1 to 2 million at 30,000 steps), with OpenSplat's
own options only (no change to OpenSplat), measured on Brighton Beach first and confirmed with scores on the
check task.

**What limits the count today** (the check task's 30,000-step log, `opensplat-30k`; OpenSplat at e33f9dd):
turnover, not the number of rounds. The 28 growth rounds (every 500 steps, 1,000 to 14,500) each add 3,000 to
21,000 (clones and splits of Gaussians with more than 5 badly rendered pixels at `--loss-thresh` 0.1 and a fixed
gradient threshold) and remove 1,600 to 16,000 (half of those faded below 0.5% opacity, which the opacity reset
every 3,000 steps multiplies): net +32,000 over the whole growth, 405,004 to a peak of 437,100. The final prune
at step 18,000 (opacity under 10%) then removed 123,640 (28%), and three more took 9,000. Twice the rounds at
this rate would not reach 600,000.

**Decided with the user (2026-11-25):**
- LichtFeld Studio keeps its own defaults (its authors' choice). The docs gain guidance that a lower Max Gaussians
  gives smaller models that are easier to edit, and that, as with LichtFeld's desktop app, the GPU sets what a
  training can hold.
- Only OpenSplat's existing options are swept; its fixed constants (the gradient threshold, the 5-pixel rule,
  halving the faded, the final prune's 10%) are out of scope.
- GPU memory per preset waits for the numbers (this machine: RTX 5060 Laptop, 8 GB; under WSL a training that
  outgrows it spills into the computer's memory and slows down rather than failing, so time is watched too).
- Not in this sweep: Ignore Sky's mask mode for LichtFeld (3g's finding 3; no task with sky yet: tested when one
  exists), and LichtFeld's `-i` against `--steps-scaler` (3g's finding 2; still open for its short trainings).

**The options swept** (all OpenSplat CLI options; the node passes only `--densify-until` today, as Grow Until):
- `--loss-thresh` (0.1): a pixel counts as badly rendered above it. Lower means more Gaussians qualify each
  round: the one lever on what a round adds.
- `--densify-until` (15,000 at 30,000 steps; at most steps - 3,000 in the node): growing until 27,000 adds 25
  rounds and also skips the final prunes at 18,000 to 24,000 (they run only after growing).
- `--refine-every` (500): more rounds, each also removing half of the faded; its effect is not predictable.
- `--no-edge-guidance`, `--densify-from`, `--ssim-weight`: left at their defaults unless the first runs point at
  them.

**Dataset.** Brighton Beach (the ODM sample, 18 photos, `webodm-perf`'s `ignored/datasets/brighton_beach`)
processed as a task on the dev stack (GPU processing node, default options), in a project kept for benchmarks;
SplatMe's dataset built from it by the `trainer-benchmark` skill at Image Size 1,600, every 8th photo held out
(3 photos, so its scores are indicative only: the check task's 28 decide). Its id goes in memory beside the
check task's. A step costs about the same whatever the number of photos (it renders one photo), so a 30,000-step
run on it is not much shorter than on the check task (about 25 minutes): the first run measures it.

**Runs on Brighton Beach** (30,000 steps each, one at a time on a quiet GPU, the node's image
`splatme-node:dev`; each records the time, peak GPU memory, the final count, the count after every round from the
log, and the held-out scores):

| Run | `--loss-thresh` | Grow Until | `--refine-every` | Answers |
|---|---|---|---|---|
| B0 | 0.1 | 15,000 | 500 | the baseline on this dataset |
| B1 to B3 | 0.05, 0.03, 0.02 | 15,000 | 500 | what a round adds as the threshold drops |
| B4 | 0.1 | 27,000 | 500 | Grow Until alone, with the final prunes skipped |
| B5, B6 | the best two of B1 to B3 | 27,000 | 500 | the two together |
| B7 | B5/B6's best | 27,000 | 250 | more rounds |

A run that passes 2,500,000 Gaussians or doubles B0's time ends the series in that direction (the next lower
threshold is not run). About 3 to 4 hours in all, measured as it goes.

**Confirmation on the check task**: the best two or three settings (by count within 1 to 2 million and Brighton's
LPIPS and SSIM) trained at 30,000 steps and scored against `opensplat-30k` (PSNR 27.01, SSIM 0.753, LPIPS
0.340) and `lichtfeld-30k` (24.45, 0.767, 0.257). PSNR already favours OpenSplat; LPIPS and SSIM (sharpness) are
where more Gaussians should show.

**Tooling** (the `trainer-benchmark` skill, on a branch `growth-sweep`): `record.py` gains `--results <file>`
(Brighton's runs go to `dev/benchmarks/brighton-beach.json`, the check task's to `check-task.json` as today) and
`--growth` (the count after every round, parsed from OpenSplat's log against `ignored/spike-lichtfeld/samples/
opensplat-30k.log`'s lines); the skill's text says how to sweep OpenSplat's options. Models, photos and logs stay
in the scratchpad and are deleted afterwards.

**Then, with the user** (after the numbers, not before): each preset's values (High first; Fine and Standard
scaled the same way, Draft probably left as it is), the GPU memory a preset may need, and how the node passes the
new values: as options in `/info` (a node change, `splatnode.py` and its tests; 0.3.0 is not yet published, so no
new `VERSION`) or fixed in the presets the plugin sends. The presets' hints (time and GPU memory) and How It Works
follow the measured numbers.

**Brighton Beach, stage one (run 2026-11-25; `dev/benchmarks/brighton-beach.json`, branch `growth-sweep`):**

| Run | Gaussians | Peak while growing | Seconds | GPU MiB above idle | LPIPS (3 held out) |
|---|---|---|---|---|---|
| defaults | 823,327 | 1,109,638 | 1,727 | 3,171 | 0.510 |
| Grow Until 27,000 | 1,105,721 | 1,121,083 | 1,765 | 3,687 | 0.504 |
| `--loss-thresh` 0.05 | 1,148,076 | 1,541,264 | 1,801 | 4,402 | 0.502 |
| `--loss-thresh` 0.03 | 1,232,225 | 1,659,455 | 1,786 | 4,781 | 0.504 |
| `--loss-thresh` 0.02 | 1,301,245 | 1,737,974 | 2,178 | 4,811 | 0.496 |

The dataset does not show the check task's problem: OpenSplat's defaults grow its 76,203 starting points about
11-fold (splits outrun prunes each round, the opposite of the check task) until growth stops on its own near step
13,000, so Grow Until 27,000 gains only by skipping the final prune at 18,000 (265,312 removed with the defaults).
A lower threshold raises the count, flattening below 0.05; 0.02 took 26% longer. Its 3 held-out photos (PSNR
about 16 for every run) cannot tell the runs' quality apart. Not yet tested: with 189 photos each part of the scene
is seen only a few times between growth rounds (every 500 steps), against about 33 times with 15, which would
leave few Gaussians with enough pull to split. **Decided with the user (2026-11-25):** B5 to B7 are not run; the
sweep moves to the check task (Grow Until 27,000; `--loss-thresh` 0.05; both), scored on its 28 held-out photos.

**The check task (run 2026-11-25; `dev/benchmarks/check-task.json`; 28 held-out photos):**

| Run | Gaussians | PSNR | SSIM | LPIPS | Seconds | GPU MiB above idle |
|---|---|---|---|---|---|---|
| defaults (`opensplat-30k`, 2026-11-24) | 303,981 | 27.01 | 0.753 | 0.340 | 1,538 | 5,615 |
| `--loss-thresh` 0.05 | 325,768 | 26.94 | 0.752 | 0.339 | 1,676 | 5,633 |
| Grow Until 27,000 | 500,795 | 27.19 | 0.758 | 0.326 | 2,296 | 6,785 |
| both | 509,264 | 27.13 | 0.759 | 0.325 | 2,228 | 6,850 |
| LichtFeld, its defaults (`lichtfeld-30k`) | 5,000,000 | 24.45 | 0.767 | 0.257 | 3,017 | 5,148 |

On the check task the threshold hardly matters: at 0.05 the rounds add about as many splits as at 0.1 (only the
few clones double), so what holds back growth here is OpenSplat's fixed gradient threshold, not the importance
mask. Grow Until 27,000 is the one option that counts: rounds keep netting a few thousand to step 26,500, and the
final prunes at 18,000 to 24,000 (124,000 with the defaults) do not run. It gives 1.65 times the Gaussians, a
little better scores (LPIPS 0.340 to 0.326), 49% more time and 6.8 GB of GPU memory above idle (8 GB on this
machine). No combination of OpenSplat's options reaches 1 to 2 million on this dataset.

**Decided with the user (2026-11-25): OpenSplat's presets keep their defaults.** Grow Until 27,000's gain (LPIPS
better on all 28 held-out photos, by 0.014 on average; PSNR +0.18 dB) does not justify 49% more time and 6.8 GB
of GPU memory; a user who wants larger, sharper models installs a LichtFeld node instead. The sweep's tooling
(`record.py --results`, `--growth`) and its numbers stay. Still owed by this section: the docs' guidance that a
lower Max Gaussians gives smaller models that are easier to edit, and that LichtFeld gives larger, sharper ones.

### 25. Several splat nodes (asked 2026-11-25, planned 2026-11-26)

**The request (the user, 2026-11-25):** both kinds of splat node, OpenSplat and LichtFeld Studio, installed at the
same time, so a user chooses which node begins a splat. Refined the same day: whether an existing splat can be
retrained (continued) on a node depends on whether the splat has the data that node's trainer needs to continue,
not on which kind of node made it. A splat no installed node can continue can only be made again from the start,
on any available node.

**What it builds on (checked in the code, 2026-11-25):**
- SplatMe keeps one node: `node_url` and `node_token` in its global data store (`training.get_node`, `set_node`),
  set in the Splat Node panel (`templates/node.html`) on SplatMe → Settings and on Administration → SplatMe.
- A trained model already records the trainer that made it (`_trainer` beside its options; none means OpenSplat),
  and Continue already refuses a node of another kind or one whose `/info` says it cannot continue
  (`training.start`): a rule by trainer kind, which this phase replaces with one by the model's data.
- A job's record holds the node's `trainer_kind` but not which node: polling, Stop and the log always ask the
  current node. Changing the address during a training would lose it (not tried).
- `splatnode.sh` installs one node per folder and Compose project (`SPLATNODE_DIR`, `SPLATNODE_PROJECT`, `--port`),
  but every install joins WebODM's network as `splat-node` (two would share the name, and Docker splits connections
  between them) and `connect` overwrites SplatMe's one address and token.
- Making sky masks, cropping and Apply Edits run in WebODM's worker, not on the node: they are unaffected.

**What each trainer needs to continue a model** (read in their code at the pins, 2026-11-25; not yet run across
trainers):
- **OpenSplat** (`--resume`, `Model::loadPly`, e33f9dd) is strict about the file's form: binary little-endian, a
  third header line `comment Generated by opensplat at iteration <step>` (the step its schedule resumes from),
  then exactly `x y z nx ny nz`, the `f_dc_*` and `f_rest_*` properties, `opacity`, `scale_0..2`, `rot_0..3`. It
  reads positions and scales in the dataset's coordinates (its default, no `--center`), as it writes them.
- **LichtFeld Studio** (`--init`, `load_ply`, 06c9a04) reads any splat `.ply` by property name (`x`, `f_dc_*`,
  `f_rest_*`, `opacity`, `scale_*`, `rot_*`; normals and comments ignored) and starts a new schedule from it, so
  an OpenSplat model should load.
- LichtFeld's own export has the same properties, with zero normals and a `comment lichtfeld_provenance` line, so
  OpenSplat refuses it as it is. The data is all there: with its header rewritten (OpenSplat's comment with the
  model's steps, the properties in OpenSplat's order), OpenSplat may continue it.
- Both need the model in the same coordinates as the dataset SplatMe sends, which is the same task's for either.
- Checked with real runs in 25a (they do not gate it, the user's decision): LichtFeld continuing an OpenSplat model, OpenSplat
  continuing a LichtFeld model through a rewritten header, each scored on the check task against the model
  before it, and the SH degrees (a model with fewer `f_rest_*` than the node's SH Degree).

**Proposed design:**
1. **The plugin keeps a list of nodes**, each with a name (shown in the UI), address and token, in the global data
   store. An upgrade turns today's `node_url`/`node_token` into the first entry (named after its trainer), so an
   existing install keeps working with no action. The token never reaches a page, as today.
2. **Each training remembers its node** (the entry's id, with its trainer kind) in the job record; polling, Stop,
   the log and the model's download ask that node. A job whose node was removed, or does not answer, fails with a
   message naming it, as an unreachable node does today. A job from before (no node id) belongs to the first entry.
3. **Choosing the node**: a Node select (shown only when there are two or more) in the Train dialog (SplatMe →
   Tasks, Train Splats), in SplatMe's panel on New Task With Splats, and in SplatMe → Settings for automatic
   training. The option fields follow the chosen node's `/info` (phase 2's rule, unchanged).
4. **Continue, by the model's data**: SplatMe reads the stored model's header (its properties, SH degree, the
   steps it was trained for, kept beside it as today) and asks each node whether it can continue such a model.
   Each node's `/info` says what it reads (e.g. `continue_from` with the properties and forms it takes), so the rule
   lives with the trainer, not in the plugin; SplatMe rewrites a header when the data is complete and only the form
   differs (decided: built, 25a). Continue is offered with the nodes that can take the model (the
   user's choice when several can). When none can, the row offers Train Again only, with the node select, and says
   why ("No splat node set up can continue this model").
5. **The Splat Node panel** becomes a list: add, edit, remove, check (its trainer, version, GPU from `/info`).
   Removing a node with a training running on it is refused until the training ends or is stopped.
6. **`splatnode.sh`**: `install --trainer lichtfeld --name <name>` gives each node its own folder
   (`~/splatnode-<name>`; the default name keeps `~/splatnode` and `splat-node` for today's installs), Compose
   project, container, network alias (`splat-node-<name>`) and a free port; `connect` adds or updates the entry with
   that name through `manage.py` instead of replacing the node; `status`, `upgrade` and `uninstall` take `--name`
   (uninstall also removes the entry). Tested against a throwaway WebODM with two nodes.
7. **The dev stack** can run both (`dev/compose.splatnode.yml` gains the LichtFeld node, behind a setting).
8. **Docs**: Getting Started and The Splat Node (a second node, choosing between them, their GPU), Using SplatMe
   (the Node select, when Continue is offered), the API page (`node` on a training, the nodes list), the changelog.

**How it can fail, and what then** (each with a test): a node removed or renamed during a training; a node that
stops answering while another works; two trainings at once on one GPU (the user's responsibility: the node's out-of-memory message, as today); the stored list
damaged (set aside, as other saved state, falling back to none listed rather than failing the pages); an
upgrade from the single-node keys run twice (idempotent); `connect` on a WebODM whose list already has the name.

**Decided with the user (2026-11-26):**
- **A shared GPU is the user's responsibility**, as with LichtFeld's desktop app: no lock or queue across nodes.
  The docs say that two trainings at once on one GPU compete for its memory and may slow down or fail.
- **Saved options are one set per trainer kind**: the administrators' New Task With Splats options, each user's
  own and each task's automatic setting keep a chosen node plus the options of each trainer (OpenSplat's,
  LichtFeld's); switching the node in a form shows that trainer's saved values. Settings saved before keep their
  options as OpenSplat's (or as the one node's trainer's).
- **Continuing across trainers is built**, without waiting for scores: OpenSplat continues a LichtFeld model whose
  header is rewritten into its form, and LichtFeld continues an OpenSplat model as it is. Runs on the check task
  check both directions train (and score them, for the docs), but do not gate the feature.
- **It ships with the LichtFeld release**: node 0.3.0 is still unpublished, so `/info`'s new fields need no extra
  node version.
- Which node trains automatically: each task's automatic setting holds its node (chosen in SplatMe's panel on New
  Task With Splats), starting from the saved setting's node (not asked: it follows from the options' rule).

**Steps** (each on its own branch, tested, then merged):
- **25a. Continuing across trainers**, built 2026-11-26 (branch `cross-continue`). The node reads the model's
  header at upload (`read_ply_header`, `splat_sh_degree`) and refuses with the reason one it can't continue (not a
  binary little-endian `.ply`, no splat properties, colours out of sequence or of no SH degree from 0 to 3, a degree
  the trainer doesn't take, cut short); `/info` has `continue_from` (the properties, `sh_degrees`: OpenSplat 1 to 3,
  LichtFeld 0 to 3); OpenSplat takes `resume_steps` too (needed unless it wrote the model); either trains at the
  model's SH degree. The OpenSplat node rewrites another trainer's model into its own form in the worker, before
  training (`rewrite_for_opensplat`, in chunks; a full disk fails the job with the reason and leaves no half file).
  Found: LichtFeld's export has OpenSplat's properties in OpenSplat's order; only its comment differs. Tests: 8 new
  (84 in all), against the real headers captured from the pinned builds (`node/tests/*-model.ply`). Live on the
  check task, through the node service in both images (`dev/benchmarks/check-task.json`, runs `xc-*`; LichtFeld
  capped at 1,000,000):

  | Model | Gaussians | PSNR | SSIM | LPIPS |
  |---|---|---|---|---|
  | OpenSplat, 7,000 steps | 218,313 | 21.78 | 0.661 | 0.476 |
  | LichtFeld, 7,000 steps | 1,000,000 | 23.56 | 0.719 | 0.375 |
  | OpenSplat's continued by OpenSplat to 14,000 | 208,638 | 22.13 | 0.666 | 0.467 |
  | LichtFeld's continued by OpenSplat to 14,000 | 713,849 | **25.70** | 0.721 | 0.384 |
  | LichtFeld's continued by LichtFeld to 14,000 | 1,000,000 | 24.18 | 0.737 | 0.345 |
  | OpenSplat's continued by LichtFeld to 14,000 | 1,000,000 | 24.08 | **0.754** | **0.314** |

  Both directions train and improve on the model they start from. OpenSplat continuing its own 7,000-step model
  gains little: its default schedule grows until half the steps (7,000 of 14,000), which the model had already
  reached, so the continued training never grows it. Planned as: `/info` says what a model needs for this node to continue it
  (`continue_from`: the properties it reads); the OpenSplat node rewrites a resume `.ply` that has the data but
  another form (LichtFeld's: its comment replaced by OpenSplat's with the model's steps, the properties in
  OpenSplat's order, normals kept), and refuses one that lacks data with a message naming what is missing; a
  model's SH degree, from its `f_rest_*` count, is sent as the training's SH Degree. Tests in `node/tests` against
  OpenSplat's and LichtFeld's real `.ply` headers (captured from the pinned builds), a damaged header, a missing
  property. Live: both directions on the check task, scored with the `trainer-benchmark` skill.
- **25b. The nodes list**, built 2026-11-26 (branch `nodes-list`), as planned below, with these choices: the
  node saved before becomes the entry `default`, named "Splat Node" (asking its trainer for a name would need the
  node to answer at upgrade; it is renamed in 25d's panel); `set_node` (the Splat Node panel and `splatnode.sh
  connect` today) sets the default's address; the functions to add, rename and remove a node are built and tested,
  their endpoints come with 25d's panel; the automatic setting of a task whose node was removed trains on the
  default (logged), while a training started by hand on a node not set up is refused. A cross-trainer Continue
  carries over only the options the node's trainer has. Checked live on the dev stack: its saved node became the
  default entry on the first read and the old keys went; `nodes`, `node` and `check` answer. Tests: 10 new Django
  tests (195 in all), against two stand-in nodes. Planned as: the nodes list (the plugin): the list in the global data store, the upgrade from `node_url` and
  `node_token` (idempotent; a damaged list set aside), each job's node, Continue decided by the model's header
  against each node's `continue_from`, the API (`node` on a training; the nodes for a page, never their tokens).
  Tests: Django, with two stand-in nodes, one failing.
- **25c. The forms**, built 2026-11-26 (branch `node-forms`). A Splat Node choice (`NodeField.jsx`, shown with two
  or more nodes) in Train Splats, Change, SplatMe's panel on New Task With Splats and SplatMe → Settings
  (`options.html`); choosing a node asks for its trainer again (`check?node=`, `automation?ranges=1&node=`).
  Saved settings keep `node`, `options` (those last saved) and `by_kind` (each trainer's own); a setting from before
  has only `options`, which serve every trainer until saved for one (`setting_options`, `settingOptions`); saving
  files the options under the chosen node's trainer (the form's `trainer_kind` when the node does not answer). A
  task trained when it completes uses the options of the trainer that trains it. Train Splats starts on a node that
  can continue the task's model when the default can't (`startingNode`), and Continue's note names the nodes that
  can. Automation's answer now gives the trainer as `trainer` (`node` is the chosen node's id). Checked live with a
  LichtFeld node beside the dev stack (writes intercepted): Train Splats (both nodes listed, Continue offered on
  LichtFeld for the task's OpenSplat model, LichtFeld's fields, Start sending its id), Change, SplatMe → Settings,
  SplatMe's panel with a photo picked, and the dialog at 375 px. Found while checking: a node started without its
  GPU answers with no trainer and counts as not available, as it should. Tests: 4 Jest, 2 Django (and 4 updated
  for the setting's new fields). The pages' docs (Using SplatMe) come with 25f. Planned as: the forms: the Node select (two or more nodes) in the Train dialog, SplatMe's panel and SplatMe →
  Settings; options per trainer kind; Continue with the nodes that can take the model, or Train Again with the
  reason. Jest and Django; live with both nodes on the dev stack.
- **25d. The Splat Node panel as a list**, built 2026-11-26 (branch `node-panel`): `node.html` lists every node with
  its state (its name, trainer, and ", the default" for the first of two or more), for everyone on SplatMe →
  Settings (no addresses for plain users); on Administration → SplatMe superusers get Edit (name, address, token:
  blank keeps it), Test Connection, Make Default, Remove (confirmed; refused while it trains) and Add a Splat Node
  (the install guide stays, open while no node is set up). API: `POST nodes`, `POST nodes/<id>`, `DELETE
  nodes/<id>`; `GET node` and `POST node` stay for the default. The options form on the same page follows the panel's
  changes (a page event). Checked live with a LichtFeld node beside the dev stack, for real and restored after: add
  (a wrong token tried, then the right one), save, rename with the token kept, make default, a plain user's view,
  remove; 375 px wide. Tests: 2 Django. Planned as: the Splat Node panel as a list (SplatMe → Settings, Administration → SplatMe): add, edit, check, remove
  (refused while it trains).
- **25e. `splatnode.sh --name`**, built 2026-11-26 (branch `install-name`): `--name <name>` on every command gives a
  node of its own folder (`~/splatnode-<name>`), Compose project and container (`splatnode-<name>`), Compose
  service and name on WebODM's network (`splat-node-<name>`: the service is named as the alias, since Compose
  gives every network a service joins the service's name as an alias, and two services named `splat-node` made
  that name reach either node at random, found in the throwaway test) and port (the first free from 3100 unless
  `--port`). Install and connect save it in SplatMe by address (`training.connect_node`: the entry with that
  address gets the token, else a new entry named `--name`, or the trainer's name without it), uninstall removes
  that entry (`disconnect_node`, refused while it trains). With SplatMe 0.4 (one node) a named node is left out
  and the script says to upgrade SplatMe and run `connect --name`; the unnamed node sets 0.4's one node as before.
  `status` lists the other installs. Tested against a throwaway WebODM: SplatMe 0.4.0 with the unnamed node, a
  LichtFeld node `--name lichtfeld` (0.4.0 left as it was), SplatMe upgraded to this branch (the old node migrated,
  `connect --name lichtfeld` added it), both answering repeatedly with their own tokens, `status` of both,
  uninstall of each. Docs: Install and The Splat Node (Both Trainers on One Machine). Tests: 1 Django.
- **The default node's name**, decided by the user 2026-11-26 ("name the default node after its trainer") and
  built (branch `default-node-name`): an entry SplatMe named itself (`"named": false`: the node moved from before,
  one set by `POST node`, one added or saved with no name) takes its trainer's name ("OpenSplat", "LichtFeld
  Studio", a number added when taken) when `check_nodes` hears the node's trainer (`name_after_trainers`), and
  follows it if the node is installed again with the other trainer; a node that does not answer, or has no
  trainer, keeps "Splat Node" until it does. A name given on the panel is kept (`rename_node`; the same name saved
  again changes nothing; a blank name returns to the trainer's). The panel's Name field is blank for such a node,
  with "Its trainer's name" as placeholder; `GET nodes` gives administrators `named`. Tests: 1 Django (seen
  failing on the code before). Checked live: Administration → SplatMe shows "OpenSplat, the default".
- **25f. The dev stack and the docs**, built 2026-11-26 (branch `dev-docs`): `dev/webodm.sh` adds
  `sm-splat-node-lichtfeld` (`dev/compose.lichtfeld.yml`, port 3109, the same dev token; `SM_LICHTFELD=0` leaves it
  out) beside the OpenSplat node with a GPU, and the dev stack's SplatMe has it as "LichtFeld Studio". Docs: Using
  SplatMe (the Splat Node choice; Continue on any node that can read the model, which said another trainer starts
  over), Getting Started and Install (both trainers with `--name`), The Splat Node (Both Trainers on One Machine),
  How It Works (continuing the other trainer's model), the changelog; the API page came with 25b to 25d. Found in
  the live check: a node named as its trainer (as `splatnode.sh` names one) read "LichtFeld Studio (LichtFeld
  Studio)"; now named once (`nodeLabel`, `options.html`, `node.html`; 1 Jest). Checked live: Administration →
  SplatMe lists both, Train Splats offers both and shows LichtFeld's fields when it is chosen.

### 26. Surfaces for walls, floors and ceilings (asked 2026-11-26, to plan)

**The request (`new.md`, 2026-11-26):** "add a phase for planning a model editing tool that allows the user to
create flat surfaces to fill and create walls/floors/ceilings".

**What it builds on:** the model editing tools on the Edit page (section 13), its repair tools (section 14: Fill
Holes, Flatten), Remove Object and Straighten reworked (sections 16 and 17), and the model matched to its splats
(section 18). Flatten fits an existing surface to a plane; Fill Holes closes a hole from its edges. Neither makes
a surface where the model has none (an unscanned ceiling, a wall seen only from outside, a floor under furniture).

**To plan with the user:** how a surface is drawn (points picked on the model, a rectangle on a fitted plane,
snapping to edges and to vertical and horizontal), its thickness and both sides, its texture (from the photos where
they saw it, a colour sampled nearby, or plain), how it joins the mesh around it, whether it also applies to the
splats, and how it is undone and kept with the task's edits.

### 27. Native Windows support (proposed, to decide later)

**Asked 2026-11-26**, after research the same day. Decided "Native Windows app (dropped)" on 2026-11-15; proposed
again because WebODM's Windows app is truly native: the user's install (`C:\WebODM`, WebODM 4.0.0; webodm.org now
offers 4.0.1, free) runs WebODM on Windows' Python 3.14 (waitress, Celery on eventlet), PostgreSQL 18, Valkey,
`nodeodx.exe` and ODX 3.8.5 built with MSVC, with no Docker or WSL (webodm.org's FAQ: "Windows: no, it runs natively
if you use the installer"). Its ODX uses the GPU without Docker: `modules\gpu.py` looks for
`System32\nvcuda.dll`; OpenSfM's matching (32 photos or more) and OpenMVS's densify use CUDA, the sky and
background masks do not (plain `onnxruntime`). Read in the install's code, not seen in a task's log.

**The user's leaning (2026-11-26): the larger lift**, a native splat node, since the app with a Docker node is not
native as WebODM's maintainers intend their Windows app to be. To discuss when it is time.

**A. The larger lift: a native Windows splat node** (with B's plugin changes too, but no conversion move: see the
open decisions).

- Trainers: OpenSplat's Windows program is sold by its maintainer (its README: "buy the pre-built program"); its
  GitHub releases have no files; its README's Windows build (CUDA 11.8, libtorch 2.1.2) is too old for an RTX 50,
  so a build with CUDA 12.8, libtorch cu128 and OpenCV under MSVC is needed. LichtFeld Studio's Windows binaries
  are paid (its portal, a donation that funds it); a source build is free under GPLv3 (MSVC, vcpkg, CUDA 12.8).
  AGPL and GPL allow SplatMe to publish its own builds, but that undercuts both projects' funding, one of them by
  WebODM's maintainer: the user's decision, not a technical one.
- `node/splatnode.py` (standard library only) uses what Windows lacks: `pty`, `fcntl`, `termios` (LichtFeld's
  progress only to a terminal; Windows has ConPTY, not in the standard library, and `pywinpty` would break
  standard-library-only; whether LichtFeld on Windows prints its progress to a pipe is to be measured);
  `start_new_session`, `os.killpg`, SIGTERM and SIGKILL (Windows: a new process group, CTRL_BREAK_EVENT, then
  `taskkill /T /F` or a Job Object); Docker's restart after a fatal error (Windows: a service restarted on failure,
  through a wrapper or the Task Scheduler); renames and deletes of files a process still holds (the trash design
  checked against Windows' locks). Each with a test that makes its failure happen, the OS branches small and in one
  place.
- An installer for Windows in place of `splatnode.sh` (PowerShell): the trainer's files fetched and checked, the
  service, the firewall, the token, the settings saved through the app's own Python (`apps\python314\python.exe
  manage.py`).
- Release: Windows builds of each trainer in GitHub Actions (the repo is public, so the minutes are free; CUDA and
  libtorch builds are long and large), two builds per trainer upgrade.

**B, built 2026-12-15** (branch `windows-app`), the user choosing a walkthrough plus a small fix: a separate Windows
zip (the normal zip with built scripts would give WebODM 4.0.x users 4.1.1's New Task panel), and `splat-tools.exe`
(Splat-Tools v1.0.3, WebODM's version) added by the user to `apps\python314\Scripts`, as the app's PATH is only that
folder and `apps\python314`. Checked on WebODM 4.1.0's app: the walkthrough's steps, a Draft trained and shown, Cancel,
Crop to Boundary, box and floater edits applied, the download, Measure's snap and Volume, the sky model. Found and
fixed there: `fcntl` at `training.py`'s top stopped the plugin from loading (0.6.0 has it), PDAL refused `ept://C:\`
while its `.bat` answered 0, and Update the Model on the 3D model failed without saying that Node.js is missing (it
still needs it). Docker Desktop's "ports are not available" when the node's bind changes: the node is stopped first.
Not tried there: LichtFeld Studio's node, continuing a training, New Task With Splats, a WebODM update.

**B as it was proposed: the Windows app with the Docker node** (the gaps from the 2026-11-15 check):

- No `splat-tools` on the app (`training.py`, its `splat-tools` check): the node converts (the Linux `splat-tools` in
  the node images, `model.rad` returned too). Splat-Tools v1.0.3 has a Windows build
  (`x86_64-pc-windows-msvc.zip`), but a plugin that downloads programs is outside WebODM's plugin rules.
- No Node or webpack: the zip ships `public/build` (`dev/build-zip.sh` leaves it out now; WebODM uses it as is).
- The restart notice and "WebODM's own containers" assume Docker; `splatnode.sh` saves the settings through
  `docker exec`, so on the app they are typed in SplatMe → Settings (`localhost:3108` worked).
- The app has numpy 2.5.4, scipy 1.18.1 and onnxruntime 1.31.1 in its `python314`, so Ignore Sky, Remove Floaters
  and Crop to Boundary should run (not tried there).

**Open decisions (for the user, when planned):**

- A or B (the user leans to A), or B first as a step toward A.
- For A: the trainers' Windows programs: SplatMe's own builds published, the maintainers asked first, or the
  users pointed to the paid programs (SPLATNODE_TRAINER already takes a program's path).
- For A: which trainer first on Windows, and the service wrapper.
- Conversion on the app: `splat-tools` for Windows (how it is installed, given the plugin rules) or the node's
  conversion.

### 28. Measuring on splats (built 2026-11-27)

**The request (2026-11-27):** splats cannot be measured accurately; WebODM gets around this by measuring the point
cloud. Is this or another approach possible?

**What WebODM does** (`app/static/app/js/ModelView.jsx`, 4.0.1, `setPointCloudsVisible`): with Splats shown in
View in 3D, the point cloud stays in the scene drawn with EDL opacity 0, so Potree's measuring tools still pick
its points; on mobile the cloud is hidden and measuring stops. So measurements already come from the cloud, but
the user aims at a different surface: a click where the cloud has a hole picks what lies behind, and Crop to
Boundary and SplatMe's edits cut only the splats, so a click can snap to points removed from view.

**Measured (2026-11-27, read only):** the check task's trained model (`data/splatme/splatme-model.ply`, 216,865
splats, a short training) against its `odm_georeferenced_model.laz` (3,607,510 points, minus `coords.txt`'s
offset), nearest neighbours with scipy's `cKDTree` in `sm-webapp`:

- The cloud's own point spacing: median 1.4 cm, 90th percentile 3.1 cm.
- Splat centre to the nearest cloud point, all splats: median 8.0 cm, 90th percentile 33 cm.
- Opaque splats (opacity over 0.5) smaller than 5 cm (4,617): median 3.3 cm, 90th percentile 18.5 cm.
- Mean shift from those splats to the cloud: 0.1 cm, -0.4 cm, -1.8 cm (x, y, z): the same frame and scale.
- Splat size (largest axis): median 11.5 cm, 90th percentile 22.5 cm.

Spark 2.4's `SplatMesh.raycast` (vendored) picks splats above `minRaycastOpacity` (0.2 by default) and returns
where the ray meets a splat's ellipsoid, not the surface: up to half a splat's size more error. WebODM's own splat
renderer (`threedgs.umd.min.js`) shows no raycast code. Not measured: a longer training (likely tighter).

**Decided (the user, 2026-11-27):** aim on the splats, snap to the cloud. The pick is Spark's raycast on the shown
splats; SplatMe's server returns the nearest point cloud point to it (a `cKDTree` on the task's `.laz`, read with
the image's PDAL, as `edits.py` does for Remove Floaters), so a measurement has the point cloud's precision and
lands on what the user sees, with the task's edits and crop respected. Within the plugin rules: no change to
WebODM.

**Decided (the user, 2026-11-27):** in Edit Splats (both its Splats and 3D Model views), with Distance, Height,
Area and Volume, kept for the session only (copied, not saved), built next and before the release (0.5.0 is not
tagged yet: whether it ships as 0.5.0 is settled when it is done).

**Design:**

- **Snapping without preprocessing:** the task's tiled point cloud (`assets/entwine_pointcloud`, the EPT View in 3D
  streams) read by PDAL for a small box about the pick: `pdal translate ept://... STDOUT --readers.ept.bounds=...`
  took 0.10 to 0.13 s for 0.2 to 1 m boxes on the check task (568 to 8,914 points; the whole cloud, 3.5 s). No index
  to build, keep or invalidate, and memory stays small on any size of task. The box's coordinates are the
  projection's: the pick plus the offset (`get_rtc_offset`); heights are not offset.
- **The pick** (viewer.js): on splats, Spark's `SplatMesh.raycast` (hidden splats, under opacity 0.2, are never
  hit: the edits and the boundary are respected), falling back to the nearest splat shown under the pointer (as a
  double click centres); on the 3D model, `surfaceHit`. The view sends the ray, the hit and a radius: the width of 4
  pixels at the hit's distance.
- **The snap** (`measure.py`, `GET task/<id>/snap`): the cloud's points within the radius of the ray and within a
  depth window of the hit (the larger of 0.25 m and 4 radii: a splat's edge lies a few centimetres before the
  surface); of those, the one nearest the ray. None: the splat's hit is kept, marked as not snapped.
- **Volume** reuses WebODM's own (`coreplugins/measure/volume.py`'s `calc_volume`, the map's Volume, on the task's
  DSM, through `run_function_async`), so the 3D tool and the map agree. The polygon's corners go as longitude and
  latitude; the base methods are WebODM's. `POST task/<id>/volume`, then WebODM's `/api/workers/check` and `get`.
- **Units** from WebODM's own unit system (`webodm/classes/Units`, the choice WebODM's map remembers): metric or
  imperial, as the rest of WebODM shows.
- **The panel:** Measure (key M) opens Distance, Height, Area and Volume; clicks add points (a drag still turns
  the view), a double click or Finish ends Distance, Area and Volume, Height ends at its second point, Backspace
  takes a point back, Esc stops. Each measurement is listed with its numbers, Copy and Delete; Clear Measurements
  removes them. A snapped point is drawn in the success colour, a point on the splats only in the failure colour,
  and the panel says what they mean.
- **Numbers** (`public/measure.js`, pure, Jest): Distance: the length along the points, horizontal and vertical;
  Height: the difference and both elevations; Area: on the surface (the polygon's area on its own plane, Newell's
  method) and seen from above, and its perimeter.

**What can fail, and what then:** no tiled point cloud (a task processed without one): points are not snapped,
and the panel says the task has no point cloud. PDAL slow or failing: a deadline of 15 s, then not snapped, logged.
No DSM: Volume answers WebODM's own message. A worker that never answers: WebODM's polling gives up after its
errors; the panel shows the error.

**Tests:** Django (the snap on a tiny EPT built with the image's `entwine` in the test, the ray and window rules,
bad input, no cloud; the volume's corners as longitude and latitude, no DSM), Jest (measure.js), a live check in the
editor on the check task's copy.

**Built (2026-11-27, branch `measure`):** `splatme/measure.py` (the snap, the volume's corners), `api.py`'s `Snap`
and `Volume`, `public/measure.js` (the numbers and their text), viewer.js's Measure mode (`startMeasure` and
the rest), Editor.jsx's Measure section; Django `TestMeasure` (11 tests, a real EPT built with `entwine`), Jest
`measure.test.js`; docs: Editing Splats' Measuring, the API page, the changelog. Changed from the design: Height
measures the lower point to the higher, whichever is clicked first; WebODM's "Points are out of bounds" (a corner
off the DSM) is said as what to do.

Live check (the editor-check skill, a copy of the check task, deleted after): on the 3D model 13 of 14 points
snapped (moved 0 to 55 cm, most under 6 cm); on the splats 11 of 14 (moved 0 to 91 cm: at the framing distance 4
pixels are about 25 cm, and the picks fell on trees). The splats' Volume came back from WebODM's worker (124 m3);
the model's, with a corner past the DSM's edge (the DSM stops 3 m short of the cloud on its north side), said so:
40 random squares straight through `calc_volume` failed only where a corner was off the DSM. Copy, Delete and Clear
worked; no console errors. Found and fixed during the check: the panel dropped the measurement it had just started
(a state update raced the view's first callback), and the numbers read NaN (points as the view gives them).

**Release review (2026-11-27, a fresh reviewer on `git diff dacc448..main -- splatme`, each finding checked again in
the code; fixed on branch `measure-fixes` but I and L, the user's choice):**

- A (medium, fixed): the snap took the cloud point nearest the ray whatever its depth, so the top of a wall seen
  from above could snap part-way down. It now takes the one nearest the hit's depth (its distance across added).
  Test: the wall's top.
- B (medium, fixed): WebODM's `get_and_check_task` skips the check for a public task, so a visitor could call snap
  (a PDAL process for up to 15 s in a web worker) and volume. Both now need the right to change the project, as
  Edit Splats does. Tests: a viewer and a public task's visitor refused (WebODM answers 404).
- C (fixed): a snap answering after the page switched Splats and 3D Model drove the old panel: `dispose` drops the
  measurement, and the panel's handlers check it is mounted.
- D (fixed): a double click's second click could add a point when it snapped elsewhere: it is now told by time
  and place on screen.
- E (fixed): a Volume whose worker never answered showed "Calculating…" forever: the panel polls WebODM's
  `/api/workers` itself, with a 10-minute deadline, and stops once the measurement is deleted or the page left.
- F (fixed): a snap's warning stayed for the visit: cleared by a new measurement and by Clear Measurements.
- G (fixed): the measurement being clicked could be in the thumbnail: hidden while it is taken.
- H (fixed): M did nothing while the model could not be edited; it now works whenever the model shows, and "(M)"
  is on the kind it starts.
- J (fixed): Enter also pressed the Measure button that kept the focus: the button's focus is dropped.
- K (fixed): the docs: Enter, M stopping, measurements lost on switching Splats and 3D Model, the snap's rule, the
  radius taken as 0.002 to 2.
- I (low, left): a pinch whose second finger lifts first can add a point; Straighten has the same, to fix together.
- L (low, left): a missing DSM file's error shows its server path, as WebODM's own map does.

Checked live again (a copy of the check task, deleted after): M starts and stops, a double click ends a Distance,
Enter ends an Area, a Volume came back through the new polling (28.7 m3), switching views mid-measurement left no
errors. 221 Django tests, 248 Jest tests, the node's tests, Ruff and ESLint pass.

**Release check again (2026-11-27, `rehearse.sh`, WebODM 4.0.1):** `dist/splatme-0.5.0.zip` from 39301e9, sha256
`5fa1135c04fb53df8e5dcffc8462f803e6f8a3997ee470f61f22d7dd8a0b7342`; node image rebuilt from the same `node/`
(unchanged since the first check; its `splatnode.py` compared). Every step as in the first check: 0.4.0 installed
and trained, upgraded while a training ran and taken over after the restart (revive), settings, saved options, the
task's automatic training, the node (named OpenSplat) and its token kept; the returning browser loaded every new
bundle; Continue on the old node; the node's upgrade refused during a training, then 0.2.3 to 0.3.0 once idle;
Continue, busy node, a queued training and a worker restart on the new release; pages without console errors; the
logs only the three takeovers. Cleaned up: no `smz-` container, volume or network; the `latest` tag back at
976d3844; `splatme-node:relcheck` removed.

### 29. WebODM 4.1.0 and its Administration hooks (planned 2026-11-28)

**The request** (the user, 2026-11-28): WebODM 4.1.0 (released 2026-11-28, tag `v4.1.0` at 21fd59c7, image
`webodm/webodm_webapp:4.1.0` at sha256:e26e23a6...) lets plugins register Administration items, so SplatMe's admin
page is registered instead of inserted by main.js.

**What 4.1.0 adds for plugins** (WebODM PR #2080, read in the diff v4.0.1..v4.1.0):
- `PluginBase.admin_menu()`: `Menu` items listed under the side menu's Administration, after Application. WebODM
  draws Administration only for staff (`user.is_staff`); an item with `admin_only` only for superusers. A plain link
  (no submenu).
- `PluginBase.settings_button_url()`: a cog button on the plugin's row in Administration → Plugins, for an enabled
  plugin.

**The rest of 4.1.0, as it touches SplatMe** (from the diff; to confirm live on the dev stack):
- A new 3D viewer (ModelView rewritten, Potree updated, VR). It still loads `assets/splats/model.rad`, opens on
  splats for `?t=splats` (WebODM's own Splats dialog links so), and keeps the point cloud at opacity 0 behind splats
  (hidden on mobile). SplatMe's View in 3D links are unchanged.
- `coreplugins/measure/volume.py`'s `calc_volume` returns a plain float (was numpy's): Measure's Volume reads
  `output` the same.
- `Units.js` gains a pitch unit; `unitSystem`, `onUnitSystemChanged` and their methods are unchanged.
- Plugin translations (a plugin's `locale` folder; a plugin with one needs a restart): SplatMe has none.
- No change to `requirements.txt`, Python or Django; `package.json` drops `tween.js` only.

**Decisions** (the user, 2026-11-28):
- WebODM older than 4.1.0 keeps a way to the page: not main.js's insertion into Administration but an item in
  SplatMe's own menu (`main_menu()`, a hook every 4.x has), beneath Settings, named **Node Settings**. On 4.1.0 it
  stays and links to the same page, SplatMe's under Administration.
- Ships with the next feature phase, not as a release of its own.

**Design**:
1. The dev stack to 4.1.0 first (development is on the latest 4.x): `ignored/WebODM` at `v4.1.0`, `SM_WEBAPP_IMAGE`
   in `dev/webodm.sh` at the 4.1.0 digest (pulled and confirmed), the stack restarted while no task processes, the
   test database rebuilt. The suites run there before any change.
2. `plugin.py`:
   - `main_menu()`: SplatMe → Tasks, Settings, **Node Settings** (`/plugins/splatme/admin/`, the same icon as the
     Administration item), with `admin_only` set as an attribute after the `Menu` is made: 4.0.1 and later show it
     to superusers only; 4.0.0's `Menu` has no such argument (passing it would stop the plugin loading) and its
     template shows the item to everyone, where a plain user gets the page's refusal. SplatMe supports 4.0.0 and
     later (the user, 2026-11-28): `webodmMinVersion` goes back to 4.0.0, and the docs say 4.0.0 or later. Staff who
     are not superusers reach the page through Administration on 4.1.0, as now, or by its URL on 4.0.x.
   - `admin_menu()`: `Menu("SplatMe", "/plugins/splatme/admin/", "fa fa-splat fa-fw")`, for staff (as now).
   - `settings_button_url()`: the same page.
   - The page's own rule is unchanged: staff see it, superusers change it.
3. `main.js`: `addAdminItem` removed; the Dashboard start and `revive` stay.
4. Tests (Django): the menu has Node Settings with `admin_only`; `admin_menu()` and `settings_button_url()` give
   the page; a superuser's Dashboard on 4.1.0 lists Administration → SplatMe once, a plain user's neither item.
5. Docs: Getting Started and the admin page's references (Administration → SplatMe, and now SplatMe → Node
   Settings and the cog in Plugins); CLAUDE.md's extension points list (`admin_menu`, `settings_button_url`) and its
   note that main.js adds the item; the CHANGELOG's Unreleased section.
6. Live (headless, on the dev stack at 4.1.0): the side menu as a superuser, a staff user and a plain user; the
   Plugins cog; View in 3D on splats in the new viewer; Edit Splats' Measure, Volume included; no console errors.
   Then the editor-check scenario of Measure once more.

**Found while building** (2026-11-29): WebODM's side menu applies `admin_only` to a plugin's top-level menu only,
never to the items of its submenu (4.0.0, 4.0.1 and 4.1.0 alike), so Node Settings would show to everyone. The user
chose to have main.js take it out of the page for anyone without Administration (its Plugins link), which WebODM
draws only for staff. Node Settings' icon is `fa-server` (beside Tasks' and Settings' own), the Administration
item keeps `fa-splat`.

**Progress** (2026-11-29, branch `webodm-4.1`, 3abe79c): built and tested (Django 222, Jest 251 with main.js's new
test, which fails on the old main.js; the node's tests, Ruff, ESLint, the docs build). Live on the dev server
(4.1.0's code from the checkout; WebODM's own page bundle still from an earlier master): a superuser's menu has
SplatMe → Node Settings and Administration → SplatMe, the Plugins cog opens the page; a plain user's menu has
neither and the page refuses them; no console error but livereload's. The dev stack restarted on the 4.1.0 image
(2026-11-29, once the user cancelled the training on the LichtFeld node; the checkout had been moved to WebODM's
master by someone on 2026-11-28, now pinned at `v4.1.0`, the same commit), WebODM's 4.1.0 bundles built. Live on
it: the check task's splats in WebODM's new 3D viewer from `?t=splats` (model.rad loaded, no console error); Edit
Splats' Measure on a copy of the check task (editor-check): Distance 6.859 m from two snapped picks, a Volume through
4.1.0's `calc_volume` (0.0659 m³ over 9.16 m², answered in 4 s), and corners near the model's edge answered with
the DSM message. A pick on a hole in the 3D model (the driveway's specks) adds no point, as designed. Merged
2026-11-29.

**Failure list**: none new: no unattended code changes. A WebODM older than 4.1.0 calls neither hook (PluginBase's
defaults are not involved: an unknown method is never called), and the template filters `admin_only`.

### 30. Clone Patch on the 3D model (built 2026-11-29)

**Where it is**: `public/meshEdits.js` (`patchSelection`, `patchPlane`, `copyMatrix`, `clonePatch`, `editCopies`,
`copyPieces`), `public/editor/modelWorker.js` (the `patch` message), `public/editor/viewer.js` (the session:
draw, depth, place), `Editor.jsx` (its panel, Place More Copies), `meshes.py` (`clean_clonepatch`, the shift),
`meshApply.mjs` (`copied`). Tests: `public/__tests__/clonePatch.test.js` (14), the Django test
`test_clone_patch_is_checked_kept_in_the_tasks_projection_and_copies_its_source_in_the_update`. Docs: Editing the
3D Model's "Clone Patch", the API page.

**As built**: the selection is a CPU z-buffer of the model's triangles over the shape's screen box (256 cells); a
triangle is taken when its centre is inside the shape and it is within the depth (plus 5 cm) of the nearest surface
there. Copies keep their source's texture coordinates (no new texture); Fill retextures the surface under a copy
with Clone Texture's clone. Limits: 200,000 source triangles, 50 copies, depth 0 to 50 m, turn -360 to 360, raise
-20 to 20 m. The selection was not made reusable by the other shape tools yet.

**Live check (2026-11-29, check task copy)**: the source in 1 s on 854,042 triangles; a copy's preview in 0.4 to
1.2 s; circle, polygon (its line to the pointer, Finish), the depth arrows (30 cm to 1.4 m) and the wheel; Undo and
Redo; Update the Model in 9 s, `copied` 6,168 and `cloned` 8,061, as the preview said, `applied` true. Found and
fixed: the panel kept Rectangle when another shape was picked (stale state in two changes in one event), and a
click over a small hole placed nothing (placing now takes the surface nearest the pointer within 41 pixels). A
first attempt timed out loading pages: a LichtFeld training held the GPU, and the headless browser's GPU process
stalled until it ended.


**Fixed after the user's use (2026-11-29)**: Fill placed nothing over a roof's holes with a 1 m depth, and Replace
left gaps round its copy. Fill counted every surface within the copy's whole depth as covering a hole (a surface
seen through it, under the roof, did); it now counts only the surface where the copy lies, at cells whose middles a
triangle covers (2 cm, larger for a copy over 4 m across), and keeps the copy's triangles that touch a hole.
Replace removed whole triangles by their centres; it now removes only what the copy wholly covers and gives the
triangles it partly covers the copy's texture. Two Jest tests, seen failing first; live on the check task's roof,
the update matching the preview.
(Planned 2026-11-29:)

**The request**: E1 of section 23 (clone patches that fill holes), planned with the user on 2026-11-29.

**Decisions (the user, 2026-11-29):**
- The 3D model first (Edit 3D Model); the splats' Clone (a source box, copies moved and turned, the spherical
  harmonics rotated exactly about the vertical) is a later phase.
- The source is picked with a new selection on the model's surface, as the user described it: a **rectangle** or
  **circle** dragged out, or a **polygon** of clicked dots (a line from the last dot follows the pointer; a
  double-click on a dot or a **Finish** button closes it). While a rectangle or circle is dragged, and as the polygon
  grows, the area inside is highlighted through to the back. Once drawn, a small double-arrow control beside the
  selection, and the mouse wheel, change its **depth**: the selection keeps its front at the surface (the first
  surface under the shape) and reaches that far behind it.
- The selection is built for Clone Patch's source now, written so that Remove, Keep Inside, Remove Object and Move
  Inside can use it in a later phase.
- Each copy is placed in one of two modes, switched while placing: **Fill** (the copy's geometry kept only over
  holes; the existing surface under the rest of its footprint keeps its shape and takes the copy's texture, blended
  at the edge; gaps left at a hole's rim closed by Fill Holes' fill, textured from the copy) or **Replace** (the
  surface under the copy's footprint removed and the copy put in its place, shape and all: a bush or a chimney
  copies whole).
- List order: edits listed after a Clone Patch also act on its copies (a Remove trims a copy), as for every edit.

**Design (to refine while building):**
- The edit: `{"type": "clonepatch", "source": {shape: rectangle | circle | polygon, ring or centre and size on
  the screen with its view (as a lasso keeps it), depth}, "copies": [{position, turn, raise, mode: fill | replace}]}`,
  in the task's projection like the other model edits (`meshes.py` checks and shifts it). One edit per placing
  session, each copy one Undo.
- Shared code (`meshEdits.js`), run by the page and by the worker in Node, as the other model edits are: the
  source's triangles (inside the shape's prism, between the first surface and the depth), each copy's transform
  (to the surface under the pointer, turned about the vertical, raised), then Fill (clip to the holes under the
  footprint, retexture the rest with a feather, close the rim with a fill) or Replace (remove the footprint's
  surface within the copy's height, insert the copy).
- The page (`viewer.js`, `Editor.jsx`): the selection's drawing and highlight (on the GPU, as the brush's pick is),
  the depth control and wheel, then placing: the copy previewed under the pointer, a click drops it, the wheel turns
  it 15 degrees a notch, keys raise and lower it, a Fill/Replace switch, Done or Esc ends.
- Limits (measured while building): the source's triangles and texture size, copies per edit.
- **Failure list** (the worker applies the edits unattended, in Update the Model): a source too large (refused when
  saved, with its limit), a copy landing where there is no surface (placed at the pointer's height, not refused), a
  texture region too large to read (the copy's texture at a lower resolution), an edit list a later version cannot
  read (as for the other edits: the update fails and says why, the page keeps the edits).
- Tests: Jest (the selection's prism and depth, the transform, Fill's clipping and Replace's removal on small
  meshes, seen failing first where they fix something), Django (the edit checked, shifted, refused when too large),
  a live editor-check on a hole of the check task in both modes, then Update the Model matching the preview.
- Steps: a spike first (the selection's highlight through to the back with a depth, on the check task's 850,000
  triangles, timed), then the edit and Replace (simpler), then Fill, then the docs.

### 31. A legacy splat node for GTX 10 series GPUs (asked 2026-12-01)

The user asked what the splat nodes need to support GTX 1080-class cards, and for a legacy node if they can't.

**Findings (2026-12-01):**

- GTX 10 = Pascal, compute capability 6.1. Both nodes ran only on 7.5 and later. The blocker is libtorch, not only
  OpenSplat's `CMAKE_CUDA_ARCHITECTURES`: the pinned libtorch 2.7.1+cu128 holds sm_75, 80, 86, 90, 100, 120 (its
  `-gencode` flags, read from `libtorch_cuda.so` in the published image). PyTorch removed Maxwell and Pascal from
  its CUDA 12.8 builds (dev-discuss, 2025-07-14); its CUDA 12.6 builds keep them, and PyTorch 2.14 is the last
  release with CUDA 12.6 wheels (dev-discuss notice, 2026-09-04). libtorch 2.7.1+cu126 holds sm_50, 60, 70, 75,
  80, 86, 90 (downloaded and read here; sha256 `4a7ffb0c...`): its sm_60 runs on a 6.1 (code for X.y runs on
  later X.z).
- No prebuilt libtorch has both Pascal and Blackwell; building libtorch from source for both is hours a release.
  Hence a second OpenSplat image. LichtFeld Studio needs 7.5 or later (its wiki): no legacy LichtFeld node.
- Drivers: NVIDIA lists R580 as a long-term branch to August 2028; that it is the last for Pascal is a third-party
  claim, not confirmed from NVIDIA.

**Decisions (the user, 2026-12-01):** a tester with a GTX 10 card trains on it before release; `splatnode.sh`
picks the image by itself from the GPU; the release workflow builds it as a third matrix entry.

**Built (branch `legacy-node`):** `node/legacy.args` (the build arguments, read by the workflow and a local build)
for `node/Dockerfile`, which now takes its base images, libtorch, `CUDA_ARCHS` and `VARIANT` as arguments and
checks that libtorch has code for every GPU it builds for. Node 0.3.1: `/info`'s `variant` and the GPU's
`compute_cap` (asked again without it from an nvidia-smi that refuses the field), the trainer named "OpenSplat
1.2.2 (legacy GPUs)" on the legacy node (so SplatMe needs no change), and CUDA's "no kernel image" failure worded
as which node to install. `splatnode.sh install` reads the compute capability with this machine's nvidia-smi
before downloading (else the container's after), picks `opensplat-legacy` below 7.5, and refuses an image the GPU
can't run (`--trainer` names it). Release workflow: the third image, its args file in the inputs hash.

**How it can fail, unattended:** the wrong image for the GPU (refused at install; at training, the worded error);
no nvidia-smi on the host (the container's reading after the download; the image is deleted when refused); an
nvidia-smi without `compute_cap` (no reading: the install goes on with the standard image, as before); a driver too
old for CUDA 12.6 (the GPU check fails, as for any image).

**Tests:** `TestGpuInfo`, `TestTrainerOutput`'s no-kernel-image pair (against a real capture from the legacy image
on the RTX 5060), `/info`'s variant, and `TestInstallPicksTheImageForTheGpu` (stand-ins for docker and nvidia-smi
first on PATH: auto pick, each refusal, the container's reading, the downloaded image deleted).

**Live (2026-12-01, RTX 5060):** the legacy image builds (8.0 GB; libtorch's check passes for 60, 61, 70) and
also from `legacy.args` as its comment says; as a node, `/info` says `variant: legacy`, the labelled trainer and
`compute_cap` 12.0; a real job through its API fails with "This GPU is too new for the legacy splat node...". The
real run's message comes before a 3.7 KB stack trace, near the 4 KB tail the node keeps, so the node keeps that
line apart (`output["cause"]`; a test with a longer trace saw it lost first). The standard image, rebuilt from the
changed Dockerfile, still trains (100 steps on Brighton Beach). The legacy image needs a driver for CUDA 12.6 (its
`NVIDIA_REQUIRE_CUDA` has no GeForce exception: 560 or later).

**Live (2026-12-02, GTX 1080):** GTX 1080, 8 GB, compute capability 6.1, Windows driver 582.66, on Windows 11
WSL2 with Docker Desktop (the Windows desktop holds 1.4 to 1.7 GB of the card). The image builds from
`legacy.args` (libtorch's check passes for 60, 61, 70). `splatnode.sh install` against it says "This GPU (compute
capability 6.1) is older than ...: installing the legacy node.", its GPU check passes, `/info` says `variant:
legacy`, the labelled trainer and `compute_cap` 6.1; `--trainer opensplat` and `--trainer lichtfeld` are refused
before a download, with no folder left. Through the dev stack (ODX's GPU image also runs on the card: 12 minutes
for the task), Sheffield Park 3 (ODMdata, 32 photos at 4000×3000, nadir: SplatMe's warning), Image Size 1600:

- Draft, 3,000 steps: 85 s training (1 min 46 s in all), 2.5 GB peak for the whole card, 199,041 splats.
- High (the default), 30,000 steps: 4,903 s training (82 minutes; the hint says about 25), 1.28 million splats
  at most, 850,756 after the final prunes. The card's memory reached 8.0 of 8.2 GB at about step 9,000 and stayed
  full for about 20 minutes, until the final prune at 18,000, with no out-of-memory error. The time is the machine's:
  a much older system and card than the RTX 5060 the hints were measured on (the user, 2026-12-02); nothing to
  change for it.
- Both models show in the task's 3D view; the node's log has no error.
- The standard node is not enough on this card even with the latest driver (the user asked): the published
  `splatme-node:0.3.0`, added beside it, starts and sees the GPU, but a 300-step training fails after
  preprocessing with "CUDA error: no kernel image is available for execution on the device" (0.3.0 shows it raw;
  0.3.1 words it as which node to install). The task kept its High model.

**Left:** the new ghcr.io package made public after its first push (the publish job checks it).

### 32. Clone Patch on the splats (planned 2026-12-01)

**The request**: E1 of section 23 on the splats, the later phase the user chose on 2026-11-29 (the source a box,
copies moved and turned, the spherical harmonics rotated exactly about the vertical).

**Decisions (the user, 2026-12-01):**
- Copies are placed by clicking, as Edit 3D Model's Clone Patch does: a click puts a copy on the splats under the
  pointer, the wheel turns it 15 degrees a notch, Up and Down raise it, each click places another.
- Each copy is **Add** (put over what is there: overlaps blend, Splatshop's way) or **Replace** (the splats inside
  the copy's box removed first, so a bush or a chimney copies whole), switched while placing.

**Design (to refine while building):**
- Edit Splats, the panel's tool row: **Clone Patch** after Brush. It adds a source box in the middle of the view
  (as Add Box does, with its Move, Size and Turn handles and fields), then **Place Copies** starts placing; Done or
  Escape ends. One edit per placing session, each copy one Undo; **Place More Copies** on the edit in the list.
- The edit: `{"type": "clonepatch", "source": {center, size, turn} (a box), "copies": [{position [x, y, z], turn,
  raise, mode: "add" | "replace"}]}`, in the task's projection; `edits.shift` moves the source's centre and each
  copy's position.
- What a copy holds: the splats inside the source box that the edits above it keep; the edits below act on the
  copies too (a Remove box trims one), as on the model. Remove Floaters judges the trained model only: a copy of a
  splat it removes is removed with it. Colour Adjust changes the copies too.
- A copy's transform: the source's splats moved from the source box's bottom centre to the clicked point, turned
  about the vertical, raised. Each splat's rotation is turned (a quaternion product) and its spherical harmonics
  rotated exactly about z (each band's m and -m pairs by cos and sin of m times the turn; the basis' axes checked
  against a render, not assumed).
- The cut (`edits.py`, `training.py`'s shown model) now adds rows: the first edit that does. `keep_mask` becomes a
  pass over the edits that can append the copies' rows, with the mask of the rows so far.
- The view (`editor/viewer.js`): each copy previewed as a SplatMesh of the source's splats with the copy's
  transform, and the edits below it hiding its splats by the same rule (`editShapes.js`).
- Limits: 50 copies an edit, and a cap on the splats copies add (to choose from the spike's timings).

**Built (2026-12-01, branch `splat-clone`):** `edits.py` (`clean_clone`, `copy_box`, `sh_turn`, `turned_copy`,
`copies`; `keep_mask` removes what Replace copies land on), `crop.crop_ply`'s `extra` rows, `training.shown_model`
(the copies after the trained splats, with the boundary and floaters; its counts say `copied`); `editShapes.js`
(`keepMask` records each Clone Patch's source, `splatCopies`, `copyPlace`, `copyBox`, `newCloneSource`);
`editor/viewer.js` (each copy a SplatMesh of its source's splats copied from Spark's PackedSplats, SH included,
placed with the copy's turn; the placing session; the source box on the box handles; `copies()` on the live-check
hook); `Editor.jsx` (the Clone Patch button, the source's fields and Place Copies, the placing panel). A Clone
Patch may have no copies while its source is set up. Choices made while building (not asked): only the trained
splats are copied, never another Clone Patch's copies; a copy's middle is the source box's middle.

Spike result: Spark evaluates the SH in each mesh's own frame (the camera's position moved into it,
`viewToObject`), so a copy shown turned needs no coefficients turned in the browser; only the server turns them,
and the test checks them against Spark's basis written out.

Tests: Django `TestClonePatchOnSplats` (6) and `test_apply_edits_adds_a_clone_patchs_copies_after_the_trained_splats`;
Jest `splatClone.test.js` (5). Live (editor-check with `SPLATS=1`, check task copy, deleted after): a copy shows
in 0.4 s; Add and Replace (the roof under a Replace copy removed); Undo and Redo; the edited model's download has
exactly the splats the page's rule gives (210,590 and 226,738 on two runs, the boundary included).

**Open (for the user):** a source box's middle is where the surface was in the middle of the view; when that is a
roof edge and the patch is the driveway beside it, the driveway lies 4 m below the box's middle, and a copy clicked
onto the lawn puts its driveway 4 m under the lawn (its bushes poke through). The rule says to put the box's middle
on the patch's surface (the panel says so); another anchor (the source splats' median height, say) would forgive it.
**Decided (the user, 2026-12-01):** copies anchor at the median height of the source's splats, found when a placing
session starts and kept in the edit (`source.anchor`), so placed copies hold still; the box's centre's height when
left out. Built on branch `clone-anchor` (`edits.anchor_height`, `editShapes.sourceHeight`, the viewer's
`sourceHeight`, Editor's `startCopying`); tests in both suites, seen failing first.

**First, a spike:** does Spark show a turned copy's view-dependent colour right (its SH turned with the object, or
not), and how long does a copy's preview take on the check task's 216,865 splats.

**Tests:** Django (the edit checked and shifted; the copies' rows: positions, rotations, SH turned, against a
reference; Add and Replace; an edit below trimming a copy; the limits), Jest (`editShapes.js`'s copy rule), and a
live editor-check (placing, Undo, Apply Edits matching the preview).

### 33. The legacy node's install, upgrade and uninstall reviewed (2026-12-02)

The user asked, on the GTX 1080 machine, for bugs in the legacy node's install, uninstall and upgrade: outright bugs
fixed (each under a phase), the rest planned for review and prioritised.

**Checked live on the GTX 1080** (WSL2, Docker Desktop): install picking the legacy node (with WebODM: the dev
stack, `--name check`; and `--standalone`), its refusals of `--trainer opensplat` and `lichtfeld`, `status`,
`upgrade` (local image: token, port, network and trainer kept), `connect`, `uninstall --yes` (SplatMe's entry,
folder and volume removed, the image built here kept). All worked. The published standard node on the card fails
its first training with CUDA's "no kernel image" (see 31).

**Fixed (branch `legacy-install-fixes`, tests in `node/tests`, each seen failing first):**

1. **Without `nvidia-smi` on the machine, a GTX 10 was refused.** The install reads the GPU in the container after
   the download, but took "no `--trainer`" as the standard image: with the published images it downloaded the
   standard one (8 GB), refused and deleted it, and asked for a run again with `--trainer opensplat-legacy`; with
   `SPLATNODE_IMAGE` naming the legacy image it refused that very image (seen live). Now an install with no
   `--trainer` moves to the legacy image after the container's reading, and an image named by `SPLATNODE_IMAGE` is
   the trainer it carries (`image_trainer`: the image's `SPLATNODE_TRAINER_KIND` and `SPLATNODE_VARIANT`), refused
   on a GPU it can't run on. Checked live: the install that was refused now installs the legacy node.
2. **`upgrade` left a GTX 10 on the standard image.** A GTX 10 owner who installed before the legacy node has the
   standard image, which can't train there; the release tells them to upgrade, and `upgrade` kept the image. Now it
   moves an OpenSplat node to the other OpenSplat image when the GPU needs it (either way: a GPU changed since),
   with its jobs, token and port; a pinned or hand-named image is left, with a message; a LichtFeld node on a GTX 10
   is told to reinstall. Not checked live: the move pulls the published legacy image, which exists only after the
   release (see P5).
3. **A driver too old for the image was called a missing Container Toolkit.** On Linux the NVIDIA Container
   Toolkit refuses an image whose CUDA the driver is too old for ("unsatisfied condition: cuda>=12.6"); the install
   printed that, then "needs ... the NVIDIA Container Toolkit". Now it says the driver is too old, with the versions.
   The toolkit's words are from its source, not a capture: Docker Desktop doesn't enforce the requirement (tried
   here with `NVIDIA_REQUIRE_CUDA=cuda>=14.0`: the container started).
4. **A CUDA failure was reported as its stack trace's last frame.** The node kept CUDA's line apart only for "no
   kernel image"; any other CUDA error came out as "The trainer ended with code 1: frame #24: <unknown function>
   ...", as the published 0.3.0 node showed on this card. Now the node keeps the first line that says why CUDA
   failed ("CUDA error:", "what():"), uses it when the tail ends in a stack frame, and names a driver too old for
   the image's CUDA (where Docker Desktop lets the container start, it fails at the first training). Node 0.3.1 is
   not published yet, so no new `VERSION`. The legacy image rebuilt with it trains (Draft, 93 s).

Docs: The Splat Node (Trainers, Older GPUs), the changelog.

**Planned, for the user to prioritise** (most useful first):

- P1 and P2, built (the user asked for both, 2026-12-02; branch `status-and-driver-checks`):
  - P1. `status` says when the node's image doesn't run on its GPU (the GPU as this machine's `nvidia-smi` reads
    it, else as the node's `/info` says), with `upgrade` for a published OpenSplat image, a new install otherwise,
    and LichtFeld on a GTX 10 told to reinstall.
  - P2. The driver checked before the download, by `install` and `upgrade`: `nvidia-smi`'s header says the highest
    CUDA its driver runs, against the image's (its `NVIDIA_REQUIRE_CUDA` when the image is here, else 12.6 for the
    legacy image and 12.8 for the others; a test keeps those equal to the Dockerfiles' base images). It is the only
    driver check at install on Docker Desktop.
  - Tests in `node/tests` (each seen failing first). Live on the GTX 1080: install passes the check (CUDA 13.0);
    with `nvidia-smi` wrapped to say 12.4 it refuses before the download, leaving no folder; `status` says nothing
    for the legacy node and gives `upgrade` once its `.env` names the standard image, also from `/info` without
    `nvidia-smi`.
- P3 dropped (the user, 2026-12-02): the GTX 1080's training time is the older machine's, not a problem to solve.
- P4, built (the user asked, 2026-12-02; branch `compose-legacy`): `node/compose.legacy.yml`, given after
  `compose.yml`, runs the legacy node without the script: the published `splatme-node-legacy`, or with `--build`
  the same image from `legacy.args`'s arguments, which it repeats (a test in `node/tests` keeps them equal; the
  comment in `legacy.args` says so). Live on the GTX 1080: `--build` built it from the cache and `/info` said
  `variant: legacy`, compute capability 6.1. Docs: The Splat Node's "Without the script".
- P5. The upgrade's move (fix 2) checked live after the release, on a GTX 10: 0.5.0's `splatnode.sh` installs the
  standard node, the new one upgrades it to the legacy image and a training follows. Could join the `release-check`
  skill for releases that change the node's images.
- P6. Machines with several GPUs: the install reads GPU 0, and the node gets one GPU (`count: 1`), so a GTX 10 beside
  a newer card is judged by whichever is GPU 0, and the GPU can't be chosen (`device_ids`). Rare; to decide whether
  it is worth an option. Decided and built: 34.


### 34. Several GPUs on one machine (P6, decided 2026-12-02)

The user's design (2026-12-02), from 33's P6: automatic on a machine with several GPUs, and each splat node may be
given a GPU in SplatMe, offered only when the node has several. Until one is given, the node's box on the admin page
takes the warning colour with a bold message recommending one. A GPU that disappears or changes (a hardware change)
reverts the node to automatic.

**Decisions (the user, 2026-12-02):** automatic is the first GPU the node's image can run on (compatible: 6.0 to
7.4 for the legacy image, 7.5 and later for the others; one whose nvidia-smi can't say counts as compatible);
on a machine of mixed GPUs `splatnode.sh install` with no `--trainer` picks the newest GPU's node and names the
node the others need, to install beside it with `--name`.

**Design:**

- The node's container gets every GPU (`count: all`, written again by `upgrade`); OpenSplat and LichtFeld Studio
  train on one, so each job runs with `CUDA_VISIBLE_DEVICES` set to its GPU's UUID. `/info` lists `gpus` (index,
  UUID, name, memory, compute capability, `compatible`) beside `gpu` (the one a job would use now, for SplatMe
  before this), and `supports.gpu`. A job takes `gpu` (a UUID): used when it is one of the compatible GPUs at the
  job's start, else automatic; the job's log says which GPU and why.
- SplatMe keeps the GPU given to a node (its UUID: a replaced card has another) in the node's entry, and sends it
  with each job. When the node no longer lists it, SplatMe clears it (back to automatic, and the warning shows).
- The admin page: the node's box lists its GPUs; with several and none given, it is a warning (`alert-warning`,
  WebODM's theme) with the bold message. The node's Edit form has a GPU field (Automatic, or one of the compatible
  GPUs) only when the node lists several.
- `splatnode.sh` reads every GPU: install picks the image by the newest one, and refuses a trainer only when no GPU
  can run it; `status` and `upgrade` move or advise only when none can.

**Steps (branch `multi-gpu`):** 1. the node (`splatnode.py`, its tests); 2. the script and compose files;
3. SplatMe (`training.py`, `api.py`, `node.html`, Django tests); 4. docs; 5. live: this machine has one GPU, so a
node on the host with a stand-in nvidia-smi listing two GPUs, added to the dev stack's SplatMe, for the page and
the job's GPU; a real two-GPU machine is a tester's.

**Built (2026-12-02, branch `multi-gpu`).** Node tests (the GPU picked, given, gone, or not one the image runs on;
`CUDA_VISIBLE_DEVICES` reaching the trainer; the install on mixed GPUs), Django tests (the GPU assigned, refused,
sent with a job, forgotten when the node no longer lists it; `gpus_unassigned`), Jest, ESLint, Ruff. Live, against
a node on the host with a stand-in nvidia-smi (a GTX 1080 and an RTX 3060) added to the dev stack: the box is a
warning with the bold message, the GTX 1080 marked as not one the image runs on; Edit offers Automatic and the RTX
3060 only (no GPU field on the one-GPU node); saved, the box turns green with "assigned to this node"; a job sent
through `training.job_gpu` and `node.py` logged "Training on GPU 1, NVIDIA GeForce RTX 3060 (the GPU given to this
node)" with the trainer seeing `CUDA_VISIBLE_DEVICES` set to its UUID; the RTX 3060 replaced by another card in
the stand-in, SplatMe logged that it forgot the GPU and the box showed the warning again (the node's first answer
after the change is its previous reading of nvidia-smi, refreshed meanwhile; the next shows the new card). Width
390: the box and form fit. Still a tester's: a real machine with two GPUs.
After the merge, the dev stack's legacy node rebuilt with it (`count: all`) trained Sheffield Park's Draft on the
GTX 1080 in 113 s, 2.6 GB at peak: with one GPU the log has no GPU line and the trainer no `CUDA_VISIBLE_DEVICES`,
as before.
