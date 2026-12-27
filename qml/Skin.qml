import QtQuick
import "../js/faces.js" as Faces

// Lui en fenêtre : un rectangle de gelée, son chapeau posé dessus, ses yeux tout en haut. grown : 0 encore cube, 1 fenêtre.
Item {
    id: skin
    property real grown: 1
    property real wobble: 0
    property real cell: 1.875
    property string mood: "bored"
    property point gaze: Qt.point(0, 0)          // où il regarde, de -1 à 1
    property real tip: 0                         // chapeau penché
    property real hop: 0                         // chapeau soulevé
    property bool smooth_: false                 // à chaque image pendant la transformation, 30 fois par seconde ensuite
    property var visage: Faces.make()
    property real clock: 0
    property real nextBlink: 3
    property real lastWobble: 0

    function advance(dt) {
        clock += dt
        if (clock > nextBlink + 0.13) nextBlink = clock + 1.5 + 4 * Math.random()
        Faces.ease(visage, clock > nextBlink ? "blink" : mood, gaze.x * 2.4, gaze.y * 2, dt)
        const f = Faces.KEYS.map(k => visage.v[k]), at = i => f[i] ?? 0, grid = o => Qt.matrix4x4(at(o), at(o + 4), at(o + 8), at(o + 12), at(o + 1), at(o + 5), at(o + 9), at(o + 13), at(o + 2), at(o + 6), at(o + 10), at(o + 14), at(o + 3), at(o + 7), at(o + 11), at(o + 15))
        eyes.faceA = grid(0); eyes.faceB = grid(16); eyes.look = Qt.vector4d(0, visage.gx, visage.gy, 1)
    }
    FrameAnimation { running: skin.visible && skin.smooth_; onTriggered: skin.advance(Math.min(0.05, frameTime)) }
    Timer { interval: 33; repeat: true; running: skin.visible && !skin.smooth_; onTriggered: skin.advance(0.033) }

    ShaderEffect {
        anchors.fill: parent
        fragmentShader: "../shaders/gel.frag.qsb"
        readonly property size dims: Qt.size(Math.max(8, width), Math.max(8, height))
        readonly property real cell: skin.cell
        readonly property real time: skin.clock % 1000
        readonly property real wobble: skin.wobble
        readonly property real radius: 3 + 5 * skin.grown
    }
    ShaderEffect {
        id: eyes
        readonly property real unit: skin.cell * (1 + 0.667 * skin.grown)
        width: 38 * unit; height: 26 * unit
        x: Math.round(skin.width / 2 - width / 2 + skin.gaze.x * 3)
        y: Math.round((1 - skin.grown) * (skin.height * 0.46 - height / 2) + skin.grown * 26)
        fragmentShader: "../shaders/eyes.frag.qsb"
        property real mouth: skin.grown < 0.6 ? 1 : 0
        property matrix4x4 faceA
        property matrix4x4 faceB
        property vector4d look
    }
    Slime {
        n: 104; zoom: skin.cell * (1 + 0.667 * skin.grown)
        x: skin.width / 2 - width / 2; y: -height / 2 - skin.hop
        readonly property matrix4x4 none: Qt.matrix4x4(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
        fxA: none; fxB: none; fxC: none; dropsA: none; dropsB: none
        rows: [0, 1, 2, 3, 4].map(i => Qt.vector4d(-20, -900 + 11 * i, 20, -900 + 11 * i))
        hat: Qt.vector4d(0, 1, skin.tip, 0.94); ground: -2000; yaw: 0.24; look: Qt.vector4d(0, 0, 0, 0)
        bounds: Qt.vector4d(-51, -51, 51, 51)
    }
}
