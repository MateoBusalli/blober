import QtQuick
import Quickshell
import Quickshell.Hyprland
import "../js/jelly.js" as Jelly

// Cube -> fenêtre -> cube. La gelée gonfle ici, au-dessus de l'écran, puis la vraie fenêtre prend sa place au pixel près.
Item {
    id: life
    property string phase: ""                    // "", melt, grow, wait, open, shrink
    property var host
    property var saved
    property var file
    property int screenX: 0
    property int screenY: 0
    readonly property size full: Qt.size(996, 724)
    readonly property int hat: 78
    property rect home                           // fenêtre (chapeau compris), en pixels de cet écran
    property var from
    property real t: 0
    property string address: ""
    signal opening()

    function open() {
        if (phase === "open") { Quickshell.execDetached([Quickshell.shellPath("scripts/hypr.sh"), "focus", "0x" + address]); return }
        if (phase) return
        if (!host.pet.body) host.pet.tick(0.001)
        if (!host.pet.body) return
        opening()
        home = Qt.rect(Math.round((width - full.width) / 2), Math.round((height - full.height) / 2), full.width, full.height)
        const p = host.pet, b = p.body; if (b.grab) Jelly.release(b)
        p.gesture = ""; p.nextScene = ""; p.form = ""; p.formUntil = 0; p.chosen = false; p.goalX = -1; p.hop = ""; p.slide = -1; p.loose = null; p.meltUntil = 0
        t = 0; skin.opacity = 1
        if (saved.awake) phase = "melt"; else { p.body = Jelly.make(width / p.px / 2, 0); from = here(); phase = "grow" }          // désactivé : il sort du sol
    }
    function here() {                            // la flaque qu'il est en ce moment
        const p = host.pet, X = p.body.p.map(q => q.x), Y = p.body.p.map(q => q.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y)
        return Qt.rect(x0 * p.px, height - (p.lift + y1) * p.px, (x1 - x0) * p.px, Math.max(8, y1 - y0) * p.px)
    }
    // D'abord il fond pour de vrai (le trench tombe), puis la flaque se dresse en fenêtre.
    FrameAnimation {
        running: life.phase === "melt"
        onTriggered: { const b = life.host.pet.body; life.t += Math.min(0.04, frameTime); if (b.grounded) { b.press = "sol"; b.splat = Math.max(b.splat, 1) } if ((b.flat > 0.8 && life.t > 0.3) || life.t > 1.5) { life.from = life.here(); life.t = 0; life.phase = "grow" } }
    }
    function close() {
        if (phase !== "open" && phase !== "wait") return
        const p = host.pet, w = 43 * p.px, h = 46 * p.px, x = Math.max(w, Math.min(width - w, home.x + home.width / 2)), y = Math.max(h, Math.min(height - h, home.y + home.height / 2))
        from = Qt.rect(x - w / 2, y - h / 2, w, h); phase = "shrink"; t = 0; window.active = false
    }
    // Ressort analytique : dépasse un peu, puis se pose. La largeur part avant la hauteur.
    function spring(t, f, d) { return t <= 0 ? 0 : 1 - Math.exp(-d * t) * (Math.cos(f * t) + d / f * Math.sin(f * t)) }
    FrameAnimation {
        running: life.phase === "grow" || life.phase === "shrink"
        onTriggered: {
            life.t += Math.min(0.04, frameTime); const t = life.t, a = life.from, g = Qt.rect(life.home.x, life.home.y + life.hat, life.home.width, life.home.height - life.hat), back = life.phase === "shrink"
            const wide = back ? Math.max(0, 1 - life.spring(t, 4, 13)) : life.spring(t, 9, 9), high = back ? Math.max(0, 1 - life.spring(t - 0.03, 4, 13)) : life.spring(t - 0.07, 9, 9), move = back ? 1 - life.spring(t, 5, 13) : life.spring(t, 5, 13)
            const w = a.width + (g.width - a.width) * wide, h = Math.max(12, a.height + (g.height - a.height) * high)
            const cx = a.x + a.width / 2 + (g.x + g.width / 2 - a.x - a.width / 2) * move, cy = a.y + a.height / 2 + (g.y + g.height / 2 - a.y - a.height / 2) * move
            skin.width = w; skin.height = h; skin.x = cx - w / 2; skin.y = cy - h / 2
            skin.grown = Math.max(0, Math.min(1, high)); skin.wobble = 2.4 * Math.sin(Math.PI * Math.min(1, t / 0.85)); skin.hop = 26 * Math.max(0, Math.sin(Math.PI * Math.min(1, t / 0.5))); skin.tip = 0.12 * Math.sin(t * 11) * Math.exp(-3 * t)
            if (back && !life.saved.awake) skin.opacity = Math.max(0, 1 - t / 0.42)                                  // désactivé : il s'évapore
            skin.mood = back ? (t < 0.3 ? "surprised" : "bored") : t < 0.45 ? "puff" : "bored"
            if (!back && t > 0.85) { skin.x = g.x; skin.y = g.y; skin.width = g.width; skin.height = g.height; skin.grown = 1; skin.wobble = 0; skin.hop = 0; skin.tip = 0; life.phase = "wait"; window.active = true; late.restart() }
            if (back && t > 0.5) {
                const p = life.host.pet; p.gesture = ""; p.form = ""; p.shown = ""; p.goalX = -1; p.slide = -1; p.hop = ""; p.decor = 0; p.setup = 0; p.seatX = -1; p.airTime = 0; p.nextIdea = p.clock + 6
                p.body = Jelly.make((a.x + a.width / 2) / p.px, (life.height - a.y - a.height / 2) / p.px - p.lift); p.tick(0.001); life.phase = ""; skin.opacity = 1
            }
        }
    }
    Skin { id: skin; visible: life.phase === "grow" || life.phase === "wait" || life.phase === "shrink"; smooth_: true; cell: life.host.cell }

    // Hyprland : fenêtre flottante, sans bordure ni ombre ni animation (règle ajoutée en mémoire par hypr.sh), posée exactement sous la gelée.
    Connections {
        target: Hyprland
        enabled: life.phase !== ""
        function onRawEvent(e) {
            if (e.name !== "openwindow" || life.phase !== "wait") return
            const p = e.data.split(","); if (p.slice(3).join(",") !== "Blober") return
            life.address = p[0]
            Quickshell.execDetached([Quickshell.shellPath("scripts/hypr.sh"), "move", "0x" + p[0], life.home.x + life.screenX, life.home.y + life.screenY]); swap.restart()
        }
    }
    Timer { id: swap; interval: 140; onTriggered: if (life.phase === "wait") { life.phase = "open"; follow.look() } }
    Timer { id: late; interval: 1500; onTriggered: if (life.phase === "wait") life.phase = "open" }          // pas de nouvelles de Hyprland : tant pis pour l'alignement
    Timer {
        id: follow; interval: 400; repeat: true; running: life.phase === "open"
        function look() { Hyprland.refreshToplevels(); const w = Hyprland.toplevels.values.find(v => v.address === life.address), o = w ? w.lastIpcObject : null; if (o && o.at) life.home = Qt.rect(o.at[0] - life.screenX, o.at[1] - life.screenY, o.size[0], o.size[1]) }
        onTriggered: look()
    }
    LazyLoader {
        id: window
        active: false
        FloatingWindow {
            id: real
            title: "Blober"
            color: "transparent"
            implicitWidth: life.full.width; implicitHeight: life.full.height
            minimumSize: life.full; maximumSize: life.full
            onClosed: life.close()
            readonly property alias ui: ui
            App { id: ui; anchors.fill: parent; opacity: life.phase === "open" ? 1 : 0.004; ready: life.phase === "open"; saved: life.saved; file: life.file; bell: life.host.bell; onClosing: life.close(); onDragging: real.startSystemMove(); Component.onCompleted: begin.start() }
            Timer { id: begin; interval: 400; onTriggered: ui.preview.play(ui.picked) }
        }
    }
    readonly property var ui: window.item ? window.item.ui : null
}
