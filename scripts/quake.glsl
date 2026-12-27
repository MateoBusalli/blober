#version 300 es
// Séisme : tout l'écran bouge d'un bloc (shader d'écran de Hyprland, voir quake.sh). S'éteint de lui-même après 11 s.
precision highp float;
in vec2 v_texcoord;
layout(location = 0) out vec4 fragColor;
uniform sampler2D tex;
uniform float time;
float h(float n) { return fract(sin(n * 127.1) * 43758.5453) * 2.0 - 1.0; }
float wave(float t, float s) { float i = floor(t), f = fract(t); f = f * f * (3.0 - 2.0 * f); return mix(h(i + s), h(i + 1.0 + s), f); }
void main() {
    float t = time, k = smoothstep(0.0, 0.15, t) * exp(-max(t - 3.6, 0.0) * 0.42) * (1.0 - smoothstep(9.0, 11.0, t));
    vec2 move = vec2(wave(t * 17.0, 0.0) + 0.5 * wave(t * 31.0, 50.0), wave(t * 19.0, 100.0) + 0.5 * wave(t * 29.0, 150.0)) * 0.0085 * k;
    move.y *= 1.6;
    float a = 0.0045 * wave(t * 11.0, 200.0) * k, z = 1.0 - 0.045 * k;      // un peu de roulis ; léger zoom pour cacher les bords
    vec2 r = vec2(1.6, 1.0), p = (v_texcoord - 0.5) * r;
    p = vec2(cos(a) * p.x - sin(a) * p.y, sin(a) * p.x + cos(a) * p.y) / r * z + 0.5 + move;
    fragColor = texture(tex, k > 0.0 ? clamp(p, 0.0, 1.0) : v_texcoord);
}
