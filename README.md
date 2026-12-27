# Blober

Un slime cubique détective, fedora et trench trop grand, qui vit sur ton bureau. Mi-goofy, mi-blasé.

![Quelques animations](assets/apercu.png)

Il se promène, grimpe sur tes fenêtres et réagit à ce qui se passe sur le PC. Tu peux l'attraper, le lancer, l'écraser et lui voler ses objets.

## Installer

```sh
git clone git@github.com:MateoBusalli/blober.git
cd blober
./install.sh
```

L'installateur vérifie ce qu'il faut, ajoute Blober au menu des applis et au démarrage de la session, puis le lance. `./install.sh --check` vérifie sans rien changer, `./install.sh --remove` l'enlève.

| | |
|---|---|
| **Obligatoire** | [Hyprland](https://hyprland.org), [Quickshell](https://quickshell.org) 0.3 ou plus, python3, systemd |
| **En option** | cava (lumières en rythme), dbus-monitor (courrier), une IA compatible OpenAI (discussion) |

Avec nix, Quickshell et cava sont récupérés tout seuls au premier lancement. Testé sur NixOS avec Hyprland 0.55.

## Ce qu'il fait

- **Musique** : il sort ses platines. **Vidéo** : son canapé rouge et du popcorn.
- **Code** : il s'installe à son bureau. Il guette aussi les compilations, les `git push` et les demandes de mot de passe.
- **Super+Q** : il avale la fenêtre que tu fermes.
- **Notifications** : il t'apporte une lettre.
- **Rappels** : dis-lui « rappelle-moi dans 20 minutes de sortir le linge », il revient avec une pancarte.
- **Pomodoro** : il bosse avec toi, puis s'étale sur l'écran pour forcer la pause.
- **Batterie, chaleur, jeux, appels** : il fond, transpire, joue ou se fait tout petit.
- **Clic droit** : la roue de ses formes. Chacune cache un easter egg.

Tout se règle dans son appli : « Blober » dans le menu, ou `./slime.sh app`. Les autres commandes sont listées en haut de `slime.sh`.

## Discuter avec lui

Clique sur lui et écris. Par défaut, il utilise [Ollama](https://ollama.com) sur ton PC, avec le modèle `llama3.1:8b` (`ollama pull llama3.1:8b`). Pour un autre service, change `url` et `model` dans `config.json`, et mets la clé dans la variable d'environnement `PET_API_KEY`. Sans IA, tout le reste marche.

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

La police [Departure Mono](https://departuremono.com) est sous licence SIL OFL (`assets/fonts/`).
