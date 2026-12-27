#version 440
// Explosion atomique : fumée en volume (lancer de rayons), feu intérieur, éclair, ciel, onde de choc, braises et cendres.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; vec2 dims; float qt_Opacity; float time; float spot; };   // dims en pixels, spot : x de l'explosion
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Bourgeonnement en chou-fleur.
float billow(vec3 p, int n) { float s = 0.0, a = 0.55; for (int i = 0; i < n; i++) { s += a * abs(noise(p) * 2.0 - 1.0); p = p * 2.13 + 7.7; a *= 0.48; } return s; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }

float T, G, H, RC, RR, SK, gone;                          // âge, croissance, hauteur du chapeau, rayons, jupe
float capD, stemD, cap;
float shape(vec3 p) {
    float r = length(p.xz);
    vec2 q = vec2(r - RC, (p.y - H) * (p.y > H ? 1.0 : 1.2));
    float ring = length(q) - RR, dome = length(vec3(p.x, (p.y - H - 0.25 * RR) * 1.25, p.z)) - RC * 1.12;
    capD = smin(ring, dome, 0.5);
    float w = 0.36 + 0.20 * G + 0.07 * sin(p.y * 1.7 - T * 0.5) + 0.55 * exp(-p.y * 1.9) + 0.6 * smoothstep(H - 1.5, H, p.y);
    stemD = max(r - w, p.y - H);
    float skirt = length(vec2(r - SK, (p.y - 0.12) * 1.5)) - 0.34 - 0.2 * G;
    stemD = smin(stemD, skirt, 0.55);
    return smin(capD, stemD, 0.35);
}
vec2 rotY(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
// Champ de matière : positif dedans. n : relief des bourgeons (0 au creux), s : distance à la forme lisse.
float field(vec3 p, int oct, out float s, out float n) {
    s = shape(p); n = 0.0; if (s > 0.6 || p.y < 0.0) return -1.0;
    float a = T * 0.42, r = length(p.xz); vec2 q = vec2(r - RC, p.y - H); q = vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y);
    vec2 dir = p.xz / max(r, 0.001);
    float k = smoothstep(-0.25, 0.25, stemD - capD);                                             // le chapeau roule : monte au centre, s'étale en haut, redescend sur les bords ; le pied monte
    if (k > 0.0) n += k * billow(vec3(dir.x * (RC + q.x), q.y, dir.y * (RC + q.x)) * 1.7 + vec3(3.0, 0.0, T * 0.05), oct);
    if (k < 1.0) {
        float low = smoothstep(1.0, 0.45, p.y) * smoothstep(0.5, 1.0, r), m = 0.0;                 // au sol : poussière en boule, sinon filets étirés vers le haut
        if (low < 1.0) m += (1.0 - low) * billow(vec3(rotY(p.xz, p.y * 0.55 - T * 0.12), (p.y - T * 0.5) * 0.62).xzy * 2.3, oct);
        if (low > 0.0) m += low * billow(vec3(p.x, p.y, p.z) * 2.2 - vec3(dir.x, -0.3, dir.y) * T * 0.35, oct);
        n += (1.0 - k) * m;
    }
    cap = k; return -s + (n - 0.36) * mix(0.62, 1.25, k) - gone * mix(0.16, 0.7, k);      // le pied reste d'un seul tenant
}
vec3 fire(float t) { return vec3(smoothstep(0.0, 0.45, t), smoothstep(0.18, 0.95, t) * 0.92, smoothstep(0.6, 1.5, t) * 0.8) * (0.5 + 1.1 * t); }

