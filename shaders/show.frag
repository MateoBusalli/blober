#version 440
// Derrière lui : rayons illuminati (kind 0) ou faisceaux des projecteurs du DJ (kind 1), à la taille de ses pixels.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; vec2 dims; vec2 spot; float qt_Opacity; float cell; float time; float power; vec4 lamps; vec4 glow; float kind; float beat; float hue; };
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec4 rays(vec2 p, float t) {
    float r = length(p), a = atan(p.y, p.x) + t * 0.25, k = 1.0 - r / 230.0; if (k <= 0.0) return vec4(0.0);
    float s = abs(fract(a * 14.0 / 6.28318) - 0.5) * 2.0, on = step(0.52, s) * (0.6 + 0.4 * step(0.8, s));
    float v = on * k * 0.75 * step(34.0, r);
    float a2 = atan(p.y, p.x) - t * 0.5;                  // deux cercles gravés qui tournent
    if (abs(r - 92.0) < 0.9 || abs(r - 108.0) < 0.9) v = 0.85;
    if (r > 95.0 && r < 105.0 && fract(a2 * 30.0 / 6.28318) < 0.35 + 0.3 * step(0.5, hash(vec2(floor(a2 * 30.0 / 6.28318), 1.0)))) v = 0.75;
    v = floor(v * power * 7.0 + 0.5) / 7.0; return vec4(vec3(1.0, 0.86, 0.36), 1.0) * v;
}
vec3 neon(float i) { if (i > 99.0) return vec3(1.0, 0.98, 0.92); int k = int(mod(i, 5.0)); return (k == 0 ? vec3(255, 70, 170) : k == 1 ? vec3(70, 220, 255) : k == 2 ? vec3(255, 220, 70) : k == 3 ? vec3(90, 240, 130) : vec3(160, 96, 255)) / 255.0; }
vec4 lights(vec2 p, float t) {
    if (p.y < -2.0 || p.y > 190.0) return vec4(0.0);
    vec4 o = vec4(0.0);
    for (int i = 0; i < 4; i++) {
        float f = float(i), a = lamps[i], g = glow[i]; if (g < 0.03) continue;
        vec2 q = p - vec2((f - 1.5) * 28.0, 85.1), d = vec2(sin(a), -cos(a)); float u = dot(q, d), v = abs(q.x * d.y - q.y * d.x), w = 4.5 + u * 0.12;
        if (u < 7.0 || v > w) continue;
        float k = (1.0 - u / mix(125.0, 88.0, smoothstep(-0.2, 0.5, d.y))) * (v < w * 0.5 ? 0.62 : 0.30) * g * power;
        k = floor(k * 9.0 + 0.5 * step(0.5, fract((p.x + p.y) * 0.5)) + 0.25) / 9.0;      // tramé
        vec4 l = vec4(neon(f + hue), 1.0) * max(k, 0.0); o = l + o * (1.0 - l.a);
    }
    return o;
}
void main() {
    vec2 p = floor((qt_TexCoord0 * dims - spot) / cell) + 0.5; p.y = -p.y;
    fragColor = (kind > 0.5 ? lights(p, time) : rays(p, time)) * qt_Opacity;
}
