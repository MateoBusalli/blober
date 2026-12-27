import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland

// Garde en mémoire vidéo la dernière image de la fenêtre active ; si elle se ferme, le slime l'aspire (gulp.js).
// Rien n'est écrit sur le disque.
Item {
    id: meal
    property bool active: true
    property bool allowed: true                 // faux s'il est occupé (en train de parler)
    property real t: -1                         // secondes depuis le début du repas, -1 = rien
    readonly property bool busy: t >= 0
    property var cloth: []                      // 12 matrices : x, y, part décollée de 48 points
    property real cell: 5                       // taille d'un pixel du slime à l'écran
    readonly property alias still: still
    property point mouth: Qt.point(0, 0)
    property point aim: Qt.point(1, 0)          // direction du souffle
    property real force: 0
    property real reach: 1
    signal served()
    property string closing: ""                 // fenêtre que l'utilisateur vient de fermer au clavier (hypr.sh), et quand
    property real closedAt: 0
    Component.onCompleted: Quickshell.execDetached([Quickshell.shellPath("scripts/hypr.sh"), "setup"])

    property string kept: ""
    property rect box: Qt.rect(0, 0, 1, 1)
    property string waiting: ""
    property rect next: Qt.rect(0, 0, 1, 1)
    function plain(a) { return String(a).replace(/^0x/, "") }

    function look() {
        const w = Hyprland.activeToplevel
        if (!active || busy || !w || !w.wayland || w.title === "Blober") return          // il ne se mange pas lui-même
        Hyprland.refreshToplevels()
        waiting = plain(w.address)
        // Fenêtre redimensionnée pendant la copie : Quickshell abandonne sans prévenir. Toujours pas d'image au passage suivant : on repart de zéro.
        if (copy.captureSource === w.wayland && copy.hasContent) copy.captureFrame()
        else { copy.captureSource = null; copy.captureSource = w.wayland }
        settle.restart()
    }
    function serve() {
        const cx = box.x + box.width / 2, cy = box.y + box.height / 2
        if (busy || !kept || !allowed || cx < 0 || cy < 0 || cx > width || cy > height) return false
        t = 0; served(); return true
    }

    Connections {
        target: Hyprland
        function onActiveToplevelChanged() { soon.restart() }
        function onRawEvent(e) {
            if (e.name === "configreloaded") Quickshell.execDetached([Quickshell.shellPath("scripts/hypr.sh"), "setup"])
            else if (e.name === "custom" && e.data === "slime-close") { const w = Hyprland.activeToplevel; meal.closing = w ? meal.plain(w.address) : ""; meal.closedAt = Date.now() }
            else if (e.name === "closewindow" && meal.active && meal.plain(e.data) === meal.kept) {
                settle.stop()
                // Une fenêtre qui se ferme seule ne se mange pas ; dix secondes de marge pour un « enregistrer avant de quitter ? ».
                if (meal.closing === meal.kept && Date.now() - meal.closedAt < 10000) meal.serve()
                meal.closing = ""
            }
        }
    }
    Timer { id: soon; interval: 350; onTriggered: meal.look() }
    Timer { interval: 2000; repeat: true; running: meal.active && !meal.busy; onTriggered: meal.look() }
    Timer {
        id: settle; interval: 220
        onTriggered: {
            const w = Hyprland.activeToplevel, o = w ? w.lastIpcObject : null
            if (meal.busy || !w || meal.plain(w.address) !== meal.waiting || !copy.hasContent || !o || !o.at) return
            meal.next = Qt.rect(o.at[0] - meal.screenX, o.at[1] - meal.screenY, o.size[0], o.size[1])
            copy.width = o.size[0]; copy.height = o.size[1]
            still.scheduleUpdate(); meal.box = meal.next; meal.kept = meal.waiting
        }
    }
    property int screenX: 0
    property int screenY: 0

    Item { width: copy.width; height: copy.height; ScreencopyView { id: copy; width: 640; height: 400; live: false } }
    // Un pixel quasi invisible : sans lui, Qt attendrait le repas pour copier l'image, et la fenêtre serait déjà partie.
    ShaderEffectSource { id: still; sourceItem: copy; live: false; hideSource: true; width: 1; height: 1; opacity: 0.01; smooth: true }

    // Derrière lui : la fenêtre entière, puis le souffle.
    Cloth { anchors.fill: parent; meal: meal }
    ShaderEffect {
        visible: meal.busy && force > 0
        anchors.fill: parent
        fragmentShader: "../shaders/wind.frag.qsb"
        readonly property size dims: Qt.size(width, height)
        readonly property point mouth: meal.mouth
        readonly property point aim: meal.aim
        readonly property real cell: meal.cell
        readonly property real time: Math.max(0, meal.t)
        readonly property real force: meal.force
        readonly property real reach: meal.reach
    }
}