void main() {
    vec2 px = floor(qt_TexCoord0 * dims); T = max(time, 0.0);
    float quake = 0.09 * smoothstep(0.0, 0.3, T) * exp(-T * 0.33);
    vec2 u = vec2(px.x + 0.5 - spot * dims.x, dims.y - px.y - 0.5) / dims.y * 8.0;                   // 8 unités de haut
    u += quake * vec2(noise(vec3(T * 17.0, 0.0, 0.0)) - 0.5, noise(vec3(0.0, T * 19.0, 5.0)) - 0.5) * 2.0;
    float bayer = fract(dot(mod(px, 4.0), vec2(0.5, 0.25)) + 0.125 * mod(floor(px.x / 2.0) + floor(px.y), 2.0)), grain = hash(px + floor(T * 12.0) * 17.0);
    G = 1.0 - exp(-T * 0.27); H = 0.5 + 5.0 * (1.0 - exp(-T * 0.23)); RC = 0.35 + 1.45 * G; RR = 0.4 + 0.72 * G; SK = 0.8 + 3.3 * G;
    float end = 1.0 - smoothstep(14.5, 18.0, T); gone = smoothstep(12.0, 18.0, T);
    float hot = exp(-max(T - 2.0, 0.0) * 0.17);

    // Ciel qui s'obscurcit, lueur de la boule de feu.
    vec2 c = u - vec2(0.0, H); float dark = smoothstep(1.0, 3.0, T) * end;
    vec3 sky = mix(vec3(0.27, 0.10, 0.05), vec3(0.05, 0.03, 0.06), clamp(u.y / 8.0 + 0.1, 0.0, 1.0)); float sa = 0.74 * dark;
    float halo = exp(-dot(c, c) * 0.09) * hot + 0.55 * exp(-u.y * 1.1 - abs(u.x) * 0.16) * hot;
    vec4 o = vec4(sky * sa, sa); o.rgb += vec3(1.0, 0.45, 0.14) * halo * 0.62 * dark;
    o.a = max(o.a, max(o.r, max(o.g, o.b)));

    // Onde de choc au ras du sol, puis anneaux de condensation autour du pied.
    float wave = 1.6 * max(T - 1.6, 0.0) * 3.1, dw = length(u * vec2(1.0, 5.5)) - wave, wa = 0.8 * exp(-dw * dw * 2.5) + 0.35 * exp(-max(-dw, 0.0) * 1.1) * step(dw, 0.0);
    wa *= (1.0 - smoothstep(3.0, 6.5, T)) * (0.7 + 0.6 * noise(vec3(u * 4.0, T))); o = mix(o, vec4(1.0, 0.88, 0.7, 1.0), clamp(wa * 0.75, 0.0, 1.0));
    float ringA = 0.0, front = 0.0;
    for (int i = 0; i < 2; i++) {
        vec2 v = u - vec2(0.0, H * (i == 0 ? 0.62 : 0.86)); float R = (RC + RR) * (i == 0 ? 1.35 : 1.1) + 0.12 * T, d = length(v * vec2(1.0, 5.0)) - R;
        float a = exp(-d * d * 11.0) * smoothstep(2.0, 3.5, T) * (1.0 - smoothstep(6.0, 10.0, T)) * (0.5 + 0.7 * noise(vec3(u * 3.0, T * 0.6)));
        if (v.y < 0.0) front = max(front, a); else ringA = max(ringA, a);
    }
    o = mix(o, vec4(0.96, 0.92, 0.9, 1.0), ringA * 0.36);

    // Le nuage.
    float far = RC + RR + 0.9, wideR = max(far, SK + 1.1);
    if (T > 0.9 && gone < 1.0 && abs(u.x) < wideR + 0.4 && u.y < H + RR + 1.6) {
        vec3 ro = vec3(0.0, 1.7, -15.0), rd = normalize(vec3(u, 0.0) - ro), L = normalize(vec3(-0.55, 0.62, -0.55));
        float t = 15.0 - wideR - 0.3, stop = 15.0 + wideR + 0.5; t += 0.09 * grain;
        vec3 acc = vec3(0.0); float tr = 1.0, s;
        for (int i = 0; i < 110 && t < stop && tr > 0.03; i++) {
            vec3 p = ro + rd * t; float n, f = field(p, 5, s, n), kc = cap;
            if (f > 0.0) {
                float s1, n1, d = clamp(f * 6.0, 0.0, 1.0), f1 = field(p + L * 0.16, 3, s1, n1), f2 = field(p + L * 0.7, 2, s1, n1);
                float lit = clamp(0.42 + (f - f1) * 2.6, 0.0, 1.0) * (1.0 - 0.75 * clamp(f2 * 1.6, 0.0, 1.0));       // relief éclairé, ombres portées
                float crease = smoothstep(0.12, 0.5, n), top = 0.5 + 0.5 * clamp((p.y - H) / RR, -1.0, 1.0), under = clamp((H - p.y) / RR * 0.55 + 0.55, 0.0, 1.0);
                float age = smoothstep(4.0, 11.0, T);
                vec3 smoke = mix(vec3(0.085, 0.065, 0.085), mix(vec3(0.95, 0.66, 0.47), vec3(0.70, 0.63, 0.60), age), lit * (0.35 + 0.65 * crease)) + vec3(0.10, 0.075, 0.12) * top * crease;
                float heat = hot * 1.75 - 0.72 - 0.42 * (1.0 - kc) + 1.5 * (0.42 - n) + 0.55 * under - 0.45 * top - 0.45 * age * (1.0 - under);      // le feu perce dans les creux et sous le chapeau
                vec3 col = smoke * (1.0 - 0.6 * clamp(heat, 0.0, 1.0)) + vec3(0.85, 0.26, 0.06) * hot * crease * (0.35 * exp(-p.y * 0.8) + 0.3 * under) + fire(clamp(heat, 0.0, 1.6)) * (0.55 + 0.55 * lit);
                float a = 1.0 - exp(-d * 1.5); acc += col * a * tr; tr *= 1.0 - a; t += 0.075;
            } else t += s > 0.6 ? clamp((s - 0.5) * 0.8, 0.09, 1.2) : clamp(-f * 0.3, 0.045, 0.16);
        }
        acc = acc / (1.0 + 0.22 * acc); float keep = mix(1.0, tr < 0.05 ? 0.0 : tr, 1.0 - smoothstep(14.5, 17.8, T));
        o = vec4(acc * (1.0 - keep) / max(1.0 - tr, 0.01) + o.rgb * keep, (1.0 - keep) + o.a * keep);
    }
    o = mix(o, vec4(0.96, 0.92, 0.9, 1.0), front * 0.36);

    // Braises qui montent, cendres qui tombent.
    for (int i = 0; i < 3; i++) {
        float f = float(i), size = 0.55 + 0.25 * f; vec2 v = u + vec2(0.35 * sin(u.y * 1.3 + T + f), -T * (1.1 + 0.5 * f)), g = floor(v / size); float h = hash(g + f * 31.0);
        vec2 e = (fract(v / size) - 0.2 - 0.6 * vec2(hash(g + 5.0), hash(g + 9.0))) * size;
        if (h > 0.72 && max(abs(e.x), abs(e.y)) < 0.018) o = mix(o, vec4(1.0, 0.62 + 0.3 * h, 0.25, 1.0), smoothstep(2.5, 4.0, T) * (1.0 - smoothstep(7.0, 13.0, T)) * step(0.35, fract(h * 9.0 + T * 1.3)) * exp(-abs(u.x) * 0.15));
        v = u + vec2(0.4 * sin(u.y + T * 0.7 + f * 2.0) + 0.12 * T, T * (0.5 + 0.22 * f)); g = floor(v / size); h = hash(g + f * 57.0 + 100.0);
        e = (fract(v / size) - 0.2 - 0.6 * vec2(hash(g + 15.0), hash(g + 19.0))) * size;
        if (h > 0.6 && max(abs(e.x), abs(e.y)) < 0.017) o = mix(o, vec4(vec3(0.62, 0.59, 0.6), 1.0), 0.8 * smoothstep(6.0, 9.0, T) * (1.0 - smoothstep(15.5, 18.0, T)));
    }
    // Teintes réduites et tramées : ça reste du pixel art.
    o.rgb = floor(o.rgb * 15.0 + bayer) / 15.0; o.a = clamp(max(o.a, max(o.r, max(o.g, o.b))), 0.0, 1.0); o.rgb = min(o.rgb, o.a);

    // L'éclair : tout l'écran blanc dès la première image, partout pareil, puis il retombe en jaune.
    float white = 1.0 - smoothstep(2.8, 4.6, T);
    vec3 wc = mix(vec3(1.0), vec3(1.0, 0.86, 0.55), smoothstep(2.4, 4.2, T));
    fragColor = mix(o, vec4(wc, 1.0), white) * qt_Opacity;
}
