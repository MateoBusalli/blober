# Blober

A cube-shaped slime detective in a fedora and an oversized trench coat, living on your desktop. Half goofy, half unimpressed.

![A few animations](assets/apercu.png)

He wanders around, climbs on your windows and reacts to what happens on your PC. You can grab him, throw him, squash him and steal his props.

Blober speaks French: his app, his replies and the installer are all in French for now.

## Install

```sh
git clone https://github.com/MateoBusalli/blober.git ~/.local/share/blober
~/.local/share/blober/install.sh
```

The installer looks for what is missing, shows the command that would install it and waits for your approval (`o` for yes). It then adds Blober to your app menu and to your session startup, and launches him. The folder has to stay where it is: if you move it, run `install.sh` again.

| Command | What it does |
|---|---|
| `./install.sh --check` | Checks everything, changes nothing |
| `./install.sh --yes` | Installs without asking |
| `./install.sh --remove` | Removes Blober from the menu and from startup |
| `git pull && ./install.sh` | Updates |

### Distributions

| Distribution | Where Quickshell comes from |
|---|---|
| NixOS, or any distribution with nix | nixpkgs, fetched on first launch |
| Arch, Fedora, Debian (testing, sid), Void | Official repositories |
| Ubuntu 26.04 | PPA `avengemedia/danklinux` |
| openSUSE Tumbleweed | Repository `home:AvengeMedia:danklinux` |

Anywhere else, install [Quickshell](https://quickshell.org) (0.2.1 or later) and python3 yourself, then run `install.sh`. Optional: cava (lights that follow the beat) and dbus-monitor (mail delivery).

### Desktops

Blober is made for [Hyprland](https://hypr.land), with either a `hyprland.lua` or a `hyprland.conf` config (tested on 0.55 and 0.57). On Sway he shows up and his app opens, but he doesn't climb on windows or eat them. GNOME doesn't support this kind of overlay.

If he doesn't come back when you log in, add the line the installer prints at the end.

## What he does

- **Music**: he gets his turntables out. **Video**: his red couch and some popcorn.
- **Code**: he sits down at his desk. He also watches for builds, `git push` and password prompts.
- **Closing a window**: he swallows it, if you are the one closing it with your keyboard shortcut (Super+Q or any other).
- **Notifications**: he brings you a letter.
- **Reminders**: tell him, in French, « rappelle-moi dans 20 minutes de sortir le linge » and he comes back holding a sign.
- **Pomodoro**: he works alongside you, then spreads over the whole screen to force the break.
- **Battery, heat, games, calls**: he melts, sweats, plays along or makes himself tiny.
- **Right click**: the wheel of his shapes. Each one hides an easter egg.

Everything is configured in his app: "Blober" in the menu, or `./slime.sh app`. The other commands are listed at the top of `slime.sh`.

## Talking to him

Click him and type. By default he uses [Ollama](https://ollama.com) on your PC with the `llama3.1:8b` model (`ollama pull llama3.1:8b`). To use another OpenAI-compatible service, change `url` and `model` in `config.json` and put the key in the `PET_API_KEY` environment variable. Without an AI, everything else still works.

His personality, including the language he answers in, is the `persona` text in `config.json`.

## Troubleshooting

- **He doesn't show up**: run `./install.sh --check`, then `systemctl --user status blober.service`.
- **He doesn't eat windows**: he looks for the shortcut bound to `killactive` or `hl.dsp.window.close()`. If yours goes through a Lua function, add `hl.dispatch(hl.dsp.event("slime-close"))` to it.
- **He is in the way**: the « Sur l'écran » switch in his app puts him away.

## Privacy

He reads neither what you type nor the text of your notifications, and never opens the microphone or the camera: he only sees that they are in use. To dance in time, he listens to the sound your PC plays and keeps none of it. The only thing he sends is what you write in his speech bubble, to the service set in `config.json`.

## Layout

| Folder | Contents |
|---|---|
| `shell.qml` | Entry point: the fullscreen window and the commands |
| `qml/` | The engine (`Pet.qml`), the app and the modules that watch the PC |
| `js/` | Physics, faces, animations (`scenes.js`), collection |
| `shaders/` | 3D drawing, sources and compiled versions (`.qsb`) |
| `scripts/` | Small background programs |
| `assets/` | Icon, font, collection thumbnails |
| `tools/` | For modifying Blober: `build.sh` recompiles the shaders, `thumbs.sh` redoes the thumbnails |

## License

Blober is licensed under [AGPL-3.0](LICENSE). The [Departure Mono](https://departuremono.com) font is under the SIL OFL license (`assets/fonts/`).
