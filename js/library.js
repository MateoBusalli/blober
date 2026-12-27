.pragma library
// La collection : chaque animation, son nom, et comment la débloquer.
var KINDS = [["idees", "Tout seul"], ["reactions", "Réactions"], ["eggs", "Easter eggs"], ["ecran", "Écran"], ["boulot", "Boulot"], ["pc", "PC"], ["corps", "Corps"], ["formes", "Formes"]]
var SOLO = "Il le fait de lui-même, quand il s'ennuie."
var ALL = [
    ["idees", { loupe: "À la loupe", carnet: "Prise de notes", torche: "Lampe torche", indice: "Indice n° 1", preuve: "La preuve", plaque: "Police !", menottes: "Menottes", jumelles: "Planque",
        telephone: "Coup de fil", journal: "Journal", tasse: "Pause café", donut: "Donut", fleur: "Petite fleur", parapluie: "Averse", micro: "Karaoké", ballon: "Ballon", hat: "Coup de chapeau", hips: "Hum.",
        salut: "À vos ordres", muscles: "Gros bras", baille: "Bâillement", etire: "Étirement", eternue: "Atchoum", rit: "Fou rire", danse: "Danse blasée", toupie: "Toupie", frisson: "Il grelotte", hoquet: "Hoquet",
        saute: "Saut de joie", epie: "Aux aguets", jongle: "Jonglage", idee: "Eurêka", applaudit: "Bravo" }, {}],
    ["reactions", { arrivee: "Fuite au plafond", wave: "Coucou", chin: "Réflexion", facepalm: "Consternation", oui: "Affirmatif", shrug: "Bof", non: "Non.", amoureux: "Papouilles", rends: "Rends-moi ça !", merci: "Merci", chute: "Plus de ballon",
        etourdi: "Tournis", malade: "Mal de mer", sursaut: "Sursaut", dessin: "Le portrait", brule: "Trop chaud", panne: "Faux contact", cling: "Fragile", vole_bouchee: "Bouchée volée", raccroche: "Ligne coupée", rafale: "Mary Poppins",
        eblouit: "Ça brille", pollen: "Allergie", larsen: "Larsen", rate: "Tout par terre", gobe: "Mouche gobée", degonfle: "Dégonflé", chatouille: "Chatouilles", grille: "Air de rien" },
        { arrivee: "Démarre ton PC.", wave: "Il te salue quand il arrive.", chin: "Pose-lui une question.", facepalm: "Quand son cerveau ne répond plus.", oui: "Pose-lui une question.", shrug: "Pose-lui une question, il n'est pas toujours convaincu.", non: "Clique cinq fois de suite sur lui, pour rien.",
        amoureux: "Caresse-le : passe la souris sur lui, d'un côté à l'autre, sans cliquer.", rends: "Vole-lui l'objet qu'il tient.", merci: "Rends-lui l'objet volé.", chute: "Clique sur son ballon quand il s'envole avec.", etourdi: "Secoue-le un peu, puis pose-le.", malade: "Secoue-le beaucoup trop.",
        sursaut: "Clique sur sa loupe, ou sur lui quand il a le hoquet.", dessin: "Clique sur son carnet.", brule: "Clique sur son café.", panne: "Clique sur sa torche.", cling: "Clique sur son sachet de preuve.", vole_bouchee: "Clique sur son donut.",
        raccroche: "Clique sur son téléphone.", rafale: "Clique sur son parapluie.", eblouit: "Clique sur sa plaque.", pollen: "Clique sur sa fleur.", larsen: "Clique sur son micro.", rate: "Clique sur lui quand il jongle.", gobe: "Clique sur lui quand il bâille.",
        degonfle: "Clique sur lui quand il montre ses muscles.", chatouille: "Clique sur lui quand il a le fou rire ou qu'il s'étire.", grille: "Clique sur lui quand il est aux aguets." }],
    ["eggs", { f_boule: "Flipper", f_cylindre: "Ressort", f_pyramide: "Illuminati", f_coeur: "Battements", f_etoile: "Superstar", f_donut: "Croqué", f_chat: "Ronron", f_fantome: "Fantôme bleu", f_mange: "200 points",
        f_canard: "Coin coin", f_cactus: "Virevoltant", f_champignon: "Sous pression", f_boum: "Bombe atomique", f_fusee: "Décollage", disco: "Boule à facettes" },
        { disco: "Clique cinq fois de suite sur lui pendant son set. N'importe quel clic l'arrête.", f_chat: "Clique sur lui quand il est un chat. Mais pas cinq fois.", f_canard: "Clique sur lui quand il est un canard. Trois fois, pour voir.", f_mange: "Reclique sur le fantôme quand il est bleu.", f_champignon: "Clique sur le champignon. Une fois.", f_boum: "Clique cinq fois sur le champignon. À tes risques." }],
    ["ecran", { dj: "DJ set", lacher: "Lâcher de son", drop: "Le drop", canape: "Soirée film", pause: "Film en pause", chut: "Chut !", frayeur: "Jump scare", rebord: "Au bord", suspendu: "Accroché", vide: "Sans filet" },
        { dj: "Mets de la musique.", lacher: "Clique sur lui pendant son set.", drop: "Attends que le morceau explose.", canape: "Lance une vidéo.", pause: "Mets sa vidéo en pause. Il se retourne, et il n'est pas content.", chut: "Clique sur lui pendant que le film tourne.", frayeur: "Un gros bruit pendant un film calme, ou un clic sur son popcorn.",
        rebord: "Quand il est perché sur une fenêtre ou un widget. Tu peux l'y poser toi-même.", suspendu: "Quand une fenêtre monte jusqu'en haut, il saute parfois s'y accrocher.", vide: "Il est perché sur une fenêtre ? Ferme-la, ou déplace-la." }],
    ["boulot", { bureau: "Au bureau", compile: "Ça compile", plantage: "Écran bleu", push: "git push", mdp: "Mot de passe", motus: "Motus", deverrouille: "Déverrouillé", rappel: "Pancarte", compris: "Bien reçu", repos: "Pause forcée" },
        { bureau: "Ouvre VS Code (ou un autre éditeur) et laisse-le s'installer.", compile: "Lance une compilation ou des tests dans un terminal, plus de cinq secondes.", plantage: "Clique sur lui quand il travaille.", push: "Fais un git push dans un terminal.",
        mdp: "Laisse une demande de mot de passe ouverte : SSH, sudo, connexion GitHub...", motus: "Clique sur lui, ou sur son cadenas, pendant qu'il a le dos tourné.", deverrouille: "Réponds à la demande de mot de passe.", rappel: "Dis-lui « rappelle-moi dans 5 minutes », ou passe par l'onglet Temps.", compris: "Clique sur lui quand il tient sa pancarte.", repos: "Va au bout d'une séance de concentration (onglet Temps)." }],
    ["pc", { batterie: "Pile à plat", recharge: "Recharge", ventilo: "Coup de chaud", bouillir: "Bouilloire", manette: "Joueur 2", discret: "On nous écoute", chuchote: "Messe basse", libre: "Voie libre", courrier: "Au vol", facteur: "Le facteur", ouvre: "Lettre ouverte" },
        { batterie: "Laisse la batterie descendre sous 30 %. Il fond avec elle.", recharge: "Branche le chargeur quand la batterie est basse.", ventilo: "Fais chauffer le processeur au-dessus de 94 degrés pendant un moment.", bouillir: "Encore plus chaud : 99 degrés. Pense à lui.",
        manette: "Lance un jeu.", discret: "Lance un appel, ou n'importe quoi qui ouvre le micro ou la caméra.", chuchote: "Reste en appel un moment.", libre: "Raccroche.", courrier: "Reçois une notification.", facteur: "Reçois une notification.", ouvre: "Clique sur la lettre qu'il tient." }],
    ["corps", { cherche: "Où es-tu ?", trouve: "Te voilà !", repas: "Glouton", ecrase: "Splash", flaque: "En flaque", fonte: "Coup de mou", dodo: "Dodo", secoue: "Secoué", panique: "Pas touche" },
        { cherche: "Ne touche plus à rien pendant quelques minutes, sans vidéo.", trouve: "Bouge la souris pendant qu'il te cherche.", repas: "Ferme une fenêtre avec Super+Q.", ecrase: "Écrase-le au sol, ou lance-le très fort.", flaque: "Lance une vidéo ou de la musique quand il est loin de sa place.", fonte: "Parfois, il fond. C'est comme ça.", dodo: "Laisse-le tranquille assez longtemps.", secoue: "Attrape-le et secoue-le.",
        panique: "Approche doucement la souris quand il est champignon." }],
    ["formes", { forme_boule: "Boule", forme_cylindre: "Cylindre", forme_pyramide: "Pyramide", forme_coeur: "Coeur", forme_etoile: "Étoile", forme_donut: "Donut", forme_chat: "Chat", forme_fantome: "Fantôme", forme_canard: "Canard",
        forme_cactus: "Cactus", forme_champignon: "Champignon", forme_fusee: "Fusée" }, {}]
]
var SHAPES = { boule: "une boule", cylindre: "un cylindre", pyramide: "une pyramide", coeur: "un coeur", etoile: "une étoile", donut: "un donut", chat: "un chat", fantome: "un fantôme", canard: "un canard", cactus: "un cactus", fusee: "une fusée" }
var ITEMS = []
for (const [kind, names, hints] of ALL) for (const id in names)
    ITEMS.push({ id: id, kind: kind, name: names[id], hint: hints[id] || (kind === "idees" ? SOLO : kind === "formes" ? "Clic droit sur lui, ou quand l'envie lui prend." : "Clique sur lui quand il est " + SHAPES[id.slice(2)] + ".") })
var KNOWN = {}
for (const i of ITEMS) KNOWN[i.id] = i
