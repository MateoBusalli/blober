#version 440
// Il a gonflé jusqu'à couvrir l'écran et te cherche aux jumelles. Tout est dessiné sur une grille de gros pixels.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    vec4 box;           // le corps : centre et demi-taille, en cases
    vec4 face;          // centre du visage, taille d'une unité en cases, penché
    vec4 look;          // regard x, y (-1 à 1), paupières (1 : fermées), jumelles (1 : devant les yeux, 0 : tombées)
    float qt_Opacity;
    vec2 dims;          // taille de l'image, en cases
    float time;
    float wobble;
    float shock;        // 1 : il t'a trouvé
    float bang;         // point d'exclamation, 0 à 1
};
const vec3 INK = vec3(34, 50, 74), WHITE = vec3(246, 250, 250);
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
float rbox(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
// Lui, sans les jumelles : la gelée et le visage. Les verres regardent ce même dessin, de plus près.
float himself(vec2 g, vec2 f, out vec3 c, out float a) {                 // g : case de la gelée, f : case du visage
    float S = face.z; c = vec3(0.0); a = 0.0;
    // --- la gelée
    vec2 p = g - box.xy, w = vec2(sin(g.y * 0.09 + time * 5.0) + 0.6 * sin(g.y * 0.036 - time * 3.1), sin(g.x * 0.07 + time * 4.3) + 0.6 * sin(g.x * 0.03 - time * 3.7)) * wobble;
    float d = rbox(p, box.zw + w * sign(p), min(10.0, box.z * 0.3));
    if (d < 0.0) {
        float low = (p.y + box.w) / (2.0 * box.w);
        c = vec3(82, 128, 150); a = 0.95;
        if (low > 0.72 + 0.014 * sin(g.x * 0.05 + time * 0.6) + 0.01 * sin(g.x * 0.021 - time * 0.4)) c = vec3(66, 101, 126);
        if (low < 0.2 + 0.01 * sin(g.x * 0.04 - time * 0.5) + 0.008 * sin(g.x * 0.016 + time * 0.3)) c = vec3(106, 155, 170);
        bool lit = p.x + p.y * 1.4 < 0.0;
        for (int i = 0; i < 10; i++) {                   // bulles
            float s = fract(sin(float(i) * 78.2) * 4375.5), v = fract(s * 7.3 + time * (0.014 + 0.014 * s)), r = 2.0 + 3.5 * fract(s * 13.0);
            float e = length(g - floor(vec2(box.x + box.z * (2.0 * fract(s * 31.7) - 1.0) + 2.0 * sin(time * 0.7 + s * 9.0), box.y + box.w * (1.0 - 2.0 * v))) - 0.5);
            if (e < r && d < -4.0) c = e > r - 1.1 ? vec3(136, 188, 196) : c * 1.05;
        }
        if (d > -1.0) { c = INK; a = 1.0; } else if (d > -2.5) c = lit ? vec3(168, 218, 218) : vec3(66, 101, 126);
    }
    // --- visage, en unités : les yeux à 12 du centre
    vec2 q = rot(f - face.xy, -face.w) / S; float sd = q.x < 0.0 ? -1.0 : 1.0, m = abs(q.x);
    if (d < 0.0) {
        float wide = mix(6.4, 9.6, shock), high = wide * (1.0 - 0.97 * look.z); vec2 e = vec2(q.x - 12.0 * sd, q.y);
        float r = length(e / vec2(wide, max(high, 0.5)));
        if (r < 1.0) {
            vec2 k = e - vec2(look.x * 1.9, look.y * 1.9) * (1.0 - shock); float pupil = mix(2.8, 2.1, shock);
            c = r > 1.0 - 1.1 / wide || high < 1.2 ? INK : length(k) < pupil ? INK : WHITE; a = 1.0;
            if (high > 3.0 && length(k + vec2(0.9)) < 0.75) c = WHITE;
        }
        float by = mix(-14.6, -17.5, shock) - (1.0 - pow((m - 12.0) / 6.0, 2.0)) * mix(0.8, 2.6, shock) + (sd > 0.0 && shock < 0.5 ? -1.2 : 0.0);
        if (abs(m - 12.0) < 5.6 && abs(q.y - by) < 0.75) { c = INK; a = 1.0; }
        // bouche : un petit trait blasé, ou un grand O
        vec2 b = q - vec2(0.0, 17.5);
        if (shock < 0.4) { if (abs(b.x) < 4.0 && abs(b.y - 0.05 * b.x * sin(time)) < 0.6) { c = INK; a = 1.0; } }
        else { float t = length(b / vec2(3.6, 4.8 * shock)); if (t < 1.0) { c = t < 0.82 && b.y > 1.6 ? vec3(200, 78, 86) : INK; a = 1.0; } }
    }
    return d;
}
void main() {
    // La grille de pixels du visage voyage avec lui : il glisse au pixel d'écran près, au lieu de sauter de case en case.
    vec2 at = qt_TexCoord0 * dims, still = floor(at) + 0.5, ride = fract(face.xy + vec2(look.x * 1.5, look.y * 1.3) * face.z * step(0.02, look.w)), g = floor(at - ride) + 0.5 + ride; vec3 c, behind; float a, S = face.z, o = 0.55 / max(S, 0.5) + 0.35, up = look.w, fall = (1.0 - up) * 60.0;
    vec2 q = rot(g - face.xy, -face.w) / S; float d = himself(still, g, c, a);
    // --- jumelles : deux gros tubes, l'oeil derrière chaque verre
    vec2 j = q - vec2(look.x * 1.5, look.y * 1.3 + fall); float n = abs(j.x), js = j.x < 0.0 ? -1.0 : 1.0;
    if (up > 0.02) {
        vec2 l = vec2(j.x - 12.0 * js, j.y), back = l + vec2(look.x * 2.6, 1.6 + look.y * 1.8);     // le corps du tube part derrière, à l'opposé du regard
        float bar = rbox(j - vec2(0.0, 0.6), vec2(4.6, 3.4), 1.0), tube = min(length(back) - 10.2, length(l) - 11.4), whole = min(bar, tube);
        if (whole < 0.0) {
            float r = length(l), an = atan(l.y, l.x); a = 1.0;
            c = whole > -o ? vec3(20, 21, 30) : back.x * 0.5 + back.y < -5.0 ? vec3(72, 72, 82) : vec3(44, 45, 58);
            if (bar < tube && bar < -o) c = abs(j.y - 0.6) < 1.0 ? vec3(98, 98, 106) : vec3(58, 58, 69);
            if (r < 11.4) {
                float s = cos(an + 2.3);                                   // cerclage en métal, éclairé d'en haut à gauche
                c = r > 11.4 - o ? vec3(20, 21, 30) : s > 0.75 ? vec3(222, 226, 232) : s > 0.1 ? vec3(178, 182, 190) : vec3(122, 126, 136);
                if (r < 9.4) c = vec3(29, 30, 42);
                if (r < 8.8) {                                          // grossi 1,6 fois autour du centre du verre, comme sa loupe
                    float skip; vec2 z = face.xy + rot((q - l) + l / 1.6, face.w) * S; himself(z, z, behind, skip); c = r > 8.0 ? behind * 0.86 : behind;
                    float gl = l.x + l.y; if (abs(gl + 7.4) < 1.0 || abs(gl + 4.6) < 0.45) c = mix(c, vec3(255.0), 0.55);
                }
            }
        }
    }
    // --- bras : deux tentacules courts qui sortent de la gelée, s'arrondissent et s'enroulent sur les tubes
    if (up > 0.02 && n > 16.0 && d < 0.0) {
        vec2 h = vec2(n, j.y), A = vec2(33.0, 23.0), B = vec2(42.5 + 0.5 * sin(time * 1.3 + js), 5.0), C = vec2(30.0, -1.5), D = vec2(22.3, 4.6 + 0.3 * sin(time * 1.7 + js)), last = A, way = vec2(0.0); float arm = 1e3, at = 0.0, wide = 1.0;
        for (int i = 1; i <= 26; i++) {
            float t = float(i) / 26.0, k = 1.0 - t; vec2 z = k * k * k * A + 3.0 * k * k * t * B + 3.0 * k * t * t * C + t * t * t * D, e = z - last; float f = clamp(dot(h - last, e) / dot(e, e), 0.0, 1.0), u = (float(i) - 1.0 + f) / 26.0;
            float R = mix(4.5, 3.0, u) + 4.0 * exp(-u * 9.0); vec2 v = h - last - e * f; float l = length(v) - R;     // évasé à la racine, plus fin au bout
            if (l < arm) { arm = l; at = u; way = v / R; wide = R; }
            last = z;
        }
        float born = smoothstep(0.06, 0.34, at), lit = dot(vec2(way.x * js, way.y), vec2(-0.5, -0.86)), deep = length(way);
        if (arm >= 0.0 && arm < 1.8 && way.y > 0.35 && at > 0.16) c *= 0.84;                                  // ombre portée
        if (arm < 0.0) {
            vec3 skin = lit > 0.52 && lit < 0.78 && at > 0.30 && at < 0.93 ? vec3(168, 218, 218) : lit > 0.12 ? vec3(124, 175, 186) : lit > -0.42 ? vec3(106, 155, 170) : vec3(84, 130, 151);
            float veil = floor(born * 4.0 + 0.5 * mod(g.x + g.y, 2.0)) / 4.0; c = mix(c, skin, min(veil, 1.0));       // la racine se fond dans le corps
            if (arm > -o && at > 0.20) c = INK;
            if (veil > 0.0) a = max(a, 0.97);
        }
    }
    // --- le chapeau, tout en haut
    vec2 t = rot(vec2(g.x - face.x, g.y - max(box.y - box.w, 0.0) - 1.6 * S), -face.w * 0.6 - 0.05) / S; t.y += shock * 1.5 * abs(sin(time * 20.0)) + 2.0 * bang * (1.0 - bang) * 6.0;
    float brim = length(vec2(t.x, t.y - 0.05 * abs(t.x)) / vec2(27.0, 4.6)) - 1.0, crown = rbox(t - vec2(0.0, -10.0), vec2(15.5 - 0.12 * (-t.y), 10.0), 5.0); crown = max(crown, 3.4 - length((t - vec2(0.0, -21.5)) / vec2(1.6, 1.0)));
    if (brim < 0.0 || crown < 0.0) {
        a = 1.0; bool edge = max(-brim * 4.6, -crown) < o;
        c = edge ? vec3(20, 21, 30) : brim < 0.0 && t.y > -1.6 ? (t.y < 0.4 ? vec3(72, 72, 82) : vec3(44, 45, 58)) : t.y > -6.0 ? vec3(29, 30, 42) : t.x + t.y * 0.4 < -9.0 ? vec3(72, 72, 82) : vec3(58, 58, 69);
    }
    // --- un petit « ! » à la tempe
    if (bang > 0.0) {
        vec2 b = (rot(g - face.xy - vec2(28.5, -13.0) * S, -0.24)) / (S * 0.52 * bang * (1.0 + 0.25 * sin(bang * 3.14159)));
        float e = min(max(abs(b.x) - 2.3 + 0.075 * (b.y + 11.0), abs(b.y + 3.0) - 8.0), length(b - vec2(0.0, 9.6)) - 2.3);
        if (e < 1.5) { c = e > 0.0 ? vec3(29, 30, 42) : b.x < -0.6 ? vec3(255, 246, 196) : vec3(253, 214, 96); a = 1.0; }
    }
    fragColor = vec4(c / 255.0 * a, a) * qt_Opacity;
}
