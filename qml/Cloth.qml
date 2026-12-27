import QtQuick

// La fenêtre aspirée : toile déformée par gulp.js (12 matrices : x, y, part décollée de 48 points).
ShaderEffect {
    required property var meal
    property real front: 0                      // 1 : ne montre que ce qui est décollé
    visible: meal.busy && meal.cloth.length > 0
    mesh: GridMesh { resolution: Qt.size(42, 30) }
    vertexShader: Qt.resolvedUrl("../shaders/cloth.vert.qsb")      // résolu ici : sinon le chemin part du fichier qui utilise Cloth
    fragmentShader: Qt.resolvedUrl("../shaders/cloth.frag.qsb")
    readonly property var source: meal.still
    readonly property size dims: Qt.size(meal.box.width, meal.box.height)
    readonly property real cell: meal.cell
    readonly property matrix4x4 g0: meal.cloth[0] ?? Qt.matrix4x4()
    readonly property matrix4x4 g1: meal.cloth[1] ?? Qt.matrix4x4()
    readonly property matrix4x4 g2: meal.cloth[2] ?? Qt.matrix4x4()
    readonly property matrix4x4 g3: meal.cloth[3] ?? Qt.matrix4x4()
    readonly property matrix4x4 g4: meal.cloth[4] ?? Qt.matrix4x4()
    readonly property matrix4x4 g5: meal.cloth[5] ?? Qt.matrix4x4()
    readonly property matrix4x4 g6: meal.cloth[6] ?? Qt.matrix4x4()
    readonly property matrix4x4 g7: meal.cloth[7] ?? Qt.matrix4x4()
    readonly property matrix4x4 g8: meal.cloth[8] ?? Qt.matrix4x4()
    readonly property matrix4x4 g9: meal.cloth[9] ?? Qt.matrix4x4()
    readonly property matrix4x4 g10: meal.cloth[10] ?? Qt.matrix4x4()
    readonly property matrix4x4 g11: meal.cloth[11] ?? Qt.matrix4x4()
}
