#!/usr/bin/env bash
# Le raccourci de fermeture (killactive, Super+Q ici) envoie aussi « slime-close » : le slime sait que c'est toi qui fermes.
# Ajouté en mémoire seulement, à côté du raccourci existant ; aucun fichier de config n'est modifié.
hyprctl binds -j | python3 -c '
import json, sys
B = json.load(sys.stdin); M = ((64, "SUPER"), (1, "SHIFT"), (4, "CTRL"), (8, "ALT"))
have = {(b["modmask"], b["key"].lower()) for b in B if b["dispatcher"] == "event" and b["arg"] == "slime-close"}
for b in B:
    if b["dispatcher"] == "killactive" and b["key"] and not b["submap"] and (b["modmask"], b["key"].lower()) not in have:
        print(" ".join(n for m, n in M if b["modmask"] & m) + ", " + b["key"] + ", event, slime-close")
' | while read -r line; do hyprctl keyword bind "$line" >/dev/null; done
# Son appli est une vraie fenêtre : flottante, nue (c'est lui qui dessine ses bords), sans animation puisqu'il s'étire lui-même.
hyprctl --batch "$(for r in "float on" "border_size 0" "rounding 0" "no_shadow on" "no_blur on" "no_anim on" "no_dim on"; do printf 'keyword windowrule %s, match:title ^Blober$ ; ' "$r"; done)" >/dev/null
