import QtQuick
import "../js/scenes.js" as Scenes
import "../js/faces.js" as Faces

// Roue des formes (clic droit) : chaque part montre un vrai aperçu, dessiné par le même moteur que lui.
MouseArea {
    id: wheel
    property bool open: false
    property string current: ""                 // forme qu'il a en ce moment
    property point spot                         // là où il est
    property int sel: -1                        // part visée ; 12 = centre (redevenir cube)
    readonly property var names: ["boule", "cylindre", "pyramide", "coeur", "etoile", "donut", "chat", "fantome", "canard", "cactus", "champignon", "fusee"]
    readonly property var labels: ["Boule", "Cylindre", "Pyramide", "Coeur", "Étoile", "Donut", "Chat", "Fantôme", "Canard", "Cactus", "Champignon", "Fusée", "Cube"]
    readonly property int inner: 92
    readonly property int outer: 262
    readonly property point mid: Qt.point(Math.round(Math.max(outer + 14, Math.min(width - outer - 14, spot.x))), Math.round(Math.max(outer + 14, Math.min(height - outer - 14, spot.y))))
    property real grown: open ? 1 : 0
    signal picked(string form)

    function show(at) { spot = at; sel = -1; open = true; idle.restart() }
    visible: grown > 0.01
    enabled: open
    hoverEnabled: true
    acceptedButtons: Qt.LeftButton | Qt.RightButton
    Behavior on grown { NumberAnimation { duration: wheel.open ? 260 : 130; easing.type: wheel.open ? Easing.OutBack : Easing.InQuad } }
    Timer { id: idle; interval: 15000; onTriggered: wheel.open = false }

    function part(x, y) {
        const dx = x - mid.x, dy = y - mid.y, r = Math.hypot(dx, dy)
        return r < inner - 12 ? 12 : r < inner || r > outer ? -1 : Math.floor(((Math.atan2(dx, -dy) + 2 * Math.PI + Math.PI / 12) % (2 * Math.PI)) / (Math.PI / 6))
    }
    onPositionChanged: e => { sel = part(e.x, e.y); idle.restart() }
    onClicked: e => {
        const k = part(e.x, e.y); open = false
        if (e.button === Qt.LeftButton && k >= 0) picked(k === 12 ? "" : names[k])
    }

    component Preview: Item {
        id: item
        property string form: ""
        property bool hot: false
        property real yaw: 0.35 + (hot ? 0.45 * Math.sin(turn) : 0)
        property real turn: 0
        readonly property int drop: -9                                         // le chapeau prend de la place en haut
        readonly property real slim: Scenes.SLIM[form] ?? 1
        readonly property var tone: Scenes.TINTS[form] ?? [1, 1, 1, 0]
        readonly property var traits: { const to = Faces.FACES[hot ? "happy" : "bored"]; return Faces.KEYS.map(k => to[k] ?? Faces.BASE[k]) }
        function grid(o) { const f = traits, g = (c, r) => f[o + c * 4 + r] ?? 0; return Qt.matrix4x4(g(0, 0), g(1, 0), g(2, 0), g(3, 0), g(0, 1), g(1, 1), g(2, 1), g(3, 1), g(0, 2), g(1, 2), g(2, 2), g(3, 2), g(0, 3), g(1, 3), g(2, 3), g(3, 3)) }
        width: 104; height: 104
        scale: hot ? 1.2 : 1
        Behavior on scale { NumberAnimation { duration: 140; easing.type: Easing.OutBack } }
        NumberAnimation on turn { running: item.hot && wheel.open; from: 0; to: 2 * Math.PI; duration: 2200; loops: Animation.Infinite }
        Slime {
            n: 104
            readonly property matrix4x4 none: Qt.matrix4x4(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
            fxA: none; fxB: none; fxC: none; dropsA: none; dropsB: none
            rows: [0, 1, 2, 3, 4].map(i => Qt.vector4d(-21, -22.5 + 11.25 * i + item.drop, 21, -22.5 + 11.25 * i + item.drop))
            hat: Qt.vector4d(0, 24 + item.drop, 0, 0.94 * (1 - (Scenes.HATS[item.form] ?? 0)))
            ground: -2000; yaw: item.yaw; bounds: Qt.vector4d(-51, -51, 51, 51)
            morph: item.form ? 1 : 0
            kinds: Qt.vector4d(0, 0, Scenes.FORMS[item.form] ?? 0, Scenes.FORMS[item.form] > 3 ? 40 : 0)
            tint: Qt.vector4d(item.tone[0], item.tone[1], item.tone[2], item.tone[3])
            face: Qt.vector4d(Math.round(52 + 21 * Math.sin(yaw) * (item.form ? 0.45 : 1)), Math.round(52 - ((2.5 + item.drop) * Math.cos(0.2) - 21 * Math.cos(yaw) * Math.sin(0.2))), item.slim, 1)
            look: Qt.vector4d(0, 0, 0, item.form === "pyramide" ? 2 : 1); glassB: Qt.vector4d(0, 0, 0, 1)
            faceA: item.grid(0); faceB: item.grid(16)
        }
    }

    Item {
        x: wheel.mid.x; y: wheel.mid.y
        scale: wheel.grown; opacity: Math.min(1, wheel.grown * 1.4)
        ShaderEffect {
            x: -wheel.outer; y: -wheel.outer; width: 2 * wheel.outer; height: width
            fragmentShader: "../shaders/wheel.frag.qsb"
            readonly property size dims: Qt.size(width, height)
            readonly property real cell: 3
            readonly property real inner: wheel.inner
            readonly property real outer: wheel.outer
            readonly property real sel: wheel.sel
            readonly property real now: wheel.current ? wheel.names.indexOf(wheel.current) : 12
        }
        // Les aperçus n'existent que roue ouverte.
        Repeater {
            model: wheel.visible ? 12 : 0
            Preview {
                required property int index
                readonly property real a: index * Math.PI / 6
                form: wheel.names[index]; hot: wheel.sel === index; z: hot ? 1 : 0
                x: Math.round(Math.sin(a) * 182 - width / 2); y: Math.round(-Math.cos(a) * 182 - height / 2)
            }
        }
        Loader { active: wheel.visible; x: -52; y: -62; sourceComponent: Preview { hot: wheel.sel === 12; scale: 1 } }
        Text {
            y: 42; width: 140; x: -70; horizontalAlignment: Text.AlignHCenter
            color: "#fbcca2"; font { family: "monospace"; pixelSize: 14; bold: true }
            text: wheel.sel >= 0 ? wheel.labels[wheel.sel] : "Forme ?"
        }
    }
}
