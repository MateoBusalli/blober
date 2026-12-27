.pragma library
// Que se passe-t-il à l'écran ? Déduit des lecteurs (MPRIS) et des titres de fenêtres, sans regarder l'image.
// players : [{ app, title, artist, album, url, length, playing }] ; windows : [{ cls, title, visible, box }]
// Rend { kind: "" | "musique" | "video", paused, box }.
var BROWSER = /firefox|brave|chrom|zen|librewolf|vivaldi|opera|edge|helium|epiphany/i
var VIDEO_APP = /^(mpv|vlc|celluloid|totem|haruna|smplayer|stremio|jellyfin|plex|kodi|io\.github\.celluloid|org\.videolan)/i
var VIDEO_SITE = /netflix|prime video|disney\+|twitch|crunchyroll|\bmax\b|hbo|canal\+|mycanal|arte(\.tv|\b)|apple tv|paramount\+|\badn\b|vimeo|dailymotion|france\.?tv|tf1|m6\+|molotov|plex|jellyfin|stremio|letterboxd player/i
var MUSIC_SITE = /youtube music|music\.youtube|spotify|soundcloud|deezer|bandcamp|tidal|apple music|music\.apple|qobuz|mixcloud/i
var SONG = /official (music )?(video|audio|visuali[sz]er)|clip officiel|audio officiel|\blyrics?\b|paroles|\b(feat|ft)\b\.?|full album|album complet|playlist|\blo-?fi\b|remix|\bdj set\b|boiler room|vevo|- topic$|instrumental|\bost\b|soundtrack|nightcore/i
var AUDIO_FILE = /\.(mp3|flac|ogg|opus|m4a|wav|aac|wma)(\?|$)/i

function has(title, part) { const p = String(part || "").trim().slice(0, 40).toLowerCase(); return p.length > 2 && String(title).toLowerCase().includes(p) }

function judge(p, windows) {
    const app = String(p.app || ""), name = `${p.title || ""} ${p.artist || ""}`, short = p.length > 0 && p.length < 8
    if (short) return null                                                       // bruit de notification, gif
    if (!BROWSER.test(app)) {
        const w = windows.find(o => o.visible && (o.cls.toLowerCase().includes(app.toLowerCase()) || VIDEO_APP.test(o.cls)))
        if (!VIDEO_APP.test(app)) return { kind: "musique" }
        if (AUDIO_FILE.test(p.url || "") || AUDIO_FILE.test(p.title || "")) return { kind: "musique" }
        return w ? { kind: "video", box: w.box } : null
    }
    const tabs = windows.filter(o => BROWSER.test(o.cls)), url = p.url || ""
    const tab = tabs.find(o => o.visible && has(o.title, p.title)) || tabs.find(o => o.visible && VIDEO_SITE.test(o.title) && !tabs.some(x => has(x.title, p.title)))
    if (MUSIC_SITE.test(url) || (tab && MUSIC_SITE.test(tab.title)) || p.album || SONG.test(name) || (tab && !VIDEO_SITE.test(tab.title) && SONG.test(tab.title))) return { kind: "musique" }
    return tab ? { kind: "video", box: tab.box } : null                          // vidéo dans un onglet ou un bureau caché : rien à regarder
}
function guess(players, windows) {
    let found = null
    for (const playing of [true, false]) {
        const seen = players.filter(p => p.playing === playing).map(p => judge(p, windows)).filter(o => o)
        found = seen.find(o => o.kind === "video") || seen[0]
        if (found) return { kind: found.kind, paused: !playing, box: found.box || null }
        if (playing) {                                                           // lecteur vidéo sans MPRIS (mpv nu)
            const w = windows.find(o => o.visible && VIDEO_APP.test(o.cls) && !AUDIO_FILE.test(o.title) && !players.some(p => VIDEO_APP.test(p.app)))
            if (w) return { kind: "video", paused: false, box: w.box }
        }
    }
    return { kind: "", paused: false, box: null }
}
