# Blober

Un slime cubique détective, fedora et trench trop grand, qui vit sur ton bureau. Mi-goofy, mi-blasé.

![Quelques animations](assets/apercu.png)

Il se promène, grimpe sur tes fenêtres et réagit à ce qui se passe sur le PC. Tu peux l'attraper, le lancer, l'écraser et lui voler ses objets.

## Installer

```sh
git clone https://github.com/MateoBusalli/blober.git ~/.local/share/blober
~/.local/share/blober/install.sh
```

L'installateur cherche ce qui manque, montre la commande qui l'installerait et attend ton accord. Il ajoute ensuite Blober au menu des applis et au démarrage, puis le lance. Le dossier doit rester à sa place : si tu le déplaces, relance `install.sh`.

| Commande | Effet |
|---|---|
| `./install.sh --check` | Vérifie sans rien changer |
| `./install.sh --yes` | Installe sans rien demander |
| `./install.sh --remove` | Retire Blober du menu et du démarrage |
| `git pull && ./install.sh` | Met à jour |

### Distributions

| Distribution | Quickshell vient de |
|---|---|
| NixOS, ou toute distribution avec nix | nixpkgs, récupéré au premier lancement |
| Arch, Fedora, Debian (testing, sid), Void | Dépôts officiels |
| Ubuntu 26.04 | PPA `avengemedia/danklinux` |
| openSUSE Tumbleweed | Dépôt `home:AvengeMedia:danklinux` |

Ailleurs, installe toi-même [Quickshell](https://quickshell.org) (0.2.1 ou plus) et python3, puis lance `install.sh`. En option : cava (lumières en rythme) et dbus-monitor (courrier).

### Bureaux

Blober est fait pour [Hyprland](https://hypr.land), avec une config en `hyprland.lua` ou en `hyprland.conf` (testé sur 0.55 et 0.57). Sur Sway, il s'affiche et son appli s'ouvre, mais il ne grimpe pas sur les fenêtres et ne les mange pas. GNOME ne permet pas ce genre d'affichage.

S'il ne revient pas au démarrage, ajoute la ligne que l'installateur affiche à la fin.

## Ce qu'il fait

- **Musique** : il sort ses platines. **Vidéo** : son canapé rouge et du popcorn.
- **Code** : il s'installe à son bureau. Il guette aussi les compilations, les `git push` et les demandes de mot de passe.
- **Fermer une fenêtre** : il l'avale, si c'est toi qui la fermes avec ton raccourci (Super+Q ou un autre).
- **Notifications** : il t'apporte une lettre.
- **Rappels** : dis-lui « rappelle-moi dans 20 minutes de sortir le linge », il revient avec une pancarte.
- **Pomodoro** : il bosse avec toi, puis s'étale sur l'écran pour forcer la pause.
- **Batterie, chaleur, jeux, appels** : il fond, transpire, joue ou se fait tout petit.
- **Clic droit** : la roue de ses formes. Chacune cache un easter egg.

Tout se règle dans son appli : « Blober » dans le menu, ou `./slime.sh app`. Les autres commandes sont listées en haut de `slime.sh`.

## Discuter avec lui

Clique sur lui et écris. Par défaut, il utilise [Ollama](https://ollama.com) sur ton PC, avec le modèle `llama3.1:8b` (`ollama pull llama3.1:8b`). Pour un autre service, change `url` et `model` dans `config.json`, et mets la clé dans la variable d'environnement `PET_API_KEY`. Sans IA, tout le reste marche.

## Un souci ?

- **Il n'apparaît pas** : `./install.sh --check`, puis `systemctl --user status blober.service`.
- **Il ne mange pas les fenêtres** : il repère le raccourci lié à `killactive` ou à `hl.dsp.window.close()`. Si le tien passe par une fonction Lua, ajoutes-y `hl.dispatch(hl.dsp.event("slime-close"))`.
- **Il gêne** : l'interrupteur « Sur l'écran » de son appli le range.

## Vie privée

Il ne lit ni ce que tu tapes ni le texte de tes notifications, et n'ouvre jamais le micro ni la caméra : il voit seulement qu'ils servent. Pour danser en rythme, il écoute le son qui sort du PC, sans rien garder. La seule chose envoyée est ce que tu lui écris dans sa bulle, au service choisi dans `config.json`.

## Rangement

| Dossier | Contenu |
|---|---|
| `shell.qml` | Point d'entrée : la fenêtre plein écran et les commandes |
| `qml/` | Le moteur (`Pet.qml`), l'appli et les modules qui observent le PC |
| `js/` | Physique, visages, animations (`scenes.js`), collection |
| `shaders/` | Dessin en 3D, sources et versions compilées (`.qsb`) |
| `scripts/` | Petits programmes lancés en fond |
| `assets/` | Icône, police, vignettes de la collection |
| `tools/` | Pour modifier Blober : `build.sh` recompile les shaders, `thumbs.sh` refait les vignettes |

## Licence

Blober est sous licence [AGPL-3.0](LICENSE). La police [Departure Mono](https://departuremono.com) est sous licence SIL OFL (`assets/fonts/`).
