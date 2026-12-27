#!/usr/bin/env bash
# Refait les vignettes de la collection depuis des photos brutes : tools/thumbs.sh DOSSIER (voir « slime.sh thumbs »). Cadre 88 x 80 autour de lui, plus une version grise.
out="$(cd "$(dirname "$0")/.." && pwd)/assets/thumbs"; mkdir -p "$out"
one() {
  read -r w h x y < <(magick "$1" -alpha extract -threshold 25% -trim -format '%w %h %X %Y' info: | tr -d '+')
  cx=$((x + w / 2))
  case "$(basename "$1" .png)" in torche|panne) cx=122 ;; etourdi|f_etoile|dodo|chute) [ $cx -lt 98 ] && cx=98; [ $cx -gt 126 ] && cx=126 ;; dj|lacher|drop|canape|pause|chut|frayeur) cx=112; y=$((y + h - 74)) ; h=70 ;; esac
  [ $cx -lt 44 ] && cx=44; [ $cx -gt 180 ] && cx=180
  cy=$((y + h / 2)); [ $h -gt 78 ] && cy=$((y + h - 38)); n="$(basename "$1" .png)"
  [ $n = f_pyramide ] && cx=112 && cy=72
  # Assis sur le canapé et tourné vers nous (ou debout de peur), il est trop grand : cadre plus large, réduit.
  case $n in bureau|compile|plantage|rappel) magick "$1" -background none -gravity NorthWest -crop 121x110+$((x + w / 2 - 60))+$((y + h - 104)) +repage -extent 121x110 -filter box -resize 88x80! "$2/$n.png"; magick "$2/$n.png" -colorspace Gray -colorspace sRGB "$2/${n}_g.png"; return ;;
    cherche|trouve|disco|repos) magick "$1" -gravity Center -filter box -resize 88x80^ -extent 88x80 "$2/$n.png"; magick "$2/$n.png" -colorspace Gray -colorspace sRGB "$2/${n}_g.png"; return ;; esac
  case $n in pause|chut|frayeur) magick "$1" -background none -gravity NorthWest -crop 121x110+$((cx - 60))+$((y + h - 108)) +repage -extent 121x110 -filter box -resize 88x80! "$2/$n.png"; magick "$2/$n.png" -colorspace Gray -colorspace sRGB "$2/${n}_g.png"; return ;; esac
  magick "$1" -background none -gravity NorthWest -crop 88x80+$((cx - 44))+$((cy - 40)) +repage -extent 88x80 "$2/$n.png"
  magick "$2/$n.png" -colorspace Gray -colorspace sRGB "$2/${n}_g.png"
}
export -f one; ls "$1"/*.png | xargs -P 8 -I{} bash -c 'one "$1" "$2"' _ {} "$out"
ls "$out" | wc -l
