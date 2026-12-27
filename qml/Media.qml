import QtQuick
import Quickshell.Hyprland
import Quickshell.Services.Mpris
import Quickshell.Services.Pipewire
import Quickshell
import Quickshell.Io
import "../js/media.js" as Judge
import "../js/beat.js" as Ear

// Ce qui se joue sur le PC (media.js décide) et le niveau sonore, pour qu'il réagisse en rythme.
Item {
    id: media
    property bool active: true
    property int screenX: 0
    property int screenY: 0
    property string monitor: ""
    property var demo: null                     // forcé par commande, pour les essais
    property string kind: ""                    // "", musique, video
    property bool paused: false
    property var box: null                      // fenêtre regardée : x, y, largeur, hauteur
    readonly property real peak: Math.pow(meter.peak || 0, 3)      // PipeWire le donne à la racine cubique
    property int misses: 0

    // Spectre du son du PC, seulement pendant la musique (cava). Muet ou absent : ear.t n'avance plus, on se rabat sur le volume.
    property var ear: Ear.make()
    property real heardAt: 0
    signal heard()
    readonly property string track: { const p = players.find(p => p.playbackState === MprisPlaybackState.Playing); return p ? p.trackTitle || "" : "" }
    onTrackChanged: { const e = Ear.make(); e.t = ear.t; ear = e }
    Process {
        running: media.kind === "musique" && !media.paused
        command: ["env", "-u", "LD_LIBRARY_PATH", "sh", "-c", "command -v cava >/dev/null && exec cava -p \"$0\"; exec nix --extra-experimental-features 'nix-command flakes' run nixpkgs#cava -- -p \"$0\"", Quickshell.shellPath("scripts/cava.conf")]
        stdout: SplitParser {
            onRead: line => {
                const v = line.split(";").slice(0, 12).map(Number); if (v.length < 12 || v.some(isNaN)) return
                const now = Date.now(), dt = Math.min(0.1, Math.max(0.005, (now - media.heardAt) / 1000)); media.heardAt = now
                Ear.feed(media.ear, v, dt); media.heard()
            }
        }
    }

    readonly property var players: Mpris.players.values.filter(p => !/playerctld/.test(p.dbusName))
    readonly property bool some: players.length > 0 || Hyprland.toplevels.values.some(w => w.wayland && Judge.VIDEO_APP.test(w.wayland.appId))

    function look() {
        let r = { kind: "", paused: false, box: null }
        if (demo) r = demo
        else if (active && some) {
            Hyprland.refreshToplevels()
            const windows = Hyprland.toplevels.values.filter(w => w.lastIpcObject && w.lastIpcObject.at).map(w => {
                const o = w.lastIpcObject
                return { cls: o.class || "", title: w.title || "", visible: !!(w.workspace && w.workspace.active) && !o.hidden && (!monitor || !w.monitor || w.monitor.name === monitor), box: [o.at[0] - screenX, o.at[1] - screenY, o.size[0], o.size[1]] }
            })
            r = Judge.guess(players.map(p => ({ app: p.desktopEntry || p.identity || "", title: p.trackTitle || "", artist: p.trackArtist || "", album: p.trackAlbum || "", url: String((p.metadata || {})["xesam:url"] || ""),
                length: p.lengthSupported ? p.length : 0, playing: p.playbackState === MprisPlaybackState.Playing })).filter((p, i) => p.playing || players[i].playbackState === MprisPlaybackState.Paused), windows)
        }
        // Entre deux morceaux, le lecteur se tait un instant : on patiente avant de tout ranger.
        if (r.kind !== kind && kind && !demo && ++misses < 3) return
        misses = 0; paused = r.paused; if (r.box) box = r.box; else if (r.kind !== "video") box = null
        kind = r.kind
    }
    Timer { interval: 1000; repeat: true; running: media.active || !!media.demo; triggeredOnStart: true; onTriggered: media.look() }
    onActiveChanged: if (!active && !demo) { kind = ""; paused = false }

    PwObjectTracker { objects: media.kind ? [Pipewire.defaultAudioSink] : [] }
    PwNodePeakMonitor { id: meter; node: media.kind ? Pipewire.defaultAudioSink : null; enabled: !!media.kind && !media.paused }
}
