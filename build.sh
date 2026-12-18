#!/bin/bash
# Packs the modules in js/ into one file, js/app.js, that also runs on older iPads (Safari 12+).
# Run after every code change:  ./build.sh
set -e
cd "$(dirname "$0")"
ESBUILD=$(command -v esbuild || echo /opt/npm-tools/node_modules/esbuild/bin/esbuild)
node tools/compat-css.js
v=$(date +%s)
"$ESBUILD" js/main.js --define:BUILD_V="\"$v\"" --bundle --format=iife --target=es2017 --minify --legal-comments=none --sourcemap --outfile=js/app.js --log-level=warning
# Stamp every file the page loads with this build's number, so browsers never mix a new script with old styles or lessons.
sed -i -E "s#(js/app\.js|css/app\.css|css/compat\.css)(\?v=[0-9]*)?\"#\1?v=$v\"#g" index.html
echo "built js/app.js ($(wc -c < js/app.js) bytes)"
