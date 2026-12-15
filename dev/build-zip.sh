#!/usr/bin/env bash
# Builds the plugin's release zip from a commit (HEAD unless given): dist/splatme-<version>.zip, the committed splatme/
# folder as its single root (as WebODM's Upload Plugin and its plugin directory require), without the tests or
# anything git ignores (public/build, the generated webpack.config.js: WebODM builds the page scripts itself).
# Also its .sha256 (the hash WebODM-Plugins' directory.json lists) and checks that the manifest's
# version is the one given, when one is (a release tag's, without its "v").
# --windows also builds dist/splatme-<version>-windows.zip, for WebODM's Windows app, which has no webpack: the same
# files plus public/build, built by webpack in the WebODM image dev/webodm.sh pins (Docker is needed).
#   dev/build-zip.sh [--windows] [commit] [version]
set -euo pipefail
cd "$(dirname "$0")/.."
windows=0
if [ "${1:-}" = --windows ]; then windows=1; shift; fi
ref="${1:-HEAD}"
want="${2:-}"

version="$(git show "$ref:splatme/manifest.json" | python3 -c 'import json, sys; print(json.load(sys.stdin)["version"])')"
if [ -n "$want" ] && [ "$want" != "$version" ]; then
    echo "The manifest's version is $version, not $want: update splatme/manifest.json first." >&2
    exit 1
fi

zip="splatme-$version.zip"
mkdir -p dist
rm -f "dist/$zip" "dist/$zip.sha256"
# git archive: only committed files, each with the commit's time, so the same commit gives the same zip (in UTC:
# a zip's times are local, and the release workflow runs in UTC)
TZ=UTC git archive --format=zip -o "dist/$zip" "$ref" -- splatme ':!splatme/tests' ':!splatme/public/__tests__'
(cd dist && sha256sum "$zip" > "$zip.sha256")
echo "dist/$zip: SplatMe $version from $(git rev-parse --short "$ref"), sha256 $(cut -d' ' -f1 "dist/$zip.sha256")"

[ "$windows" = 1 ] || exit 0

image="$(sed -n 's/^export SM_WEBAPP_IMAGE=//p' dev/webodm.sh)"
[ -n "$image" ] || { echo "dev/webodm.sh names no SM_WEBAPP_IMAGE." >&2; exit 1; }
work="$(mktemp -d)"
trap 'rm -rf -- "${work:?}"' EXIT
python3 -m zipfile -e "dist/$zip" "$work"
# The bundles plugin.py asks WebODM to build, with the webpack.config.js WebODM would write for them
docker run --rm -i --network none -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$work/splatme:/webodm/coreplugins/splatme" \
    -w /webodm/coreplugins/splatme/public --entrypoint bash "$image" -euc 'python - && webpack-cli' <<'EOF'
import json, re, string
source = open("../plugin.py").read()
names = re.findall(r'"(\w+)\.jsx"', re.search(r"def build_jsx_components\(self\):\n(.+)", source).group(1))
template = string.Template(open("/webodm/app/plugins/templates/webpack.config.js.tmpl").read())
open("webpack.config.js", "w").write(template.substitute(entry_json=json.dumps({n: [f"./{n}.jsx"] for n in names})))
EOF

windows_zip="splatme-$version-windows.zip"
rm -f "dist/$windows_zip" "dist/$windows_zip.sha256"
python3 - "dist/$zip" "dist/$windows_zip" "$work/splatme" <<'EOF'
import os, re, shutil, sys, zipfile
source, target, plugin = sys.argv[1:]
build = os.path.join(plugin, "public", "build")
# Each page needs its script and its styles: without one the page is blank in the Windows app
names = re.search(r"^BUNDLES = \((.+)\)", open(os.path.join(plugin, "plugin.py")).read(), re.M).group(1)
for name in re.findall(r'"(\w+)"', names):
    for file in (f"{name}.js", f"{name}.css"):
        path = os.path.join(build, file)
        if not os.path.isfile(path) or not os.path.getsize(path):
            sys.exit(f"webpack did not build public/build/{file}.")
shutil.copyfile(source, target)
with zipfile.ZipFile(target, "a", zipfile.ZIP_DEFLATED) as z:
    when = z.getinfo("splatme/manifest.json").date_time  # the commit's time, as the other files
    for file in sorted(os.listdir(build)):
        info = zipfile.ZipInfo(f"splatme/public/build/{file}", when)
        info.compress_type, info.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
        with open(os.path.join(build, file), "rb") as f:
            z.writestr(info, f.read())
EOF
(cd dist && sha256sum "$windows_zip" > "$windows_zip.sha256")
echo "dist/$windows_zip: with the pages' scripts built, sha256 $(cut -d' ' -f1 "dist/$windows_zip.sha256")"
