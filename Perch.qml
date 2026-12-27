import Quickshell.Hyprland
import Quickshell.Io
import QtQuick

// Où il peut se percher : le dessus des fenêtres et des widgets du bureau. Il ne regarde que leur place, jamais leur contenu.
Item {
    id: perch
    property bool active: false
    property bool watching: false               // il est dessus, ou en l'air : on surveille de près
    property real cell: 1.875                   // un de ses pixels, en pixels d'écran
    property real screenX: 0
    property real screenY: 0
    property real wide: 1600
    property real high: 1000
    property string monitor: ""
    property var spots: []                      // { id, x0, x1, base } en pixels à lui, depuis le bas de l'écran
    property var bars: []                       // bords du haut sans place au-dessus : il peut seulement s'y pendre
    property var widgets: []
    property bool special: false                // espace flottant ouvert par-dessus : plus rien n'est sûr dessous
    property var fake: null                     // essais : fenêtres inventées
    readonly property real room: 62             // hauteur qu'il lui faut, chapeau compris
    signal looked()

    function ask() { if (!fake) Hyprland.refreshToplevels(); soon.restart() }
    function survey() { layers.connected = false; layers.connected = true; ask() }
    function look() {
        const here = fake ?? Hyprland.toplevels.values.filter(w => w.workspace && w.workspace.active && (!w.monitor || !monitor || w.monitor.name === monitor)).map(w => w.lastIpcObject).filter(o => o && o.at && !o.hidden)
        const full = here.some(o => o.fullscreen), rects = []
        for (const o of here) rects.push({ id: o.address, x: o.at[0] - screenX, y: o.at[1] - screenY, w: o.size[0], h: o.size[1], z: o.floating ? 1e4 - (o.focusHistoryID ?? 0) : 1 })
        for (const l of widgets) rects.push({ id: l.id, x: l.x, y: l.y, w: l.w, h: l.h, z: 0 })
        const found = [], hang = []
        if (!full && !special) for (const r of rects) {
            let parts = [[Math.max(0, r.x), Math.min(wide, r.x + r.w)]]
            for (const o of rects) {                                       // ce qui est devant cache le bord
                if (o === r || o.z <= r.z || o.y > r.y + 2 || o.y + o.h < r.y + 8) continue
                const left = []
                for (const p of parts) { if (o.x > p[0]) left.push([p[0], Math.min(p[1], o.x)]); if (o.x + o.w < p[1]) left.push([Math.max(p[0], o.x + o.w), p[1]]) }
                parts = left
            }
            for (const p of parts) {
                if (p[1] - p[0] < 60 * cell || r.y > high - 40 * cell) continue
                const spot = { id: r.id, x0: p[0] / cell, x1: p[1] / cell, base: Math.round((high - r.y) / cell) }
                if (r.y >= room * cell) found.push(spot); else if (r.z > 0 && r.y > 8) hang.push(spot)
            }
        }
        spots = found; bars = hang; looked()
    }
    Socket {
        id: layers
        path: Hyprland.requestSocketPath
        property string text: ""
        onConnectedChanged: if (connected) { text = ""; write("j/layers"); flush() }
        parser: SplitParser {
            splitMarker: ""
            onRead: data => {
                layers.text += data
                let all; try { all = JSON.parse(layers.text) } catch (e) { return }              // pas encore tout reçu
                const m = all[perch.monitor], out = []
                if (m) for (const level of ["0", "1"]) for (const l of m.levels[level] ?? []) if (l.w < 0.6 * perch.wide && l.h > 30) out.push({ id: l.namespace, x: l.x - perch.screenX, y: l.y - perch.screenY, w: l.w, h: l.h })
                perch.widgets = out
            }
        }
    }
    Timer { id: soon; interval: 60; onTriggered: perch.look() }
    Timer { interval: 220; repeat: true; running: perch.active && perch.watching; triggeredOnStart: true; onTriggered: perch.ask() }
    onWatchingChanged: if (active && watching && !widgets.length) survey()
    Connections {
        target: Hyprland
        enabled: perch.active
        function onRawEvent(e) {
            if (e.name === "activespecial") perch.special = !e.data.startsWith(",")
            if (perch.watching && ["openwindow", "closewindow", "movewindow", "workspace", "fullscreen", "changefloatingmode", "activespecial"].includes(e.name)) perch.ask()
        }
    }
}
