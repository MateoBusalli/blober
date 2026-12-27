#!/usr/bin/env bash
# Installe Blober pour cet utilisateur : installe ce qui manque, l'ajoute au menu des applis et au démarrage, puis le lance.
#   ./install.sh            installe (à relancer si le dossier a été déplacé)
#   ./install.sh --yes      pareil, sans rien demander
#   ./install.sh --check    vérifie seulement, ne change rien
#   ./install.sh --remove   enlève le menu et le démarrage ; le dossier et les réglages restent
dir="$(cd "$(dirname "$0")" && pwd)"
unit="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/blober.service"
entry="${XDG_DATA_HOME:-$HOME/.local/share}/applications/blober.desktop"
has() { type -P "$1" >/dev/null; }
session() { has systemctl && systemctl --user show-environment >/dev/null 2>&1; }      # systemd gère la session

case "$1" in
  ""|--yes|--check) ;;
  --remove)
    if session; then systemctl --user disable --now blober.service 2>/dev/null; else "$dir/slime.sh" stop; fi
    rm -f "$unit" "$entry"; session && systemctl --user daemon-reload
    echo "Blober est retiré du menu et du démarrage. Pour tout effacer, supprime aussi $dir."; exit 0 ;;
  *) sed -n '2,6s/^# \{0,1\}//p' "$0"; exit 1 ;;
esac
[ "$(id -u)" = 0 ] && [ -z "$BLOBER_ROOT" ] && { echo "Lance-le avec ton utilisateur, sans sudo : il demandera le mot de passe seulement s'il en a besoin."; exit 1; }

# Ce qu'il faut, et le paquet qui l'apporte selon la distribution.
. /etc/os-release 2>/dev/null
os=; for i in $ID $ID_LIKE; do case "$i" in nixos|arch|fedora|ubuntu|debian|opensuse*|suse|void) os="$i"; break;; esac; done
quick() { has qs || has quickshell || has nix; }
qtway() {
  case "$os" in debian|ubuntu) ;; *) return 0;; esac
  { ! has qs && ! has quickshell && has nix; } || { ls /usr/lib/*/qt6/plugins/wayland-shell-integration/libxdg-shell.so && ls /usr/lib/*/qt6/qml/QtQuick/Window/qmldir; } >/dev/null 2>&1
}
need=(); more=()
echo "Vérification (${PRETTY_NAME:-distribution inconnue}) :"
line() { printf '  %-8s %s\n' "$1" "$2"; }
want() { if "${@:4}"; then line ok "$2"; elif [ "$1" = must ]; then line MANQUE "$2"; need+=("$3"); else line option "$2 : absent"; more+=("$3"); fi; }
want must "Quickshell" quickshell quick
if ! qtway; then line MANQUE "Qt pour Wayland et QML"; need+=(qtwayland); fi
want must "python3" python3 has python3
want can "cava (lumières en rythme)" cava eval 'has cava || has nix'
want can "dbus-monitor (courrier)" dbus has dbus-monitor
if has hyprctl; then line ok "Hyprland"; else line option "Hyprland : absent. Ailleurs, il vit sa vie mais ne grimpe pas sur les fenêtres et ne les mange pas"; fi
url="$(sed -nE 's/.*"url": *"([^"]*)".*/\1/p' "$dir/config.json")"
if has curl && curl -s -o /dev/null -m 3 "$url"; then line ok "IA pour discuter ($url)"; else line option "IA pour discuter : rien ne répond à $url (voir README)"; fi
[ "$1" = --check ] && { [ ${#need[@]} = 0 ]; exit; }

if [ $((${#need[@]} + ${#more[@]})) -gt 0 ]; then
  pk=(); extra=
  for p in "${need[@]}" "${more[@]}"; do case "$os:$p" in
    arch:python3) pk+=(python);;
    fedora:dbus) pk+=(dbus-tools);;
    debian:dbus|ubuntu:dbus) pk+=(dbus-bin);;
    *suse*:dbus) pk+=(dbus-1-tools);;
    *:qtwayland) pk+=(qt6-wayland qml6-module-qtquick qml6-module-qtquick-window);;
    *) pk+=("$p");;
  esac; done
  # Quickshell n'est pas dans les dépôts officiels d'Ubuntu ni d'openSUSE : dépôts de la communauté, cités par sa documentation.
  case "$os:${need[*]}" in
    ubuntu:*quickshell*) extra="sudo apt-get install -y software-properties-common && sudo add-apt-repository -y ppa:avengemedia/danklinux && ";;
    *suse*:*quickshell*) extra="sudo zypper --gpg-auto-import-keys addrepo -f https://download.opensuse.org/repositories/home:/AvengeMedia:/danklinux/openSUSE_Tumbleweed/home:AvengeMedia:danklinux.repo ; sudo zypper --gpg-auto-import-keys refresh && ";;
  esac
  case "$os" in
    arch) cmd="sudo pacman -S --needed --noconfirm ${pk[*]}";;
    fedora) cmd="sudo dnf install -y ${pk[*]}";;
    debian|ubuntu) cmd="${extra}sudo apt-get update && sudo apt-get install -y ${pk[*]}";;
    *suse*) case "$ID:$extra" in opensuse-tumbleweed:*|*:) cmd="${extra}sudo zypper install -y ${pk[*]}";; *) cmd=;; esac;;
    void) cmd="sudo xbps-install -Sy ${pk[*]}";;
    *) cmd=;;
  esac
  if [ -n "$cmd" ]; then
    echo; echo "Pour installer ce qui manque :"; echo "  $cmd"
    if [ "$1" = --yes ]; then a=o; elif [ -t 0 ]; then read -rp "Je lance cette commande ? [o/N] " a; else a=n; fi
    case "$a" in [oOyY]*) bash -c "$cmd" || echo "L'installation des paquets a échoué.";; esac
  elif [ ${#need[@]} -gt 0 ]; then echo; echo "À installer avec ta distribution : ${need[*]} (Quickshell : https://quickshell.org)"
  fi
  hash -r
  { quick && qtway && has python3; } || { echo "Il manque encore quelque chose : Blober n'est pas installé."; exit 1; }
fi

mkdir -p "$(dirname "$entry")"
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

auto=
if session; then
  mkdir -p "$(dirname "$unit")"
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
  systemctl --user daemon-reload && systemctl --user enable blober.service 2>/dev/null && systemctl --user restart blober.service || { echo "Le démarrage a échoué : systemctl --user status blober.service"; exit 1; }
  systemctl --user -q is-active graphical-session.target && auto=1
else
  "$dir/slime.sh" stop; "$dir/slime.sh" start
fi
echo; echo "C'est bon, il arrive. Ses réglages : « Blober » dans le menu des applis, ou ./slime.sh app"
if [ -z "$auto" ]; then
  echo "Pour qu'il revienne à chaque démarrage, ajoute cette ligne à la config de ton bureau :"
  if has hyprctl && hyprctl status 2>/dev/null | grep -q "configProvider: lua"; then echo "  hl.on(\"hyprland.start\", function() hl.exec_cmd([['$dir/slime.sh' start]]) end)"
  else echo "  exec-once = '$dir/slime.sh' start      (Hyprland ; pour Sway : exec '$dir/slime.sh' start)"; fi
fi
