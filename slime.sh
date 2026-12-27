#!/usr/bin/env bash
# ./slime.sh               lance le slime | stop : le range
# ./slime.sh app           ouvre ses réglages et sa collection (il devient la fenêtre) | closeapp
# ./slime.sh awake false   le désactive : plus rien à l'écran, son appli reste disponible (true : il revient)
# ./slime.sh ask "..."     lui parle | open | close | answer | walk
# ./slime.sh scenes        liste des scènes et des formes
# ./slime.sh arrive        rejoue son arrivée du démarrage
# ./slime.sh gesture NOM   joue une scène (loupe, donut, danse, parapluie...)
# ./slime.sh form NOM SEC  prend une forme (chat, canard, fusee, coeur...)
# ./slime.sh wheel 12        ouvre la roue des formes (comme le clic droit)
# ./slime.sh shake 1500      le secoue (en millisecondes)
# ./slime.sh poke           comme un clic sur lui (easter egg de sa forme) ; pokeprop : clic sur l'objet tenu
# ./slime.sh eat           avale l'image de la fenêtre active, sans la fermer (démo)
# ./slime.sh windows false ne mange plus les fenêtres fermées (true : si)
# ./slime.sh react false   ne réagit plus à la musique ni aux vidéos (true : si) | playing : ce qu'il a détecté
# ./slime.sh demo musique false   force le set de DJ (video : le canapé ; true : en pause ; auto : retour à la normale)
# ./slime.sh disco true     plein disco pendant son set (false : arrête) ; à la souris : cinq clics sur lui
# ./slime.sh drop_           déclenche un drop (flammes) pendant le set de DJ
# ./slime.sh job bureau   force le boulot (compile, mdp, push, rien ; auto : retour à la normale) | busy : ce qu il a vu
# ./slime.sh seek true     il gonfle et te cherche (false : trouvé)
# ./slime.sh remind 1200 "Sortir le linge"   rappel dans N secondes | time : ce qui est prévu
# ./slime.sh pomodoro 25    séance de concentration (0 : arrête) | skip : passe la pause | mail : simule une notification
# ./slime.sh mood NOM | melt SEC | tall SEC | split NOMBRE | toss VX VY SPIN
dir="$(cd "$(dirname "$0")" && pwd)"
# Quickshell installé sur le système, sinon celui de nixpkgs.
if bin="$(type -P qs || type -P quickshell)"; then qs() { "$bin" "$@"; }; else qs() { nix --extra-experimental-features "nix-command flakes" run nixpkgs#quickshell -- "$@"; }; fi
case "${1:-start}" in
  start)
    # Le pilote NVIDIA plante parfois en compilant un shader tout neuf : on vérifie qu'il est debout, sinon on relance.
    for try in 1 2 3; do
      qs -p "$dir" -d -n --log-rules "quickshell.io.socket=false"
      sleep 2.5; qs list -p "$dir" 2>/dev/null | grep -q "Process ID" && break
    done ;;
  # Arrêt direct : la fermeture propre de Quickshell 0.3.0 plante (IdleMonitor) et le relance.
  stop) for p in $(qs list -p "$dir" 2>/dev/null | grep -oP "Process ID: \K\d+"); do kill -9 "$p"; done ;;
  app) qs list -p "$dir" 2>/dev/null | grep -q "Process ID" || { "$0" start; sleep 1.5; }; qs ipc -p "$dir" call pet app ;;
  *) qs ipc -p "$dir" call pet "$@" ;;
esac
