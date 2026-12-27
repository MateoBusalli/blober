import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Io
import Quickshell.Wayland
import "qml"
import "js/jelly.js" as Jelly
import "js/faces.js" as Faces
import "js/scenes.js" as Scenes
import "js/gulp.js" as Gulp
import "js/library.js" as Library
import "js/when.js" as When

ShellRoot {
    readonly property Item pet: host.pet
    readonly property Item stage: host.stage
    readonly property Item view: host.view
    readonly property Item thing: host.thing
    FontLoader { source: "assets/fonts/DepartureMonoNerdFont-Regular.otf" }      // fournie : rien à installer
    Component.onCompleted: Quickshell.watchFiles = false     // pas de rechargement en cours d'édition
    PanelWindow {
        id: win
        property bool quiet: false
        property var fresh: ({})                     // déjà signalées depuis le lancement
        Timer { id: keep; interval: 1500; onTriggered: file.writeAdapter() }
        // Son entrée : invisible tant que l'écran est verrouillé, pour qu'on ne la rate pas.
        property bool here: false
        Socket {
            id: lock
            path: Hyprland.requestSocketPath
            onConnectedChanged: if (connected) { write("j/locked"); flush() }
            parser: SplitParser { splitMarker: ""; onRead: data => { if (/true/.test(data)) waited.open = 0; else waited.open++ } }
        }
        Timer {
            id: waited
            property int open: 0                         // vérifications de suite sans verrou
            property int tries: 0
            interval: 700; repeat: true; running: !win.here && saved.awake
            onTriggered: {
                if (open >= 2 || (!open && !Hyprland.requestSocketPath && ++tries > 3)) { win.here = true; Qt.callLater(pet.arrive); return }
                lock.connected = false; lock.connected = true
            }
        }
        readonly property var refs: ({ saved: saved, file: file, chat: chat, brain: brain, media: media, meal: meal, idle: idle, wheel: wheel, work: work, perch: perch, pulse: pulse, bell: bell })

        // Plein écran et transparent : seuls le slime et sa bulle reçoivent la souris (mask).
        anchors { top: true; bottom: true; left: true; right: true }
        color: "transparent"
        exclusionMode: ExclusionMode.Ignore
        WlrLayershell.layer: WlrLayer.Overlay
        WlrLayershell.namespace: "slime"
        WlrLayershell.keyboardFocus: seek.blocks ? WlrKeyboardFocus.Exclusive : chat.open ? WlrKeyboardFocus.OnDemand : WlrKeyboardFocus.None
        mask: Region {
            item: host.away ? null : pet
            Region { item: chat.open ? chat : null }
            Region { item: thing.visible && !host.away ? thing : null }
            Region { item: wheel.open ? wheel : null }
            Region { item: anywhere.visible ? anywhere : seek.blocks || host.grabbing ? seek : null }     // en main : sinon, sur un bureau vide, Hyprland lâche dès que le curseur le devance
        }

        HyprlandFocusGrab { windows: [win]; active: chat.open; onCleared: chat.open = false }

        FileView {
            id: file
            path: Quickshell.statePath("slime.json")
            blockLoading: true
            printErrors: false
            JsonAdapter {
                id: saved
                property int zoom: 3        // pixels d'écran par pixel du sprite
                property real place: 0.42   // position sur la largeur, de 0 à 1
                property bool eatWindows: true
                property bool media: true    // réagit à la musique et aux vidéos
                property bool awake: true    // faux : il n'apparaît plus sur l'écran, seule son appli reste
                property int energy: 1       // 0 calme, 1 normal, 2 agité
                property int sleep: 2        // minutes avant de s'endormir, 0 : jamais
                property bool work: true     // sort son bureau, guette les mots de passe et les compilations
                property int seek: 3         // minutes avant de te chercher, 0 : jamais
                property bool flames: true
                property bool quake: true
                property bool pulse: true        // batterie, chaleur, micro, caméra, jeux (Pulse.qml)
                property bool mail: true         // apporte les notifications (Bell.qml)
                property int focus: 25           // séance de concentration et pause, en minutes
                property int rest: 5
                property real focusUntil: 0      // fin de la séance en cours
                property list<string> reminders: []      // « instant|texte »
                property bool climb: true        // grimpe sur les bords des fenêtres (Perch.qml)
                property list<string> seen: []   // animations débloquées (library.js)
            }
        }

        IdleMonitor { id: idle; enabled: saved.sleep > 0; timeout: Math.max(1, saved.sleep) * 60; respectInhibitors: true }
        IdleMonitor { id: gone; enabled: saved.seek > 0 && saved.awake; timeout: Math.max(1, saved.seek) * 60; respectInhibitors: true; onIsIdleChanged: if (!isIdle && !win.forced) seek.found() }
        property bool forced: false                  // recherche lancée par commande
        // Pas pendant une vidéo, un plein écran (jeu, présentation) ou s'il est occupé.
        Timer { interval: 3000; repeat: true; triggeredOnStart: true; running: gone.isIdle && !seek.phase && !pet.disco; onTriggered: if (win.free()) seek.start() }
        function free() { if (bell.focusing || bell.resting || bell.notice) return false; const f = Hyprland.focusedMonitor, s = f ? f.activeWorkspace : null; return !life.phase && !chat.open && !meal.busy && !brain.busy && !(media.kind === "video" && !media.paused) && !(s && s.hasFullscreen) && pet.body && pet.body.grounded && !pet.body.grab && !work.secret }
        Work { id: work; active: saved.work && saved.awake; resting: idle.isIdle || gone.isIdle; energy: saved.energy; monitor: win.screen ? win.screen.name : ""; session: bell.focusing }
        Bell {
            id: bell; saved: win.refs.saved; file: win.refs.file; brain: win.refs.brain; listening: saved.mail && saved.awake
            // En appel, en plein écran ou devant une vidéo, il ne couvre rien : juste sa pancarte.
            onPause: { const s = win.screen ? Hyprland.monitors.values.find(m => m.name === win.screen.name) : null, busy = pulse.shy || pulse.game || (media.kind === "video" && !media.paused) || (s && s.activeWorkspace && s.activeWorkspace.hasFullscreen); if (chat.open) chat.open = false; if (busy || host.away || !seek.lie()) { restUntil = 0; say("Pause ! " + saved.rest + " minutes, lève-toi.") } }
            onResume: seek.rise()
        }
        Pulse { id: pulse; active: saved.pulse && saved.awake; monitor: win.screen ? win.screen.name : "" }
        Perch { id: perch; active: saved.climb && saved.awake && !life.phase; cell: pet.px; wide: win.width; high: win.height; screenX: win.screen ? win.screen.x : 0; screenY: win.screen ? win.screen.y : 0; monitor: win.screen ? win.screen.name : "" }
        Brain { id: brain }
        Media {
            id: media
            active: saved.media && saved.awake
            screenX: win.screen ? win.screen.x : 0
            screenY: win.screen ? win.screen.y : 0
            monitor: win.screen ? win.screen.name : ""
        }

        // Position du curseur, demandée à Hyprland : elle le suit des yeux.
        Socket {
            id: cursorSocket
            path: Hyprland.requestSocketPath
            onConnectedChanged: if (connected) { write("cursorpos"); flush() }
            parser: SplitParser {
                splitMarker: ""
                onRead: data => {
                    const m = data.match(/(-?\d+), (-?\d+)/)
                    if (!m) return
                    if (pet.clock < pet.fakeUntil) return
                    const x = m[1] - win.screen.x, y = m[2] - win.screen.y
                    if (x !== pet.cursor.x || y !== pet.cursor.y) pet.cursorAge = 0
                    pet.cursor = Qt.point(x, y)
                }
            }
        }
        Timer {
            interval: 200; repeat: true; running: !idle.isIdle && saved.awake
            onTriggered: { cursorSocket.connected = false; cursorSocket.connected = true }
        }

        IpcHandler {
            target: "pet"
            function ask(text: string): void { chat.open = true; if (!bell.hear(text)) brain.ask(text) }
            function open(): void { chat.open = true }
            function close(): void { chat.open = false }
            function answer(): string { return brain.error || brain.answer }
            function walk(): void { pet.stroll() }
            function gesture(name: string): void { pet.loose = null; win.quiet = true; pet.startScene(name); win.quiet = false }          // par commande : ne débloque rien
            function app(): void { life.open() }
            function awake(on: bool): void { saved.awake = on; file.writeAdapter() }
            function seek(on: bool): void { if (on) { win.forced = true; seek.start() } else { win.forced = false; seek.found() } }
            function job(what: string): void { work.demo = what === "auto" ? null : { desk: what === "bureau", secret: what === "mdp", build: what === "compile" }; if (what === "push") work.pushes++ }          // bureau, mdp, compile, push, rien, auto
            function busy(): string { return "éditeur " + work.editor + " bureau " + work.desk + " (séance dans " + Math.round(work.next - work.clock) + " s) mot de passe " + work.secret + " compile " + work.building + " push " + work.pushes + " recherche " + (seek.phase || "non") }
            // charge 0-100 sur batterie, branche, temp DEGRÉS, micro 0|1, jeu 0|1, auto ; « lire » : ce qui est vu en vrai
            function pc(what: string, n: int): string {
                const d = Object.assign({}, pulse.demo ?? {})
                if (what === "charge") { d.charge = n / 100; d.battery = true } else if (what === "branche") { d.battery = false; pulse.plugs++ } else if (what === "temp") d.temp = n; else if (what === "micro") d.shy = !!n; else if (what === "jeu") d.game = !!n
                if (what !== "lire") pulse.demo = what === "auto" ? null : d
                return "charge " + pulse.charge + (pulse.onBattery ? " sur batterie" : " secteur") + ", " + pulse.temp + " degrés, micro " + pulse.mic + ", caméra " + pulse.camera + ", jeu " + pulse.game + " | fonte " + pet.drain.toFixed(2) + " fièvre " + pet.fever.toFixed(2) + (pet.tiny ? " petit" : "")
            }
            function disco(on: bool): string { if (on) pet.rave(); else pet.lightsOut(); return "disco " + pet.disco + " salle " + pet.glam.toFixed(2) + " taille " + pet.giant.toFixed(2) }
            function arrive(): void { win.here = true; pet.arrive() }
            function remind(seconds: int, text: string): void { bell.remind(Date.now() + seconds * 1000, text) }
            function pomodoro(minutes: int): void { if (minutes > 0) bell.begin(minutes); else bell.stop() }          // 0 : arrête
            function mail(): void { bell.mails++; pet.nextMail = 0 }
            // Pour les essais : la fin de la séance ou de la pause dans N secondes.
            function hurry(seconds: int): void { if (bell.focusing) saved.focusUntil = Date.now() + seconds * 1000; else if (bell.resting) bell.restUntil = Date.now() + seconds * 1000 }
            function skip(): void { bell.endRest(false) }
            function time(): string { return (bell.focusing ? "séance " : bell.resting ? "pause " : "libre ") + When.digits(bell.remains) + " étalé " + (seek.rest ? seek.phase : "non") + " rappels " + bell.list.map(r => Math.round((r.at - Date.now()) / 1000) + "s " + r.text).join(" ; ") + " pancarte " + (bell.notice ? bell.notice.text : "-") + " courrier " + bell.mails + "/" + pet.delivered }
            function understand(text: string): string { const w = When.parse(text, Date.now()); return !w ? "IA" : w.kind + (w.at ? " " + Qt.formatDateTime(new Date(w.at), "ddd hh:mm:ss") : "") + (w.minutes !== undefined ? " " + w.minutes + " min" : "") + (w.text !== undefined ? " [" + w.text + "]" : "") }
            function climb(): void { pet.nextClimb = 0; pet.nextIdea = pet.clock + 6 }
            function leave(): void { pet.leave() }
            // Fenêtres inventées pour les essais : "x y l h f,x y l h t" (t : en tuile, f : flottante) ; vide = les vraies.
            function edges(list: string): string { if (list !== "-") { perch.fake = list ? list.split(",").map((t, i) => { const n = t.trim().split(" "); return { address: "essai" + i, at: [+n[0] + perch.screenX, +n[1] + perch.screenY], size: [+n[2], +n[3]], floating: n[4] === "f", focusHistoryID: i } }) : null; perch.look() } return "bords " + JSON.stringify(perch.spots) + " barres " + JSON.stringify(perch.bars) + " | perché " + pet.base + (pet.climb ? " en route" : "") }
            function perf(): string { return "cadence " + pet.pace + " ms" + (pet.body && pet.body.quiet > 0.35 ? ", physique au repos" : "") }
            function scroll(): string { const g = life.ui ? life.ui.shelf : null; return g ? Math.round(g.contentY) + "/" + Math.round(g.contentHeight - g.height) : "-" }
            function closeapp(): void { life.close() }
            function page(name: string, which: string): void { const u = life.ui; if (!u) return; if (name) u.page = name; if (which) { u.picked = which; u.preview.play(which) } }
            function thumbs(dir: string, only: string): void { if (life.ui) life.ui.preview.shoot(dir, only) }          // only : noms séparés par des virgules, vide : toutes
            function appstate(): string { return life.phase + " vues " + saved.seen.length + " " + JSON.stringify(life.home) }
            function scenes(): string { return Object.keys(Scenes.SCENES).join(" ") + "\nformes : " + Object.keys(Scenes.FORMS).join(" ") }
            function form(name: string, seconds: int): void { win.quiet = true; pet.morphTo(name, seconds); win.quiet = false }
            function eat(): string { return meal.serve() ? "miam" : "rien à manger" }
            function windows(on: bool): void { saved.eatWindows = on; file.writeAdapter() }
            function menu(): string { return meal.kept ? (meal.closing === meal.kept ? "fermée par toi " : "prêt ") + meal.kept + " : " + Math.round(meal.box.width) + "x" + Math.round(meal.box.height) : "rien" }
            function drop_(): void { pet.forced = pet.clock; pet.part = "noir"; pet.setPart("drop") }
            function react(on: bool): void { saved.media = on; file.writeAdapter() }
            function demo(kind: string, paused: bool): void { media.demo = kind === "auto" ? null : { kind: kind === "rien" ? "" : kind, paused: paused, box: null }; media.look() }
            function playing(): string { return (media.kind || "rien") + (media.paused ? " (pause)" : "") + " lecteurs " + media.players.length + " volume " + media.peak.toFixed(4) + " temps forts " + pet.beats + " moment " + pet.part + " (" + Math.round(60 / media.ear.beat) + " bpm, écoute " + (Date.now() - media.heardAt < 400) + ") décor " + pet.setup.toFixed(2) }
            function mood(name: string): void { if (pet.faces.includes(name)) pet.show(name, 3000) }
            function melt(seconds: int): void { pet.meltUntil = pet.clock + seconds }
            function tall(seconds: int): void { pet.tallUntil = pet.clock + seconds }
            function split(count: int): void { Jelly.split(pet.body, count, 600) }
            function rush(x: int): void { pet.gesture = ""; pet.goalX = -1; pet.slide = x; pet.slideV = 0 }
            function toss(vx: int, vy: int, spin: int): void { Jelly.impulse(pet.body, vx, vy, spin) }
            function place(x: int, y: int): void { pet.body = Jelly.make(x, y) }
            function hold(dx: int, dy: int, tx: int, ty: int): void { const b = pet.body; Jelly.grab(b, b.x + dx, b.y + dy); b.grab.tx = b.x + tx; b.grab.ty = b.y + ty }
            function poke(): void { pet.poke() }
            function pokeprop(): void { pet.pokeProp() }
            function steal(dx: int, dy: int): void { pet.steal(); if (pet.loose) { pet.loose.tx = pet.body.x + dx; pet.loose.ty = pet.body.y + dy } }
            function letgo(): void { pet.letGo() }
            function wheel(part: int): void { wheel.show(Qt.point(pet.x + pet.width / 2, pet.y + pet.height / 2)); wheel.sel = part }
            function pickform(part: int): void { wheel.open = false; wheel.picked(part === 12 ? "" : wheel.names[part]) }
            function snapwheel(path: string): void { wheel.grabToImage(r => r.saveToFile(path)) }
            function mouse(dx: int, dy: int): void { pet.fakeUntil = pet.clock + 3; pet.cursorAge = 0; pet.cursor = Qt.point((pet.body.x + dx) * pet.px, win.height - (pet.body.y + dy + pet.lift) * pet.px) }
            function shake(ms: int): void { const b = pet.body; Jelly.grab(b, b.x, b.y + 10); b.grab.ty = b.y + 130; pet.demoX = b.x; pet.demo = pet.clock + ms / 1000 }
            function drop(): void { Jelly.release(pet.body) }
            function state(): string { const b = pet.body; return (pet.form || "cube") + " " + (pet.gesture || "-") + " " + (pet.loose ? "objet " + pet.loose.id + " en " + Math.round(pet.loose.x) + "," + Math.round(pet.loose.y) : "") + " " + Math.round(b.x) + "," + Math.round(b.y) + " angle " + Math.round(b.angle * 57.3) + " masse " + b.mass.toFixed(2) + " gouttes " + b.drops.length }
            function snapAll(path: string): void { all.grabToImage(r => r.saveToFile(path), Qt.size(win.width / 2, win.height / 2)) }
            function snap(path: string): void { stage.grabToImage(r => r.saveToFile(path), Qt.size(view.n * 2, view.n * 2)) }
        }



        Item {
        id: all
        anchors.fill: parent
        // Sous lui : la fenêtre qu'on vient de fermer.
        Meal {
            id: meal
            anchors.fill: parent
            allowed: !!pet.body && !chat.open && !host.away
            active: saved.eatWindows && saved.awake && !idle.isIdle
            screenX: win.screen ? win.screen.x : 0
            screenY: win.screen ? win.screen.y : 0
            onServed: { host.did("repas"); pet.startMeal() }
        }

        Pet {
            id: host
            away: !saved.awake || (!win.here && !life.phase) || seek.hides || (life.phase !== "" && life.phase !== "melt")
            onDid: name => { if (win.quiet || win.fresh[name] || !Library.KNOWN[name]) return; win.fresh[name] = true; if (!saved.seen.includes(name)) { saved.seen = [...saved.seen, name]; keep.restart() } }
            anchors.fill: parent
            z: 0.5
            cell: saved.zoom / win.devicePixelRatio
            energy: saved.energy; flames: saved.flames; quake: saved.quake
            saved: win.refs.saved; file: win.refs.file; chat: win.refs.chat; brain: win.refs.brain; media: win.refs.media; meal: win.refs.meal; idle: win.refs.idle; wheel: win.refs.wheel; work: win.refs.work; perch: win.refs.perch; pulse: win.refs.pulse; bell: win.refs.bell
        }

        // Plein disco : un clic n'importe où l'arrête (les premiers instants ne comptent pas, on vient de cliquer cinq fois).
        MouseArea { id: anywhere; anchors.fill: parent; z: 2.5; visible: pet.disco && !host.away; acceptedButtons: Qt.AllButtons; onPressed: if (pet.clock - pet.discoAt > 1.2) pet.lightsOut() }

        Seek { id: seek; anchors.fill: parent; z: 3; host: host; onDid: name => host.did(name); countdown: When.digits(bell.remains); onSkip: bell.endRest(false); onLater: bell.later(5); onBlocksChanged: if (blocks) forceActiveFocus(); Keys.onEscapePressed: if (blocks) bell.endRest(false) }

        // Devant lui : ce qui s'est décollé et file dans sa bouche.
        Cloth { anchors.fill: parent; z: 1; meal: meal; front: 1 }

        }

        Life { id: life; anchors.fill: parent; z: 4; host: host; saved: win.refs.saved; file: win.refs.file; screenX: win.screen ? win.screen.x : 0; screenY: win.screen ? win.screen.y : 0; onOpening: { pet.lightsOut(); pet.glam = 0; seek.stop(); chat.open = false; wheel.open = false } }

        FormWheel {
            id: wheel
            anchors.fill: parent
            z: 5
            current: pet.form
            onPicked: name => { pet.gesture = ""; pet.morphTo(name, 300); pet.chosen = !!name; if (!name) pet.form = "" }
        }

        Rectangle {
            id: chat
            property bool open: false
            readonly property bool onLeft: pet.x + pet.width / 2 > win.width / 2

            visible: open
            onOpenChanged: if (open) input.forceActiveFocus()
            width: 300
            height: column.implicitHeight + 24
            x: (onLeft ? Math.max(8, pet.x - width - 6) : Math.min(win.width - width - 8, pet.x + pet.width + 6))
            y: (pet.clamp(pet.y + pet.height * 0.35 - height / 2, 8, win.height - height - 8))
            color: "#1b161c"
            border { color: "#615e65"; width: 2 }

            Column {
                id: column
                x: 12; y: 12
                width: parent.width - 24
                spacing: 10

                Flickable {
                    width: parent.width
                    height: Math.min(speech.implicitHeight, 260)
                    contentHeight: speech.implicitHeight
                    clip: true
                    Text {
                        id: speech
                        width: parent.width
                        wrapMode: Text.Wrap
                        textFormat: Text.PlainText
                        color: brain.error ? "#d99880" : "#e2e0e6"
                        font { family: "monospace"; pixelSize: 13 }
                        text: brain.error || brain.answer || (brain.busy ? "..." : "C'est pour quoi ?")
                    }
                }
                Rectangle { width: parent.width; height: 1; color: "#454348" }
                TextInput {
                    id: input
                    width: parent.width
                    clip: true
                    color: "#fbcca2"
                    selectionColor: "#804a41"
                    font { family: "monospace"; pixelSize: 13 }
                    onAccepted: if (!brain.busy) { if (!bell.hear(text)) brain.ask(text); text = "" }
                    Keys.onEscapePressed: chat.open = false
                    Text {
                        visible: !input.text
                        text: "Pose ta question"
                        color: "#877276"
                        font: input.font
                    }
                }
            }
        }
    }
}
