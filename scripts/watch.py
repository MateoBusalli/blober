#!/usr/bin/env python3
"""Ce qui se passe dans les terminaux, pour Work.qml. Une ligne à chaque changement : « secret 0|1 », « build 0|1 », « push ».

Un mot de passe attendu se reconnaît au réglage du terminal (saisie par lignes, mais écho coupé) : aucune touche n'est lue,
et seuls les noms des commandes au premier plan sont regardés. Rien n'est écrit ni envoyé.
"""
import glob, os, sys, termios, time

BUILD = {"make", "ninja", "rustc", "gcc", "g++", "cc", "clang", "clang++", "ld", "tsc", "gradle", "mvn", "nix-build", "nixos-rebuild", "nixos-rebuild-ng", "nh", "home-manager", "pytest", "cmake", "webpack", "makepkg"}
SUB = {"cargo": {"build", "test", "check", "clippy", "install", "b", "t", "c"}, "nix": {"build", "flake", "develop"}, "npm": {"install", "ci", "i", "test"}, "pnpm": {"install", "i", "build", "test"},
       "yarn": {"install", "build", "test"}, "go": {"build", "test", "install"}, "docker": {"build", "buildx"}, "podman": {"build"}, "bun": {"install", "build", "test"}}


def base(s):
    s = os.path.basename(s)
    return s[1:-8] if s.startswith(".") and s.endswith("-wrapped") else s


def secret():
    for path in glob.glob("/dev/pts/[0-9]*"):
        try:
            fd = os.open(path, os.O_RDONLY | os.O_NOCTTY | os.O_NONBLOCK)
        except OSError:
            continue
        try:
            flags = termios.tcgetattr(fd)[3]
        except termios.error:
            continue
        finally:
            os.close(fd)
        if flags & termios.ICANON and not flags & termios.ECHO:
            return True
    return False


def foreground():
    """Commandes au premier plan d'un terminal : (nom, premier argument)."""
    for d in os.listdir("/proc"):
        if not d.isdigit():
            continue
        try:
            with open(f"/proc/{d}/stat") as f:
                s = f.read().rsplit(")", 1)[1].split()
            if int(s[4]) >> 8 != 136 or s[2] != s[5]:          # pas dans un terminal, ou en arrière-plan
                continue
            with open(f"/proc/{d}/cmdline", "rb") as f:
                a = f.read().decode(errors="replace").split("\0")
        except (OSError, IndexError, ValueError):
            continue
        a = [x for x in a if x]
        if a and base(a[0]).startswith(("python", "bash", "sh", "node", "sudo")) and len(a) > 1:
            a = a[1:]
        if a:
            yield base(a[0]), a[1:]


def main():
    parent, was, waits, since, pushing = os.getppid(), {}, 0, 0, False

    def say(key, on):
        if was.get(key, False) != on:
            was[key] = on
            print(key, int(on), flush=True)

    while os.getppid() == parent:
        waits = waits + 1 if secret() else 0
        say("secret", waits >= 2)                              # deux fois de suite : pas un simple passage
        build = push = False
        for name, args in foreground():
            words = [x for x in args if not x.startswith("-")]
            build |= name in BUILD or (name in SUB and bool(words) and words[0] in SUB[name])
            push |= name == "git" and "push" in words[:2]
        since = (since or time.monotonic()) if build else 0
        say("build", bool(since) and time.monotonic() - since > 5)
        if pushing and not push:
            print("push", flush=True)
        pushing = push
        time.sleep(0.8)


try:
    main()
except (BrokenPipeError, KeyboardInterrupt):
    sys.exit(0)
