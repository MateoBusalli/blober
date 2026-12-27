import QtQuick

// Rendu : passe 1 (volume) -> passe 2 (contours, visage) -> agrandi sans lissage.
Item {
    id: view
    property int n: 320                         // côté de l'image, en pixels du slime
    property real zoom: 1
    property var rows: []                       // 5 x vector4d, relatifs au centre de l'image
    property vector4d hat
    property var arms: []                       // 6 x vector4d
    property matrix4x4 dropsA
    property matrix4x4 dropsB
    property vector4d goo
    property vector4d bounds
    property vector4d toolR
    property vector4d turnR
    property vector4d toolL
    property vector4d turnL
    property vector4d kinds
    property matrix4x4 fxA
    property matrix4x4 fxB
    property matrix4x4 fxC
    property vector4d beam
    property real yaw: 0.24
    property real depth: 1
    property real ground: -20
    property real time: 0
    property real morph: 0
    property vector4d face
    property vector4d look
    property matrix4x4 faceA
    property matrix4x4 faceB
    property vector4d glass: Qt.vector4d(0, 0, 1, 0)
    property vector4d glassB
    property vector4d warp
    property vector4d tint: Qt.vector4d(1, 1, 1, 0)

    property real duo: 0                        // mobilier (decor.frag) : 0 rien, 1 set de DJ, 2 canapé
    property vector4d seat
    property vector4d sound
    property vector4d lamps
    property vector4d glow

    width: n * zoom
    height: n * zoom

    Item {
        id: hidden
        width: view.n; height: view.n
        ShaderEffect {
            anchors.fill: parent
            blending: false
            fragmentShader: "../shaders/body.frag.qsb"
            readonly property real size: view.n
            readonly property vector4d row0: view.rows[0] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property vector4d row1: view.rows[1] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property vector4d row2: view.rows[2] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property vector4d row3: view.rows[3] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property vector4d row4: view.rows[4] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property vector4d hat: view.hat
            readonly property vector4d armL1: view.arms[0] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property vector4d armL2: view.arms[1] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property vector4d armL3: view.arms[2] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property vector4d armR1: view.arms[3] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property vector4d armR2: view.arms[4] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property vector4d armR3: view.arms[5] ?? Qt.vector4d(0, 0, 0, 0)
            readonly property matrix4x4 dropsA: view.dropsA
            readonly property matrix4x4 dropsB: view.dropsB
            readonly property vector4d goo: view.goo
            readonly property vector4d bounds: view.bounds
            readonly property vector4d toolR: view.toolR
            readonly property vector4d turnR: view.turnR
            readonly property vector4d toolL: view.toolL
            readonly property vector4d turnL: view.turnL
            readonly property vector4d kinds: view.kinds
            readonly property real yaw: view.yaw
            readonly property real depth: view.depth
            readonly property real ground: view.ground
            readonly property real time: view.time
            readonly property real morph: view.morph
        }
    }
    ShaderEffectSource { id: volume; sourceItem: hidden; hideSource: true; textureSize: Qt.size(view.n, view.n); smooth: false; visible: false }
    Item {
        id: stock
        width: view.n; height: view.n
        ShaderEffect {
            anchors.fill: parent
            blending: false
            visible: view.duo > 0
            fragmentShader: "../shaders/decor.frag.qsb"
            readonly property vector4d seat: view.seat
            readonly property vector4d hat: view.hat
            readonly property vector4d sound: view.sound
            readonly property vector4d lamps: view.lamps
            readonly property vector4d glow: view.glow
            readonly property real size: view.n
            readonly property real time: view.time % 1000
            readonly property real kind: view.duo
        }
    }
    ShaderEffectSource { id: goods; sourceItem: stock; hideSource: true; live: view.duo > 0; textureSize: Qt.size(view.n, view.n); smooth: false; visible: false }
    ShaderEffect {
        anchors.fill: parent
        fragmentShader: "../shaders/ink.frag.qsb"
        readonly property var source: volume
        readonly property var decor: goods
        readonly property real duo: view.duo > 0 ? 1 : 0
        readonly property matrix4x4 faceA: view.faceA
        readonly property matrix4x4 faceB: view.faceB
        readonly property vector4d glass: view.glass
        readonly property vector4d glassB: view.glassB
        readonly property matrix4x4 fxA: view.fxA
        readonly property matrix4x4 fxB: view.fxB
        readonly property matrix4x4 fxC: view.fxC
        readonly property vector4d beam: view.beam
        readonly property real size: view.n
        readonly property vector4d face: view.face
        readonly property vector4d look: view.look
        readonly property vector4d warp: view.warp
        readonly property vector4d tint: view.tint
    }
}
