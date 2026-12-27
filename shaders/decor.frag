#version 440
// Mobilier en volume : 1 set de DJ (platines, enceintes, portique), 2 canapé rouge, 3 bureau (sound.x : 0 il code, 1 plantage, 2 ça compile ; sound.y : avancement). Même caméra et même codage que body.frag ;
// ink.frag garde, à chaque pixel, ce qui est le plus proche.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    vec4 seat;          // x, sol, orientation, taille (0 : rangé)
    vec4 hat;           // x, y, angle, échelle : le casque audio s'y accroche
    vec4 sound;         // temps fort, volume, couleur du moment, élan des platines
    vec4 lamps;         // angle de chaque projecteur
    vec4 glow;          // et sa force
    float qt_Opacity;
    float size;
    float time;
    float kind;
};
const float PITCH = 0.2;
const int RED = 19, YELLOW = 22, BROWN = 25, WHITE = 28, METAL = 40, BLACK = 43, SOFA = 46;
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float box(vec3 q, vec3 b, float r) { vec3 d = abs(q) - b + r; return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0) - r; }
float cylY(vec3 q, float r, float h) { vec2 d = vec2(length(q.xz) - r, abs(q.y) - h); return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float segment(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 ba = b - a; float h = clamp(dot(p - a, ba) / dot(ba, ba), 0.0, 1.0); return length(p - a - ba * h) - mix(ra, rb, h); }
const float SLOPE = 0.5;
int gPart, gRamp; vec3 gQ;
void put(inout float d, float e, int part, int ramp, vec3 q) { if (e < d) { d = e; gPart = part; gRamp = ramp; gQ = q; } }

float dj(vec3 q, vec3 p) {
    float d = 1e3; vec3 m = vec3(abs(q.x), q.yz);
    // table inclinée vers nous
    float top = dot(q.yz - vec2(24.0, 23.5), normalize(vec2(1.0, SLOPE)));
    put(d, max(box(q - vec3(0.0, 12.0, 33.0), vec3(46.0, 13.0, 9.5), 1.0), top), 1, BLACK, q);
    vec3 t = vec3(q.x, rot(q.yz - vec2(19.2, 33.0), -atan(SLOPE)));           // repère du plateau
    vec3 k = vec3(abs(t.x) - 25.0, t.yz);
    put(d, cylY(k - vec3(0.0, 0.8, 0.0), 9.6, 0.9) - 0.2, 2, BLACK, vec3(t.x - 25.0 * sign(t.x), t.yz));
    put(d, cylY(k - vec3(0.0, 2.2, 0.0), 0.8, 1.0), 0, METAL, k);
    put(d, segment(k, vec3(10.5, 2.4, -9.0), vec3(5.5, 2.4, 2.0), 0.8, 1.0), 0, METAL, k);
    put(d, box(t - vec3(0.0, 1.0, 0.0), vec3(9.0, 1.2, 9.4), 0.5), 3, METAL, t);
    // enceintes
    vec3 s = m - vec3(65.0, 24.0, 8.0);
    put(d, box(s, vec3(13.0, 24.0, 11.0), 1.5), 4, BLACK, s);
    put(d, length((s - vec3(0.0, -8.0, 9.5 + 1.6 * sound.x)) / vec3(1.0, 1.0, 0.5)) - 5.0, 5, METAL, s);
    // portique et projecteurs
    vec3 g = q - vec3(0.0, 0.0, -34.0); vec3 a = vec3(abs(g.x), g.yz);
    put(d, max(length(a.xz - vec2(60.0, 0.0)) - 1.7, abs(a.y - 44.0) - 44.0), 6, METAL, g);
    put(d, max(length(g.yz - vec2(88.0, 0.0)) - 1.9, a.x - 62.0), 6, METAL, g);
    put(d, box(a - vec3(60.0, 1.0, 0.0), vec3(8.0, 1.2, 8.0), 0.5), 0, BLACK, g);
    float id = clamp(floor(g.x / 28.0 + 2.0), 0.0, 3.0); vec3 l = g - vec3((id - 1.5) * 28.0, 80.0, 0.0);
    put(d, max(abs(length(l.xy) - 7.0) - 0.7, max(abs(l.z) - 1.0, -l.y)), 0, BLACK, l);
    l.xy = rot(l.xy, -lamps[int(id)]);
    put(d, max(segment(l, vec3(0.0, 4.0, 0.0), vec3(0.0, -6.0, 0.0), 4.0, 5.6), -l.y - 8.0), 7, BLACK, vec3(id, l.yz));
    // casque audio, par-dessus le chapeau
    vec3 h = vec3(rot(p.xy - hat.xy, -hat.z), p.z) / hat.w; vec3 c = vec3(abs(h.x), h.yz);
    float band = length(vec2(length((h.xy - vec2(0.0, 1.0)) / vec2(1.0, 0.92)) - 26.5, max(abs(h.z) - 1.6, 0.0))) - 1.1;
    put(d, max(band, 1.0 - h.y) * hat.w, 0, METAL, h);
    put(d, (segment(c, vec3(26.5, 1.0, 0.0), vec3(25.0, -10.0, 0.0), 1.2, 1.2)) * hat.w, 0, METAL, h);
    put(d, (cylY((c - vec3(24.5, -13.0, 0.0)).yxz, 7.0, 2.2) - 0.8) * hat.w, 8, RED, c);
    return d;
}
float sofa(vec3 q) {
    float d = 1e3; vec3 m = vec3(abs(q.x), q.yz);
    // dossier capitonné, vu de derrière
    vec3 b = q - vec3(0.0, 13.0, 29.0);          // jusqu'au sol : rien de lui ne dépasse dessous
    float puff = 0.55 * cos(b.x * 0.42) * cos((b.y - 1.0) * 0.45);
    put(d, box(b, vec3(45.0, 13.5, 5.5), 3.5) - puff, 10, SOFA, b);
    put(d, segment(vec3(m.x, q.yz), vec3(0.0, 25.5, 28.0), vec3(36.5, 25.5, 28.0), 4.2, 4.2), 0, SOFA, q);
    put(d, box(m - vec3(43.0, 11.0, 10.0), vec3(6.5, 11.0, 21.0), 4.0), 0, SOFA, q);          // accoudoirs
    put(d, segment(m, vec3(43.0, 21.5, -8.0), vec3(43.0, 21.5, 27.0), 6.2, 6.2), 0, SOFA, q);
    put(d, box(m - vec3(18.0, 9.0, 4.0), vec3(18.5, 4.5, 21.0), 2.5), 0, SOFA, q);             // assise
    put(d, segment(vec3(m.x, q.y, abs(q.z - 10.0)), vec3(41.0, 4.0, 18.0), vec3(43.0, 0.5, 20.0), 2.2, 1.4), 0, BROWN, q);
    // gobelet et paille sur l'accoudoir
    vec3 c = q - vec3(-43.0, 33.0, 4.0);
    put(d, (length(c.xz) - 4.3 - 0.1 * c.y > abs(c.y) - 6.0 ? length(c.xz) - 4.3 - 0.1 * c.y : abs(c.y) - 6.0) * 0.95, 11, WHITE, c);
    put(d, segment(c, vec3(0.5, 5.0, 0.0), vec3(2.5, 13.0, 0.0), 0.7, 0.7), 0, RED, c);
    return d;
}
const float LID = 0.3;                                   // écran incliné vers nous
float desk(vec3 q) {
    float d = 1e3; vec3 m = vec3(abs(q.x), q.yz);
    put(d, box(q - vec3(0.0, 16.5, 38.0), vec3(39.0, 1.5, 13.0), 0.6), 20, BROWN, q);
    put(d, box(q - vec3(0.0, 8.5, 47.5), vec3(35.0, 7.0, 0.8), 0.2), 21, BROWN, q);              // il est assis derrière : on voit le dos du bureau, plein
    put(d, box(m - vec3(35.5, 8.0, 38.0), vec3(1.6, 8.0, 11.0), 0.4), 0, BROWN, q);
    put(d, box(q - vec3(26.0, 8.0, 36.0), vec3(9.0, 8.0, 9.5), 0.6), 27, BROWN, q);             // caisson, tiroirs vers lui
    // laptop : clavier vers lui, dos de l'écran vers nous
    vec3 b = q - vec3(-2.0, 18.7, 35.5); put(d, box(b, vec3(14.0, 0.8, 9.0), 0.4), 22, METAL, b);
    vec3 l = q - vec3(-2.0, 19.2, 44.5); l.yz = rot(l.yz, -LID); put(d, box(l - vec3(0.0, 8.0, 0.0), vec3(14.0, 8.2, 0.7), 0.4), 23, METAL, l);
    // tasse et canard en plastique : on lui explique le bug
    vec3 c = q - vec3(-28.0, 21.6, sound.z > 0.5 ? 400.0 : 40.0);          // pendant une séance, le minuteur prend sa place
    put(d, max(cylY(c, 3.6, 3.8), -cylY(c - vec3(0.0, 1.2, 0.0), 2.8, 3.8)), 0, WHITE, c); put(d, length(vec2(length(c.xy - vec2(-4.0, 0.0)) - 2.0, c.z)) - 0.7, 0, WHITE, c);
    put(d, cylY(c - vec3(0.0, 1.6, 0.0), 3.0, 0.6), 0, BROWN, c);
    vec3 k = q - vec3(27.0, 20.4, 40.0);
    put(d, (length(k / vec3(4.6, 2.9, 3.6)) - 1.0) * 2.9, 0, YELLOW, k); put(d, length(k - vec3(1.6, 4.4, 1.0)) - 2.6, 25, YELLOW, k - vec3(1.6, 4.4, 1.0));
    put(d, box(k - vec3(2.4, 4.0, 3.8), vec3(1.2, 0.6, 1.2), 0.4), 0, SOFA + 1, k);
    if (sound.z > 0.5) {                                 // minuteur tomate : une séance est en cours
        vec3 m = q - vec3(-29.0, 22.6, 42.0);
        put(d, (length(m * vec3(1.0, 1.15, 1.0)) - 5.2) * 0.9, 26, RED, m); put(d, length((m - vec3(0.0, 4.6, 0.0)) * vec3(0.5, 1.6, 0.5)) - 1.3, 0, 31, m);                      // 31 : vert, comme dans body.frag
    }
    // chaise de bureau
    vec3 s = q - vec3(0.0, 0.0, -28.0); s.z += 0.004 * s.x * s.x;
    put(d, box(s - vec3(0.0, 38.0, 0.0), vec3(25.0 - 0.10 * abs(s.y - 34.0), 25.0, 3.4), 3.0) * 0.9, 24, BLACK, s);
    put(d, box(m - vec3(29.0, 21.0, -6.0), vec3(2.6, 1.5, 12.0), 1.0), 0, BLACK, q);
    put(d, segment(m, vec3(29.0, 20.0, -10.0), vec3(24.0, 8.0, -18.0), 1.3, 1.3), 0, METAL, q);
    put(d, segment(m, vec3(0.0, 5.0, -12.0), vec3(25.0, 3.4, -4.0), 1.8, 1.3), 0, METAL, q); put(d, length(m - vec3(25.5, 2.2, -4.0)) - 2.2, 0, BLACK, q);
    return d;
}
float field(vec3 p) {
    vec3 q = (p - vec3(seat.x, seat.y, 0.0)) / seat.w;
    q.xz = vec2(q.x * cos(seat.z) - q.z * sin(seat.z), q.x * sin(seat.z) + q.z * cos(seat.z));
    float d = kind < 1.5 ? dj(q, p) : kind < 2.5 ? sofa(q) : desk(q);
    return max(d * seat.w, seat.y - p.y);
}
int neon(float i) { return i > 99.0 ? 30 : 49 + int(mod(i, 5.0)); }      // 100 et plus : blanc
int detail(int c, vec3 n) {
    vec3 q = gQ;
    if (gPart == 1) {                                    // façade : égaliseur au rythme de la musique
        if (n.z > 0.75) {
            if (q.y > 12.6) return 41;
            float col = floor((q.x + 44.0) / 5.5), f = fract((q.x + 44.0) / 5.5), row = floor((q.y - 4.6) / 1.9);
            float h = sound.y * (0.35 + 0.65 * hash(vec2(col, floor(time * 9.0)))) * 4.6 + 0.5 * sound.x;
            if (abs(q.x) < 44.0 && f < 0.72 && row >= 0.0 && row < 4.0 && fract((q.y - 4.6) / 1.9) < 0.6) return row < h ? (row > 2.0 ? 49 : row > 1.0 ? 51 : 50) : 9;
            return 8;
        }
        return c;
    }
    if (gPart == 2) {                                    // vinyle
        float r = length(q.xz), a = atan(q.z, q.x) - sound.w;
        if (n.y < 0.5) return 41;
        if (r < 3.6) return cos(a) > 0.6 ? 30 : 20;
        if (abs(fract(a / 3.14159) - 0.5) < 0.07) return 12;       // reflets qui tournent
        return mod(r, 2.4) < 0.9 ? 10 : 8;
    }
    if (gPart == 3) {                                    // table de mixage
        if (q.y < 1.6) return 9;
        vec2 g = q.xz + vec2(8.0, 9.6); vec2 f = fract(g / 4.0) - 0.5; float id = floor(g.x / 4.0) + 5.0 * floor(g.y / 4.0);
        if (q.z > 4.0) return abs(q.z - 7.0) < 0.7 ? 8 : abs(q.x - 4.0 * sin(time * 1.3)) < 1.3 ? 30 : 41;
        return length(f) < 0.32 ? (hash(vec2(id, floor(time * 3.0))) > 0.6 ? neon(id + sound.z) : 9) : 11;
    }
    if (gPart == 4) {                                    // enceinte : grave et aigu
        if (n.z < 0.6) return c;
        float r = length(q.xy - vec2(0.0, -8.0)), s = length(q.xy - vec2(0.0, 12.0));
        if (abs(r - 10.0) < 0.9) return 41; if (r < 10.0) return r > 7.6 + sound.x ? 11 : 8;
        if (abs(s - 5.0) < 0.7) return 41; if (s < 5.0) return s < 1.8 ? 41 : 8;
        return max(abs(q.x) - 11.4, abs(q.y) - 22.4) > -0.8 ? neon(sound.z) : 9;
    }
    if (gPart == 9) return n.z < 0.7 ? (n.y > 0.7 ? 11 : 9) : abs(q.y - 6.6) < 1.5 && abs(q.x) < 8.0 ? 23 : 9;      // liseré jaune : des rayures seraient illisibles si petites
    if (gPart == 12) return q.y > 19.6 ? 42 : q.y > 17.0 && length(q.xz) < 3.1 ? 8 : c;
    if (gPart == 14) return n.z > 0.5 ? (abs(q.x) < 1.0 ? (sound.x > 0.4 ? 48 : 46) : 40) : c;
    if (gPart == 5) return n.z > 0.93 ? 12 : 10;
    if (gPart == 6) { float w = abs(q.x) > 58.5 && q.y < 86.0 ? q.y : q.x; return mod(w, 9.0) < 1.2 ? 40 : c; }
    if (gPart == 7) return q.y < -7.4 ? (glow[int(q.x + 0.5)] > 0.3 ? neon(q.x + sound.z) : 10) : q.y > 1.5 && q.y < 2.8 ? 41 : c;
    if (gPart == 8) return q.x > 26.5 ? (length(q.yz + vec2(13.0, 0.0)) < 3.0 ? neon(sound.z) : c) : 9;
    if (gPart == 10 && n.z > 0.3) {                      // boutons du capiton
        float row = floor((q.y + 9.0) / 7.0); vec2 g = vec2(mod(q.x + 7.5 * mod(row, 2.0) + 60.0, 15.0) - 7.5, mod(q.y + 9.0, 7.0) - 3.5);
        if (length(g) < 1.3) return 46;
    }
    if (gPart == 20) return n.y > 0.7 && abs(sin(q.z * 0.9 + 0.8 * sin(q.x * 0.13))) < 0.14 ? 26 : c;      // veines du bois
    if (gPart == 21 && n.z > 0.7) {                      // dos du bureau : deux panneaux moulurés
        vec2 e = abs(vec2(abs(q.x) - 17.0, q.y - 8.0)) - vec2(13.5, 4.3); float f = max(e.x, e.y); return abs(f) < 0.55 ? 25 : c;
    }
    if (gPart == 27 && n.z < -0.7) {                     // tiroirs
        float f = mod(q.y - 1.0, 5.0); if (f < 0.9) return 25;
        return length(vec2(q.x - 26.0, f - 2.9)) < 1.1 ? 41 : c;
    }
    if (gPart == 22 && n.y > 0.7 && abs(q.x) < 12.5 && q.z > -2.5) return mod(q.x, 2.0) < 0.6 || mod(q.z, 2.0) < 0.6 ? 41 : 9;      // clavier
    if (gPart == 23) {
        if (n.z > 0.3) {                                 // capot : sa tête en logo lumineux, et la barre de compilation
            vec2 g = q.xy - vec2(0.0, 9.0);
            int on = sound.x > 0.5 && sound.x < 1.5 ? (fract(time * 3.0) < 0.5 ? 36 : 35) : sound.x > 1.5 ? 51 : 50;
            if (abs(g.x) < 3.4 && abs(g.y) < 3.0) return abs(abs(g.x) - 1.5) < 0.55 && abs(g.y - 0.6) < 1.0 ? 9 : on;
            if (abs(g.y - 3.8) < 0.8 && abs(g.x) < 5.0) return 9;
            if (abs(g.y - 5.0) < 1.0 && abs(g.x) < 2.8) return 9;
            if (sound.x > 1.5 && abs(q.y - 2.8) < 0.9 && abs(q.x) < 11.0) return (q.x + 11.0) / 22.0 < sound.y ? 52 : 9;
            return c;
        }
        if (n.z < -0.3 && abs(q.x) < 12.6 && q.y > 1.6 && q.y < 14.8) {      // écran : des lignes de code
            if (sound.x > 0.5 && sound.x < 1.5) return 35;
            float row = floor(q.y / 1.7) - floor(time * 1.2), len = 4.0 + 16.0 * hash(vec2(row, 3.0));
            return fract(q.y / 1.7) < 0.5 && 12.0 - q.x < len ? 50 + int(3.99 * hash(vec2(row, floor(q.x / 4.0)))) : 8;
        }
    }
    if (gPart == 24) return n.z > 0.5 ? (abs(abs(q.x) - 15.0) < 0.8 ? 41 : c) : c;
    if (gPart == 25) return q.z > 1.2 && abs(abs(q.x) - 1.1) < 0.5 && abs(q.y - 0.6) < 0.7 ? 8 : c;
    if (gPart == 26) return abs(q.y + 0.4) < 0.7 && mod(atan(q.x, q.z) * 4.0 + time * 0.5, 1.0) < 0.4 ? 30 : c;
    if (gPart == 11) return abs(q.y - 5.4) < 0.8 ? 30 : q.y > -3.0 && q.y < 2.5 ? 47 : c;
    return c;
}
void main() {
    vec2 px = floor(qt_TexCoord0 * size) + 0.5, s = vec2(px.x - size * 0.5, size * 0.5 - px.y);
    fragColor = vec4(0.0);
    vec2 r = vec2(s.x - seat.x, s.y - seat.y); vec2 lim = kind < 1.5 ? vec2(97.0, 135.0) : kind < 2.5 ? vec2(66.0, 60.0) : vec2(64.0, 76.0);
    if (seat.w < 0.05 || abs(r.x) > lim.x || r.y > lim.y || r.y < -16.0) return;
    float cp = cos(PITCH), sp = sin(PITCH);
    vec3 dir = vec3(0.0, -sp, -cp), up = vec3(0.0, cp, -sp), o = vec3(s.x, 0.0, 0.0) + up * s.y - dir * 90.0;
    float t = 0.0, d = 0.0; bool hit = false;
    for (int i = 0; i < 90; i++) { d = field(o + dir * t); if (d < 0.06) { hit = true; break; } t += max(d * 0.85, 0.08); if (t > 180.0) break; }
    if (!hit) return;
    vec3 p = o + dir * t; vec2 e = vec2(0.35, 0.0);
    vec3 n = normalize(vec3(field(p + e.xyy) - field(p - e.xyy), field(p + e.yxy) - field(p - e.yxy), field(p + e.yyx) - field(p - e.yyx)));
    field(p);
    float l = dot(n, normalize(vec3(-0.35, 0.65, 0.65)));
    int c = detail(gRamp + (l > 0.78 ? 2 : l > 0.2 ? 1 : 0), n), mat = gRamp == SOFA ? 12 : 11;
    fragColor = vec4(float(c) / 255.0, clamp(1.0 - t / 180.0, 0.0, 1.0), float(mat) / 255.0, 1.0);
}
