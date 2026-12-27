import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Io
import Quickshell.Services.Pipewire

// Le pouls du PC : batterie, chaleur, micro ou caméra en service, jeu lancé. Rien n'est écouté ni filmé.
Item {
    id: pulse
    property bool active: true
    property string monitor: ""
    property var demo: null                      // forcé par commande, pour les essais : { charge, battery, temp, shy, game }
    property real charge_: 1
    property bool battery_: false
    property real temp_: 0
    property bool camera: false
    property bool game_: false
    property int plugs: 0                        // branchements du chargeur
    readonly property real charge: demo && demo.charge !== undefined ? demo.charge : charge_
    readonly property bool onBattery: demo && demo.battery !== undefined ? demo.battery : active && battery_
    readonly property real temp: demo && demo.temp !== undefined ? demo.temp : active ? temp_ : 0
    readonly property bool shy: demo && demo.shy !== undefined ? demo.shy : active && (camera || mic)
    readonly property bool game: demo && demo.game !== undefined ? demo.game : active && game_
    readonly property real drain: onBattery ? Math.max(0, Math.min(1, (0.31 - charge) / 0.27)) : 0           // 0 au-dessus de 30 %, 1 à 4 %
    readonly property real fever: Math.max(0, Math.min(1, (temp - 86) / 13))
    readonly property int heat: temp >= 99 ? 3 : temp >= 94 ? 2 : temp >= 88 ? 1 : 0
    // Micro : une entrée du PC reliée à un programme (le son des haut-parleurs, lui, vient d'une sortie).
    readonly property bool mic: Pipewire.linkGroups.values.some(g => g.source && g.target && !g.source.isStream && !g.source.isSink && g.source.audio && g.target.isStream && !/easyeffects|rnnoise|noise|filter|cava|peak|quickshell/i.test(g.target.name))
    readonly property var games: /^(steam_app_.*|gamescope|minecraft.*|.*minecraft [\d.]+.*|lunarclient|badlion.*|retroarch|.*(dolphin-emu|pcsx2|rpcs3|duckstation|ppsspp|mgba|ryujinx|citron|eden|azahar|melonds|snes9x|xemu|cemu).*|osu!?|factorio|stardew.*|terraria.*|celeste.*|hollow.*|supertuxkart|0ad|love|.*\.exe|.*\.x86_64)$/i

    function look() { game_ = Hyprland.toplevels.values.some(w => w.workspace && w.workspace.active && games.test((w.lastIpcObject && w.lastIpcObject.class) || (w.wayland ? w.wayland.appId : "") || "")) }
    Connections {
        target: Hyprland
        enabled: pulse.active
        function onRawEvent(e) { if (e.name === "openwindow" || e.name === "closewindow") Hyprland.refreshToplevels(); if (["openwindow", "closewindow", "workspace"].includes(e.name)) soon.restart() }
    }
    Timer { id: soon; interval: 400; onTriggered: pulse.look() }
    Component.onCompleted: soon.restart()
    Process {
        running: pulse.active
        command: ["python3", Quickshell.shellPath("scripts/pulse.py")]
        stdout: SplitParser {
            onRead: line => {
                const [what, a, b] = line.split(" ")
                if (what === "battery") { const on = b === "Discharging"; if (pulse.battery_ && !on) pulse.plugs++; pulse.charge_ = a / 100; pulse.battery_ = on }
                else if (what === "temp") pulse.temp_ = +a
                else if (what === "camera") pulse.camera = a === "1"
            }
        }
    }
}
