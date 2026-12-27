import QtQuick
import Quickshell
import "../js/jelly.js" as Jelly
import "../js/faces.js" as Faces
import "../js/scenes.js" as Scenes
import "../js/when.js" as When
import "../js/gulp.js" as Gulp

// Lui, en entier : physique, animations, comportement, décors et effets. Remplit l'endroit où il vit :
// l'écran (shell.qml) ou l'aperçu de l'appli (Preview.qml, solo : il ne prend aucune initiative et ne touche pas au PC).
Item {
    id: win
    property bool solo: false
    property bool manual: false                  // avancé à la main (vignettes)
    property bool away: false                    // il est devenu la fenêtre de son appli
    property real cell: 1.875                    // taille d'un de ses pixels
    property int energy: 1                       // 0 calme, 1 normal, 2 agité
    property bool flames: true
    property bool quake: true
    property var saved
    property var file
    property var chat
    property var brain
    property var media
    property var meal
    property var idle
    property var wheel
    property var pulse                           // batterie, chaleur, micro, caméra, jeu (Pulse.qml)
    property var perch                           // bords où grimper (Perch.qml)
    property var bell                            // rappels, concentration et courrier (Bell.qml)
    property var work                            // boulot (Work.qml) : bureau, mot de passe, compilation, git push
    signal did(string name)                      // une animation vient d'être jouée (collection)
    readonly property alias pet: pet
    readonly property alias stage: stage
    readonly property alias view: view
    readonly property alias thing: thing
    visible: !away

    Item {
        id: pet

        readonly property var faces: Object.keys(Faces.FACES)
        property var visage: Faces.make()
        readonly property real px: win.cell
        readonly property bool asleep: idle.isIdle && !(win.bell && win.bell.notice) && !chat.open && !brain.busy && !(media.kind && !media.paused)
        property real drain: 0                         // 1 : batterie à plat, il est en flaque
        property real fever: 0                         // 1 : le processeur bout
        property bool tiny: false                      // micro ou caméra : tout petit
        property bool gaming: false
        property int plugged: 0
        property real nextVital: 0
        property int delivered: 0                      // courrier déjà apporté
        property real nextMail: 0
        property real base: 0                          // hauteur du sol sous lui : 0, ou le bord où il est perché
        property var ledge: null                       // ce bord : { id, x0, x1, base }
        property var climb: null                       // il va y monter : { spot, x, hang, until, up }
        property real nextClimb: 60
        property real leaveAt: 0
        property real voidAt: 0                        // le bord vient de disparaître : il reste en l'air un instant, puis comprend
        property string skip: ""                       // bord qu'il est en train de quitter : il passe à travers
        property real hangY: 60
        property var hold: null                        // bord où il est pendu
        property real footY: 0
        readonly property real lift: 5 + base          // marge sous le sol : la caméra est en légère plongée

        property var body: null
        property real clock: 0
        property point cursor: Qt.point(0, 0)
        property real cursorAge: 99

        property string mood: "neutral"
        property int clicks: 0
        property bool blinking: false
        property bool mouthOpen: false
        property real gazeX: 0
        property real nextLook: 2
        property real nextBlink: 2
        property real nextIdea: 10
        property real nextWalk: 40
        property real meltUntil: 0
        property real tallUntil: 0
        property real startled: 0
        property real sulk: 0
        property bool carried: false                   // attrapé, pas encore reposé
        property real shocked: 0

        property string gesture: ""                    // scène en cours (scenes.js)
        property real gestureEnd: 0
        property real gestureStart: 0
        property string nextScene: ""
        property var scene: ({})                       // pose rendue par la scène à cet instant
        property var recent: []
        property bool every: false
        property var loose: null                       // objet volé ou tombé : { id, k, x, y, vx, vy, rot, held, ... }
        property var holding: null                     // objet dans sa main, là où la souris peut l'attraper
        property real fear: 0                          // en champignon : la souris approche...
        property real fakeUntil: 0                     // souris simulée par commande, pour les essais
        property real dizzy: 0                         // tournis, de 0 à 1 : monte à chaque aller-retour quand on le secoue
        property var jolt: ({ x: 0, y: 0, sx: 0, sy: 0 })
        property bool spilled: false                   // un objet est déjà tombé de son trench
        property real demo: 0                          // secousse par commande : jusqu'à cet instant
        property real demoX: 0
        property int pokes: 0                          // clics depuis la métamorphose
        property bool doom: false                      // il va s'écraser à l'atterrissage
        property real landedAt: 0
        property int heading: 1
        property int wind: 1
        property real boomAt: -99                      // champignon atomique : instant et endroit
        property real boomX: 0
        property real sootUntil: 0
        property real diving: 0                        // chute depuis le ciel après l'explosion : instant du départ
        property real rays: 0
        // Musique et vidéos (Media.qml) : décor sorti, place, rythme mesuré sur le son du PC.
        property int decor: 0                          // 0 rien, 1 set de DJ, 2 canapé, 3 bureau
        property int flank: 1                          // côté libre au début de la scène : 1 à droite, -1 à gauche (figé, sinon il hésite)
        property int shipped: 0                        // git push déjà fêtés
        property real buildAt: 0
        property real setup: 0                         // 0 rangé, 1 en place
        property real decorX: 0
        property real seatX: -1                        // là où l'utilisateur l'a posé pendant la lecture
        property string watched: ""
        property string seatKind: ""
        property bool moved: false
        property bool ownSeat: false                     // place choisie par lui : oubliée dès qu'on change de musique ou qu'il s'envole
        property real turned: 0                        // sur le canapé : 0 face à nous, 1 dos à nous
        property real sinceSwitch: 0                   // instant du dernier passage lecture / pause
        property bool wasPaused: false
        property real beat: 0
        property real beatAt: 0
        property int beats: 0
        property real loud: 0
        property real average: 0
        property real loudest: 0.02
        property real lastPeak: 0
        property real bangAt: -99
        property real platter: 0
        property string part: "groove"                 // moment du morceau (beat.js)
        property real partAt: 0
        property int hats: 0
        property bool disco: false                     // plein disco : cinq clics sur le DJ, un clic n'importe où l'arrête
        property real glam: 0                          // 0 à 1 : la salle s'installe
        property real discoAt: 0
        property real homeX: -1                        // où il mixait avant
        property int combo: 0
        property real comboAt: -9
        property real wash: 0                          // couleur du filtre
        property var spots: [0, 0, 0, 0, 0, 0, 0, 0]   // projecteurs du plafond : angle, éclat
        property var shine: [0, 0, 0, 0, 0, 0, 0, 0]
        property var blasts: [-9, -9, -9, -9]          // grandes flammes
        // Il grossit autour de ses pieds, à l'affichage seulement : la physique ne change pas.
        readonly property real giant: { if (glam <= 0) return 1; const t = clamp((glam - 0.15) / 0.85, 0, 1) - 1, top = win.solo ? 1.25 : clamp(win.height * 0.46 / (100 * px), 1.2, 3); return 1 + (Math.round(top * px * 1.6) / (px * 1.6) - 1) * (1 + 2.7 * t * t * t + 1.7 * t * t) }
        property var jets: [-9, -9, -9, -9]            // flammes du set : instant du dernier allumage
        property real forced: -99                      // drop déclenché à la main
        property real white: 0
        // Couleurs : froides pendant le break, blanches au bout de la montée et à l'instant du drop, sinon une nouvelle tous les 4 temps.
        readonly property int tone: white > 0.35 || (part === "montee" && clock - partAt > 5) ? 100 : part === "break" ? 1 : Math.floor(beats / 4) % 5
        property bool fired: false
        property string form: ""                       // forme voulue, forme affichée
        property string shown: ""
        property real formUntil: 0
        property bool chosen: false                    // forme choisie dans la roue : il la garde même si on le déplace
        property real formSince: 0
        property bool perched: false                   // s'étire pour voir la souris au-dessus de lui
        property var fx: []                            // petits symboles : Z, notes, coeurs, miettes...
        readonly property var fxKinds: ["Z", "!", "?", "coeur", "note", "goutte", "vapeur", "eclat", "miette", "etoile", "pluie", "points", "deux", "zero", "un", "trois", "quatre", "DEUX", "ZERO", "vomi", "popcorn", "accolade", "fin", "chevron", "virgule"]
        property real slide: -1                        // destination quand il file en flaque
        property real slideV: 0
        property real goalX: -1                        // destination, en pixels du sprite
        property string hop: ""                        // crouch, air, rest
        property real hopT: 0
        property int facing: 1

        property var arms: ({ L: { out: 0, tx: -26, ty: -10, z: 6, lx: 0, ly: 0, vx: 0, vy: 0, x: 0, y: 0 }, R: { out: 0, tx: 26, ty: -10, z: 6, lx: 0, ly: 0, vx: 0, vy: 0, x: 0, y: 0 } })
        property real lastVx: 0
        property real airTime: 0
        property real lastVy: 0

        function clamp(v, lo, hi) { return Math.max(lo, Math.min(v, hi)) }
        function rand(lo, hi) { return lo + Math.random() * (hi - lo) }
        function pick(list) { return list[Math.floor(Math.random() * list.length)] }
        function show(m, ms) { mood = m; calm.interval = ms; calm.restart() }
        function startScene(name) {
            const k = Scenes.SCENES[name]
            if (!k || !body || body.grab) return
            win.did(name)
            flank = (Scenes.SETS[name] === 3 ? decorX : body.x) > body.w / 2 ? -1 : 1
            gesture = name; gestureStart = clock; gestureEnd = clock + k.T; nextScene = ""; fired = false; scene = {}
            if (form) formUntil = Math.max(formUntil, gestureEnd + 0.6)
        }
        function morphTo(name, seconds) { chosen = false; if (name in Scenes.FORMS) { win.did("forme_" + name); form = name; formSince = clock; formUntil = clock + seconds } else formUntil = 0 }
        function emit(kind, x, y, life, vx, vy, g) {
            if (fx.length >= 12) fx.shift()
            fx.push({ k: fxKinds.indexOf(kind) + 1, x: body.x + x, y: body.y + y, vx: vx ?? 0, vy: vy ?? 12, g: g ?? 0, life: life, age: 0 })
        }
        // --- interactions
        // Clic sur lui : easter egg de sa forme, ou réaction à ce qu'il est en train de faire. Faux : rien de spécial, on discute.
        function rave() {
            if (disco || !body) return
            disco = true; discoAt = clock; combo = 0; homeX = body.x; gesture = ""; nextScene = ""; chat.open = false; white = 1; win.did("disco")
        }
        function lightsOut() { if (!disco) return; disco = false; combo = 0; if (Scenes.SETS[gesture] === 1) { gesture = ""; startScene("dj") } }
        // La salle : montée, extinction, projecteurs du plafond et grands jets, calés sur les temps forts.
        function blaze(dt) {
            const on = disco && decor === 1 && setup >= 1 && Math.abs(body.x - body.w / 2) < 6, was = glam
            glam = clamp(glam + (on ? 0.95 : -2.6) * dt, 0, 1)
            if (was < 1 && glam >= 1) { white = 1; blasts = [clock, clock, clock, clock] }
            if (!disco && homeX >= 0 && glam <= 0) {                                       // fini : il remballe et retourne où il était
                const x = homeX; homeX = -1; seatX = x
                if (Math.abs(x - body.x) > 24 && !body.grab && !carried) { decor = 0; setup = 0; gesture = ""; goalX = -1; hop = ""; slide = x; slideV = 0 }
            }
            if (glam <= 0) return
            wash += (beats * 0.17 - wash) * (1 - Math.exp(-9 * dt)); if (Math.abs(beats * 0.17 - wash) > 3) wash = beats * 0.17
            const n = beats, odd = n % 2 ? 1 : -1, wild = part === "drop", fig = wild ? 4 + Math.floor(n / 4) % 2 : Math.floor(n / 8) % 4, soft = part === "break" || part === "noir"
            const aim = i => { const k = (i - 3.5) / 3.5, o = i % 2 ? 1 : -1
                return soft ? 0.7 * Math.sin(clock * 0.8 + i * 0.8) : fig === 0 ? -k * 0.75 + 0.35 * odd : fig === 1 ? 0.8 * odd * o : fig === 2 ? 0.75 * Math.sin(clock * 2.2 + i * 0.7) : fig === 3 ? (odd > 0 ? -k * 1.05 : k * 0.5) : fig === 4 ? 0.95 * Math.sin(n * 2.4 + i * 1.9) : (odd > 0 ? -k * 1.1 : 0.6 * o) }
            const lit = i => soft ? 0.45 + 0.25 * Math.sin(clock * 1.2 + i) : fig === 1 ? ((i + n) % 2 ? 1.1 : 0.25) : fig === 3 ? (Math.abs(i - 3.5) > 2 === odd > 0 ? 1.15 : 0.4) : 0.55 + 0.6 * beat
            spots = spots.map((v, i) => v + (aim(i) - v) * (1 - Math.exp(-(soft ? 3 : 17) * dt))); shine = shine.map((v, i) => { const g = media.paused ? 0 : lit(i); return v + (g - v) * (1 - Math.exp(-(g > v ? 40 : 14) * dt)) })
        }
        // Clics répétés pendant le set : la salle chauffe, au cinquième elle explose.
        function hype() {
            combo = clock - comboAt < 1.8 ? combo + 1 : 1; comboAt = clock
            if (combo >= 5) { rave(); return }
            if (combo === 1) { if (gesture === "dj") startScene("lacher"); return }
            white = 0.4 + 0.2 * combo; beat = 1; if (combo === 3) jets = [clock, jets[1], jets[2], clock]; if (combo === 4) { jets = [clock, clock, clock, clock]; emit("!", 24, 34, 0.7, 6, 10) }
            for (let i = 0; i < 2 * combo; i++) emit(i % 2 ? "etoile" : "eclat", rand(-40, 40), rand(10, 40), 0.9, rand(-110, 110), rand(60, 160), -200)
        }
        function poke() {
            if (disco) { if (clock - discoAt > 1.2) lightsOut(); return true }
            if (decor === 1 && !media.paused && !chat.open && ["dj", "lacher", "drop"].includes(gesture)) { hype(); return true }
            if (meal.busy || !body || (chat.open && Scenes.SETS[gesture])) return false
            if (gesture === "f_boum" || gesture === "f_mange") return true
            if (gesture === "rappel") { if (win.bell) win.bell.ack(); startScene("compris"); return true }
            if (gesture === "f_fantome") { startScene("f_mange"); return true }
            if (shown && shown === form && view.morph > 0.5) { pokes++; startScene(shown === "champignon" && pokes >= 5 ? "f_boum" : "f_" + shown); return true }
            if (gesture === "canape" && media.paused) return false                    // déjà tourné vers nous, et pas occupé : on peut discuter
            const next = Scenes.POKES[gesture]
            if (!next) return false
            startScene(next); return true
        }
        function pokeProp() {
            if (loose) { if (!loose.held && loose.id !== Scenes.CAISSE) { loose.vy = 190; loose.spin = rand(-7, 7) } return }
            if (!holding) return
            if (holding.id === Scenes.PANCARTE) { poke(); return }
            if (holding.id === Scenes.BALLON_ID) { burst(holding.x, holding.y); joints.idR = 0; joints.useR = null; fall(); return }
            const next = Scenes.PROP_POKES[holding.id]
            if (next) startScene(next); else { steal(); letGo(); if (loose) { loose.vx = rand(60, 130) * (Math.random() < 0.5 ? -1 : 1); loose.vy = 220 } }
        }
        function burst(x, y) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; emit("eclat", x - body.x + 7 * Math.cos(a), y - body.y + 7 * Math.sin(a), 0.4, 60 * Math.cos(a), 60 * Math.sin(a)) } }
        function fall() { doom = !body.grounded; startScene("chute") }                      // plus de ballon : il tombe et s'écrase
        // Son arrivée : il suinte du haut de l'écran, étalé au plafond, puis lâche prise.
        function arrive() {
            if (!body) tick(0.001); if (!body) return
            if (base > 0) drop()
            const w = body.w, h = body.h, b = Jelly.make(aside(body.x), 120); b.w = w; b.h = h; body = b                 // corps neuf : aucun élan d'avant
            gesture = ""; nextScene = ""; form = ""; formUntil = 0; meltUntil = 0; loose = null; climb = null; goalX = -1; hop = ""; slide = -1; Jelly.shift(b, 0, b.h - 12 - b.y)
            b.cling = true; b.grounded = false; airTime = 0; carried = false; doom = false; startled = 0; shocked = 0; b.flat = 1; b.fv = 0; startScene("entree"); scene = { fade: 0, big: 0.3, free: true, lid: -1 }; joints.big = { v: 0.3, s: 0 }; stage.opacity = 0
        }
        function steal() {
            if (!holding || loose || !body || holding.id === Scenes.PANCARTE) return
            const h = holding, balloon = h.id === Scenes.BALLON_ID && !body.grounded
            loose = { id: h.id, k: h.k, x: h.x, y: h.y, tx: h.x, ty: h.y, vx: 0, vy: 0, rot: h.rot, spin: 0, held: true, age: 0, rest: 0, from: gesture, wait: 0 }
            joints["id" + h.side] = 0; joints["use" + h.side] = null; holding = null
            if (balloon) fall(); else startScene("rends")
        }
        function letGo() {
            if (!loose || !loose.held) return
            loose.held = false; loose.vx = clamp(loose.vx, -700, 700); loose.vy = clamp(loose.vy, -700, 700); loose.spin = clamp(-loose.vx * 0.02, -9, 9)
            if (loose.id !== Scenes.PELOTE && Math.hypot(loose.x - body.x, loose.y - body.y) < 42 && Math.hypot(loose.vx, loose.vy) < 160) takeBack()      // on le lui rend
        }
        function takeBack() {
            const l = loose; loose = null
            startScene("merci"); if (l.from in Scenes.SCENES && !Scenes.SETS[l.from]) nextScene = l.from
        }
        function showLoose() {
            const l = loose; extra.visible = !!l
            if (!l) return
            const g = Scenes.GRIPS[l.id], c = Math.cos(l.rot), k = Math.sin(l.rot)
            extra.x = Math.round(l.x - extra.n / 2) * px; extra.y = win.height - Math.round(l.y + lift + extra.n / 2) * px
            extra.toolR = Qt.vector4d(-(c * g[0] - k * g[1]), -(k * g[0] + c * g[1]), 0, 1); extra.turnR = Qt.vector4d(0.25, 0, l.rot, l.k); extra.kinds = Qt.vector4d(l.id, 0, 0, 40)
        }
        function stepLoose(dt) {
            const l = loose, b = body, r = Scenes.GRIPS[l.id][2], egg = l.id === Scenes.OEUF, balloon = l.id === Scenes.BALLON_ID
            l.age += dt
            if (l.held) {
                const k = 1 - Math.exp(-22 * dt), x = l.x, y = l.y
                l.x += (l.tx - l.x) * k; l.y += (Math.max(r * 0.8, l.ty) - l.y) * k
                l.vx += ((l.x - x) / dt - l.vx) * 0.3; l.vy += ((l.y - y) / dt - l.vy) * 0.3
                l.rot += (clamp(-l.vx * 0.0016, -0.8, 0.8) - l.rot) * (1 - Math.exp(-10 * dt))
            } else if (l.id === Scenes.PELOTE) {                                          // poussée par le vent, elle rebondit et sort
                l.vx += (wind * (230 + 90 * Math.sin(clock * 2)) - l.vx) * (1 - Math.exp(-1.5 * dt)); l.vy -= 620 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.rot -= l.vx / 16 * dt
                if (l.y < 16) { l.y = 16; l.vy = rand(70, 250); emit("vapeur", l.x - b.x, 4 - b.y, 0.5, -l.vx * 0.2, 14) }
                if (l.x < -40 || l.x > b.w + 40) loose = null
            } else if (l.id === Scenes.CAISSE) {                                          // livrée : elle monte droit dans le cloud
                l.vy = Math.min(900, l.vy + 520 * dt); l.vx *= Math.exp(-0.6 * dt); l.x += l.vx * dt; l.y += l.vy * dt; l.rot = 0.05 * Math.sin(l.age * 14)
                if (Math.floor(l.age / 0.06) !== Math.floor((l.age - dt) / 0.06)) emit(Math.random() < 0.5 ? "vapeur" : "eclat", l.x - b.x + rand(-8, 8), l.y - b.y - 10, 0.6, rand(-25, 25), -60)
                if (l.y > b.h + 40) loose = null
            } else {
                const slow = l.id === 10 ? 5 : l.id === 8 ? 2.5 : 0.2                       // parapluie et journal planent
                l.vy += (balloon ? 260 : -900) * dt; l.vx *= Math.exp(-(balloon ? 1 : 0.4) * dt); l.vy *= Math.exp(-(balloon ? 2 : slow) * dt)
                l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.spin * dt
                if (l.x < r || l.x > b.w - r) { l.x = clamp(l.x, r, b.w - r); l.vx *= -0.5 }
                if (balloon && l.y > b.h - r * 1.6) { burst(l.x, l.y); loose = null; return }
                if (l.y < r * 0.72) {
                    l.y = r * 0.72; l.vy = l.vy < -90 ? -l.vy * 0.38 : 0; l.vx *= Math.exp(-7 * dt); l.spin *= Math.exp(-9 * dt)
                    const flat = egg || l.id === 8 || l.id === 5 ? Math.round(l.rot / 6.283) * 6.283 : Math.round((l.rot - 1.5) / 3.1416) * 3.1416 + 1.5
                    l.rot += (flat - l.rot) * (1 - Math.exp(-9 * dt)); if (!l.vy) l.rest += dt
                } else l.rest = 0
                if (egg && l.rest > 3) { l.rot = 0.25 * Math.sin(clock * 30); if (l.rest > 4) { burst(l.x, l.y); emit("coeur", l.x - b.x, l.y - b.y + 6, 1.4, 0, 22); loose = null; return } }
                // Il va le ramasser.
                if (!egg && !balloon && l.rest > 0.7 && b.grounded && !b.grab && !asleep && !meal.busy) {
                    if (Math.abs(l.x - b.x) < 40) { goalX = -1; hop = ""; takeBack(); return }
                    if (goalX < 0 && !gesture && fear < 0.1) { goalX = clamp(l.x, 30, b.w - 30); hop = "rest"; hopT = 0.1 }
                }
                if (l.age > 40) { emit("vapeur", l.x - b.x, l.y - b.y, 0.8, 0, 14); loose = null }
            }
        }
        function listen(dt) {
            const p = media.peak, on = !!media.kind && !media.paused, ears = decor === 1 && Date.now() - media.heardAt < 400 && media.ear.warm > 1
            loudest = Math.max(loudest * Math.exp(-dt / 9), p, 0.004); average += (p - average) * (1 - Math.exp(-1.6 * dt))
            loud += ((!on ? 0 : average < 0.0005 ? 0.55 + 0.3 * Math.sin(clock * 5) : clamp(p / loudest, 0, 1)) - loud) * (1 - Math.exp(-14 * dt)); beat *= Math.exp(-7 * dt)
            const hit = p > average * 1.15 && p - lastPeak > 0.05 * loudest && clock - beatAt > 0.27
            if (ears) { if (clock - beatAt > 1.6 && media.ear.mood === "groove") pulse() }                       // les kicks arrivent par onHeard
            else if (on && (hit || (average < 0.0005 && clock - beatAt > 0.52) || clock - beatAt > 1.6)) pulse()      // muet : 115 à la minute
            // Film calme, puis gros bruit d'un coup : il sursaute (une fois par minute au plus).
            if (on && gesture === "canape" && clock - gestureStart > 8 && clock - bangAt > 60 && p > 0.004 && p > 0.6 * loudest && p > 5 * average && average > 0.0001) { bangAt = clock; startScene("frayeur") }
            lastPeak = p; platter = (platter + (on ? 3.4 * dt : 0)) % 6.28318
        }
        function pulse() { beat = 1; beats++; beatAt = clock; if (disco && glam >= 1) { const n = beats % 8, all = n === 0 || (part === "drop" && n === 4); if (all) blasts = [clock, clock, clock, clock]; else if (n === 3 || n === 6) blasts = n === 3 ? [clock, blasts[1], blasts[2], clock] : [blasts[0], clock, clock, blasts[3]] } if (part === "drop" && decor === 1) spit(Math.floor(clock - partAt < 0.1 ? 0 : beats) % 4) }
        // Une salve toutes les quatre pulsations : d'abord les quatre jets, puis dehors et dedans tour à tour.
        function spit(n) { if (n === 0) jets = clock - partAt < 0.3 ? [clock, clock, clock, clock] : [clock, jets[1], jets[2], clock]; else if (n === 2) jets = [jets[0], clock, clock, jets[3]] }
        function setPart(name) {
            if (part === name) return
            part = name; partAt = clock
            if (name === "drop") { white = 1; beats = beats - beats % 4; pulse(); if (Scenes.SETS[gesture] === 1) startScene("drop") }
        }
        Connections {
            target: media
            function onHeard() { if (pet.decor !== 1) return; const e = media.ear; if (pet.clock - pet.forced > 8) pet.setPart(e.mood); if (e.kick) pet.pulse(); if (e.hat) pet.hats++ }
        }
        // Jeu de lumières : à chaque temps fort les lampes claquent vers une nouvelle position ; la figure change tous les 8 temps.
        property var lamps: [0, 0, 0, 0]
        property var glow: [0, 0, 0, 0]
        // Grave : coup d'intensité et faisceaux vers le bas ; aigu : ils montent et scintillent. Aucune lampe ne dépasse 3 éclairs par seconde.
        function rig(dt) {
            const e = media.ear, live = Date.now() - media.heardAt < 400, u = clock - partAt, n = beats, odd = n % 2 ? 1 : -1, up = Math.PI, to = [], on = []
            if (forced > 0 && clock - forced < 8) { if (clock - beatAt > 0.47) pulse() } else if (!live && part !== "groove") setPart("groove")
            const figure = scene.party && part !== "drop" ? 8 : [0, 5, 1, 6, 9, 2, 7, 3, 4, 9][Math.floor(n / 8) % 10], dice = i => { const v = Math.sin(n * 12.99 + i * 78.23) * 43758.5; return v - Math.floor(v) }
            let quick = 22
            white *= Math.exp(-5 * dt)
            for (let i = 0; i < 4; i++) {
                const k = i - 1.5, o = Math.sign(k)
                if (part === "break") { quick = 4; to.push(o * (up - 0.75) + 0.55 * Math.sin(clock * 0.9 + i * 0.9)); on.push(0.42 + 0.3 * Math.sin(clock * 1.3 + i * 1.6)); continue }   // vague lente vers le ciel
                if (part === "montee") {                                             // elles grimpent, et le chenillard accélère : 1, 2 puis 4 lampes par temps
                    const p = clamp(u / 7, 0, 1), rate = Math.min(11, (p < 0.45 ? 1 : p < 0.75 ? 2 : 4) / (live ? e.beat : 0.5)), step = Math.floor(clock * rate) % 4
                    to.push(o * (0.25 + (up - 0.45) * p)); on.push(0.2 + 0.25 * p + (step === i ? 0.75 : 0)); continue
                }
                if (part === "noir") { to.push(o * 0.1); on.push(0); quick = 9; continue }
                if (part === "drop") {                                               // tout à fond, dans tous les sens
                    const wild = Math.floor(n / 4) % 3; quick = 26
                    to.push(wild === 0 ? o * (up - 0.35 - 0.5 * (n % 2)) : wild === 1 ? (dice(i) - 0.5) * 5.4 : 0.5 * odd * (i % 2 ? 1 : -1) + (n % 2 ? up * o : 0)); on.push(0.55 + 0.8 * beat); continue
                }
                if (figure === 0) { to.push(k * (odd > 0 ? 0.5 : -0.3)); on.push(1) }                                    // éventail qui s'ouvre et se croise
                else if (figure === 1) { to.push(0.45 * odd); on.push(i === (n % 8 < 4 ? n % 4 : 3 - n % 4) ? 1.25 : 0) }        // une seule à la fois, qui court
                else if (figure === 2) { const pair = Math.abs(k) > 1; to.push(pair ? -o * 0.55 : o * 0.75); on.push(pair === odd > 0 ? 1.2 : 0.1) }   // dedans, dehors
                else if (figure === 3) { to.push(0.7 * odd); on.push(1) }                                             // toutes ensemble, d'un bord à l'autre
                else if (figure === 4) { to.push(dice(i) < 0.5 ? (dice(i) - 0.25) * 3 : o * (up - 1.2 * (dice(i) - 0.5))); on.push(dice(i + 9) > 0.4 ? 1.1 : 0) }                  // au hasard
                else if (figure === 5) { to.push(o * (up - Math.abs(k) * (odd > 0 ? 0.45 : 0.12))); on.push(1.1) }                  // vers le ciel, en éventail
                else if (figure === 6) { const high = i % 2 === n % 2; to.push(high ? o * (up - 0.3) : o * 0.35); on.push(1.1) }         // une en haut, une en bas
                else if (figure === 7) { to.push(o * (0.3 + (n % 4) * 0.8)); on.push(1.1) }                            // elles montent d'un cran à chaque temps
                else if (figure === 9) { quick = 10; to.push(o * 1.2 + 0.7 * Math.sin(clock * up / (live ? e.beat : 0.5) / 2 + i * 1.57)); on.push(1) }     // slalom, l'une après l'autre
                else { to.push(o * (up - 0.45 - 0.4 * Math.sin(clock * 9 + i))); on.push(1.5) }
            }
            const calm = part === "break" || part === "montee" || part === "noir" || part === "drop", tilt = live && !calm ? clamp(e.high - e.bass, 0, 1) * 0.35 : 0, spark = live && !calm ? hats % 4 : -1
            lamps = lamps.map((v, i) => v + (to[i] + Math.sign(to[i]) * tilt - v) * (1 - Math.exp(-quick * dt)))
            glow = glow.map((v, i) => { const g = media.paused ? 0 : calm ? on[i] : on[i] * (scene.party ? 0.9 : 0.16 + 0.95 * beat) + (spark === i ? 0.3 * e.high : 0); return v + (g - v) * (1 - Math.exp(-(g > v ? 60 : part === "noir" ? 40 : 16) * dt)) })
        }
        // Jamais au milieu de l'écran : il vit dans les bandes de gauche et de droite. Rend la place permise la plus proche.
        function central(x) { if (win.solo) return false; const w = win.width / px; return x > w * 0.28 && x < w * 0.72 }
        function aside(x) { const w = win.width / px; return !central(x) ? x : x < w / 2 ? w * 0.28 - 18 : w * 0.72 + 18 }
        // Pressé : il fond en flaque, file au ras du sol, le chapeau posé dessus, et se reforme à l'arrivée.
        function flow(b, held, dt) {
            if (slide < 0) return
            if (held || carried || meal.busy || doom || !b.grounded && airTime > 0.2) { slide = -1; return }
            const d = slide - b.x, far = Math.abs(d); b.press = "sol"; b.splat = Math.max(b.splat, 1)
            if (b.flat < 0.75) return
            slideV += (Math.min(win.solo ? 130 : 1500, 60 + 9 * far) - slideV) * (1 - Math.exp(-12 * dt))
            const step = Math.min(far, slideV * dt); steer(b, Math.sign(d) * step)
            if (far > 40 && Math.floor(clock / 0.05) !== Math.floor((clock - dt) / 0.05)) emit("goutte", -Math.sign(d) * rand(26, 40), rand(0, 5) - b.y + 6, 0.45, -Math.sign(d) * rand(10, 60), rand(20, 70), -300)
            if (far < 2) { slide = -1; b.splat = 0.2 }
        }
        // Avance d'autant et de rien d'autre : sans ça, l'élan du corps et le mur qui repousse la flaque l'emportent bien plus loin.
        function steer(b, dx) { const v = b.vx; for (const q of b.p) q.vx -= v; Jelly.shift(b, dx, 0) }
        // Rejoint x avant de s'installer : en flaque si c'est loin, sinon il glisse en douceur, sans sauter. Vrai une fois arrivé.
        property real glide: 0
        function join(b, x, dt) {
            if (slide >= 0) { slide = x; return false }
            const d = x - b.x
            if (Math.abs(d) < 3 && Math.abs(glide) < 30) { glide = 0; return true }
            goalX = -1; hop = ""; gesture = ""; nextIdea = Math.max(nextIdea, clock + 1); nextWalk = Math.max(nextWalk, clock + 1)
            if (Math.abs(d) > 70) { glide = 0; slide = x; slideV = 0; return false }
            glide += (clamp(6 * d, -190, 190) - glide) * (1 - Math.exp(-10 * dt)); steer(b, glide * dt); return false
        }
        // Installe et range le décor. Il pousse du sol quand il est en place, et reste tant qu'il est à côté.
        function perform(b, held, melting, dt) {
            listen(dt); if (decor === 1) rig(dt); if (disco || homeX >= 0 || glam > 0) blaze(dt)
            const job = win.work, film = media.kind === "video" && !media.paused, locked = ["mdp", "motus", "deverrouille", "push"].includes(gesture) || (job && job.secret)
            const kind = (win.bell && win.bell.notice) || meal.busy || chosen || tiny || gaming || diving || doom || locked ? "" : job && job.desk && !film ? "code" : media.kind, name = kind === "musique" ? "dj" : kind === "video" ? "canape" : kind === "code" ? "bureau" : ""
            if (disco && (name !== "dj" || media.paused || held || carried) && clock - discoAt > 0.1) lightsOut()
            const show_ = name === "dj" && (disco || glam > 0), still = media.paused && kind !== "code"; if (!(job && job.building)) buildAt = clock
            if (ownSeat && (kind !== watched || flying_())) { ownSeat = false; seatX = -1 }
            if (kind !== watched) { if (kind && kind !== seatKind) seatX = -1; if (kind) seatKind = kind; watched = kind; sinceSwitch = clock }
            if (media.paused !== wasPaused) { wasPaused = media.paused; sinceSwitch = clock }
            if ((held || carried) && kind) { seatX = b.x; ownSeat = false }                                                     // posé ou lancé : c'est là qu'il s'installe
            if (held || carried) { moved = true; glide = 0 }
            else if (moved) { moved = false; if (Math.abs(b.x - decorX) > 4) { decor = 0; setup = 0; if (Scenes.SETS[gesture]) gesture = "" } }          // déplacé, même un peu : il réinstalle tout ici
            const set = Scenes.SETS[gesture] ?? 0, over = still && clock - sinceSwitch > 45          // pause qui s'éternise : il range
            if (set && (!name || over || set !== Scenes.SETS[name])) { gesture = ""; nextIdea = Math.max(nextIdea, clock + 6) }
            if (Scenes.SETS[gesture] && Math.abs(b.x - decorX) > 45) gesture = ""                          // emporté loin de son décor : il le réinstalle
            if (base > 0 && name && !over && !still && !held && !carried) { leave(); return }                          // le décor se pose par terre
            const aim = show_ ? b.w / 2 : kind === "video" ? (win.solo ? b.w / 2 : b.w - 58) : -1                                      // vidéo : toujours dans le coin en bas à droite
            const near = Math.abs(b.x - decorX) < 45, stay = name && !over && decor === Scenes.SETS[name] && near && !held && !carried && !melting && !form && !(aim > 0 && Math.abs(aim - b.x) > 45)
            setup = clamp(setup + (stay ? 2.6 : -4) * dt, 0, 1); if (!setup && !stay) decor = 0
            if (stay && aim <= 0 && setup >= 1 && b.grounded && Math.abs(b.x - decorX) > 2) steer(b, (decorX - b.x) * (1 - Math.exp(-6 * dt)))      // bousculé par ses propres gestes : il se recale
            if (stay && aim > 0) { const k = 1 - Math.exp(-8 * dt); Jelly.shift(b, (aim - b.x) * k, 0); decorX += (aim - decorX) * k }      // calé pile dans le coin
            if (!name || over || held || carried || melting || flying_() || loose || !b.grounded || clock < sulk || Scenes.SETS[gesture]) return
            if (still && !decor) return
            if (gesture && !Scenes.IDEAS.includes(gesture)) return
            if (form) { formUntil = 0; form = ""; return }
            if (shown && view.morph > 0.1) return
            gesture = ""
            if (aim <= 0 && seatX < 0) { if (Math.abs(b.vx) > 40) return; seatX = aside(b.x); ownSeat = true }                                            // choisi une fois : recalculée en route, la place fuyait devant lui
            let x = aim > 0 ? aim : seatX
            const edge = kind === "video" ? 58 : kind === "code" ? 64 : 98
            x = clamp(x, edge, b.w - edge)
            if (!join(b, x, dt)) return
            goalX = -1; hop = ""; decorX = b.x; if (!decor) turned = 0; decor = Scenes.SETS[name]; startScene(disco ? "disco" : name)
        }
        function flying_() { return airTime > 0.25 }
        // Mot de passe attendu, ou git push fini : ça passe avant ses petites occupations.
        function duty(b, held, melting) {
            const job = win.work; if (!job) return
            const shy = gesture === "mdp" || gesture === "motus"
            if (!job.secret && shy) { startScene("deverrouille"); return }
            const news = job.secret ? !shy : job.pushes !== shipped
            if (!news || held || carried || melting || flying_() || !b.grounded || loose || meal.busy || diving || doom || clock < sulk || chat.open || gesture === "f_boum" || gesture === "f_mange" || gesture === "deverrouille") return
            if (form) { formUntil = 0; form = ""; return }
            if (Scenes.SETS[gesture]) gesture = ""
            if (setup > 0) { setup = Math.max(0, setup - 0.06); return }
            if (shown && view.morph > 0.1) return
            goalX = -1; hop = ""; slide = -1; shipped = job.pushes; startScene(job.secret ? "mdp" : "push")
        }
        // État du PC. Le mot de passe et le push passent avant ; la chaleur et la pile ne dérangent pas un décor installé.
        function vitals(b, held, melting, dt) {
            const v = win.pulse; if (!v) return
            const near = (a, to, rate) => a + clamp(to - a, -rate * dt, rate * dt)
            drain = near(drain, v.drain, v.drain > drain ? 0.25 : gesture === "recharge" && clock - gestureStart < 0.8 ? 0 : 0.6); fever = near(fever, v.fever, 0.25); gaming = v.game && !v.shy
            if (fever > 0.12 && !asleep && Math.floor(clock / (1.9 - 1.3 * fever)) !== Math.floor((clock - dt) / (1.9 - 1.3 * fever))) emit("goutte", rand(-20, 20), 24, 0.7, rand(-30, 30), 40, -220)
            if (gesture === "manette" && !gaming) gesture = ""
            const plug = v.plugs !== plugged, first = ["mdp", "motus", "deverrouille", "push", "f_boum", "f_mange", "recharge", "discret", "libre", "suspendu", "vide", "rappel", "compris"].includes(gesture)
            let want = plug ? (v.charge < 0.95 ? "recharge" : "") : v.shy !== tiny ? (v.shy ? "discret" : "libre") : ""
            if (plug && !want) plugged = v.plugs
            const idle_ = !gesture || Scenes.IDEAS.includes(gesture), quiet_ = idle_ && !decor && !(media.kind && !media.paused)
            if (!want && gaming && idle_) want = "manette"
            if (!want && quiet_ && clock > nextVital && !tiny) want = v.heat === 3 ? "bouillir" : v.heat === 2 ? "ventilo" : drain > 0 ? "batterie" : ""
            if (!want || first || held || carried || melting || flying_() || !b.grounded || loose || meal.busy || diving || doom || clock < sulk || chat.open || climb || asleep && want !== "recharge") return
            if (form) { formUntil = 0; form = ""; return }
            if (Scenes.SETS[gesture]) gesture = ""
            if (setup > 0) { setup = Math.max(0, setup - 0.06); return }
            if (shown && view.morph > 0.1) return
            if (want === "manette") {                                                 // dans le coin le plus proche
                if (base > 0) { leave(); return }
                const x = win.solo ? b.x : b.x < b.w / 2 ? 48 : b.w - 48
                if (!join(b, x, dt)) return
            }
            goalX = -1; hop = ""; slide = -1; plugged = v.plugs; tiny = v.shy
            nextVital = clock + (want === "bouillir" ? 9 : want === "ventilo" ? 15 : rand(35, 80)); startScene(want)
        }
        // Rappel : il vient avec sa pancarte et la garde jusqu'au clic. Courrier : il l'apporte s'il n'a rien de mieux à faire.
        function bells(b, held, melting, dt) {
            const n = win.bell; if (!n) return
            if (gesture === "rappel") { if (!n.notice) startScene("compris"); return }
            const mail = !n.notice && n.mails !== delivered
            if (!n.notice && !mail) return
            if (mail) {
                if (n.focusing || n.resting || asleep || clock < nextMail) return                          // gardé pour plus tard
                if (decor || tiny || gaming || chosen || (media.kind && !media.paused)) { delivered = n.mails; return }
                if (gesture && !Scenes.IDEAS.includes(gesture)) return
            }
            if (held || carried || melting || flying_() || !b.grounded || loose || meal.busy || diving || doom || climb || slide >= 0 || (chat.open && (mail || brain.busy)) || ["mdp", "motus", "deverrouille", "f_boum", "f_mange", "suspendu", "vide", "entree", "arrivee", "compris"].includes(gesture)) return
            if (disco) { lightsOut(); return }
            if (form) { formUntil = 0; form = ""; return }
            if (Scenes.SETS[gesture]) gesture = ""
            if (setup > 0) { setup = Math.max(0, setup - 0.06); return }
            if (shown && view.morph > 0.1) return
            if (mail) { goalX = -1; hop = ""; delivered = n.mails; nextMail = clock + 25; startScene(Math.random() < 0.5 ? "courrier" : "facteur"); return }
            if (base > 0) { leave(); return }
            const x = clamp(b.x, 60, b.w - 60)                                                          // la pancarte tient dans l'écran
            if (!join(b, x, dt)) return
            chat.open = false; goalX = -1; hop = ""; startScene("rappel")
        }
        // --- bords des fenêtres. Perché, le « sol » de tout le moteur est ce bord : ses animations y marchent sans rien changer.
        function rebase(d) {
            if (!d) return
            base += d; Jelly.raise(body, d)
            if (loose) { loose.y -= d; loose.ty -= d }
            for (const e of fx) e.y -= d
            jolt.y -= d; footY -= d; for (const k of ["L", "R"]) { arms[k].y -= d; arms[k].my -= d; arms[k].ry -= d }
        }
        function ledges(b, held) {
            const p = win.perch, foot = Math.min(...b.p.map(q => q.y)), before = footY; footY = foot
            if (!p) return
            p.watching = base > 0 || held || carried || !!climb || gesture === "suspendu"
            if (held) { if (base > 0) { rebase(-base); ledge = null } climb = null; voidAt = 0; skip = ""; return }
            if (b.grounded && !base) skip = ""
            if (gesture !== "suspendu") hold = null
            else if (hold && !p.bars.some(s => s.id === hold.id && Math.abs(s.base - hold.base) <= 3 && b.x > s.x0 && b.x < s.x1)) { hold = null; gesture = ""; airTime = 0; startled = clock + 1; emit("!", 24, 34, 0.7, 6, 10); win.did("vide") }      // plus rien à tenir
            if (ledge) {
                const same = p.spots.filter(s => s.id === ledge.id && Math.abs(s.base - base) <= 3), on = same.find(s => b.x > s.x0 - 10 && b.x < s.x1 + 10)
                if (on) { ledge = on; voidAt = 0 }
                else if (meal.busy) return
                else if (same.length || !p.active) drop()
                else if (!voidAt) { voidAt = clock + 0.55; goalX = -1; hop = ""; slide = -1; startScene("vide") }        // on lui a retiré sa fenêtre
                else if (clock > voidAt) { win.did("vide"); drop() }
                return
            }
            // En l'air, il descend sur un bord : il s'y pose.
            if (b.grounded || b.vy > -5 || b.lift > 0 || diving || meal.busy || !p.active) return
            for (const s of p.spots) {
                const t = s.base - base
                if (t < 20 || s.id === skip || b.x < s.x0 + 4 || b.x > s.x1 - 4 || foot > t || before < t - 1) continue
                rebase(t); ledge = s; if (hop === "air" && goalX < 0) hop = ""; climb = null; leaveAt = clock + rand(45, 110) * [1.6, 1, 0.7][win.energy]; nextIdea = Math.max(nextIdea, clock + 3); return
            }
        }
        function drop() { const id = ledge ? ledge.id : ""; voidAt = 0; ledge = null; goalX = -1; hop = ""; slide = -1; gesture = ""; rebase(-base); skip = id; airTime = 0.3 }
        // Il redescend de lui-même : un petit bond, et il passe devant le bord.
        function leave() {
            if (!base || !ledge || voidAt || !body.grounded || (climb && climb.down)) return
            goalX = -1; hop = "air"; slide = -1; if (gesture !== "mdp") gesture = ""
            climb = { down: true, until: clock + 0.22 }; Jelly.impulse(body, 0, 230, 0)
        }
        function plan() {                              // choisit un bord de son côté de l'écran, jamais au milieu
            const b = body, side = x => (x < b.w / 2) === (b.x < b.w / 2), out = []
            for (const [list, hang] of [[win.perch.spots, false], [win.perch.bars, true]]) for (const s of list) {
                const free = []; for (let x = Math.max(40, s.x0 + 26); x <= Math.min(b.w - 40, s.x1 - 26); x += 12) if (!central(x) && side(x)) free.push(x)
                if (free.length) out.push({ spot: s, x: pick(free), hang: hang, until: clock + 25, up: 0 })
            }
            const seats = out.filter(o => !o.hang)
            return seats.length && Math.random() < 0.8 ? pick(seats) : out.length ? pick(out) : null
        }
        function climbing(b, held, melting) {
            const p = win.perch; if (!p || win.solo) return
            if (hop === "air" && goalX < 0 && !climb && b.grounded) hop = ""                                  // retombé
            if (climb && climb.down) { if (clock > climb.until) { climb = null; drop(); hop = "air" } return }
            const calm_ = !tiny && !gaming && drain < 0.3 && !held && !carried && !melting && !asleep && !chat.open && !gesture && !form && !loose && !meal.busy && !decor && !watchedNow() && slide < 0 && clock > shocked && clock > sulk
            if (climb && climb.up && !climb.gone && clock > climb.up) spring_()
            if (climb && climb.gone) {                                                     // parti
                if (climb.hang && !gesture && b.y > hangY - 8) { hold = climb.spot; climb = null; hop = ""; startScene("suspendu"); return }
                if ((b.grounded && clock > climb.up + 0.3) || clock > climb.up + 2.5) { climb = null; hop = "" }
                return
            }
            if (climb) {
                if (climb.up) return
                if (!calm_ || clock > climb.until) { climb = null; return }
                if (goalX >= 0 || !b.grounded) return
                if (Math.abs(climb.x - b.x) > 34) { goalX = climb.x; hop = "rest"; hopT = 0.1; return }
                climb.up = clock + 0.4; hop = ""; return
            }
            if (!calm_ || goalX >= 0 || !b.grounded) return
            if (base > 0) { if (clock > leaveAt) leave(); return }
            if (p.active && clock > nextClimb) { nextClimb = clock + rand(50, 130) * [2.5, 1, 0.45][win.energy]; p.survey(); choose.restart() }
        }
        function watchedNow() { const k = media.kind; return !!k && !media.paused || !!(win.work && (win.work.desk || win.work.secret)) }
        Timer { id: choose; interval: 350; onTriggered: if (!pet.climb && !pet.base && pet.body.grounded) { pet.climb = pet.plan(); if (pet.climb) pet.nextIdea = Math.max(pet.nextIdea, pet.clock + 14) } }
        function spring_() {
            const c = climb, b = body
            const top = c.spot.base - base; hangY = top - 5 - 32
            const rise = c.hang ? hangY - b.y + 6 : top + 22, v = Math.sqrt(2 * 900 * Math.max(20, rise)) * 1.07
            c.gone = true; hop = "air"; airTime = 0; Jelly.impulse(b, (c.x - b.x) / (v / 900), v, 0)
        }
        // Champignon : il sait ce qui arrive si on lui clique dessus. Il sue, recule, puis se fige quand la souris est sur lui.
        function dread(cx, cy, held, dt) {
            const on = shown === "champignon" && form === shown && view.morph > 0.8 && !held && !gesture && !chat.open && !asleep && cursorAge < 10
            const want = on ? clamp((250 - Math.hypot(cx, cy)) / 210, 0, 1) : 0
            fear += clamp(want - fear, -0.5 * dt, 1.1 * dt)
            if (!on || fear < 0.06) return null
            if (fear > 0.2 && goalX >= 0) { goalX = -1; hop = "" }      // plus question d'aller se promener
            const f = fear, side = cx < 0 ? 1 : -1, tick_ = p => Math.floor(clock / p) !== Math.floor((clock - dt) / p)
            if (f > 0.25 && tick_(1.1 - 0.8 * f)) emit("goutte", rand(-20, 20), 26, 0.7, rand(-50, 50), 50, -220)
            if (f > 0.45 && f < 0.85 && body.grounded && tick_(0.7) && (side > 0 ? body.x < body.w - 60 : body.x > 60)) Jelly.impulse(body, side * 95, 110, 0)
            return { mode: 5, open: 0.34 * Math.max(0, f - 0.3), shake: f > 0.3 ? 2.2 * f : 0, face: f < 0.15 ? "bored" : f < 0.75 ? "scared" : "terror", stare: 1.6, tall: 0, free: true,
                gaze: [clamp(cx / 70, -1, 1), clamp(-cy / 45, -2.4, 2.4)], lean: side * 9 * f, sy: 1 - 0.1 * f + 0.02 * f * Math.sin(clock * 16), big: 1 + 0.05 * f }
        }
        // Secoué : on compte les demi-tours francs de la main qui le tient.
        function shaken(held, dt) {
            const g = body.grab, j = jolt
            if (!g) { if (!carried) { dizzy = Math.max(0, dizzy - 0.4 * dt); spilled = false } jolt = { x: 0, y: 0, sx: 0, sy: 0, new: true }; return }
            if (j.new) { jolt = { x: g.tx, y: g.ty, sx: 0, sy: 0 }; return }
            let hit = 0                                  // j.x, j.y : point extrême ; un retour de plus de 22 pixels compte
            for (const [k, s, v] of [["x", "sx", g.tx], ["y", "sy", g.ty]]) {
                const d = v - j[k]
                if (j[s] === 0) { if (Math.abs(d) > 22) { j[s] = Math.sign(d); j[k] = v } }
                else if (d * j[s] > 0) j[k] = v
                else if (Math.abs(d) > 22) { j[s] = -j[s]; j[k] = v; hit++ }
            }
            dizzy = clamp(dizzy + 0.085 * hit - 0.16 * dt, 0, 1)
            if (!hit || dizzy < 0.25) return
            emit("goutte", rand(-20, 20), rand(-10, 24), 0.7, rand(-140, 140), rand(20, 120), -420)
            if (dizzy > 0.6 && !spilled && !loose) {
                const id = pick(Scenes.POCKET); spilled = true
                loose = { id: id, k: 0, x: body.x, y: body.y - 8, tx: 0, ty: 0, vx: rand(80, 220) * (Math.random() < 0.5 ? -1 : 1), vy: 160, rot: 0, spin: rand(-8, 8), held: false, age: 0, rest: 0, from: "" }
            }
        }
        // Joue la scène en cours : renvoie sa pose et déclenche ses petits effets.
        function play(dt) {
            const k = Scenes.SCENES[gesture]
            if (!k) return {}
            const u = clock - gestureStart, b = body
            every = false
            const o = k.f(u, k.T, {
                rand: rand, every: p => { const hit = Math.floor(u / p) !== Math.floor((u - dt) / p); every = every || hit; return hit },
                at: t => u >= t && u - dt < t, pokes: pokes, side: flank, loose: loose ? [loose.x - b.x, loose.y - b.y] : null, emit: emit,
                push: (vx, vy, spin) => Jelly.impulse(b, vx, vy, spin ?? 0), split: (n, v) => { b.side = "sol"; Jelly.split(b, n, v) },
                landed: gap => { if (!b.grounded || clock - landedAt < gap) return false; landedAt = clock; return true },
                heading: () => { if (b.x < 70) heading = 1; else if (b.x > b.w - 70) heading = -1; return heading },
                warp: () => Jelly.shift(b, clamp(b.x < b.w / 2 ? b.x + rand(180, 420) : b.x - rand(180, 420), 60, b.w - 60) - b.x, 0),
                cursor: [clamp((cursor.x / px - b.x) / 130, -1, 1), clamp(-((win.height - cursor.y) / px - lift - b.y) / 130, -1, 1)], wind: wind,
                flee: () => { const d = b.x - cursor.x / px; if (cursorAge < 2 && Math.abs(d) < 220 && b.x > 90 && b.x < b.w - 90) heading = d < 0 ? -1 : 1; if (b.x < 60) heading = 1; else if (b.x > b.w - 60) heading = -1; return heading },
                hang: win.solo ? 74 : hangY, pc: { charge: win.pulse ? win.pulse.charge : 0.1, heat: win.pulse ? win.pulse.heat : 0 }, calm: () => { pokes = 0 }, seen: name => win.did(name),
                desk: (x, y, z) => { const a = 0.5 * flank, C = Math.cos(a), S = Math.sin(a); return [x * C + z * S + decorX - b.x, y - b.y, z * C - x * S] },
                ship: s => { const h = arms[s > 0 ? "R" : "L"]; loose = { id: Scenes.CAISSE, k: 0, x: h.x, y: h.y, tx: 0, ty: 0, vx: 0, vy: 300, rot: 0, spin: 0, held: false, age: 0, rest: 0, from: "" }; joints.idR = 0; joints.idL = 0; joints.useR = null; joints.useL = null },
                show: { beat: beat, loud: loud, beats: beats, build: !!(win.work && win.work.building), paused: media.paused, since: win.work && win.work.building ? clock - buildAt : clock - sinceSwitch, side: b.x > b.w / 2 ? -1 : 1 },
                boom: () => { if (win.quake && !win.solo) Quickshell.execDetached([Quickshell.shellPath("scripts/hypr.sh"), "quake"]); boomAt = clock; boomX = b.x; formUntil = 0; form = "" }, crash: () => { heading = boomX < b.w / 2 ? 1 : -1; b.tumble = true; b.grounded = false; Jelly.shift(b, boomX + heading * 60 - b.x, b.h + 40 - b.y); doom = true; diving = clock; sootUntil = clock + 9; nextIdea = clock + 12 },
                tumble: () => { if (loose && loose.id !== Scenes.PELOTE) return; wind = Math.random() < 0.5 ? -1 : 1; loose = { id: Scenes.PELOTE, k: 0, x: wind > 0 ? -28 : b.w + 28, y: 60, vx: wind * 260, vy: 60, rot: 0, spin: 0, held: false, age: 0, rest: 0, from: "" } },
                top: b.h - b.y, take: id => { joints.idR = id; joints.useR = { v: 1, s: 0 }; joints.kR = null; for (const i of [0, 1, 2]) joints["turnR" + i] = null },
                letgo: () => { b.cling = false }, puddle: () => { b.press = "sol"; b.splat = Math.max(b.splat, 0.9) },
                unshape: () => { formUntil = 0; form = "" }, lay: () => { loose = { id: Scenes.OEUF, k: 0, x: b.x - 26, y: 14, vx: -50, vy: 90, rot: 0, spin: 0, held: false, age: 0, rest: 0, from: "" } },
                eye: (dx, dy, z) => { const e = Jelly.at(b, Jelly.HW * Math.sin(view.yaw) + 9.5, 32); return [e[0] - b.x + dx, e[1] - b.y + dy, z] }
            })
            if (o.back !== undefined) {                                                             // un seul demi-tour, qui reprend toujours d'où il en est
                turned = clamp(turned + (o.back ? 1 : -1) * dt / 0.7, 0, 1); const e = Scenes.ramp(turned, 0, 1)
                o.yaw = (Math.PI - 0.3 * (b.x > b.w / 2 ? -1 : 1)) * e - 0.2; o.tall = 1.1 * (1 - e)
            }
            if (o.lift && !(o.hop || o.burst || o.fx)) { fired = false; return o }
            const once = !!(o.hop || o.burst || (o.fx && !every))
            if (o.fx && (every || !fired)) emit(...o.fx)
            if (once && !fired) { if (o.hop) Jelly.impulse(b, 0, o.hop, 0); if (o.burst) { b.side = "sol"; Jelly.split(b, 3, 420) } }
            fired = once
            if (o.rain && Math.floor(clock / 0.07) !== Math.floor((clock - dt) / 0.07)) {
                const x = rand(-52, 60), top = 92, stop = Math.abs(x - 21) < 25 ? 53 - Math.abs(x - 21) * 0.35 : -b.y, v = 260
                emit("pluie", x, top, (top - stop) / v, 0, -v)
            }
            return o
        }
        // Repas à la Kirby : il aspire la fenêtre fermée, se retrouve les joues pleines, puis avale (gulp.js).
        property var bite: null
        function startMeal() {
            const m = meal.box
            meal.cell = px; meal.cloth = []
            bite = Gulp.make([m.x, m.y, m.x + m.width, m.y + m.height], [meal.mouth.x, meal.mouth.y])
            meal.reach = bite.far * 0.9
            gesture = ""; nextScene = ""; formUntil = 0; meltUntil = 0; tallUntil = 0; goalX = -1; hop = ""; sulk = 0
        }
        function feast(b, dt) {
            dt *= Gulp.SPEED
            const g = bite, before = g.done, more = Gulp.step(g, dt, [meal.mouth.x, meal.mouth.y], 11 * px), u = meal.t = g.u, m = meal.box
            const dx = m.x + m.width / 2 - meal.mouth.x, dy = m.y + m.height / 2 - meal.mouth.y, way = clamp(dx / 260, -1, 1), full = g.done >= 0 ? u - g.done : -1
            meal.aim = Qt.point(dx, dy || -1); meal.force = full < 0 ? Gulp.ramp(u, 0.25, 0.6) * (1 - 0.7 * g.eaten) : 0
            meal.cloth = full >= 0 ? [] : [...Array(12).keys()].map(k => { const c = g.cloth.slice(k * 4, k * 4 + 4); return Qt.matrix4x4(c[0].x, c[1].x, c[2].x, c[3].x, c[0].y, c[1].y, c[2].y, c[3].y, c[0].m, c[1].m, c[2].m, c[3].m, 0, 0, 0, 0) })
            if (!more) { meal.t = -1; nextIdea = Math.max(nextIdea, clock + 5); show("smirk", 2500); return {} }
            b.hat.pop = Math.min(b.hat.pop, 3)
            if (full < 0) {                                                            // il se cambre, puis aspire de plus en plus fort
                const k = Gulp.ramp(u, 0.12, 0.4), swell = 0.12 * g.eaten
                return { tall: 0, big: 1 + 0.15 * k + 0.3 * Gulp.ramp(u, 0.4, 2.1), face: u < 0.15 ? "surprised" : "devour", gaze: [way, clamp(dy / 260, -1, 1) * 1.2], lean: (-7 + 13 * Gulp.ramp(u, 0.4, 0.9)) * way * k, shake: u > 0.45 ? 0.6 + 0.6 * g.eaten : 0,
                    sx: 1 + 0.1 * k + swell + 0.02 * Math.sin(u * 40) * k, sy: 1 + 0.12 * k + swell * 0.7 }
            }
            if (before < 0) { form = "boule"; formSince = clock; formUntil = clock + (Gulp.FULL - 0.12) / Gulp.SPEED }
            if (full < Gulp.FULL) { const w = 0.05 * Math.sin(full * 17); return { tall: 0, big: 1.45, face: "puff", gaze: [0, 0], sx: 1.36 + w, sy: 1.24 - w } }       // les joues pleines
            if (full - dt < Gulp.FULL) { emit("etoile", 14, 6, 1, 45, 70, -120); emit("etoile", -14, 6, 1, -45, 70, -120); emit("vapeur", 0, 4, 0.8, 0, 26) }
            const e = Gulp.ramp(full, Gulp.FULL, Gulp.FULL + 0.3)
            return { tall: 0, face: e < 0.6 ? "blink" : "happy", gaze: [0, 0], sx: 1.22 - 0.22 * e, sy: 0.76 + 0.24 * e }                                     // gloups
        }
        function stroll() {
            if (chat.open || asleep || body.grab) return
            let x = clamp(body.x + pick([-1, 1]) * rand(60, 220), 30, body.w - 30)
            if (central(x) || (x < body.w / 2) !== (body.x < body.w / 2)) x = body.x < body.w / 2 ? rand(30, body.w * 0.26) : rand(body.w * 0.74, body.w - 30)      // sans traverser
            if (Math.abs(x - body.x) > 30) { goalX = x; hop = "rest"; hopT = 0.1 }
        }

        property var joints: ({})
        function spring(name, goal, stiffness, damping, dt) {
            const j = joints[name] ?? (joints[name] = { v: goal, s: 0 })
            for (let i = 0; i < 4; i++) { j.s += ((goal - j.v) * stiffness - j.s * damping) * dt / 4; j.v += j.s * dt / 4 }
            return j.v
        }

        function tick(dt) {
            if (win.width < 200) return
            if (!body) body = Jelly.make(aside(saved.place * win.width / px), 120)
            const b = body
            b.w = win.width / px; b.h = win.height / px - lift
            clock += dt; cursorAge += dt
            ledges(b, !!b.grab)
            const held = !!b.grab, melting = clock < meltUntil || (asleep && b.grounded)
            airTime = b.grounded || held || b.lift > 0 ? 0 : airTime + dt
            const flying = airTime > 0.25 && hop !== "air" && !(gesture && (airTime < 1.1 || scene.free) && !carried)
            if (held && !carried) emit("!", 0, 46, 0.7, 0, 10)
            if (held) carried = true
            if (demo && held) { b.grab.tx = demoX + (win.solo ? 42 : 75) * Math.sin(clock * 21); if (clock > demo) { demo = 0; Jelly.release(b); for (const q of b.p) q.vx *= 0.1 } }
            shaken(held, dt)
            if (carried) {
                shocked = clock + 1.3
                if (!held && b.grounded) { carried = false; if (dizzy > 0.35) { shocked = 0; startScene(dizzy > 0.85 ? "malade" : "etourdi"); dizzy = 0 } }
            }
            const talking = brain.speaking, thinking = brain.busy && !brain.speaking

            // --- décisions
            if (clock > nextBlink) { blinking = !blinking; nextBlink = clock + (blinking ? 0.12 : Math.random() < 0.18 ? 0.16 : rand(2, 6)) }
            mouthOpen = talking && Math.sin(clock * 21) + Math.sin(clock * 13) > 0
            const cx = cursor.x / px - b.x, cy = (win.height - cursor.y) / px - lift - b.y
            const scared = dread(cx, cy, !!b.grab, dt)
            if (scene.gaze) gazeX = scene.gaze[0]
            else if (chat.open) gazeX = chat.onLeft ? -0.8 : 0.8
            else if (cursorAge < 1.2 && Math.hypot(cx, cy) < 320) gazeX = clamp(cx / 130, -1, 1)
            else if (clock > nextLook) { gazeX = Math.random() < 0.5 ? rand(-1, 1) : 0; nextLook = clock + rand(1.5, 5) }
            if (gesture && clock > gestureEnd && !(gesture === "chin" && thinking)) { const then = nextScene; gesture = ""; if (then) startScene(then); }
            if (held || flying) { goalX = -1; hop = "" }
            if (held || (flying && carried) || (airTime > 1.1 && !scene.free)) gesture = ""          // un simple sursaut n'interrompt pas la scène
            if (gesture === "rends" && !(loose && loose.held)) gesture = ""
            if ((held && !meal.busy && !chosen) || asleep || clock > formUntil) form = ""
            if (held) doom = false
            if (clock < sootUntil && Math.floor(clock / 0.3) !== Math.floor((clock - dt) / 0.3)) emit("vapeur", rand(-14, 14), 24, 0.9, 0, 26)
            rays = scene.rays ?? 0
            if (diving) { if (b.grounded || held || !doom) { diving = 0; b.tumble = false } else {                                    // fin de cloche : l'élan sur le côté reste, la chute accélère
                    const t = clock - diving, D = b.h + 20
                    Jelly.plunge(b, -heading * (1.5 + 0.75 * t + 0.25 * Math.sin(t * 7)), heading * 105, -D / 1.8 * (0.25 + 1.5 * t / 1.8))
                } }
            if (doom && b.grounded) { doom = false; Jelly.smash(b); sulk = clock + 2.5; startled = clock + 0.3; gesture = "" }
            if (loose) { stepLoose(dt); if (loose && ledge && !loose.held && (loose.x < ledge.x0 + 6 || loose.x > ledge.x1 - 6)) { loose.x = clamp(loose.x, ledge.x0 + 6, ledge.x1 - 6); loose.vx *= -0.5 } }
            duty(b, held, melting); vitals(b, held, melting, dt); bells(b, held, melting, dt); perform(b, held, melting, dt); flow(b, held, dt)
            scene = meal.busy ? feast(b, dt) : scared ?? play(dt)
            if (!asleep && !chat.open && !held && !melting && b.grounded && goalX < 0 && !gesture && !form && !loose && !meal.busy && !decor && slide < 0) {
                if (clock > nextIdea && !win.solo) {
                    nextIdea = clock + rand(9, 24) * [2.5, 1, 0.45][win.energy]
                    const what = Math.random()
                    if (tiny) { if (what < 0.5) startScene("chuchote") }
                    else if (drain > 0.35 && what > 0.25) startScene(pick(["baille", "baille", "hips", "batterie"]))
                    else if (base > 0 && what < 0.4) startScene("rebord")
                    else if (what < 0.68) {
                        let g = pick(Scenes.IDEAS); for (let i = 0; i < 8 && recent.includes(g); i++) g = pick(Scenes.IDEAS)
                        recent = recent.concat(g).slice(-9); startScene(g)
                    } else if (what < 0.86) morphTo(pick(Object.keys(Scenes.FORMS)), rand(7, 13))
                    else if (what < 0.94) meltUntil = clock + 4
                    else show("bored", 5000)
                }
                if (clock > nextWalk && !win.solo && !central(b.x)) { nextWalk = clock + rand(40, 110) * [2.5, 1, 0.45][win.energy]; stroll() }
            }

            climbing(b, held, melting)

            // Lâché ou retombé au milieu : il regagne le côté le plus proche.
            if (central(b.x) && !((media.kind === "musique" || decor === 3) && seatX >= 0) && !gesture && goalX < 0 && slide < 0 && b.grounded && !held && !carried && !melting && !asleep && !chat.open && !loose && !meal.busy && fear < 0.1 && clock > shocked && clock > sulk) { goalX = aside(b.x); hop = "rest"; hopT = 0.1 }

            // --- bonds : il se tasse, se détend, s'étire en l'air
            let sy = 1 + 0.016 * Math.sin(clock * 1.9), sx = 1 / sy
            if (goalX >= 0) {
                if (ledge) goalX = clamp(goalX, Math.min(b.x, ledge.x0 + 22), Math.max(b.x, ledge.x1 - 22))      // il ne marche pas dans le vide
                hopT -= dt; facing = goalX > b.x ? 1 : -1
                if (Math.abs(goalX - b.x) < 14 && hop !== "air") { goalX = -1; hop = "" }
                else if (hop === "rest" && hopT <= 0) { hop = "crouch"; hopT = 0.2 }
                else if (hop === "crouch" && hopT <= 0) {
                    const far = clamp(Math.abs(goalX - b.x), 20, 60)
                    hop = "air"; hopT = 0.12; Jelly.impulse(b, facing * far * 1.75, 260, 0)
                } else if (hop === "air" && hopT <= 0 && b.grounded) { hop = "rest"; hopT = rand(0.22, 0.4) }
                if (hop === "crouch") { sy = 0.84; sx = 1.16 } else if (hop === "air") { sy = 1.05; sx = 0.96 }
            }
            if (climb && climb.up && !climb.gone) { sy = 0.7; sx = 1.2 }                                 // il prend son élan
            if (thinking) { sy += 0.03 * Math.sin(clock * 6) }
            if (talking) { sy += 0.035 * Math.sin(clock * 11); sx = 1 / sy }
            const melt = spring("melt", melting ? 1 : 0.8 * drain, 9, 6, dt)
            sy = sy * (1 - melt) + 0.46 * melt; sx = sx * (1 - melt) + 1.32 * melt
            // Étiré en rectangle : pour enquêter à la loupe, ou pour voir plus haut quand la souris passe au-dessus de lui.
            // Hauteur mesurée depuis le sol et seuils écartés : sinon s'étirer change la réponse, et il tremble.
            const lift_ = cy + b.y
            perched = b.grounded && !chat.open && !asleep && cursorAge < (perched ? 3 : 1.2) && Math.abs(cx) < (perched ? 130 : 80) && lift_ > (perched ? 85 : 115) && lift_ < (perched ? 330 : 280)
            const wants = held || melting || goalX >= 0 || flying ? 0 : clock < tallUntil ? 1 : scene.tall ?? (perched && !gesture ? 0.6 : 0)
            const tall = spring("tall", wants, 110, 9, dt)
            sy *= (1 + 0.5 * tall) * spring("ssy", scene.sy ?? 1, 700, 38, dt); sx *= (1 - 0.13 * tall) * spring("ssx", scene.sx ?? 1, 700, 38, dt)
            const run = spring("run", slide >= 0 ? 1 : 0, 160, 22, dt); sy *= 1 - 0.55 * run; sx *= 1 + 0.12 * run
            if (scene.tip) { b.hat.pop = Math.max(b.hat.pop, scene.tip); b.hat.v = Math.max(0, b.hat.v) }
            b.lift = (scene.lift ?? 0) * (win.solo ? 0.72 : 1); b.drift = scene.drift ?? 0
            // Certaines formes vivent leur vie : le fantôme flotte, la boule rebondit, la fusée décolle.
            const age = clock - formSince, ready = !meal.busy && shown && shown === form && view.morph > 0.8 && !gesture && !held
            if (ready && form === "fantome") { b.lift = 42 + 8 * Math.sin(clock * 1.6); b.drift = 22 * Math.sin(clock * 0.7) }
            if (ready && form === "boule" && b.grounded && age % 1.1 < dt) Jelly.impulse(b, rand(-40, 40), 330, 0)
            if (ready && form === "fusee" && age > 1.6 && clock < formUntil - 1.2) {
                b.lift = 140; b.drift = 14 * Math.sin(clock * 1.3)
                if (Math.floor(clock / 0.09) !== Math.floor((clock - dt) / 0.09)) emit(pick(["vapeur", "eclat"]), rand(-7, 7), -30, 0.7, rand(-20, 20), -70)
            }
            b.big = spring("big", (scene.big ?? 1) * (tiny ? 0.56 : 1), 120, 13, dt)               // il gonfle en aspirant
            b.sx = sx; b.sy = sy; b.soft = 1 + 2 * clamp(melt, 0, 1)
            b.lean = spring("lean", b.grounded && !melting ? gazeX * 2.2 * (1 + tall) + (scene.lean ?? 0) : 0, gesture ? 60 : 20, gesture ? 12 : 7, dt)

            if (melt > 0.6 && melting) win.did(asleep ? "dodo" : "fonte"); if (b.flat > 0.8 && slide < 0 && b.press === "sol") win.did("ecrase"); if (run > 0.6) win.did("flaque"); if (dizzy > 0.4) win.did("secoue"); if (fear > 0.5) win.did("panique")
            // --- physique
            if (b.cling && (gesture !== "entree" || held)) b.cling = false
            if (gesture === "entree" && !b.cling && b.grounded) { b.press = "sol"; b.splat = 1.6; startScene("arrivee"); nextScene = "wave"; scene = { free: true, lid: -1 } }
            Jelly.step(b, dt)
            if (b.impact > 0) {
                if (b.impact > 260) { startled = clock + 0.35; if (hop !== "air") sulk = clock + 1.6 }
                if (b.impact > 640) Jelly.split(b, Math.min(8, 2 + Math.floor((b.impact - 640) / 80)), Math.min(900, b.impact))
                b.impact = 0
            }

            // --- bras : tentacules courts. La pose est suivie en douceur, l'inertie n'ajoute qu'un petit retard amorti.
            // Tenu, en vol, étalé, collé ou en glissade : bras rentrés.
            const limp = held || flying || b.flat > 0.12 || b.stuck > 0 || (b.grounded && !hop && Math.abs(b.vx) > 70)
            const pose = limp || melting ? {} : gesture ? scene
                : chat.open && talking && !gesture ? { R: [33, 4 + 4 * Math.sin(clock * 5), 14] } : {}
            const ca = Math.cos(b.angle), sa = Math.sin(b.angle), ease = 1 - Math.exp(-(gesture ? 18 : 11) * dt)
            const axw = clamp((b.vx - lastVx) / dt, -5000, 5000), ayw = clamp((b.vy - lastVy) / dt, -5000, 5000)
            lastVx = b.vx; lastVy = b.vy
            for (const k of ["L", "R"]) {
                const arm = arms[k], side = k === "L" ? -1 : 1, root = Jelly.at(b, side * 17, 15)
                let t = pose[k] ?? [side * 26, -10, 6]
                const wee = Math.min(1, b.big); if (wee < 0.95) t = t.map(v => v * wee)                         // tout petit : bras à sa taille
                arm.tx += (t[0] - arm.tx) * ease; arm.ty += (t[1] - arm.ty) * ease; arm.z += (t[2] - arm.z) * ease
                arm.out = clamp(arm.out + (pose[k] ? 5 : limp ? -12 : -5) * dt, 0, 1)
                for (let i = 0; i < 4; i++) {
                    const h = dt / 4
                    arm.vx += (-arm.lx * 240 - arm.vx * 25 - axw * 0.32) * h; arm.vy += (-arm.ly * 240 - arm.vy * 25 - ayw * 0.32) * h
                    arm.lx += arm.vx * h; arm.ly += arm.vy * h
                }
                const lag = Math.hypot(arm.lx, arm.ly), most = 8
                if (lag > most) { arm.lx *= most / lag; arm.ly *= most / lag; arm.vx *= 0.5; arm.vy *= 0.5 }
                const place = (x, y, lagged) => [b.x + ca * x - sa * y + arm.lx * lagged, Math.max(4, b.y + sa * x + ca * y + arm.ly * lagged)]
                const o = arm.out * (2 - arm.out), ry = -7, up = clamp((arm.ty - ry + 4) / 12, 0, 1)
                // Coude : en U quand la main est levée, en arche quand elle pend.
                const cx = side * (Math.max(Math.abs(arm.tx), 27 * wee) + 4 * wee), cy = up * (Math.min(ry, arm.ty) - 5) + (1 - up) * (ry + 7)
                const tip = place(arm.tx, arm.ty, 1), mid = place(cx, cy, 0.4)
                arm.rx = root[0]; arm.ry = root[1]
                arm.x = root[0] + (tip[0] - root[0]) * o; arm.y = root[1] + (tip[1] - root[1]) * o
                arm.mx = root[0] + (mid[0] - root[0]) * o; arm.my = root[1] + (mid[1] - root[1]) * o
            }
            for (const e of fx) { e.age += dt; e.vy += e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt }
            if (fx.some(e => e.age >= e.life)) fx = fx.filter(e => e.age < e.life)
            if (asleep && melting && Math.floor(clock / 1.7) !== Math.floor((clock - dt) / 1.7)) emit("Z", 20, 22, 2.2, 7, 13)
            showLoose()
            render(b, melt, held, flying, thinking, melting, dt)
            rhythm(b, held, melting, melt)
        }
        // Cadence de la prochaine image. Recalculée ici à chaque fois : l'état du corps n'est pas suivi par QML.
        property int pace: 16
        function rhythm(b, held, melting, melt) {
            const fast = held || Math.abs(glide) > 1 || disco || glam > 0 || !b.grounded || hop || slide >= 0 || b.flat > 0.02 || b.drops.length || loose || meal.busy || clock < sulk || clock < boomAt + 18.2 || climb && climb.up || voidAt || (decor && setup < 1) || Math.abs(melt - (melting ? 1 : 0.8 * drain)) > 0.03
            const busy_ = visage.moving || gesture || form || shown || fx.length || chat.open || brain.busy || melting || perched || clock < startled || !b.quiet
            pace = fast ? 16 : decor && !visage.moving && !fx.some(e => e.k === 21) ? 30 : asleep && !visage.moving ? 120 : busy_ ? 25 : 60
        }

        function render(b, melt, held, flying, thinking, melting, dt) {
            if (scene.yaw !== undefined) { const y = 0.2 + scene.yaw; joints.yaw = { v: Math.atan2(Math.sin(y), Math.cos(y)), s: 0 } }      // la suite repart de là, sans tour complet
            const ox = Math.round(b.x), oy = Math.round(Math.max(b.y, 60)), size = Math.cbrt(b.mass) * b.big, v4 = Qt.vector4d
            view.ox = ox; view.oy = oy
            view.rows = Jelly.rows(b).map(r => v4(r[0] - ox, r[1] - oy, r[2] - ox, r[3] - oy))
            view.ground = -oy; view.time = clock
            const grow = setup <= 0 ? 0 : 1 - Math.pow(1 - setup, 3) + 0.10 * Math.sin(setup * Math.PI)
            view.duo = decor; view.seat = v4(decorX - ox, -oy, decor === 2 ? -0.3 * (decorX > b.w / 2 ? -1 : 1) : decor === 3 ? 0.5 * flank : 0, grow)
            view.sound = decor === 3 ? v4(scene.screen ?? 0, 1 - Math.exp(-(clock - buildAt) / 14), win.bell && win.bell.focusing ? 1 : 0, 0) : v4(beat, media.paused ? 0 : loud, tone, platter)
            view.lamps = v4(...lamps); view.glow = v4(...glow)
            view.depth = size * (1 + 0.12 * melt + 0.3 * clamp(b.flat, 0, 1))
            view.yaw = scene.yaw !== undefined && !held ? 0.2 + scene.yaw : spring("yaw", held || flying ? 0.24 : hop ? facing * 0.62 : 0.2 + gazeX * 0.42, 45, 11, dt)
            // Métamorphose : on repasse par le cube pour changer de forme.
            if (shown !== form && (joints.form?.v ?? 0) < 0.04) { shown = form; pokes = 0 }
            stage.opacity = clamp(scene.fade ?? 1, 0, 1)
            const morph = clamp(spring("form", shown && shown === form ? 1 : 0, 90, 11, dt), 0, 1.06)
            view.morph = shown ? morph : 0
            view.shake = scene.shake ? Math.round(Math.sin(clock * 75) * scene.shake) : 0
            const k = b.hat, a = k.angle
            const hx = k.tx - Math.sin(a) * (k.pop + 1.5) + k.dx * Math.cos(a), hy = k.ty + Math.cos(a) * (k.pop + 1.5) + k.dx * Math.sin(a)
            view.hat = v4(hx - ox, hy - oy, a, 0.94 * size * (1 - (Scenes.HATS[shown] ?? 0) * view.morph))
            // scene.lid : le chapeau arrive tout seul, du haut de l'écran (0) jusqu'à sa tête (1), en se balançant ; négatif : pas encore là
            const fly = scene.lid ?? 1; lid.visible = fly >= 0 && fly < 1
            if (fly < 1) {
                const loose_ = 1 - fly, sway = Math.sin(fly * 11), top = win.height / px - lift + 24, X = hx + 34 * sway * loose_, Y = top + (hy - top) * fly
                lid.hat = v4(0, 0, a * fly - 0.55 * Math.cos(fly * 11) * loose_, view.hat.w); lid.x = (X - lid.n / 2) * px; lid.y = win.height - (Y + lift + lid.n / 2) * px
                view.hat = v4(0, -900, 0, 1); k.pop = 0; k.v = 0
            }
            const out = []
            for (const name of ["L", "R"]) {
                const m = arms[name], o = m.out, wee = Math.min(1, b.big)
                out.push(v4(m.rx - ox, m.ry - oy, 6 * wee, 4.6 * wee), v4(m.mx - ox, m.my - oy, 5 * wee + m.z * 0.5, 4.2 * wee), v4(m.x - ox, m.y - oy, m.z, o > 0.03 ? (1.5 + 2.6 * o) * wee : 0))
            }
            view.arms = out
            // Objets 3D : tenus dans la main, orientés par la scène ; ils suivent l'inertie du bras.
            const hand = (side, prop, turn) => {
                const m = arms[side], old = joints["id" + side] ?? 0, id = prop ? prop[0] : 0
                const use = spring("use" + side, id && id === old && !held && !flying ? 1 : 0, 130, 15, dt)
                if (id !== old && (use < 0.12 || !old)) { joints["id" + side] = id; joints["k" + side] = null; for (const i of [0, 1, 2]) joints["turn" + side + i] = null }      // l'objet sort déjà dans le bon sens
                if (prop && id === old) joints["k" + side] = { v: prop[1], s: 0 }
                const w = use > 0.1 && m.out > 0.2 && old ? clamp(use, 0.1, 1.08) : 0, t = turn ?? [0, 0, 0], g = (i, v) => spring("turn" + side + i, v, 150, 19, dt)
                return { id: old, at: v4(m.x - ox, m.y - oy, m.z + 1, w), turn: v4(g(0, t[0]), g(1, t[1]), g(2, t[2]) - m.lx * 0.05, joints["k" + side]?.v ?? 0) }
            }
            const TR = hand("R", scene.prop, scene.turn), TL = hand("L", scene.propL, scene.turnL)
            view.toolR = TR.at; view.turnR = TR.turn; view.toolL = TL.at; view.turnL = TL.turn
            const air = scene.air; flyer.visible = !!air                    // un objet qui vole vers lui
            if (air) { const g = Scenes.GRIPS[air.id], c = Math.cos(air.rot), s = Math.sin(air.rot); flyer.x = Math.round(b.x + air.x - flyer.n / 2) * px; flyer.y = win.height - Math.round(b.y + air.y + lift + flyer.n / 2) * px
                flyer.toolR = v4(-(c * g[0] - s * g[1]), -(s * g[0] + c * g[1]), 0, 1); flyer.turnR = v4(0.2, 0, air.rot, 0); flyer.kinds = v4(air.id, 0, 0, 40) }
            const naked = shown && Scenes.FORMS[shown] > 3 ? view.morph : 0
            // Écrasé, fondu ou transformé : le trench tombe.
            view.kinds = v4(TR.id, TL.id, shown ? Scenes.FORMS[shown] + (shown === "donut" ? 0.15 * Math.min(3, pokes) : 0) : 0, 40 * clamp((Math.max(b.flat, melt, naked) - 0.12) / 0.4, 0, 1))
            const lr = TR.turn.z, spun = carried && dizzy > 0.3       // yeux en spirale
            // Centre d'un verre à l'écran, depuis sa place sur l'objet.
            const seen = (qx, qy, qz, T = TR) => {
                const t = T.turn, turn = (x, y, a) => [Math.cos(a) * x - Math.sin(a) * y, Math.sin(a) * x + Math.cos(a) * y]
                const [x1, z1] = turn(qx, qz, -t.x), [y2, z2] = turn(qy, z1, t.y), [x3, y3] = turn(x1, y2, t.z), w = T.at.w
                return [view.n / 2 + T.at.x + x3 * w, view.n / 2 - ((T.at.y + y3 * w) * Math.cos(0.2) - (T.at.z + z2 * w) * Math.sin(0.2))]
            }
            board.visible = TR.id === Scenes.PANCARTE && TR.at.w > 0.85 && !loose
            if (board.visible) { const m = seen(-30, 60, 1.6); board.x = stage.x + m[0] * px - board.width / 2; board.y = stage.y + m[1] * px - board.height / 2; board.rotation = -TR.turn.z * 57.3 }
            const twin = TR.id === 15, g1 = twin ? seen(-3, 1, 6.4) : seen(0, 20, 0), g2 = seen(-21, 1, 6.4)
            view.glass = v4(g1[0], g1[1], TR.id === 1 ? 1.55 : twin ? 1.6 : 1, scene.rainbow ?? 0); view.glassB = v4(g2[0], g2[1], twin ? 1 : 0, spun ? clock * 1.6 % 1 : scene.open ?? 0)
            // Où la souris peut saisir ce qu'il tient.
            const T = TL.id === 2 || TL.id === 24 ? TL : TR, grip = Scenes.GRIPS[T.id]
            if (T.at.w > 0.6 && grip && !loose && !meal.busy) {
                const m = seen(grip[0], grip[1], 0, T); holding = { id: T.id, side: T === TL ? "L" : "R", k: T.turn.w, rot: T.turn.z, x: ox + m[0] - view.n / 2, y: oy + view.n / 2 - m[1] }
            } else holding = null
            view.beam = v4(view.n / 2 + TR.at.x + 12 * Math.cos(lr), view.n / 2 - ((TR.at.y + 12 * Math.sin(lr)) * Math.cos(0.2) - TR.at.z * Math.sin(0.2)), lr, scene.beam && TR.id === 4 && TR.at.w > 0.6 ? 105 : 0)
            const d = scene.juggle ? b.drops.concat(scene.juggle.map(j => ({ x: b.x + j[0], y: b.y + j[1], z: j[2], r: 3.8 }))) : b.drops, m4 = s => { const c = [0, 1, 2, 3].map(i => d[s + i] ?? { x: ox, y: oy, z: 0, r: 0 }); return Qt.matrix4x4(c[0].x - ox, c[1].x - ox, c[2].x - ox, c[3].x - ox, c[0].y - oy, c[1].y - oy, c[2].y - oy, c[3].y - oy, c[0].z, c[1].z, c[2].z, c[3].z, c[0].r, c[1].r, c[2].r, c[3].r) }
            view.dropsA = m4(0); view.dropsB = m4(4)
            let l0 = 1e9, l1 = -1e9, m0 = 1e9, m1 = -1e9     // zone utile : le reste de l'image n'est pas calculé
            const reach = (px_, py_, r) => { l0 = Math.min(l0, px_ - r); l1 = Math.max(l1, px_ + r); m0 = Math.min(m0, py_ - r); m1 = Math.max(m1, py_ + r) }
            for (const q of b.p) reach(q.x, q.y, 13 + 14 * view.morph)
            reach(hx, hy, 29 * b.big); for (const m of [arms.L, arms.R]) { reach(m.x, m.y, 9); reach(m.mx, m.my, 8) }
            const far = { 8: 42, 10: 54, 16: 54, 24: 40, 29: 114 }
            if (TR.at.w > 0) reach(arms.R.x, arms.R.y, far[TR.id] ?? 36)
            if (TL.at.w > 0) reach(arms.L.x, arms.L.y, far[TL.id] ?? 36)
            for (const e of d) reach(e.x, e.y, e.r + 6)
            reach(b.x, 4, 34 + 30 * Math.max(melt, b.flat * 1.45, 0))
            view.bounds = v4(l0 - ox, m0 - oy - 6, l1 - ox, m1 - oy + 8)
            // Nappe au sol : selon la distance au sol, pas le contact (écrasé à la main, il flotte à une fraction de pixel).
            const low = Math.min(...b.p.map(q => q.y)), near = b.press === "sol" ? clamp(1 - (low - 2) / 6, 0, 1) : 0
            const pool = Math.max(melt, spring("pool", b.flat * 1.45 * near, 500, 45, dt))
            view.goo = v4(b.x - ox, pool > 0.12 ? 30 + 18 * pool : 0, Math.min(5, 5 * pool), 1)

            // Visage : ancré sur la face avant, calé sur la grille.
            const slim = Scenes.SLIM[shown] ?? 1, thinner = 1 - (1 - slim) * view.morph
            const yaw = view.yaw, s = Jelly.HW * Math.sin(yaw) * (shown ? 1 - 0.55 * view.morph : 1), z = Jelly.HW * Math.cos(yaw) * view.depth
            const fv = 25 + 4 * clamp((b.ey - 1) * 2, 0, 1)      // étiré, le visage remonte
            const c = Jelly.at(b, s, fv), up = Jelly.at(b, s, fv + 7), dn = Jelly.at(b, s, fv - 7), l = Jelly.at(b, s - 8, fv), r = Jelly.at(b, s + 8, fv)
            const tilt = Math.atan2(r[1] - l[1], r[0] - l[0])
            const wide = Math.hypot(r[0] - l[0], r[1] - l[1]) / 16, tall = Math.hypot(up[0] - dn[0], up[1] - dn[1]) / 14
            const N = view.n / 2, cp = Math.cos(0.2), sp = Math.sin(0.2)
            const wideFace = clamp(0.45 + 0.55 * wide, 0.7, 1.3) * Math.cos(yaw * 0.9), highFace = clamp(0.35 + 0.65 * tall, 0.62, 1.35)
            const fw = wideFace > 0.8 && wideFace < 1.12 ? 1 : Math.round(wideFace * 32) / 32, fh = highFace > 0.85 ? 1 : Math.round(highFace * 26) / 26
            const flatFace = b.flat > 0.45 && b.press !== "mur"
            view.face = v4(Math.round(N + c[0] - ox), Math.round(N - ((c[1] - oy) * cp - z * sp)), (flatFace ? 1 : fw) * thinner, flatFace ? 1 : fh)
            const name = meal.busy && scene.face ? scene.face : b.flat > 0.45 && b.press !== "mur" ? "splat" : clock < shocked ? "distorted" : clock < startled ? "surprised" : melting && asleep ? "asleep" : blinking && !scene.face ? "blink" : mouthOpen ? "talk" : flying && !scene.free ? "neutral"
                : scene.face ? scene.face : thinking ? "focused" : clock < sulk ? "bored" : mood
            // Rotation franche si tout le corps bascule ; le reste de la torsion suit la courbe du corps.
            const spin = Math.atan2(Math.sin(b.angle), Math.cos(b.angle)), roll = Math.abs(spin) < 0.3 ? 0 : Math.round(spin / 0.1) * 0.1
            const cr = Math.cos(roll), sr = Math.sin(roll), soft = v => v * clamp((Math.abs(v) - 0.05) / 0.08, 0, 1)
            const probe = v => {
                const m = Jelly.at(b, s, v), p = Jelly.at(b, s - 8, v), q = Jelly.at(b, s + 8, v), dx = m[0] - c[0], dy = m[1] - c[1], t = Math.atan2(q[1] - p[1], q[0] - p[0]) - roll
                return [cr * dx + sr * dy, Math.max(2, Math.abs(cr * dy - sr * dx)), Math.tan(clamp(Math.atan2(Math.sin(t), Math.cos(t)), -0.7, 0.7))]
            }
            const hi = probe(fv + 9), lo = probe(fv - 9), mid = probe(fv), a1 = hi[0] / hi[1], a0 = -lo[0] / lo[1]
            view.warp = v4(clamp(soft((a1 + a0) / 2), -0.8, 0.8), clamp((a1 - a0) / (hi[1] + lo[1]), -0.03, 0.03), soft(mid[2]), clamp((hi[2] - lo[2]) / (hi[1] + lo[1]), -0.03, 0.03))
            view.look = v4(roll, visage.gx, visage.gy, Math.cos(yaw) > 0.2 ? spun ? 6 : scene.mode ?? 1 : 0)
            const wild = name === "distorted" ? 0.3 : 1, still = Math.abs(gazeX) < 0.2 ? 0 : gazeX
            Faces.ease(visage, name, still * 2.4 * wild * (scene.stare ?? 1), scene.gaze ? scene.gaze[1] : 0, dt)
            const f = Faces.KEYS.map(key => visage.v[key]), grid = o => Qt.matrix4x4(f[o], f[o + 4], f[o + 8], f[o + 12] ?? 0, f[o + 1], f[o + 5], f[o + 9], f[o + 13] ?? 0, f[o + 2], f[o + 6], f[o + 10], f[o + 14] ?? 0, f[o + 3], f[o + 7], f[o + 11], f[o + 15] ?? 0)
            view.faceA = grid(0); view.faceB = grid(16)
            const paint = shown ? Scenes.TINTS[shown] : null, hue = scene.tint ? scene.tint : carried && dizzy > 0.5 ? [0.7, 1.05, 0.5, 1.4 * (dizzy - 0.5)] : clock < sootUntil ? [0.27, 0.26, 0.29, 1] : paint && view.morph > 0.3 ? paint : fever > 0.05 && !thinking ? [1.2 + 0.2 * fever, 0.5, 0.75 - 0.4 * fever, 0.85 * Math.sqrt(fever)] : thinking ? [0.62, 0.5, 0.95, 0.35] : asleep ? [0.8, 0.9, 1, 0.3] : [joints.tr?.v ?? 1, joints.tg?.v ?? 1, joints.tb?.v ?? 1, 0]
            const tk = scene.tint || doom ? 900 : 20, td = scene.tint || doom ? 60 : 9
            view.tint = v4(spring("tr", hue[0], tk, td, dt), spring("tg", hue[1], tk, td, dt), spring("tb", hue[2], tk, td, dt), clamp(spring("ta", hue[3], tk, td, dt), 0, 1))

            // Petits symboles.
            const e4 = o => { const c = [0, 1, 2, 3].map(i => fx[o + i]).map(e => e ? [N + e.x - ox, N - (e.y - oy) * cp, e.k, Math.min(1, (e.life - e.age) * 4)] : [0, 0, 0, 0]); return Qt.matrix4x4(...[].concat(...[0, 1, 2, 3].map(i => c.map(v => v[i])))) }
            view.fxA = e4(0); view.fxB = e4(4); view.fxC = e4(8)
            meal.mouth = Qt.point(stage.x + view.face.x * px, stage.y + (view.face.y + 4) * px)
            let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
            for (const q of b.p) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y) }
            x = Math.round(x0 - 3) * px; width = Math.round(x1 - x0 + 6) * px
            height = Math.round(y1 - y0 + 24) * px; y = win.height - (Math.round(y0) + lift) * px - height
        }

        Timer {
            property real last: Date.now()
            interval: pet.pace
            running: !win.away && !win.manual; repeat: true
            onRunningChanged: last = Date.now()
            onTriggered: { const now = Date.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; pet.tick(dt) }
        }
        Timer { id: calm; onTriggered: { pet.mood = "neutral"; pet.clicks = 0 } }
        Connections {
            target: brain
            function onBusyChanged() { if (brain.busy) pet.startScene("chin"); else { pet.startScene(brain.error ? "facepalm" : pet.pick(["oui", "oui", "shrug"])); pet.show(brain.error ? "annoyed" : "smirk", 3000) } }
        }

        MouseArea {
            id: mouse
            enabled: stage.opacity > 0.1
            acceptedButtons: Qt.LeftButton | Qt.RightButton
            property point grab
            property bool dragging: false
            property real strokeX: 0                         // caresse : la souris va et vient sur lui, sans cliquer
            property int strokeWay: 0
            property var strokes: []
            function stroke(x) {
                const d = x - strokeX; if (Math.abs(d) < 9) return
                const way = Math.sign(d); strokeX = x; if (way === strokeWay) return
                strokeWay = way; strokes = strokes.concat(pet.clock).filter(t => pet.clock - t < 2.2)
                if (strokes.length >= 6 && !chat.open && !pet.form && (!pet.gesture || Scenes.IDEAS.includes(pet.gesture))) { strokes = []; pet.startScene("amoureux") }
            }
            anchors.fill: parent
            hoverEnabled: true
            cursorShape: dragging ? Qt.ClosedHandCursor : Qt.PointingHandCursor
            function world(e) { const p = mapToItem(win, e.x, e.y); return [p.x / pet.px, (win.height - p.y) / pet.px - pet.lift] }
            onPressed: e => { const p = world(e); grab = Qt.point(p[0], p[1]); pet.pace = 16 }
            onPositionChanged: e => {
                const p = world(e)
                if (!(pressedButtons & Qt.LeftButton)) { stroke(p[0]); return }
                if (!dragging) {
                    if (Math.hypot(p[0] - grab.x, p[1] - grab.y) < 4) return
                    pet.gesture = ""; pet.meltUntil = 0; Jelly.grab(pet.body, grab.x, grab.y); dragging = true
                }
                if (pet.body.grab) { pet.body.grab.tx = p[0]; pet.body.grab.ty = p[1] }
            }
            onReleased: e => {
                if (e.button === Qt.RightButton) { if (!dragging && !meal.busy && !win.solo) { chat.open = false; win.wheel.show(Qt.point(pet.x + pet.width / 2, pet.y + pet.height / 2)) } return }
                if (dragging) { dragging = false; Jelly.release(pet.body); saveTimer.restart(); return }
                for (const q of pet.body.p) {                  // on le touche : l'onde part du doigt
                    const dx = q.x - grab.x, dy = q.y - grab.y, d = Math.hypot(dx, dy) || 1, f = 260 * Math.exp(-d / 12)
                    q.vx += dx / d * f; q.vy += dy / d * f
                }
                if (pet.poke() || win.solo) return
                pet.clicks++; if (pet.clicks === 5) pet.startScene("non"); pet.show(pet.clicks > 4 ? "annoyed" : "smirk", 2500)
                chat.open = !chat.open
            }
            onCanceled: { dragging = false; Jelly.release(pet.body) }
            onWheel: e => {
                if (!e.angleDelta.y || win.solo) return
                const old = pet.px; saved.zoom = pet.clamp(saved.zoom + Math.sign(e.angleDelta.y), 1, 6)
                pet.body = Jelly.make(pet.body.x * old / pet.px, 0); file.writeAdapter()
            }
        }
        Timer { id: saveTimer; interval: 3000; onTriggered: { if (!win.solo) { saved.place = pet.body.x / pet.body.w; file.writeAdapter() } } }
    }

    // Objet tenu, volé ou tombé : on le clique ou on le tire.
    readonly property bool grabbing: mouse.pressed || thing.pressed            // en main : tout l'écran capte la souris (shell.qml)
    MouseArea {
        id: thing
        readonly property var it: pet.loose ?? pet.holding
        property point from
        property bool dragging: false
        function world(e) { const p = mapToItem(win, e.x, e.y); return [p.x / pet.px, (win.height - p.y) / pet.px - pet.lift] }
        z: 2
        visible: pressed || (!!it && !mouse.dragging)
        property real r: it ? Scenes.GRIPS[it.id][2] : 8
        width: 2 * r * pet.px; height: width
        Binding on x { when: !thing.pressed && !!thing.it; value: (thing.it ? thing.it.x - thing.r : 0) * pet.px; restoreMode: Binding.RestoreNone }
        Binding on y { when: !thing.pressed && !!thing.it; value: win.height - ((thing.it ? thing.it.y + thing.r : 0) + pet.lift) * pet.px; restoreMode: Binding.RestoreNone }
        cursorShape: dragging ? Qt.ClosedHandCursor : Qt.OpenHandCursor
        onPressed: e => { const p = world(e); from = Qt.point(p[0], p[1]); dragging = false }
        onPositionChanged: e => {
            const p = world(e)
            if (!dragging) {
                if (Math.hypot(p[0] - from.x, p[1] - from.y) < 4) return
                if (!pet.loose) pet.steal()
                if (!pet.loose) return
                dragging = true; pet.loose.held = true; pet.loose.age = 0; if (pet.loose.id !== Scenes.OEUF && pet.loose.id !== Scenes.PELOTE && !pet.doom) pet.startScene("rends")
            }
            if (pet.loose) { pet.loose.tx = p[0]; pet.loose.ty = p[1] }
        }
        onReleased: { if (dragging) pet.letGo(); else pet.pokeProp(); dragging = false }
        onCanceled: { if (dragging) pet.letGo(); dragging = false }
    }

    // Rayons derrière lui, explosion devant tout.
    component Show: ShaderEffect {
        anchors.fill: parent
        fragmentShader: "../shaders/show.frag.qsb"
        property size dims: Qt.size(width, height)
        property point spot
        property real cell: pet.px * pet.giant
        property real time: 0
        property real power: 1
        property real kind: 0
        property real beat: 0
        property real hue: 0
        property vector4d lamps
        property vector4d glow
    }
    Show {
        z: 0.4; kind: 1; visible: pet.decor === 1 && power > 0.02; time: pet.clock % 1000; beat: pet.beat; hue: pet.tone
        lamps: view.lamps; glow: view.glow
        power: Math.max(0, pet.setup * 1.6 - 0.6)
        spot: Qt.point(pet.decorX * pet.px, win.height - pet.lift * pet.px)
    }
    Show { z: 0.4; cell: pet.px; visible: pet.rays > 0; power: pet.rays; time: pet.clock % 1000; spot: Qt.point(stage.x + stage.width / 2 + (view.face.x - view.n / 2) * pet.px, stage.y + view.face.y * pet.px) }
    Disco { anchors.fill: parent; z: 0.35; pet: pet }
    component Fire: ShaderEffect {
        property var lit: pet.jets
        readonly property var ages: lit.map(t => pet.clock - t)
        anchors.fill: parent
        fragmentShader: "../shaders/fire.frag.qsb"
        readonly property size dims: Qt.size(width, height)
        property real middle: 0
        readonly property point spot: Qt.point(middle, win.height + 5 * cell)          // elles naissent juste sous le bord de l'écran : aucun appareil visible
        property real cell: pet.px * pet.giant
        readonly property real time: pet.clock % 100
        property vector4d place: Qt.vector4d(-88, -47, 47, 88)
        property real last: 0.95                         // durée d'une salve
        // monte en un dixième de seconde, tient, puis se détache du sol et s'éteint
        function up(i) { const a = ages[i] * 0.95 / last; return a < 0 || a > 0.95 ? 0 : (i === 0 || i === 3 ? 92 : 104) * (1 - Math.pow(1 - Math.min(1, a / 0.14), 2)) * (a > 0.7 ? 1 - (a - 0.7) / 0.5 : 1) }
        function off(i) { const a = ages[i] * 0.95 / last; return a < 0.5 ? -20 : 118 * Math.pow((a - 0.5) / 0.45, 1.5) }
        readonly property vector4d tip: Qt.vector4d(up(0), up(1), up(2), up(3))
        readonly property vector4d foot: Qt.vector4d(off(0), off(1), off(2), off(3))
    }
    Fire { z: 0.45; visible: win.flames && pet.decor === 1 && pet.setup > 0.95; middle: pet.decorX * pet.px }
    // Les grands, au bord de l'écran.
    Fire {
        z: 0.46; visible: win.flames && pet.glam > 0.5 && pet.blasts.some(t => pet.clock - t < 1.6)
        lit: pet.blasts; last: 1.25; cell: pet.px * (win.solo ? 0.9 : 2.8)
        place: Qt.vector4d(0.07 * width / cell, 0.185 * width / cell, 0.815 * width / cell, 0.93 * width / cell)
    }
    Item {
        id: nuke
        z: 0.9
        anchors.fill: parent
        property real t: pet.clock - pet.boomAt
        property int gx: Math.round(width / 2.4); property int gy: Math.round(height / 2.4)
        visible: t >= 0 && t < 18
        // Calculé en petit, puis agrandi sans lissage.
        Item {
            id: small
            width: nuke.gx; height: nuke.gy
            ShaderEffect {
                anchors.fill: parent
                blending: false
                fragmentShader: "../shaders/nuke.frag.qsb"
                readonly property size dims: Qt.size(nuke.gx, nuke.gy)
                readonly property real time: Math.max(0, nuke.t)
                readonly property real spot: pet.body ? pet.boomX / pet.body.w : 0.5
            }
        }
        ShaderEffectSource { anchors.fill: parent; sourceItem: small; hideSource: true; live: nuke.visible; textureSize: Qt.size(nuke.gx, nuke.gy); smooth: false }
    }

    Item {
        id: stage
        z: pet.diving ? 0.95 : 0.5
        width: view.width; height: view.height
        transform: Scale { origin.x: pet.decorX * pet.px - stage.x; origin.y: win.height - stage.y; xScale: pet.giant; yScale: pet.giant }
        x: (view.ox + view.shake - view.n / 2) * pet.px
        y: win.height - (view.oy + pet.lift + view.n / 2) * pet.px
        Slime { id: view; property int ox: 0; property int oy: 60; property int shake: 0; zoom: pet.px }
    }
    component Alone: Slime {                         // une seule chose, dessinée par le même moteur, sans le corps
        visible: false
        n: 132; zoom: pet.px
        rows: [0, 1, 2, 3, 4].map(i => Qt.vector4d(-20, -900 + 11 * i, 20, -900 + 11 * i))
        hat: Qt.vector4d(0, -900, 0, 1); ground: -2000
        readonly property matrix4x4 none: Qt.matrix4x4(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)      // par défaut Qt met l'identité, qui dessinerait un symbole
        fxA: none; fxB: none; fxC: none; dropsA: none; dropsB: none
        bounds: Qt.vector4d(-64, -64, 64, 64); look: Qt.vector4d(0, 0, 0, 0)
    }
    Alone { id: extra; z: 0.8 }                      // l'objet qui n'est plus dans sa main
    Alone { id: lid; z: 0.8 }                        // son chapeau, quand il arrive après lui
    Alone { id: flyer; z: 0.8 }                      // une lettre qui lui tombe dessus
    Text {                                           // ce qui est écrit sur sa pancarte
        id: board
        visible: false; z: 0.85; width: 94 * pet.px; height: 27 * pet.px
        text: win.bell && win.bell.notice ? win.bell.notice.text : "Sortir le linge"
        textFormat: Text.PlainText; wrapMode: Text.Wrap; elide: Text.ElideRight; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter
        color: "#2a2c3a"; font { family: "DepartureMono Nerd Font"; pixelSize: Math.round(9 * pet.px) } fontSizeMode: Text.Fit; minimumPixelSize: 9
    }
    Rectangle {                                      // séance en cours : le temps qui reste, quand on passe la souris sur lui
        visible: !!win.bell && win.bell.focusing && mouse.containsMouse && !mouse.dragging && !win.away; z: 0.9
        color: "#1b161c"; border { color: "#615e65"; width: 2 } width: tag.width + 20; height: 28
        x: pet.clamp(pet.x + pet.width / 2 - width / 2, 4, win.width - width - 4); y: pet.y - height - 4
        Text { id: tag; anchors.centerIn: parent; text: win.bell ? "encore " + When.left(win.bell.remains) : ""; color: "#fde080"; font { family: "DepartureMono Nerd Font"; pixelSize: 14 } }
    }
}
