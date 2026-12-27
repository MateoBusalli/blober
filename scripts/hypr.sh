#!/usr/bin/env bash
# Tout ce que Blober demande à Hyprland, dans la langue de sa config : hyprland.lua (0.55 et plus) ou hyprland.conf (jusqu'à 0.56).
# Tout reste en mémoire, aucun fichier de config n'est modifié.
#   hypr.sh setup | focus ADRESSE | move ADRESSE X Y | quake
dir="$(cd "$(dirname "$0")" && pwd)"
type -P hyprctl >/dev/null && [ -n "$HYPRLAND_INSTANCE_SIGNATURE" ] || exit 0
lua=; hyprctl status 2>/dev/null | grep -q "configProvider: lua" && lua=1

# Le raccourci de fermeture (Super+Q par exemple) envoie aussi « slime-close » : Blober sait que c'est toi qui fermes.
closekeys() {
  hyprctl binds -j | python3 -c '
import json, sys
lua = sys.argv[1] == "1"
B = json.load(sys.stdin); M = ((64, "SUPER"), (1, "SHIFT"), (4, "CTRL"), (8, "ALT"))
mine = lambda b: b.get("description") == "slime-close" if lua else b["dispatcher"] == "event" and b["arg"] == "slime-close"
have = {(b["modmask"], b["key"].lower()) for b in B if mine(b)}
for b in B:
    if b["dispatcher"] == ("HL.Dispatcher(close)" if lua else "killactive") and b["key"] and not b["submap"] and (b["modmask"], b["key"].lower()) not in have:
        mods = [n for m, n in M if b["modmask"] & m]
        if lua: print("hl.bind(%s, hl.dsp.event(\"slime-close\"), { description = \"slime-close\" })" % json.dumps(" + ".join(mods + [b["key"]])))
        else: print(" ".join(mods) + ", " + b["key"] + ", event, slime-close")
' "$lua"
}

case "$1" in
  setup)
    closekeys | while read -r line; do if [ -n "$lua" ]; then hyprctl eval "$line"; else hyprctl keyword bind "$line"; fi; done >/dev/null
    # Son appli est une vraie fenêtre : flottante, nue (c'est lui qui dessine ses bords), sans animation puisqu'il s'étire lui-même.
    if [ -n "$lua" ]; then
      hyprctl eval 'hl.window_rule({ name = "blober", match = { title = "^Blober$" }, float = true, border_size = 0, rounding = 0, no_shadow = true, no_blur = true, no_anim = true, no_dim = true })'
    else
      hyprctl --batch "$(for r in "float on" "border_size 0" "rounding 0" "no_shadow on" "no_blur on" "no_anim on" "no_dim on"; do printf 'keyword windowrule %s, match:title ^Blober$ ; ' "$r"; done)"
    fi >/dev/null ;;
  focus) if [ -n "$lua" ]; then hyprctl dispatch "hl.dsp.focus({ window = \"address:$2\" })"; else hyprctl dispatch focuswindow "address:$2"; fi >/dev/null ;;
  move) if [ -n "$lua" ]; then hyprctl dispatch "hl.dsp.window.move({ x = $3, y = $4, window = \"address:$2\" })"; else hyprctl dispatch movewindowpixel "exact $3 $4,address:$2"; fi >/dev/null ;;
  quake)
    # Fait trembler tout l'écran pendant l'explosion, puis remet les réglages d'avant.
    exec 9>"${XDG_RUNTIME_DIR:-/tmp}/slime-quake.lock"; flock -n 9 || exit 0
    get() { hyprctl getoption "$1" -j | sed -nE "s/.*\"$2\": *\"?([^\",}]*)\"?.*/\1/p" | head -1; }
    put() {
      if [ -n "$lua" ]; then hyprctl eval "hl.config({ debug = { damage_tracking = $1 }, decoration = { screen_shader = \"$2\" } })"
      else hyprctl --batch "keyword debug:damage_tracking $1 ; keyword decoration:screen_shader $2"; fi >/dev/null
    }
    shader="$(get decoration:screen_shader str)"; damage="$(get debug:damage_tracking int)"
    case "$shader" in ""|*/quake.glsl) shader="[[EMPTY]]";; esac
    [ -n "$damage" ] || exit 1
    trap 'put "$damage" "$shader"' EXIT; trap 'exit 1' INT TERM HUP
    put 0 "$dir/quake.glsl"
    sleep 11.2 ;;
esac
