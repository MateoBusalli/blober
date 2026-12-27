import QtQuick
import QtQuick.Window

// Défilement avec de l'élan, posé par-dessus une liste : le pavé tactile suit le doigt puis continue sur sa lancée,
// chaque cran de molette donne une poussée, et les bords rebondissent un peu.
MouseArea {
    id: glide
    required property Flickable view
    property real pos: 0
    property real v: 0                           // pixels par seconde
    property real last: 0                        // dernier mouvement du doigt
    property bool finger: false
    property bool moving: false
    readonly property real end: Math.max(0, view.contentHeight - view.height)
    acceptedButtons: Qt.NoButton
    onEndChanged: if (moving && pos > end + 60) { moving = false; v = 0 }
    onWheel: e => {
        e.accepted = true
        const now = Date.now(), notch = e.angleDelta.y / 120, mouse = !e.pixelDelta.y || Math.abs(e.angleDelta.y) >= 120 && e.angleDelta.y % 120 === 0
        if (!moving) { pos = view.contentY; v = 0 }
        if (mouse) { if (!notch) return; finger = false; if (v * notch > 0) v = 0; v = Math.max(-5200, Math.min(5200, v - notch * 780)) }
        else {
            const d = -e.pixelDelta.y, dt = Math.max(0.006, Math.min(0.05, (now - last) / 1000)), out = pos < 0 || pos > end
            v = finger && v * d >= 0 ? v + (d / dt - v) * 0.35 : d / dt * 0.5; pos += out ? d * 0.3 : d; finger = true; last = now
        }
        moving = true
    }
    FrameAnimation {
        running: glide.moving && glide.visible
        onTriggered: {
            const g = glide, dt = Math.min(0.04, frameTime)
            if (g.finger) { if (Date.now() - g.last > 50) g.finger = false }
            else {
                const over = g.pos < 0 ? g.pos : g.pos > g.end ? g.pos - g.end : 0
                if (over) { g.v += (-over * 210 - g.v * 26) * dt } else g.v *= Math.exp(-3.6 * dt)
                g.pos += g.v * dt
                if (Math.abs(g.v) < 9 && Math.abs(over) < 0.6) { g.pos = Math.max(0, Math.min(g.end, g.pos)); g.v = 0; g.moving = false }
            }
            g.pos = Math.max(-46, Math.min(g.end + 46, g.pos))
            const k = Screen.devicePixelRatio; g.view.contentY = Math.round(g.pos * k) / k          // au pixel près : les vignettes ne scintillent pas
        }
    }
}
