#!/usr/bin/env bash
# Compile les shaders.
set -e
cd "$(dirname "$0")/../shaders"
qsb="$(nix build --no-link --print-out-paths nixpkgs#qt6.qtshadertools | head -1)/bin/qsb"
for f in body.frag ink.frag cloth.vert cloth.frag wind.frag show.frag nuke.frag wheel.frag decor.frag fire.frag gel.frag eyes.frag seek.frag disco.frag; do "$qsb" --glsl "300 es,330" --hlsl 50 --msl 12 -o $f.qsb $f & done; wait
