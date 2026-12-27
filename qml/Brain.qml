import QtQuick
import Quickshell
import Quickshell.Io

// Discussion via une API compatible OpenAI (Ollama en local, Groq, etc. : voir config.json).
Item {
    id: brain
    property bool busy: false
    property bool speaking: false
    property string answer: ""
    property string error: ""
    property var history: []
    property var request: null

    FileView {
        path: Quickshell.shellPath("config.json")
        blockLoading: true
        watchChanges: true
        onFileChanged: reload()
        JsonAdapter {
            id: config
            property string url
            property string model
            property string keyEnv
            property string persona
        }
    }

    function parse(raw) {
        let text = ""
        for (const line of raw.split("\n")) {
            if (!line.startsWith("data: ") || line.includes("[DONE]")) continue
            try { text += JSON.parse(line.slice(6)).choices[0]?.delta?.content ?? "" } catch (e) {}
        }
        return text.trim()
    }

    function ask(question) {
        if (busy || !question.trim()) return
        busy = true; speaking = false; answer = ""; error = ""
        const messages = [...history, { role: "user", content: question.trim() }]
        const now = new Date().toLocaleString(Qt.locale("fr_FR"), "dddd d MMMM yyyy, HH:mm")
        const xhr = new XMLHttpRequest()
        request = xhr
        xhr.onreadystatechange = () => {
            if (xhr !== brain.request) return
            if (xhr.readyState === XMLHttpRequest.LOADING && xhr.status === 200) {
                const text = parse(xhr.responseText)
                if (text) { answer = text; speaking = true }
            } else if (xhr.readyState === XMLHttpRequest.DONE) {
                if (xhr.status === 200) answer = parse(xhr.responseText)
                if (xhr.status === 200 && answer) history = [...messages, { role: "assistant", content: answer }].slice(-12)
                else error = xhr.status ? "Mon indic refuse de parler (erreur " + xhr.status + ")."
                                        : "Mon indic ne répond pas. L'IA est bien lancée ?"
                busy = false; speaking = false; request = null
            }
        }
        xhr.open("POST", config.url)
        xhr.setRequestHeader("Content-Type", "application/json")
        const key = Quickshell.env(config.keyEnv)
        if (key) xhr.setRequestHeader("Authorization", "Bearer " + key)
        xhr.send(JSON.stringify({
            model: config.model, stream: true, temperature: 0.7, max_tokens: 300,
            messages: [{ role: "system", content: config.persona + " Nous sommes le " + now + "." }, ...messages]
        }))
    }
}
