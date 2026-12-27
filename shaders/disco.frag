#version 440
// Plein disco : filtre de couleur en rythme, boule à facettes, huit projecteurs au plafond, confettis. Calculé en petit (Disco.qml), agrandi en gros pixels.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; vec2 dims; float qt_Opacity; float time; vec4 aimA; vec4 aimB; vec4 onA; vec4 onB; float power; float beat; float hue; float flash; };
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 neon(float i) { int k = int(mod(i, 6.0)); return (k == 0 ? vec3(255, 70, 170) : k == 1 ? vec3(70, 220, 255) : k == 2 ? vec3(255, 200, 60) : k == 3 ? vec3(160, 96, 255) : k == 4 ? vec3(90, 240, 130) : vec3(255, 110, 70)) / 255.0; }
vec3 wheel(float h) { float f = fract(h) * 6.0, i = floor(f); return mix(neon(i), neon(i + 1.0), smoothstep(0.0, 1.0, f - i)); }
void main() {
    vec2 p = floor(qt_TexCoord0 * dims) + 0.5; float grain = mod(floor(p.x) + floor(p.y), 2.0), k = clamp(power, 0.0, 1.0), sink = 34.0 * (1.0 - k);
    // filtre : la couleur tourne à chaque temps, et s'éclaircit quand il tape
    vec2 v = qt_TexCoord0 - vec2(0.5, 0.6); float edge = smoothstep(0.15, 0.75, length(v));
    vec3 wash = wheel(hue + 0.16 * v.x); float a = k * (0.66 + 0.20 * edge - 0.10 * beat); wash = max(wash * 1.25 - 0.22, 0.0);
    vec4 o = vec4(wash * (0.24 + 0.16 * beat + 0.06 * edge) * k, a);
    vec2 ball = vec2(floor(dims.x * 0.5), 40.0 - 2.4 * sink), d = p - ball; float r = length(d), R = 17.0;
    // éclats de la boule, qui tournent sur tout l'écran
    if (r > R + 6.0) {
        float ring = log(r / R) * 4.6, n = floor(ring), u = atan(d.y, d.x) / 6.28318 * 24.0 + time * (mod(n, 2.0) > 0.5 ? 0.55 : 0.8), s = floor(u);
        vec2 q = vec2(fract(u) - 0.5, (fract(ring) - 0.5) * 0.85); float h = hash(vec2(mod(s, 24.0), n));
        if (h > 0.42 && length(q) < 0.17 + 0.07 * beat) o.rgb += mix(vec3(1.0), wheel(h * 3.0 + hue), 0.55) * k * (0.30 + 0.22 * beat) * (length(q) < 0.11 ? 1.0 : 0.55);
    }
    // projecteurs du plafond
    float roof = 13.0 - sink;
    for (int i = 0; i < 8; i++) {
        float f = float(i), g = (i < 4 ? onA[i] : onB[i - 4]) * k, t = i < 4 ? aimA[i] : aimB[i - 4]; if (g < 0.03) continue;
        vec2 q = p - vec2(floor((f + 0.5) / 8.0 * dims.x), roof), dir = vec2(sin(t), cos(t)); float u = dot(q, dir), w = abs(q.x * dir.y - q.y * dir.x), W = 3.5 + u * 0.085;
        if (u < 3.0 || w > W) continue;
        float l = (1.0 - u / (dims.y * 1.12)) * (w < W * 0.45 ? 0.62 : 0.32) * g; l = floor(l * 9.0 + 0.5 * grain + 0.25) / 9.0;
        o.rgb += neon(f + floor(hue * 6.0)) * max(l, 0.0); o.a = max(o.a, 0.5 * l);
    }
    // confettis
    vec2 c = p + vec2(5.0 * sin(p.y * 0.05 + time), -time * 26.0), id = floor(c / 15.0), at = c - id * 15.0; float h = hash(id);
    if (h > 0.70) { vec2 z = 3.0 + 9.0 * vec2(hash(id + 3.1), hash(id + 7.7)); float turn = sin(time * 7.0 + h * 60.0); if (abs(at.x - z.x) < 1.0 && abs(at.y - z.y) < 0.4 + abs(turn)) o = mix(o, vec4(neon(floor(h * 97.0)) * (0.75 + 0.25 * turn), 1.0), smoothstep(0.7, 1.0, k)); }
    o.rgb += vec3(1.0, 0.95, 0.9) * flash * 0.35 * k;
    // structure : poutre, têtes des projecteurs
    float y = p.y + sink; const vec3 INK = vec3(20, 18, 26) / 255.0;
    if (y < 8.0) { bool bar = y < 2.0 || y > 6.0 || mod(p.x + (mod(floor(p.x / 8.0), 2.0) < 0.5 ? y : -y), 8.0) < 1.5; if (bar) o = vec4(y < 1.0 || (y > 6.0 && y < 7.0) ? vec3(0.42, 0.41, 0.48) : vec3(0.22, 0.21, 0.27), 1.0); }
    for (int i = 0; i < 8; i++) {
        float f = float(i), t = i < 4 ? aimA[i] : aimB[i - 4], g = i < 4 ? onA[i] : onB[i - 4]; vec2 q = p - vec2(floor((f + 0.5) / 8.0 * dims.x), roof), e = vec2(sin(t), cos(t)), z = vec2(q.x * e.y - q.y * e.x, dot(q, e));
        if (abs(z.x) < 5.0 && abs(z.y) < 6.0) o = vec4(abs(z.x) > 4.0 || abs(z.y) > 5.0 ? INK : z.y > 3.0 ? mix(neon(f + floor(hue * 6.0)) * 0.5, vec3(1.0, 0.98, 0.92), clamp(g, 0.0, 1.0)) : z.x < -1.5 ? vec3(0.40, 0.39, 0.46) : vec3(0.27, 0.26, 0.32), 1.0);
    }
    // boule à facettes
    if (abs(d.x) < 1.0 && d.y < -R) o = vec4(vec3(0.5, 0.5, 0.56), 1.0);
    if (r < R + 1.0) {
        if (r > R) o = vec4(INK, 1.0);
        else {
            vec3 n = vec3(d.x, d.y, sqrt(max(R * R - r * r, 0.0))) / R; float la = asin(n.y) * 5.4, rows = floor(la), lo = (atan(n.x, n.z) + time * 0.8) * (5.4 * cos((rows + 0.5) / 5.4)), col = floor(lo);
            float lit = 0.34 + 0.55 * max(0.0, dot(n, normalize(vec3(-0.5, -0.6, 0.65)))), s = hash(vec2(col, rows) + floor(time * 2.5)); vec3 m = mix(vec3(0.80, 0.84, 0.95), wheel(s + hue), 0.45) * lit;
            if (s > 0.80) m = vec3(1.0); if (fract(la) < 0.16 || fract(lo) < 0.16) m *= 0.55;
            o = vec4(floor(m * 7.0 + 0.5) / 7.0, 1.0);
        }
    }
    vec2 s1 = abs(d - vec2(-7.0, -8.0)); if (min(s1.x, s1.y) < 0.6 && max(s1.x, s1.y) < 3.0 + 5.0 * beat) o = vec4(1.0);
    fragColor = min(vec4(o.rgb, max(o.a, max(o.r, max(o.g, o.b)))), 1.0) * qt_Opacity;
}
