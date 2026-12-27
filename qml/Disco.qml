import QtQuick

// Plein disco (cinq clics sur le DJ) : l'éclairage de toute la salle. Le moteur est dans Pet.qml (rave, lightsOut, blaze).
Item {
    id: disco
    property var pet
    readonly property real grain: 2 * pet.px
    readonly property int gx: Math.round(width / grain)
    readonly property int gy: Math.round(height / grain)
    visible: pet.glam > 0.001
    Item {
        id: small
        width: disco.gx; height: disco.gy
        ShaderEffect {
            anchors.fill: parent
            blending: false
            fragmentShader: "../shaders/disco.frag.qsb"
            readonly property size dims: Qt.size(disco.gx, disco.gy)
            readonly property real time: disco.pet.clock % 1000
            readonly property vector4d aimA: Qt.vector4d(...disco.pet.spots.slice(0, 4))
            readonly property vector4d aimB: Qt.vector4d(...disco.pet.spots.slice(4))
            readonly property vector4d onA: Qt.vector4d(...disco.pet.shine.slice(0, 4))
            readonly property vector4d onB: Qt.vector4d(...disco.pet.shine.slice(4))
            readonly property real power: disco.pet.glam
            readonly property real beat: disco.pet.beat
            readonly property real hue: disco.pet.wash
            readonly property real flash: disco.pet.white
        }
    }
    ShaderEffectSource { anchors.fill: parent; sourceItem: small; hideSource: true; live: disco.visible; textureSize: Qt.size(disco.gx, disco.gy); smooth: false }
}
