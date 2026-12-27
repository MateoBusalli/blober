#!/usr/bin/env bash
# Fait trembler tout l'écran pendant l'explosion, puis remet les réglages d'avant. Rien n'est écrit dans la config.
dir="$(cd "$(dirname "$0")" && pwd)"
exec 9>"${XDG_RUNTIME_DIR:-/tmp}/slime-quake.lock"; flock -n 9 || exit 0
get() { hyprctl getoption "$1" -j | sed -nE "s/.*\"$2\": *\"?([^\",}]*)\"?.*/\1/p" | head -1; }
shader="$(get decoration:screen_shader str)"; damage="$(get debug:damage_tracking int)"
case "$shader" in ""|*/quake.glsl) shader="[[EMPTY]]";; esac
[ -n "$damage" ] || exit 1
back() { hyprctl --batch "keyword decoration:screen_shader $shader ; keyword debug:damage_tracking $damage" >/dev/null; }
trap back EXIT; trap 'exit 1' INT TERM HUP
hyprctl --batch "keyword debug:damage_tracking 0 ; keyword decoration:screen_shader $dir/quake.glsl" >/dev/null
sleep 11.2
