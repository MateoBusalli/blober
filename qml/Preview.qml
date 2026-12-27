import QtQuick
import "../js/jelly.js" as Jelly
import "../js/scenes.js" as Scenes
import "../js/library.js" as Library

// Aperçu : un second Blober, le même moteur, qui rejoue une animation en boucle. On peut aussi le toucher.
Item {
    id: show
    property string current: ""
    property bool manual: false                  // avance image par image, pour fabriquer les vignettes
    readonly property var pet: host.pet
    readonly property var need: ({ f_mange: "fantome", f_boum: "champignon", panique: "champignon" })
    property string phase: ""                    // attend, joue, pause
    property real since: 0                       // début de la phase, à l'horloge du moteur
    readonly property real played: phase === "joue" ? pet.clock - since : -1
    clip: true

    QtObject { id: idle; property bool isIdle: false }
    QtObject { id: chat; property bool open: false; property bool onLeft: false }
    QtObject { id: brain; property bool busy: false; property bool speaking: false; property string error: "" }
    QtObject { id: meal; property bool busy: false; property var box; property var cloth: []; property real t: -1; property real force: 0; property real reach: 1; property real cell: 1; property point aim; property point mouth }
    QtObject { id: media; property string kind: ""; property bool paused: false; property real peak: 0; property real heardAt: 0; property var ear: ({ mood: "groove", beat: 0.5, bass: 0, high: 0, warm: 0 }); signal heard() }
    QtObject { id: work; property bool secret: false; property bool building: false; property bool desk: false; property int pushes: 0 }
    QtObject { id: pulse; property real charge: 1; property real drain: 0; property real fever: 0; property int heat: 0; property bool shy: false; property bool game: false; property int plugs: 0 }
    QtObject { id: saved; property int zoom: 3; property real place: 0.5 }
    readonly property var refs: ({ idle: idle, chat: chat, brain: brain, meal: meal, media: media, saved: saved, work: work, pulse: pulse })

    Pet {
        id: host
        anchors.fill: parent
        solo: true; manual: show.manual
        saved: show.refs.saved; idle: show.refs.idle; chat: show.refs.chat; brain: show.refs.brain; meal: show.refs.meal; media: show.refs.media; work: show.refs.work; pulse: show.refs.pulse
        away: seek.hides
    }
    Seek { id: seek; demo: true; anchors.fill: parent; host: host; manual: show.manual }

    function play(id) {
        current = id
        if (!pet.body) pet.tick(0.001)
        if (!pet.body) return
        const p = pet, w = p.body.w, form = id.startsWith("forme_") ? id.slice(6) : need[id] ?? (id.startsWith("f_") ? id.slice(2) : "")
        idle.isIdle = false; media.kind = ""; seek.stop(); work.secret = false; work.building = id === "compile"; work.desk = Scenes.SETS[id] === 3 || id === "compile"
        pulse.charge = id === "batterie" ? 0.16 : 1; pulse.drain = id === "batterie" || id === "recharge" ? 0.55 : 0; pulse.fever = id === "bouillir" ? 1 : id === "ventilo" ? 0.6 : 0; pulse.shy = id === "discret" || id === "chuchote"; pulse.game = id === "manette"; p.drain = pulse.drain; p.fever = pulse.fever; p.tiny = id === "chuchote" || id === "libre"; p.nextVital = p.clock + 60
        p.gesture = ""; p.nextScene = ""; p.scene = {}; p.form = ""; p.shown = ""; p.formUntil = 0; p.decor = 0; p.setup = 0; p.seatX = -1; p.loose = null; p.fx = []; p.meltUntil = 0; p.tallUntil = 0; p.dizzy = 0; p.demo = 0; p.carried = false; p.shocked = 0
        p.sulk = 0; p.startled = 0; p.boomAt = -99; p.buildAt = p.clock; p.sootUntil = 0; p.diving = 0; p.doom = false; p.slide = -1; p.goalX = -1; p.hop = ""; p.fear = 0; p.cursorAge = 99; p.airTime = 0; p.joints = {}; p.part = "groove"; p.forced = -99; p.mood = "neutral"; p.gazeX = 0; p.nextLook = p.clock + 3
        p.body = Jelly.make(id === "flaque" ? 40 : w / 2, id === "ecrase" ? 120 : 23)
        media.paused = false; p.turned = 0; p.disco = false; p.glam = 0; p.homeX = -1; p.combo = 0; if (id === "pause") media.kind = "video"; else if (Scenes.SETS[id] && Scenes.SETS[id] < 3) media.kind = Scenes.SETS[id] === 1 ? "musique" : "video"
        if (form) p.morphTo(form, 90)
        phase = "attend"; since = p.clock
    }
    function begin() {
        const p = pet, b = p.body, id = current
        phase = "joue"; since = p.clock
        if (Scenes.SCENES[id]) { p.pokes = ({ f_champignon: 3, f_boum: 5, f_canard: 3 })[id] ?? 1; if (p.gesture !== id) p.startScene(id) }
        if (id === "drop") { p.forced = p.clock; p.part = "noir"; p.setPart("drop") }
        if (id === "recharge") pulse.drain = 0
        if (id === "pause") media.paused = true
        if (id === "mdp" || id === "motus") work.secret = true
        if (id === "cherche" || id === "trouve") seek.start()
        if (id === "repos") { seek.countdown = "04:59"; seek.lie() }
        if (id === "chute") p.startScene("ballon")
        if (id === "arrivee") p.arrive()
        if (id === "disco") { p.rave(); p.startScene("disco") }
        if (id === "ecrase") { p.doom = true; Jelly.impulse(b, 0, -500, 0) }
        if (id === "rends") { p.loose = { id: 1, k: 0, x: b.x + 30, y: b.y, tx: b.x + 45, ty: b.y + 30, vx: 0, vy: 0, rot: 0, spin: 0, held: true, age: 0, rest: 0, from: "", wait: 0 }; p.startScene("rends") }
        if (id === "secoue") { Jelly.grab(b, b.x, b.y + 10); b.grab.ty = b.y + 70; p.demoX = b.x; p.demo = p.clock + 2 }
        if (id === "fonte") p.meltUntil = p.clock + 3.5
        if (id === "dodo") idle.isIdle = true
        if (id === "flaque") { p.slide = b.x < b.w / 2 ? b.w - 40 : 40; p.slideV = 0 }
    }
    function direct() {
        const p = pet, u = p.clock - since, id = current
        if (!id || !p.body) return
        if (phase === "attend") {
            const set = Scenes.SETS[id] || id === "pause" || id === "compile", seated = id === "chut" || id === "frayeur" || id === "pause", shape = p.form && !id.startsWith("forme_")
            if (set ? p.setup >= 1 && (!seated || p.turned >= 1) : shape ? p.shown === p.form && host.view.morph > 0.93 : u > (id === "ecrase" ? 0 : 0.35)) begin()
        } else if (phase === "joue") {
            if (id === "panique") { p.cursorAge = 0; const far = Math.max(18, 150 - 45 * u); p.cursor = Qt.point((p.body.x + far) * p.px, host.height - (p.body.y + p.lift) * p.px) }
            if (seek.hides && !manual) p.clock += 0.03                                      // caché, son moteur dort : l'horloge avance quand même
            if (id === "trouve" && u > 3.6) seek.found()
            if (id === "cherche" && u > 9) seek.found()
            if (id === "repos" && u > 7) seek.rise()
            if (id === "chute" && p.gesture === "ballon" && u > 2.4 && p.holding) p.pokeProp()                // on le crève pour de vrai
            if (id === "flaque" && p.slide < 0 && p.body.grounded && u > 1.9 && u < 2) { p.slide = 40; p.slideV = 0 }
            if (id === "rends" && p.loose && p.loose.held) { p.loose.tx = p.body.w / 2 + 48 * Math.cos(u * 1.6); p.loose.ty = 62 + 14 * Math.sin(u * 3.2); if (u > 5) p.letGo() }
            const last = { rappel: 8, repos: 9, disco: 20, arrivee: 8.6, manette: 24, cherche: 11.6, trouve: 6.4, bureau: 32, compile: 17, mdp: 12, motus: 3, push: 4.8, dj: 24, canape: 26, rends: 7, secoue: 7, fonte: 5, dodo: 8, flaque: 4, pause: 8, panique: 6, ecrase: 2.6 }[id] ?? (id.startsWith("forme_") ? 6 : 0)
            if (last ? u > last : !p.gesture && u > 0.5) { phase = "pause"; since = p.clock }
        } else if (phase === "pause" && u > (id === "f_boum" || id === "chute" ? 2.5 : 0.7)) play(id)
    }
    Timer { interval: 30; repeat: true; running: show.visible && !show.manual && !!show.current; onTriggered: show.direct() }

    // Vignettes : chaque animation avancée jusqu'à son meilleur moment, puis photographiée (./slime.sh thumbs DOSSIER).
    readonly property var best: ({ courrier: 1.75, facteur: 3.9, ouvre: 0.95, rappel: 2.5, compris: 0.8, repos: 4, disco: 2.2, arrivee: 5.0, batterie: 3.6, recharge: 1.5, ventilo: 1.5, bouillir: 1.6, manette: 3, discret: 2, chuchote: 1.2, libre: 0.75, rebord: 3, suspendu: 3, vide: 0.5, loupe: 4, jumelles: 3, ballon: 3, carnet: 3, tasse: 1.7, donut: 1.2, toupie: 0.9, eternue: 1.7, idee: 0.8, hoquet: 1.15, saute: 0.42, sursaut: 0.25, brule: 0.3, vole_bouchee: 0.4, rate: 0.3, gobe: 0.2, degonfle: 0.6, dj: 2, lacher: 1.35, drop: 0.45, canape: 3,
        chut: 1.3, frayeur: 0.3, f_boule: 0.5, f_cylindre: 0.2, f_pyramide: 3, f_etoile: 0.12, f_donut: 0.3, f_boum: 0.3, f_champignon: 0.6, forme_fusee: 0.2, forme_fantome: 0.9, forme_boule: 0.4, f_fusee: 0.8, f_mange: 1, f_canard: 0.4, f_cactus: 1.6, repas: 0.32, ecrase: 0.42, flaque: 2.3, fonte: 2.5, dodo: 4, secoue: 0.82, hat: 0.9, panique: 2.2, malade: 2.6, rends: 1.2, chute: 2.55, cherche: 5, trouve: 4.3, bureau: 3, compile: 3, plantage: 2.05, mdp: 6.8, motus: 1.2, deverrouille: 1.5, push: 1, pause: 2.2, merci: 0.5, rafale: 0.6,
        eblouit: 0.5, cling: 0.4, raccroche: 0.7, larsen: 0.5, salut: 0.8, oui: 0.14, non: 0.13, shrug: 0.9, pollen: 1.2, panne: 2.6 })
    property var todo: []
    function shoot(dir, only) { manual = true; todo = only ? only.split(",") : Library.ITEMS.map(i => i.id); next(dir) }
    function next(dir) {
        if (!todo.length) { console.log("vignettes finies"); manual = false; return }
        const id = todo[0]; todo = todo.slice(1)
        play(id); const at = best[id] ?? Math.min(3, 0.45 * (Scenes.SCENES[id]?.T ?? 4))
        for (let i = 0; i < 900 && played < at; i++) { pet.tick(0.016); seek.advance(0.016); direct() }
        pause.dir = dir; pause.name = id; pause.restart()
    }
    Timer { id: pause; property string dir; property string name; interval: 45; onTriggered: show.grabToImage(r => { r.saveToFile(dir + "/" + name + ".png"); show.next(dir) }, Qt.size(host.width / 3, host.height / 3)) }
}
