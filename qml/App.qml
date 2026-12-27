import QtQuick
import Quickshell
import "../js/library.js" as Library
import "../js/when.js" as When

// Son appli : réglages et collection. C'est lui, étalé en fenêtre.
Item {
    id: app
    readonly property Item shelf: page_ === 1 ? grid : page
    readonly property int page_: app.page === "reglages" ? 0 : 1
    property var saved
    property var file
    property var bell                            // rappels et séances (Bell.qml)
    property bool ready: true
    property string page: "collection"
    property string kind: "tout"
    property string picked: "loupe"
    property string hover: ""
    readonly property int top_: 78                // place du chapeau au-dessus de la gelée
    readonly property var seen: saved.seen
    readonly property var list: Library.ITEMS.filter(i => kind === "tout" || i.kind === kind)
    readonly property var item: Library.KNOWN[picked]
    readonly property bool owned: seen.includes(picked)
    signal closing()
    signal dragging()
    readonly property alias preview: preview
    readonly property alias skin: skin

    readonly property color paper: "#eef6f6"
    readonly property color pale: "#b4d2d8"
    readonly property color warm: "#fde080"
    readonly property color night: "#1d1e2a"
    readonly property string pixel: "DepartureMono Nerd Font"
    function save(key, value) { saved[key] = value; file.writeAdapter(); skin.mood = "smirk"; calm.restart() }
    Timer { id: calm; interval: 1500; onTriggered: skin.mood = "bored" }

    component Words: Text { color: app.paper; font { family: app.pixel; pixelSize: 14 } textFormat: Text.PlainText }
    // Petit dessin en pixels : une ligne de texte par rangée, # = un pixel.
    component Glyph: Item {
        id: glyph
        property var art: []
        property color ink: app.paper
        property real dot: 1.875
        width: (art[0] ?? "").length * dot; height: art.length * dot
        Repeater { model: glyph.art.length * (glyph.art[0] ?? "").length; Rectangle { required property int index; readonly property int row: Math.floor(index / glyph.art[0].length); readonly property int col: index % glyph.art[0].length; visible: glyph.art[row][col] === "#"; x: col * glyph.dot; y: row * glyph.dot; width: glyph.dot + 0.1; height: glyph.dot + 0.1; color: glyph.ink } }
    }
    // Pavé de gelée aux coins coupés : contour, dessus éclairé, tranche sombre qui s'écrase quand on appuie.
    component Slab: Item {
        id: slab
        property color fill: "#42657e"
        property color light: "#6a9baa"
        property color shade: "#2f4a60"
        property color edge: "#24364e"
        property real thick: 4
        readonly property real u: 1.875
        Rectangle { x: slab.u; width: parent.width - 2 * slab.u; height: parent.height; color: slab.edge }
        Rectangle { y: slab.u; width: parent.width; height: parent.height - 2 * slab.u; color: slab.edge }
        Rectangle { x: slab.u; y: slab.u; width: parent.width - 2 * slab.u; height: parent.height - 2 * slab.u; color: slab.shade }
        Rectangle { x: slab.u; y: slab.u; width: parent.width - 2 * slab.u; height: parent.height - 2 * slab.u - slab.thick; color: slab.fill }
        Rectangle { x: slab.u; y: slab.u; width: parent.width - 2 * slab.u; height: slab.u; color: slab.light }
        Rectangle { x: 2 * slab.u; y: 3 * slab.u; width: slab.u; height: 2 * slab.u; color: slab.light }
    }
    component Tab: Item {
        id: tab
        property string label
        property bool on: false
        property var art: []
        property bool danger: false
        default property alias extra: inside.data
        signal hit()
        readonly property bool down: press.pressed
        width: inside.implicitWidth + 26; height: 36
        Slab {
            y: tab.down ? 3 : over.hovered ? -1 : 0; width: parent.width; height: parent.height - (tab.down ? 3 : 0); thick: tab.down ? 1.5 : 5
            fill: tab.on ? "#fde080" : tab.danger && over.hovered ? "#c84e56" : over.hovered ? "#527f95" : "#42657e"
            light: tab.on ? "#fff6c4" : tab.danger && over.hovered ? "#ee8c8a" : over.hovered ? "#a8dada" : "#6a9baa"; shade: tab.on ? "#cf9a3a" : tab.danger && over.hovered ? "#84303c" : "#2f4a60"
            Row {
                id: inside
                anchors.horizontalCenter: parent.horizontalCenter; y: (parent.height - parent.thick - height) / 2 + 1; spacing: 8
                Glyph { visible: tab.art.length > 0; art: tab.art; ink: name.color; anchors.verticalCenter: parent.verticalCenter }
                Words { id: name; visible: !!tab.label; text: tab.label; color: tab.on ? "#24364e" : app.paper }
            }
        }
        HoverHandler { id: over; cursorShape: Qt.PointingHandCursor }
        TapHandler { id: press; gesturePolicy: TapHandler.ReleaseWithinBounds; onTapped: tab.hit() }
    }
    component Line: Item {
        id: line
        property string title
        property string note
        default property alias control: slot.data
        width: parent.width; height: 51
        Words { y: 5; text: line.title }
        Words { y: 26; text: line.note; color: app.pale; font.pixelSize: 12 }
        Row { id: slot; anchors { right: parent.right; verticalCenter: parent.verticalCenter } spacing: 6 }
        Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 1; color: "#33b4d2d8" }
    }
    // Interrupteur : un mini-Blober qui glisse dans sa rainure. Éveillé quand c'est allumé, endormi sinon.
    component Switch: Item {
        id: sw
        property string key
        readonly property bool on: app.saved[key]
        readonly property real u: 1.875
        width: 68; height: 32
        Rectangle { x: sw.u; width: parent.width - 2 * sw.u; height: parent.height; color: "#24364e" }
        Rectangle { y: sw.u; width: parent.width; height: parent.height - 2 * sw.u; color: "#24364e" }
        Rectangle { x: sw.u; y: sw.u; width: parent.width - 2 * sw.u; height: parent.height - 2 * sw.u; color: sw.on ? "#d9a93e" : "#3a3d4c"; Behavior on color { ColorAnimation { duration: 140 } } }
        Rectangle { x: sw.u; y: sw.u; width: parent.width - 2 * sw.u; height: 2 * sw.u; color: sw.on ? "#a87420" : "#282a38" }
        Slab {
            id: knob
            width: 30; height: 32 + (flip.pressed ? 0 : 3); y: flip.pressed ? 0 : -3; thick: flip.pressed ? 1.5 : 4
            x: sw.on ? sw.width - width : 0
            Behavior on x { NumberAnimation { duration: 190; easing.type: Easing.OutBack } }
            fill: sw.on ? "#88bcc4" : "#7a7e88"; light: sw.on ? "#c4e8e8" : "#a8acb4"; shade: sw.on ? "#527f95" : "#52545e"
            Glyph { anchors.horizontalCenter: parent.horizontalCenter; y: 10; ink: "#24364e"; dot: 1.875; art: sw.on ? ["##....##", "##....##", "##....##"] : ["........", "###..###", "........"] }
        }
        HoverHandler { cursorShape: Qt.PointingHandCursor }
        TapHandler { id: flip; gesturePolicy: TapHandler.ReleaseWithinBounds; onTapped: app.save(sw.key, !sw.on) }
    }

    focus: true
    Keys.onEscapePressed: closing()
    HoverHandler { id: eye; onPointChanged: skin.gaze = Qt.point(Math.max(-1, Math.min(1, (point.position.x - app.width / 2) / 300)), Math.max(-1, Math.min(1, (point.position.y - 130) / 260))) }

    Skin { id: skin; y: app.top_; width: app.width; height: app.height - app.top_ }

    Item {
        id: content
        y: app.top_; width: app.width; height: app.height - app.top_
        opacity: app.ready ? 1 : 0
        Behavior on opacity { NumberAnimation { duration: 180 } }

        MouseArea { width: parent.width; height: 84; onPressed: app.dragging() }
        Row {
            x: 24; y: 36; spacing: 8
            Tab { label: "Collection"; art: ["###.###", "#.#.#.#", "###.###", ".......", "###.###", "#.#.#.#", "###.###"]; on: app.page === "collection"; onHit: app.page = "collection" }
            Tab { label: "Temps"; art: ["#######", ".#...#.", "..###..", "...#...", "..#.#..", ".#.#.#.", "#######"]; on: app.page === "temps"; onHit: app.page = "temps" }
            Tab { label: "Réglages"; art: ["...#...", ".#####.", ".##.##.", "##...##", ".##.##.", ".#####.", "...#..."]; on: app.page === "reglages"; onHit: app.page = "reglages" }
        }
        Tab { id: shut; x: parent.width - width - 24; y: 36; danger: true; art: ["#.....#", "##...##", ".##.##.", "..###..", ".##.##.", "##...##", "#.....#"]; onHit: app.closing() }
        Row {
            anchors { right: shut.left; rightMargin: 22 } y: 38; spacing: 12
            Words { y: 8; text: app.saved.awake ? "Sur l'écran" : "Désactivé"; color: app.paper }
            Switch { key: "awake" }
        }

        // --- collection
        Item {
            visible: app.page === "collection"
            x: 24; y: 90; width: parent.width - 48; height: parent.height - 114
            Row {
                spacing: 6
                Repeater {
                    model: [["tout", "Tout"], ...Library.KINDS]
                    Tab { required property var modelData; label: modelData[1]; on: app.kind === modelData[0]; onHit: app.kind = modelData[0] }
                }
            }
            Rectangle {
                y: 46; width: 508; height: parent.height - 46; color: "#d91d1e2a"
                GridView {
                    id: grid
                    anchors { fill: parent; margins: 6; rightMargin: 12 }
                    clip: true; cellWidth: 122; cellHeight: 136; model: app.list; boundsBehavior: Flickable.StopAtBounds
                    delegate: Rectangle {
                        id: tile
                        required property var modelData
                        readonly property bool got: app.seen.includes(modelData.id)
                        readonly property bool on: app.picked === modelData.id
                        width: 118; height: 132
                        color: on ? "#4a6a7a" : tileOver.hovered ? "#3a4656" : "#282a38"
                        border { color: on ? app.warm : "transparent"; width: 2 }
                        Image { x: 4; y: 4; width: 110; height: 100; smooth: false; asynchronous: true; opacity: tile.got ? 1 : 0.42; source: Qt.resolvedUrl("../assets/thumbs/" + tile.modelData.id + (tile.got ? "" : "_g") + ".png") }
                        Words { x: 5; y: 110; width: 108; horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight; font.pixelSize: 12; text: tile.modelData.name; color: tile.got ? app.paper : "#7a8290" }
                        HoverHandler { id: tileOver; cursorShape: Qt.PointingHandCursor }
                        TapHandler { onTapped: { app.picked = tile.modelData.id; preview.play(app.picked) } }
                    }
                }
                Glide { anchors.fill: grid; view: grid }
                Rectangle { visible: grid.contentHeight > grid.height; x: parent.width - 8; width: 4; color: "#6a9baa"; y: 6 + (grid.height - height) * grid.contentY / Math.max(1, grid.contentHeight - grid.height); height: Math.max(24, grid.height * grid.height / Math.max(1, grid.contentHeight)) }
            }
            Column {
                x: 524; y: 46; spacing: 10
                Rectangle {
                    width: 420; height: 330; color: "#c8d6da"
                    Rectangle { y: parent.height - 10; width: parent.width; height: 10; color: "#8ea6ae" }
                    Preview { id: preview; anchors.fill: parent; visible: app.page === "collection" }
                }
                Row {
                    spacing: 10
                    Words { text: app.item.name; font.pixelSize: 22 }
                    Words { y: 7; text: app.owned ? "débloquée" : "pas encore vue"; color: app.owned ? app.warm : app.pale; font.pixelSize: 12 }
                }
                Words { width: 420; wrapMode: Text.Wrap; lineHeight: 1.25; color: app.pale; text: app.item.hint }
            }
            Column {
                x: 524; anchors.bottom: parent.bottom; spacing: 6
                readonly property int got: app.list.filter(i => app.seen.includes(i.id)).length
                id: score
                Words { text: score.got + " / " + app.list.length + (app.kind === "tout" ? " animations débloquées" : " dans cette catégorie"); font.pixelSize: 12 }
                Rectangle { width: 420; height: 10; color: app.night; Rectangle { x: 2; y: 2; height: 6; width: 416 * score.got / Math.max(1, app.list.length); color: app.warm } }
            }
        }

        // --- temps : concentration et rappels
        Rectangle {
            id: temps
            readonly property bool going: !!app.bell && app.bell.focusing
            property int wait: 20
            function add() {
                const t = say.text.trim(), w = When.parse(t, Date.now()) ?? When.parse("rappelle-moi " + t, Date.now())
                if (w && w.kind === "reminder") app.bell.remind(w.at, w.text); else app.bell.remind(Date.now() + wait * 60000, t)
                say.text = ""
            }
            visible: app.page === "temps"
            x: 24; y: 92; width: parent.width - 48; height: parent.height - 116; color: "#d91d1e2a"
            Column {
                x: 24; y: 8; width: parent.width - 48
                Line { title: "Concentration"; note: "Il bosse à son bureau en même temps que toi"; Repeater { model: [15, 25, 45, 60]; Tab { required property int modelData; label: modelData + " min"; on: app.saved.focus === modelData; onHit: app.save("focus", modelData) } } }
                Line { title: "Puis une pause"; note: "Il s'étale sur tout l'écran, sauf en appel, en jeu ou devant une vidéo"; Repeater { model: [5, 10, 15]; Tab { required property int modelData; label: modelData + " min"; on: app.saved.rest === modelData; onHit: app.save("rest", modelData) } } }
                Line {
                    title: temps.going ? "Séance en cours" : "Séance"; note: temps.going ? "Passe la souris sur lui pour voir le temps qui reste" : app.saved.awake ? "Prêt quand tu l'es" : "Il faut d'abord qu'il soit sur l'écran"
                    Words { visible: temps.going; anchors.verticalCenter: parent.verticalCenter; text: app.bell ? When.digits(app.bell.remains) : ""; color: app.warm; font.pixelSize: 22; rightPadding: 10 }
                    Tab { visible: app.saved.awake || temps.going; label: temps.going ? "Arrêter" : "Lancer"; danger: temps.going; onHit: { if (temps.going) app.bell.stop(); else app.bell.begin(0) } }
                }
                Line { title: "Rappel dans"; note: "Il vient avec sa pancarte et attend ton clic"; Repeater { model: [5, 10, 20, 30, 60, 120]; Tab { required property int modelData; label: modelData < 60 ? modelData + " min" : modelData / 60 + " h"; on: temps.wait === modelData; onHit: temps.wait = modelData } } }
                Item {
                    width: parent.width; height: 56
                    Rectangle {
                        y: 10; width: parent.width - more.width - 10; height: 36; color: "#24364e"; border { color: say.activeFocus ? app.warm : "#6a9baa"; width: 2 }
                        TextInput {
                            id: say
                            anchors { fill: parent; leftMargin: 12; rightMargin: 12 } verticalAlignment: TextInput.AlignVCenter; clip: true; maximumLength: 90
                            color: app.paper; selectionColor: "#527f95"; font { family: app.pixel; pixelSize: 14 }
                            onAccepted: temps.add(); Keys.onEscapePressed: focus = false
                            Words { visible: !say.text; anchors.verticalCenter: parent.verticalCenter; text: "Sortir le linge (ou : « à 18h30 appeler le garage »)"; color: "#8fb0ba" }
                        }
                    }
                    Tab { id: more; y: 10; anchors.right: parent.right; label: "Ajouter"; onHit: temps.add() }
                }
                Words { visible: !!app.bell && !app.bell.list.length; topPadding: 8; color: app.pale; font.pixelSize: 12; text: "Aucun rappel en attente. Tu peux aussi le lui dire dans sa bulle : « rappelle-moi dans 20 minutes de... »" }
                ListView {
                    width: parent.width; height: temps.height - 290; clip: true; spacing: 4; boundsBehavior: Flickable.StopAtBounds
                    model: app.bell ? app.bell.list : []
                    delegate: Item {
                        id: one
                        required property var modelData
                        width: ListView.view.width; height: 40
                        Words { y: 11; width: 220; color: app.warm; text: { const d = new Date(one.modelData.at); return (d.toDateString() === new Date().toDateString() ? "" : "demain ") + Qt.formatTime(d, "hh:mm") + "  " + When.left(one.modelData.at - app.bell.now) } }
                        Words { x: 230; y: 11; width: parent.width - 290; elide: Text.ElideRight; text: one.modelData.text }
                        Tab { anchors.right: parent.right; danger: true; art: ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"]; onHit: app.bell.forget(one.modelData.index) }
                    }
                }
            }
        }
        // Il est ici, pas sur l'écran : son message s'affiche dans la fenêtre.
        Rectangle {
            visible: !!app.bell && !!app.bell.notice
            anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.bottom; bottomMargin: 40 } width: Math.min(parent.width - 80, news.implicitWidth + 130); height: 64; color: "#eadfc4"; border { color: "#24364e"; width: 3 } z: 3
            Words { id: news; x: 20; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 120; elide: Text.ElideRight; color: "#2a2c3a"; font.pixelSize: 16; text: app.bell && app.bell.notice ? app.bell.notice.text : "" }
            Tab { anchors { right: parent.right; rightMargin: 14; verticalCenter: parent.verticalCenter } label: "OK"; onHit: app.bell.ack() }
        }

        // --- réglages
        Rectangle {
            visible: app.page === "reglages"
            x: 24; y: 92; width: parent.width - 48; height: parent.height - 116; color: "#d91d1e2a"
            Glide { anchors.fill: page; view: page; z: 1; visible: app.page === "reglages" }
            Flickable {
                id: page
                x: 24; y: 8; width: parent.width - 48; height: parent.height - 16; clip: true; contentHeight: lines.height; boundsBehavior: Flickable.StopAtBounds
            Column {
                id: lines
                width: parent.width
                Line { title: "Taille"; note: "Aussi avec la molette, sur lui"; Repeater { model: 6; Tab { id: size; required property int index; width: 48; Item { width: 24; height: 24; Rectangle { anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.bottom } width: 6 + 3 * size.index; height: width; color: size.on ? "#527f95" : "#a8dada"; border { color: "#24364e"; width: 1.5 } } } on: app.saved.zoom === index + 1; onHit: app.save("zoom", index + 1) } } }
                Line { title: "Énergie"; note: "Combien de temps il tient en place"; Repeater { model: ["Flemme", "Normal", "Agité"]; Tab { required property int index; required property string modelData; label: modelData; on: app.saved.energy === index; onHit: app.save("energy", index) } } }
                Line { title: "S'endort après"; note: "Sans toucher ni souris ni clavier"; Repeater { model: [1, 2, 5, 15, 0]; Tab { required property int modelData; label: modelData ? modelData + " min" : "Jamais"; on: app.saved.sleep === modelData; onHit: app.save("sleep", modelData) } } }
                Line { title: "Te cherche après"; note: "Jamais pendant une vidéo ou un plein écran"; Repeater { model: [1, 2, 3, 4, 10, 0]; Tab { required property int modelData; label: modelData ? modelData + " min" : "Jamais"; on: app.saved.seek === modelData; onHit: app.save("seek", modelData) } } }
                Line { title: "Mange les fenêtres"; note: "Seulement celles que tu fermes avec Super+Q"; Switch { key: "eatWindows" } }
                Line { title: "Boulot"; note: "Sort son bureau, voit les mots de passe attendus et les compilations. Ne lit rien de ce que tu tapes"; Switch { key: "work" } }
                Line { title: "Musique et vidéos"; note: "Sort ses platines ou son canapé"; Switch { key: "media" } }
                Line { title: "Flammes"; note: "Sur les drops et en plein disco"; Switch { key: "flames" } }
                Line { title: "Réagit au PC"; note: "Batterie, chaleur, jeux, micro ou caméra en service. N'écoute et ne filme rien"; Switch { key: "pulse" } }
                Line { title: "Courrier"; note: "T'apporte une lettre à chaque notification. Il ne lit pas ce qu'il y a dedans"; Switch { key: "mail" } }
                Line { title: "Grimpe sur les fenêtres"; note: "Et sur les widgets du bureau. Il ne regarde que leur place"; Switch { key: "climb" } }
                Line { title: "Le bureau tremble"; note: "Pendant la bombe atomique"; Switch { key: "quake" } }
            }
            }
        }
    }
}
