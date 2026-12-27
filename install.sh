#!/usr/bin/env bash
# Installe Blober pour cet utilisateur : vérifie ce qu'il faut, l'ajoute au menu des applis et au démarrage, puis le lance.
#   ./install.sh            installe (à relancer si le dossier a été déplacé)
#   ./install.sh --check    vérifie seulement, ne change rien
#   ./install.sh --remove   enlève le menu et le démarrage ; le dossier et les réglages restent
dir="$(cd "$(dirname "$0")" && pwd)"
unit="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/blober.service"
entry="${XDG_DATA_HOME:-$HOME/.local/share}/applications/blober.desktop"
has() { type -P "$1" >/dev/null; }

if [ "$1" = --remove ]; then
  systemctl --user disable --now blober.service 2>/dev/null
  rm -f "$unit" "$entry"; systemctl --user daemon-reload
  echo "Blober est retiré du menu et du démarrage. Pour tout effacer, supprime aussi $dir."; exit 0
fi

bad=0
ok() { echo "  ok       $1"; }
no() { echo "  MANQUE   $1"; bad=1; }
maybe() { echo "  option   $1"; }
echo "Vérification :"
if has hyprctl; then ok "Hyprland"; else no "Hyprland : Blober ne marche qu'avec lui"; fi
if has qs || has quickshell; then ok "Quickshell"; elif has nix; then ok "Quickshell (récupéré par nix au premier lancement)"; else no "Quickshell 0.3 ou plus : https://quickshell.org"; fi
if has python3; then ok "python3"; else no "python3"; fi
if has systemctl; then ok "systemd (démarrage avec la session)"; else no "systemd : sans lui, lance ./slime.sh toi-même au démarrage"; fi
if has cava; then ok "cava (rythme de la musique)"; elif has nix; then ok "cava (récupéré par nix)"; else maybe "cava : sans lui, pas de lumières en rythme"; fi
if has dbus-monitor; then ok "dbus-monitor (notifications)"; else maybe "dbus-monitor : sans lui, il n'apporte pas le courrier"; fi
url="$(sed -nE 's/.*"url": *"([^"]*)".*/\1/p' "$dir/config.json")"
if has curl && curl -s -o /dev/null -m 3 "$url"; then ok "IA pour discuter ($url)"; else maybe "IA pour discuter : rien ne répond à $url (voir config.json)"; fi
[ "$1" = --check ] && exit $bad
[ $bad = 0 ] || { echo "Il manque quelque chose : rien n'a été installé."; exit 1; }

mkdir -p "$(dirname "$unit")" "$(dirname "$entry")"
cat > "$unit" <<UNIT
[Unit]
Description=Blober, le compagnon à l'écran
After=graphical-session.target
PartOf=graphical-session.target

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart="$dir/slime.sh" start
ExecStop="$dir/slime.sh" stop

[Install]
WantedBy=graphical-session.target
UNIT
cat > "$entry" <<ENTRY
[Desktop Entry]
Type=Application
Name=Blober
Comment=Ses réglages et sa collection d'animations
Exec="$dir/slime.sh" app
Icon=$dir/assets/icon.png
Terminal=false
Categories=Utility;
ENTRY
systemctl --user daemon-reload && systemctl --user enable blober.service 2>/dev/null && systemctl --user restart blober.service || { echo "Le démarrage a échoué : systemctl --user status blober.service"; exit 1; }
echo "C'est bon, il arrive. Ses réglages : « Blober » dans le menu des applis, ou ./slime.sh app"
