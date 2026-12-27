import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Io

// Le boulot : un éditeur de code ouvert (il sort son bureau par moments), un mot de passe attendu, une compilation, un git push.
// Fenêtres : type et titre seulement. Terminaux : watch.py, qui ne lit aucune touche.
Item {
    id: work
    property bool active: true
    property bool resting: false                 // personne devant le PC
    property int energy: 1
    property string monitor: ""
    property var demo: null                      // forcé par commande, pour les essais : { desk, secret, build }
    readonly property bool secret: demo ? !!demo.secret : active && (typed || prompt)
    readonly property bool building: demo ? !!demo.build : active && compiling && clock - buildAt < 180
    property bool session: false                 // séance de concentration : il bosse aussi
    readonly property bool desk: session || (demo ? !!demo.desk || !!demo.build : active && !resting && (building || (editor && clock < until)))
    property int pushes: 0
    property bool editor: false
    property bool prompt: false
    property bool typed: false
    property bool compiling: false
    property real buildAt: 0
    property real clock: 0
    property real next: 0                        // prochaine séance au bureau
    property real until: 0

    readonly property var editors: /^(code|code-oss|code-url-handler|codium|vscodium|cursor|windsurf|dev\.zed\.zed.*|zed|sublime_text|jetbrains-.*|emacs|neovide|kate|org\.kde\.kate|org\.gnome\.builder|android-studio|godot|arduino.*)$/i
    readonly property var prompts: /askpass|pinentry|gcr-prompter|polkit|kwallet|passphrase/i
    readonly property var browsers: /firefox|brave|chrom|zen|librewolf|vivaldi|opera|edge|helium/i
    readonly property var logins: /^(sign in to github|se connecter à github|confirm access|two-factor authentication|sudo - github)/i

    function type(w) { return (w.lastIpcObject && w.lastIpcObject.class) || (w.wayland ? w.wayland.appId : "") || "" }
    function look() {
        const all = Hyprland.toplevels.values, seen = all.filter(w => w.workspace && w.workspace.active && (!monitor || !w.monitor || w.monitor.name === monitor))
        prompt = all.some(w => prompts.test(type(w))) || seen.some(w => browsers.test(type(w)) && logins.test(w.title || ""))
        const code = seen.some(w => editors.test(type(w)))
        if (code && !editor) next = clock + 12
        editor = code
    }
    Connections {
        target: Hyprland
        enabled: work.active
        function onRawEvent(e) { if (e.name === "openwindow" || e.name === "closewindow") { Hyprland.refreshToplevels(); soon.restart() } }
    }
    Timer { id: soon; interval: 250; onTriggered: work.look() }
    Component.onCompleted: Hyprland.refreshToplevels()
    Timer {
        interval: 1000; repeat: true; running: work.active
        onTriggered: {
            work.clock++; work.look()
            if (work.editor && !work.resting && work.clock >= work.next && work.clock > work.until) {
                work.until = work.clock + 40 + 35 * Math.random(); work.next = work.until + (80 + 130 * Math.random()) * [2, 1, 0.5][work.energy]
            }
        }
    }
    onActiveChanged: if (!active) { typed = false; compiling = false; prompt = false; editor = false; until = 0 }
    Process {
        running: work.active
        command: ["python3", Quickshell.shellPath("scripts/watch.py")]
        stdout: SplitParser {
            onRead: line => {
                const [what, on] = line.split(" ")
                if (what === "secret") work.typed = on === "1"
                else if (what === "build") { work.compiling = on === "1"; work.buildAt = work.clock }
                else if (what === "push") work.pushes++
            }
        }
    }
}
