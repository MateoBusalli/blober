#version 440
// Passe 1 : le slime en volume (champ de distance), une couleur de palette + profondeur + matière par pixel.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    mat4 dropsA;        // gouttes : x, y, z, rayon (une par colonne)
    mat4 dropsB;
    vec4 row0;          // 5 rangées, de bas en haut : bord gauche xy, bord droit xy
    vec4 row1;
    vec4 row2;
    vec4 row3;
    vec4 row4;
    vec4 hat;           // x, y, angle, échelle
    vec4 armL1; vec4 armL2; vec4 armL3;   // épaule, coude, main : xyz + rayon
    vec4 armR1; vec4 armR2; vec4 armR3;
    vec4 goo;           // flaque : centre x, demi-largeur, hauteur, agitation
    vec4 bounds;        // zone utile : gauche, bas, droite, haut
    vec4 toolR;         // objet de la main droite : main xyz, taille
    vec4 turnR;         // lacet, tangage, roulis, avancement (bouchée, gonflage...)
    vec4 toolL;         // main gauche
    vec4 turnL;
    vec4 kinds;         // numéro de l'objet droit, gauche ; forme du corps ; de combien le trench a glissé
    float qt_Opacity;
    float size;         // côté de l'image en pixels
    float yaw;
    float depth;        // étirement en profondeur
    float ground;       // hauteur du sol
    float time;
    float morph;        // 0 cube, 1 forme kinds.z
};

const float HW = 21.0, H = 45.0, R = 5.0, PITCH = 0.2;
int gMat, gRamp; bool gGlass = true, gLeft = false; vec3 gRest; float gLapel;

float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float cross2(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }

vec4 rowAt(int i) { return i <= 0 ? row0 : i == 1 ? row1 : i == 2 ? row2 : i == 3 ? row3 : row4; }
// Espace déformé -> repère du cube au repos (u, v, w). Les rangées sont reliées par une courbe lisse.
vec3 restOf(vec3 p, out float squeeze) {
    vec2 b0 = (row0.xy + row0.zw) * 0.5, b4 = (row4.xy + row4.zw) * 0.5, axis = b4 - b0;
    float t = clamp(dot(p.xy - b0, axis) / max(dot(axis, axis), 1.0), 0.0, 1.0) * 4.0, best = 1e9;
    for (int i = 0; i < 5; i++) {                        // rangée la plus proche comme point de départ
        vec4 r = rowAt(i); vec2 w = r.zw - r.xy; float d = abs(cross2(p.xy - r.xy, w)) / max(length(w), 1.0);
        if (d < best) { best = d; t = mix(t, float(i), 0.5); }
    }
    vec2 c, w, dc;
    for (int k = 0; k < 4; k++) {
        float q = clamp(t, 0.0, 3.999); int i = int(q); float f = q - float(i);
        vec4 A = rowAt(i), B = rowAt(i + 1), P = i > 0 ? rowAt(i - 1) : 2.0 * A - B, N = i < 3 ? rowAt(i + 2) : 2.0 * B - A;
        vec4 m0 = (B - P) * 0.5, m1 = (N - A) * 0.5, a3 = 2.0 * A - 2.0 * B + m0 + m1, a2 = -3.0 * A + 3.0 * B - 2.0 * m0 - m1;
        vec4 v = ((a3 * f + a2) * f + m0) * f + A, g = (3.0 * a3 * f + 2.0 * a2) * f + m0;
        c = (v.xy + v.zw) * 0.5; w = (v.zw - v.xy) * 0.5; dc = (g.xy + g.zw) * 0.5;
        float den = cross2(dc, w); den = abs(den) < 1.0 ? (den < 0.0 ? -1.0 : 1.0) : den;
        t = q + clamp(cross2(p.xy - c, w) / den, -3.0, 3.0);
    }
    float lw = max(length(w), 2.0);
    float s = dot(p.xy - c, w) / (lw * lw) * HW, z = p.z / depth;
    squeeze = min(min(lw / HW, depth), clamp(length(dc) * 4.0 / H, 0.15, 1.2));
    float cy = cos(yaw), sy = sin(yaw);
    return vec3(s * cy - z * sy, t * 0.25 * H, s * sy + z * cy);
}
float box(vec3 q, vec3 b, float r) { vec3 d = abs(q) - b + r; return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0) - r; }

float segment(vec3 p, vec3 a, vec3 b, float ra, float rb) {
    vec3 ba = b - a; float h = clamp(dot(p - a, ba) / max(dot(ba, ba), 0.01), 0.0, 1.0);
    return length(p - a - ba * h) - mix(ra, rb, h);
}
// Tentacule : courbe épaule -> coude -> bout, légèrement effilée puis arrondie au bout.
float armField(vec3 p, vec4 a, vec4 m, vec4 h) {
    if (h.w <= 0.0) return 1e3;
    vec3 c = (a.xyz + m.xyz * 2.0 + h.xyz) * 0.25;
    float far = length(p - c) - max(length(a.xyz - c), max(length(m.xyz - c), length(h.xyz - c))) - 6.0;
    if (far > 4.0) return far;
    float d = 1e3; vec3 last = a.xyz; float rl = min(a.w, h.w + 0.8);
    for (int i = 1; i <= 6; i++) {
        float t = float(i) / 6.0, u = 1.0 - t; vec3 q = a.xyz * u * u + m.xyz * 2.0 * u * t + h.xyz * t * t;
        float r = mix(min(a.w, h.w + 0.8), h.w - 0.5, t);
        d = min(d, segment(p, last, q, rl, r)); last = q; rl = r;
    }
    return smin(d, length(p - h.xyz) - h.w, 1.5);
}
float hatField(vec3 p) {
    vec3 q = vec3(rot(p.xy - hat.xy, -hat.z), p.z) / hat.w;
    q.xz = vec2(q.x * cos(yaw) - q.z * sin(yaw), q.x * sin(yaw) + q.z * cos(yaw));
    float r = length(q.xz * vec2(1.0, 1.12));
    float edge = q.y - 0.006 * q.x * q.x + 0.004 * q.z * q.z;
    float brim = max(r - 24.0, abs(edge) - 1.1);
    float taper = 14.5 - 0.16 * q.y - 0.012 * q.y * q.y;
    vec2 cr = vec2(r - taper, abs(q.y - 7.5) - 9.0) + 2.5;
    float crown = length(max(cr, 0.0)) + min(max(cr.x, cr.y), 0.0) - 2.5;
    float dent = length((q - vec3(0.0, 18.0, -1.0)) / vec3(5.0, 4.5, 12.0)) - 1.0;
    crown = max(crown, -dent * 4.0);
    float pinch = min(length(q - vec3(-12.5, 13.0, 9.5)), length(q - vec3(12.5, 13.0, 9.5))) - 5.0;
    crown = -smin(-crown, pinch, 2.0);
    return min(brim, crown) * hat.w * 0.8;
}
// ---------------------------------------------------------------- objets tenus
// Matières : 6 métal et 8 manche (loupe), 7 verre, 9 peint (gRamp = première des 3 teintes de la palette).
const int PAPER = 16, RED = 19, YELLOW = 22, BROWN = 25, WHITE = 28, GREEN = 31, BLUE = 34, METAL = 40, BLACK = 43;
vec3 toolSpace(vec3 p, bool left) {
    vec4 h = left ? toolL : toolR, a = left ? turnL : turnR;
    vec3 q = (p - h.xyz) / h.w;
    q.xy = rot(q.xy, -a.z); q.yz = rot(q.yz, -a.y); q.xz = rot(q.xz, a.x);
    return q;
}
float cylY(vec3 q, float r, float h) { vec2 d = vec2(length(q.xz) - r, abs(q.y) - h); return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float torusZ(vec3 q, float R0, float r) { return length(vec2(length(q.xy) - R0, q.z)) - r; }
float star5(vec2 p, float r, float rf) {
    const vec2 k1 = vec2(0.809016994, -0.587785252), k2 = vec2(-k1.x, k1.y);
    p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r;
    vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
    return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
void put(inout float d, inout int ramp, float e, int c) { if (e < d) { d = e; ramp = c; } }
const float LENS_Y = 20.0;
float toolField(vec3 p, bool left, out int m, out int ramp) {
    vec4 hand = left ? toolL : toolR; int id = int((left ? kinds.y : kinds.x) + 0.5);
    m = 9; ramp = METAL;
    float reach = id == 10 || id == 16 ? 50.0 : id == 8 ? 40.0 : id == 29 ? 114.0 : 33.0, far = length(p - hand.xyz) - reach * hand.w;
    if (far > 6.0) return far;
    vec3 q = toolSpace(p, left); float k = left ? turnL.w : turnR.w, d = 1e3;
    if (id == 1) {                                       // loupe
        vec3 c = q - vec3(0.0, LENS_Y, 0.0);
        float ring = length(vec2(length(c.xy) - 9.4, max(abs(c.z) - 0.9, 0.0))) - 1.5;
        float neck = segment(q, vec3(0.0, 5.0, 0.0), vec3(0.0, 9.6, 0.0), 1.2, 1.2);
        float grip = segment(q, vec3(0.0, -8.0, 0.0), vec3(0.0, 4.5, 0.0), 2.3, 1.8);
        float glass = max(length(c.xy) - 9.0, abs(c.z) - 0.4);
        d = min(ring, neck); m = 6;
        if (grip < d) { d = grip; m = 8; }
        if (gGlass && glass < d) { d = glass; m = 7; }
    } else if (id == 2) {                                // carnet à spirale
        put(d, ramp, box(q - vec3(0.0, 8.0, 0.2), vec3(7.0, 8.5, 0.9), 0.4), PAPER);
        put(d, ramp, box(q - vec3(0.0, 8.0, -1.3), vec3(7.6, 9.0, 0.6), 0.4), BROWN);
        float x = mod(q.x + 7.5, 3.0) - 1.5;
        put(d, ramp, max(length(vec2(length(q.yz - vec2(16.8, -0.4)) - 1.7, x)) - 0.5, abs(q.x) - 6.4), METAL);
    } else if (id == 3) {                                // tasse, tenue par l'anse
        vec3 c = q - vec3(-7.5, 1.0, 0.0);
        put(d, ramp, max(cylY(c, 5.4, 5.6), -cylY(c - vec3(0.0, 1.4, 0.0), 4.3, 5.6)), WHITE);
        put(d, ramp, max(torusZ(c - vec3(5.6, 0.0, 0.0), 2.8, 0.95), 4.8 - length(c.xz)), WHITE);
        put(d, ramp, cylY(c - vec3(0.0, 2.6 - 4.5 * k, 0.0), 4.4, 0.8), BROWN);
    } else if (id == 4) {                                // lampe torche, vers +x
        put(d, ramp, segment(q, vec3(-6.0, 0.0, 0.0), vec3(6.0, 0.0, 0.0), 2.1, 2.1), BLACK);
        put(d, ramp, max(segment(q, vec3(6.0, 0.0, 0.0), vec3(12.0, 0.0, 0.0), 2.4, 4.2), q.x - 12.5), METAL);
    } else if (id == 5) {                                // plot d'indice numéroté
        float roof = dot(vec2(abs(q.z), q.y - 14.0), normalize(vec2(1.0, 0.42)));
        put(d, ramp, max(max(abs(q.x) - 5.6, -q.y - 1.0), roof), YELLOW);
    } else if (id == 6) {                                // sachet de preuve, une clé dedans
        vec3 c = q + vec3(0.0, 9.0, -7.0);               // pincé par le haut, il pend
        put(d, ramp, box(c - vec3(0.0, 8.0, 0.0), vec3(7.2, 1.2, 1.2), 0.5), RED);
        put(d, ramp, torusZ(c - vec3(-2.0, 2.0, 0.0), 2.2, 0.7), METAL);
        put(d, ramp, segment(c, vec3(-0.4, 0.4, 0.0), vec3(3.4, -3.8, 0.0), 0.7, 0.7), METAL);
        put(d, ramp, segment(c, vec3(3.0, -3.4, 0.0), vec3(1.6, -4.6, 0.0), 0.7, 0.6), METAL);
        float bag = box(c, vec3(7.0, 8.0, 1.7), 1.2);
        if (gGlass && bag < d) { d = bag; m = 7; }
    } else if (id == 7) {                                // donut, k : part mangée
        vec3 c = q - vec3(-1.0, 7.0, 0.0);
        float bite = 17.0 * k - length(c - vec3(-9.0, 5.0, 0.0));
        put(d, ramp, torusZ(c, 5.4, 3.0), BROWN);
        put(d, ramp, max(torusZ(c - vec3(0.0, 0.0, 0.35), 5.4, 3.0), 0.2 + 0.7 * sin(atan(c.y, c.x) * 5.0) - c.z), RED);
        d = max(d, bite);
    } else if (id == 8) {                                // journal ouvert
        vec3 c = q - vec3(-17.0, 7.0, 0.0); c.z += abs(c.x) * 0.22 - 2.0;   // pli vers nous, pages intérieures vers lui
        put(d, ramp, box(c, vec3(16.0, 11.5, 0.6), 0.3) * 0.9, PAPER);
    } else if (id == 9) {                                // combiné de téléphone
        put(d, ramp, segment(q, vec3(0.5, -7.0, 0.0), vec3(0.5, 7.0, 0.0), 1.8, 1.8), BLACK);
        put(d, ramp, min(segment(q, vec3(0.0, 8.0, 0.0), vec3(-3.5, 9.0, 0.0), 2.6, 3.2), segment(q, vec3(0.0, -8.0, 0.0), vec3(-3.5, -9.0, 0.0), 2.6, 3.2)), BLACK);
    } else if (id == 10) {                               // parapluie
        put(d, ramp, segment(q, vec3(0.0, -5.0, 0.0), vec3(0.0, 33.0, 0.0), 0.9, 0.9), BROWN);
        put(d, ramp, max(torusZ(q - vec3(2.2, -5.0, 0.0), 2.2, 0.9), q.y + 5.0), BROWN);
        vec3 c = q - vec3(0.0, 14.0, 0.0);
        float dome = length(c * vec3(1.0, 1.35, 1.0)) - 25.0, rim = 6.0 + 1.6 * abs(sin(atan(c.z, c.x) * 4.0));
        put(d, ramp, max(abs(dome) - 0.9, rim - c.y) * 0.65, BLUE);
    } else if (id == 11) {                               // plaque de détective
        put(d, ramp, box(q - vec3(0.0, 7.0, 0.0), vec3(6.6, 8.2, 0.9), 0.8), BROWN);
        put(d, ramp, max(star5(q.xy - vec2(0.0, 7.0), 5.6, 0.48), abs(q.z - 1.0) - 0.8), YELLOW);
    } else if (id == 12) {                               // menottes
        put(d, ramp, torusZ(q - vec3(0.0, -4.0, 0.0), 4.4, 1.0), METAL);
        put(d, ramp, segment(q, vec3(0.0, -9.0, 0.0), vec3(1.0, -13.0, 0.0), 0.7, 0.7), METAL);
        put(d, ramp, torusZ(q - vec3(1.5, -18.0, 0.0), 4.4, 1.0), METAL);
    } else if (id == 13) {                               // fleur
        put(d, ramp, segment(q, vec3(0.0, -7.0, 0.0), vec3(0.0, 13.0, 0.0), 0.8, 0.7), GREEN);
        put(d, ramp, length((q - vec3(3.0, 2.0, 0.0)) * vec3(0.6, 1.2, 1.2)) - 1.6, GREEN);
        vec2 c = q.xy - vec2(0.0, 16.0); float a = atan(c.y, c.x); a = mod(a + 0.628, 1.2566) - 0.628; c = length(c) * vec2(cos(a), sin(a));
        put(d, ramp, length(vec3(c - vec2(4.0, 0.0), q.z * 1.6)) - 2.5, RED);
        put(d, ramp, length(q - vec3(0.0, 16.0, 0.8)) - 2.4, YELLOW);
    } else if (id == 14) {                               // crayon
        put(d, ramp, segment(q, vec3(0.0, -5.0, 0.0), vec3(0.0, 7.0, 0.0), 1.1, 1.1), YELLOW);
        put(d, ramp, segment(q, vec3(0.0, -6.0, 0.0), vec3(0.0, -8.5, 0.0), 1.0, 0.3), BLACK);
        put(d, ramp, length(q - vec3(0.0, 8.0, 0.0)) - 1.3, RED);
    } else if (id == 15 && gGlass) {                     // jumelles, tenues à deux mains ; le verre laisse voir ses vrais yeux
        vec3 c = q - vec3(-12.0, 1.0, 1.0); c.x = abs(c.x); vec3 l = c - vec3(9.0, 0.0, 0.0);
        put(d, ramp, cylY(l.xzy, 6.0, 4.5) - 0.4, BLACK);
        put(d, ramp, max(cylY((l - vec3(0.0, 0.0, 5.0)).xzy, 7.8, 1.2) - 0.3, 6.6 - length(l.xy)), METAL);
        put(d, ramp, box(c, vec3(4.0, 1.6, 2.4), 0.6), BLACK);
        float glass = cylY((l - vec3(0.0, 0.0, 4.9)).xzy, 6.7, 0.5);
        if (glass < d) { d = glass; m = 7; }
    } else if (id == 16) {                               // ballon, k : gonflage
        put(d, ramp, segment(q, vec3(0.0, 0.0, 0.0), vec3(0.0, 24.0, 0.0), 0.45, 0.45), WHITE);
        put(d, ramp, length((q - vec3(0.0, 24.0 + 12.5 * k, 0.0)) * vec3(1.0, 0.86, 1.0)) - 11.0 * k, RED);
        put(d, ramp, segment(q, vec3(0.0, 23.0, 0.0), vec3(0.0, 24.6, 0.0), 1.5, 0.5), RED);
    } else if (id == 17) {                               // micro
        put(d, ramp, segment(q, vec3(0.0, -6.0, 0.0), vec3(0.0, 6.0, 0.0), 1.5, 2.1), BLACK);
        put(d, ramp, length(q - vec3(0.0, 9.0, 0.0)) - 3.6, METAL);
    } else if (id == 18) {                               // oeuf
        put(d, ramp, (length(q / vec3(5.2, q.y > 0.0 ? 7.4 : 5.6, 5.2)) - 1.0) * 5.0, WHITE);
    } else if (id == 19) {                               // virevoltant : des brindilles en pelote
        for (int i = 0; i < 8; i++) {
            float a = float(i); vec3 c = q; c.xz = rot(c.xz, a * 2.4); c.yz = rot(c.yz, a * 1.7 + 0.4);
            float t = atan(c.y, c.x); c.z += 2.5 * sin(t * 2.0 + a * 1.3);
            put(d, ramp, torusZ(c, 13.5 + 2.6 * sin(t * 3.0 + a * 2.1), 0.8) * 0.75, i % 2 == 0 ? BROWN : YELLOW);
        }
    } else if (id == 20) {                               // seau de popcorn
        float r = length(q.xz), w = 7.2 + 0.13 * q.y;
        put(d, ramp, max(max(r - w, abs(q.y) - 7.5), -max(r - w + 1.0, 5.0 - q.y)) * 0.95, WHITE);
        for (int i = 0; i < 9; i++) { float a = float(i) * 2.4, s = 1.9 * sqrt(float(i)); put(d, ramp, length(q - vec3(s * cos(a), 8.6 - 0.22 * s + 0.8 * sin(a * 3.0), s * sin(a))) - 2.3, 16); }
    }
    else if (id == 21) {                                 // cadenas, k : ouvert
        put(d, ramp, box(q - vec3(0.0, 4.0, 0.0), vec3(8.6, 7.4, 3.2), 1.6), YELLOW);
        vec3 c = q - vec3(-4.6 * k, 11.0 + 5.0 * k, 0.0); c.xy = rot(c.xy, 0.35 * k);
        float arch = length(vec2(length(vec2(c.x, max(c.y - 4.0, 0.0))) - 5.4, c.z)) - 1.5;
        put(d, ramp, max(arch, -c.y - 2.0), METAL);
    } else if (id == 22) {                               // clé, vers -x, k : tours sur elle-même
        q.yz = rot(q.yz, 6.28318 * k);
        put(d, ramp, torusZ(q - vec3(3.0, 0.0, 0.0), 3.6, 1.2), YELLOW);
        put(d, ramp, segment(q, vec3(-0.8, 0.0, 0.0), vec3(-12.0, 0.0, 0.0), 1.1, 1.1), YELLOW);
        put(d, ramp, box(q - vec3(-9.2, -2.2, 0.0), vec3(0.9, 2.2, 0.8), 0.2), YELLOW); put(d, ramp, box(q - vec3(-12.0, -1.8, 0.0), vec3(0.9, 1.8, 0.8), 0.2), YELLOW);
    } else if (id == 23) put(d, ramp, box(q - vec3(0.0, 4.0, 0.0), vec3(9.5, 9.5, 9.5), 1.6), BLUE);      // le commit : un cube terminal
    else if (id == 24) {                                 // manette, tenue à deux mains, k : pouces
        vec3 c = q - vec3(-12.0, 0.0, 0.0), a = vec3(abs(c.x), c.yz);
        put(d, ramp, smin(box(c, vec3(10.5, 4.6, 2.4), 2.0), segment(a, vec3(9.5, -1.0, 0.0), vec3(12.0, -8.5, 1.0), 4.2, 3.0), 2.0), WHITE);
        put(d, ramp, box(a - vec3(7.6, 4.2, -1.6), vec3(2.8, 1.7, 1.9), 0.8), BLACK);                        // gâchettes
        put(d, ramp, segment(c, vec3(-4.2, -1.8, 2.0), vec3(-4.2 + k, -1.8, 4.6), 1.9, 1.9), BLACK);
        put(d, ramp, segment(c, vec3(4.2, -1.8, 2.0), vec3(4.2 - k, -1.8, 4.6), 1.9, 1.9), BLACK);
    } else if (id == 25) {                               // ventilateur à main, k : tours
        put(d, ramp, segment(q, vec3(0.0, -7.0, 0.0), vec3(0.0, 3.0, 0.0), 2.0, 1.6), BLUE);
        vec3 c = q - vec3(0.0, 14.0, 0.0);
        put(d, ramp, torusZ(c, 10.4, 1.1), BLUE);
        put(d, ramp, length(c * vec3(1.0, 1.0, 0.8)) - 2.6, RED);
        float r = length(c.xy), t = mod(atan(c.y, c.x) + k, 2.0944) - 1.0472;
        put(d, ramp, (length(vec3((r - 5.4) * 0.62, t * r * 0.8, c.z * 2.0 + t * 1.6)) - 2.3) * 0.7, WHITE);
    } else if (id == 26) {                               // pile, k : charge
        put(d, ramp, cylY(q - vec3(0.0, 3.0, 0.0), 6.0, 9.0) - 0.5, BLACK);
        put(d, ramp, cylY(q - vec3(0.0, 13.6, 0.0), 2.4, 1.6), METAL);
    } else if (id == 27) {                               // prise du chargeur, broches vers -x
        put(d, ramp, box(q, vec3(4.6, 4.6, 3.6), 1.2), WHITE);
        put(d, ramp, min(segment(q, vec3(-4.0, 2.2, 0.0), vec3(-10.0, 2.2, 0.0), 0.95, 0.95), segment(q, vec3(-4.0, -2.2, 0.0), vec3(-10.0, -2.2, 0.0), 0.95, 0.95)), METAL);
        put(d, ramp, min(segment(q, vec3(4.0, 0.0, 0.0), vec3(12.0, -3.0, 0.0), 1.2, 1.2), segment(q, vec3(12.0, -3.0, 0.0), vec3(16.0, -22.0, 0.0), 1.2, 1.2)), BLACK);
    } else if (id == 28) {                               // enveloppe, k : rabat ouvert
        put(d, ramp, box(q - vec3(0.0, 5.0, 0.0), vec3(11.5, 7.5, 1.0), 0.4), WHITE);
        if (k > 0.05) put(d, ramp, max(max(abs(q.x) * 0.62 + (q.y - 12.0) / max(k, 0.1) - 7.4, 12.0 - q.y), abs(q.z + 0.4) - 0.5) * 0.7, WHITE);
        else put(d, ramp, max(length(q.xy - vec2(0.0, 4.4)) - 2.5, abs(q.z - 1.2) - 0.7), RED);
    } else if (id == 29) {                               // pancarte sur deux bâtons, un dans chaque main
        vec3 c = q - vec3(-30.0, 0.0, 0.0), a = vec3(abs(c.x), c.yz);
        put(d, ramp, segment(a, vec3(30.0, -7.0, -0.5), vec3(30.0, 48.0, -0.5), 1.4, 1.4), BROWN);
        put(d, ramp, box(c - vec3(0.0, 60.0, 0.0), vec3(51.0, 17.0, 1.6), 0.8), PAPER);
    } else if (id == 30) {                               // sacoche de facteur
        put(d, ramp, box(q - vec3(0.0, -9.0, 0.0), vec3(9.5, 7.0, 3.6), 2.0), BROWN);
        put(d, ramp, box(q - vec3(0.0, -6.0, 3.6), vec3(9.8, 4.2, 0.7), 0.5), BROWN);
        put(d, ramp, box(q - vec3(0.0, -10.0, 4.4), vec3(1.7, 1.7, 0.6), 0.3), YELLOW);
        put(d, ramp, max(length(vec2(length(q.xy * vec2(1.0, 0.8) - vec2(0.0, -2.0)) - 7.6, q.z)) - 0.9, -q.y - 2.0) * 0.8, BROWN);
    }
    return d * hand.w;
}
// Petits détails peints : lignes, chiffres, vermicelles...
int toolDetail(vec3 q, int id, float k, int ramp, int c) {
    if (id == 2 && ramp == PAPER && q.z > 0.6 && abs(q.x) < 5.2) {
        float line = floor((14.0 - q.y) / 2.6), pos = (q.x + 5.2) / 10.4;
        if (line >= 0.0 && line < 5.0 && mod(14.0 - q.y, 2.6) < 1.0 && line + pos < 5.0 * k) return 10;
    }
    if (id == 2 && ramp == BROWN && q.z < -1.5 && abs(q.x) < 4.2 && abs(q.y - 9.5) < 2.7) return abs(q.y - 9.5) < 0.6 && abs(q.x) < 2.8 ? 12 : 29;      // étiquette de couverture
    if (id == 21 && ramp == YELLOW && q.z > 2.4 && (length(q.xy - vec2(0.0, 5.4)) < 2.1 || (abs(q.x) < 0.9 && q.y > 0.4 && q.y < 5.0))) return 8;      // serrure
    if (id == 23) {                                      // écran avec « >_ », ruban sur les autres faces
        vec3 a = abs(q - vec3(0.0, 4.0, 0.0)); vec2 f = a.z > a.x && a.z > a.y ? vec2(q.x, q.y - 4.0) : a.x > a.y ? vec2(q.z, q.y - 4.0) : q.xz;
        if (max(abs(f.x), abs(f.y)) > 7.2) return c;
        if (a.z > a.x && a.z > a.y) { if (abs(f.x + 2.0 + abs(f.y)) < 1.2 && abs(f.y) < 4.0) return 52; if (f.x > 0.8 && f.x < 5.2 && abs(f.y + 3.6) < 0.8) return 52; return 8; }
        return abs(f.x) < 1.3 || abs(f.y) < 1.3 ? 52 : c;           // ruban vert
    }
    if (id == 28 && ramp == WHITE && q.z > 0.4) {        // plis du dos, ou papier à lettres qui dépasse
        float y = q.y - 5.0; if (k > 0.05) return y < 7.0 && y > 1.0 - 0.2 * abs(q.x) && abs(q.x) < 9.5 ? 17 : c;
        if (abs(y - (abs(q.x) * 0.62 - 0.6)) < 0.55 || (y < 0.0 && abs(y + 7.5 - (11.5 - abs(q.x)) * 0.62) < 0.45)) return 41;
    }
    if (id == 29 && ramp == PAPER && q.z > 1.0) { vec2 a = abs(q.xy - vec2(-30.0, 60.0)); if (max(a.x - 48.4, a.y - 14.4) > 0.0 && max(a.x - 49.6, a.y - 15.6) < 0.0) return 12; return length(a - vec2(46.0, 12.0)) < 1.1 ? 41 : 17; }
    if (id == 4 && ramp == METAL && q.x > 12.0) return 37;
    if (id == 24 && ramp == WHITE && q.z < -1.2 && abs(q.x + 12.0) < 3.4 && abs(q.y - 1.0) < 1.0) return 36;      // dos : barre lumineuse
    if (id == 24 && ramp == WHITE && q.z > 1.2) {        // croix à gauche, quatre boutons à droite
        vec2 l = q.xy - vec2(-20.0, 1.4), r = q.xy - vec2(-4.0, 1.4);
        if ((abs(l.x) < 0.8 && abs(l.y) < 2.6) || (abs(l.y) < 0.8 && abs(l.x) < 2.6)) return 44;
        if (length(r - vec2(2.0, 0.0)) < 1.1) return 20; if (length(r + vec2(2.0, 0.0)) < 1.1) return 35;
        if (length(r - vec2(0.0, 2.0)) < 1.1) return 32; if (length(r + vec2(0.0, 2.0)) < 1.1) return 23;
        if (abs(q.x + 12.0) < 2.2 && abs(q.y - 2.4) < 1.0) return 36;
    }
    if (id == 26 && ramp == BLACK) {                     // jauge : rouge, orange, verte
        float y = q.y + 6.0; if (y > 15.6) return 23;
        if (y > 1.6 && y < 1.6 + 13.0 * k && mod(y - 1.6, 3.4) < 2.6) return (k < 0.2 ? RED : k < 0.5 ? YELLOW : GREEN) + (c > 44 ? 2 : 1);
    }
    if (id == 5 && q.y > 1.5 && q.y < 9.5 && (abs(q.x - 0.4) < 1.0 || (q.y < 3.0 && abs(q.x) < 2.6) || (q.y > 7.0 && q.x < 0.0 && q.x > -2.4))) return 8;
    if (id == 6 && ramp == RED && abs(q.y + 1.0) < 0.6) return 28;
    if (id == 7 && ramp == RED) {
        vec2 g = floor(q.xy / 1.9); float h = fract(sin(dot(g, vec2(12.99, 78.23))) * 43758.5);
        if (h > 0.72) return h > 0.9 ? 24 : h > 0.81 ? 30 : 36;
    }
    if (id == 8) {                                       // vu de dehors : la une à droite du pli, la dernière page à gauche
        float x = q.x + 17.0, y = q.y - 7.0;
        if (abs(x) < 0.6) return PAPER;
        if (x > 1.8 && x < 14.5) {
            if (y > 6.0 && y < 9.5) return 9;                                                            // titre
            if (y > 4.0 && y < 5.0) return 12;
            if (y > -4.0 && y < 2.8 && x < 10.0) return y < -1.0 + 1.6 * sin(x * 0.9) ? 12 : 14;         // photo
            if (y < 2.8 && y > -9.5 && mod(y, 2.4) < 1.0) return 12;
        } else if (x < -1.8 && x > -14.5 && abs(x + 8.0) > 0.8 && y > -9.5 && y < 9.0 && mod(y, 2.4) < 1.0) return 12;
    }
    if (id == 9 && abs(q.y) > 7.0 && q.x < -4.5) return 12;
    if (id == 10 && ramp == BLUE && abs(mod(atan(q.z, q.x) * 4.0 / 3.14159 + 0.5, 1.0) - 0.5) < 0.09) return 34;
    if (id == 16 && ramp == RED && length(q.xy - vec2(-4.0, 40.0)) < 1.9) return 30;
    if (id == 20 && ramp == WHITE) return q.y > 6.4 ? 30 : fract(atan(q.z, q.x) * 7.0 / 6.28318) < 0.5 ? (c > 28 ? 48 : 47) : c;
    if (id == 20) return c == 16 ? 17 : c == 17 ? 24 : 37;
    if (id == 17 && ramp == METAL && mod(q.x + q.y, 2.2) < 0.9) return 40;
    return c;
}
// ---------------------------------------------------------------- formes du corps
float heart2(vec2 p) {
    p.x = abs(p.x);
    if (p.y + p.x > 1.0) return length(p - vec2(0.25, 0.75)) - 0.353553;
    vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
    return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
float extrude(float d2, float z, float h, float r) { vec2 w = vec2(d2 + r, abs(z) - h + r); return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r; }
float formField(vec3 m, int id) {
    if (id <= 1) return length(m) - 24.0;                                                               // boule
    if (id == 2) return cylY(m, 17.0, 19.0) - 3.5;                                                        // cylindre
    if (id == 3) return max((max(abs(m.x), abs(m.z)) + (m.y - 26.0) * 0.46) * 0.9, -m.y - 21.0) - 1.5;    // pyramide
    if (id == 4) return extrude(heart2((m.xy + vec2(0.0, 23.0)) / 41.0) * 41.0, m.z, 11.0, 5.0);          // coeur
    if (id == 5) return extrude(star5(m.xy + vec2(0.0, 2.0), 25.0, 0.62) - 1.5, m.z, 10.0, 3.0);          // étoile
    if (id == 6) { float k = max(kinds.z - 6.0, 0.0) / 0.15; return max(torusZ(m, 14.0, 9.5), k < 0.5 ? -1e3 : (k < 1.5 ? 13.0 : k < 2.5 ? 20.0 : 27.0) - length(m - vec3(21.0, 15.0, 6.0))); }                                                           // donut
    if (id == 7) {                                                                                      // chat
        float d = box(m - vec3(0.0, -4.0, 0.0), vec3(20.0, 18.5, 18.0), 8.0);
        vec3 e = vec3(abs(m.x), m.yz);
        d = smin(d, segment(e, vec3(14.0, 11.0, 8.0), vec3(18.5, 27.0, 8.0), 6.5, 1.0), 2.0);
        d = smin(d, segment(m, vec3(17.0, -17.0, -8.0), vec3(29.0, -13.0, -8.0), 3.5, 3.2), 3.0);
        return smin(d, segment(m, vec3(29.0, -13.0, -8.0), vec3(30.0 + 3.0 * sin(time * 2.2), 5.0, -8.0), 3.2, 2.4), 3.0);
    }
    if (id == 8) {                                                                                      // fantôme
        float d = length(vec3(m.x, max(m.y - 3.0, 0.0), m.z)) - 19.5, a = atan(m.z, m.x);
        return max(d, -m.y - 19.0 + 3.0 * sin(a * 6.0 + time * 3.0)) * 0.8;
    }
    if (id == 9) {                                                                                      // canard
        float d = (length((m - vec3(0.0, -11.0, -2.0)) / vec3(23.0, 12.0, 19.0)) - 1.0) * 12.0;
        d = smin(d, length(m - vec3(0.0, 7.0, 3.0)) - 16.0, 5.0);
        return smin(d, segment(m, vec3(16.0, -8.0, -10.0), vec3(25.0, 1.0, -12.0), 5.0, 1.5), 4.0);
    }
    if (id == 10) {                                                                                     // cactus
        float d = segment(m, vec3(0.0, -22.0, 0.0), vec3(0.0, 9.0, 0.0), 15.0, 14.0);
        d = min(d, min(segment(m, vec3(12.0, -4.0, 0.0), vec3(24.0, -4.0, 0.0), 4.5, 4.5), segment(m, vec3(24.0, -4.0, 0.0), vec3(24.0, 9.0, 0.0), 4.5, 4.0)));
        d = min(d, min(segment(m, vec3(-12.0, -10.0, 0.0), vec3(-23.0, -10.0, 0.0), 4.5, 4.5), segment(m, vec3(-23.0, -10.0, 0.0), vec3(-23.0, 1.0, 0.0), 4.5, 4.0)));
        return max(d + 0.5 * abs(sin(atan(m.z, m.x) * 7.0)), -m.y - 22.5);
    }
    if (id == 11) {                                                                                     // champignon
        float cap = (length((m - vec3(0.0, 3.0, 0.0)) / vec3(27.0, 19.0, 25.0)) - 1.0) * 19.0;
        return smin(max(cap, -m.y), cylY(m - vec3(0.0, -9.0, 0.0), 13.0, 11.5) - 2.0, 3.0);
    }
    float body = (length((m - vec3(0.0, 0.0, 0.0)) / vec3(15.5, 24.0, 15.5)) - 1.0) * 15.0;               // fusée
    float a = mod(atan(m.z, m.x) + 0.5236, 1.0472) - 0.5236; vec3 f = vec3(length(m.xz) * cos(a), m.y, length(m.xz) * sin(a));
    return max(min(body, box(f - vec3(17.0, -15.0, 0.0), vec3(8.0, 7.0, 1.6), 1.2)), -m.y - 22.5) * 0.85;
}
float collar(vec3 q) {                                   // ligne du col : V devant, haut derrière
    float front = 5.0 + abs(q.x) * 0.66;
    return mix(front, 19.0 + (HW - q.z) * 0.13, smoothstep(HW - 7.0, HW - 12.0, q.z));
}

float field(vec3 p) {
    float sq; vec3 q = restOf(p, sq); gRest = q;
    vec3 m = vec3(q.x, q.y - H * 0.5, q.z);
    float cube = box(m, vec3(HW, H * 0.5, HW), R);
    float shape = morph > 0.001 ? mix(cube, formField(m, int(kinds.z + 0.5)), morph) : cube;
    float gel = shape * sq;
    float d = gel; gMat = 1;

    float vc = collar(q) - kinds.w, below = vc - q.y; gLapel = below;
    float thick = 1.8 + 2.4 * smoothstep(9.0, 0.5, below) + 1.2 * smoothstep(5.0, 0.0, q.y);
    thick *= clamp(0.75 / max(sq, 0.2), 1.0, 1.7);       // aplati, le tissu garde son épaisseur
    float coat = max(shape - thick, -below) * sq;
    if (goo.y > 0.0) {                                   // flaque : nappe irrégulière au ras du sol
        vec2 g = vec2(p.x - goo.x, p.z); float an = atan(g.y, g.x);
        float rad = goo.y * (1.0 + 0.10 * sin(an * 3.0 + 1.0) + 0.07 * sin(an * 5.0 + time * 0.7) * goo.w);
        float puddle = (length(vec3(g.x / rad, (p.y - ground) / max(goo.z, 0.5), g.y / (rad * 0.62))) - 1.0) * goo.z;
        d = smin(d, puddle, 5.0);
        if (puddle < gel - 1.0) gMat = 5;
    }
    float arms = min(armField(p, armL1, armL2, armL3), armField(p, armR1, armR2, armR3));
    for (int i = 0; i < 4; i++) {
        if (dropsA[i].w > 0.0) { float e = length(p - dropsA[i].xyz) - dropsA[i].w; if (e < d) gMat = 5; d = smin(d, e, 5.0); }
        if (dropsB[i].w > 0.0) { float e = length(p - dropsB[i].xyz) - dropsB[i].w; if (e < d) gMat = 5; d = smin(d, e, 5.0); }
    }
    int form = morph > 0.5 ? int(kinds.z + 0.5) : 0;
    if (form == 9) {                                     // bec du canard
        float beak = (length((m - vec3(0.0, -1.5, 18.0)) / vec3(8.0, 3.2, 8.0)) - 1.0) * 3.2 * sq;
        if (beak < d) { d = beak; gMat = 10; }
    }
    if (coat < d) { d = coat; gMat = 2; }
    if (arms < d) { d = arms; gMat = 4; }
    d = max(d, ground - p.y);
    float h = hatField(p);
    if (h < d) { d = h; gMat = 3; }
    int m0, c0;
    if (toolR.w > 0.0) { float g = toolField(p, false, m0, c0); if (g < d) { d = g; gMat = m0; gRamp = c0; gLeft = false; } }
    if (toolL.w > 0.0) { float g = toolField(p, true, m0, c0); if (g < d) { d = g; gMat = m0; gRamp = c0; gLeft = true; } }
    return d;
}

// Indices de palette : 1-6 gelée (sombre -> reflet), 8-12 tissu (sombre -> clair).
int gelColor(vec3 n) {
    float l = dot(n, normalize(vec3(-0.45, 0.8, 0.5)));
    return l > 0.93 ? 6 : l > 0.72 ? 5 : l > 0.1 ? 4 : l > -0.35 ? 3 : 2;
}
int bodyColor(vec3 q, vec3 n) {
    vec3 e = vec3(HW - abs(q.x), H - q.y, HW - abs(q.z));
    bool front = q.z > 0.0 && e.z < min(e.x, e.y), top = !front && e.y < min(e.x, e.z), side = !front && !top;
    float edge = front ? min(e.x, e.y) : top ? min(e.x, e.z) : min(e.y, e.z);
    if (morph > 0.5) {                                   // motifs propres à chaque forme
        int form = int(kinds.z + 0.5), c = gelColor(n); float a = atan(q.z, q.x);
        if (form == 11 && q.y > 25.0) {
            vec2 g = vec2(a * 2.4, (q.y - 25.0) / 8.5); g.x += 0.5 * mod(floor(g.y), 2.0); vec2 f = fract(g) - 0.5;
            if (length(f * vec2(1.0, 0.95)) < 0.27) return c > 4 ? 30 : 29;
        }
        if (form == 6 && q.z > 1.5) {
            vec2 g = floor(q.xy / 2.6); float h = fract(sin(dot(g, vec2(12.99, 78.23))) * 43758.5);
            if (h > 0.8) return h > 0.93 ? 24 : h > 0.87 ? 30 : 36;
        }
        if (form == 12) {
            if (q.y > 37.0 || length(q.xz) > 15.8) return 19 + (c > 4 ? 2 : c > 3 ? 1 : 0);
            if (q.y < 5.0) return 14;
        }
        if (form == 10) { vec2 g = vec2(a * 3.2, q.y / 5.5); g.x += 0.5 * mod(floor(g.y), 2.0); if (length(fract(g) - 0.5) < 0.13) return 30; }
        if (form == 7 && abs(q.x) > 12.0 && q.y > 36.0 && n.z > 0.45 && q.y < 45.0) return 20;
        if (form == 3 && mod(q.y, 6.0) < 0.9) return 3;
        return c;
    }
    if (edge < 2.4) return (q.y > H - 9.0 || edge < 1.2) ? 6 : 5;
    if (front) {
        vec2 a = vec2(q.x + HW, H - q.y);                // reflet en coin, haut gauche
        if (a.x > 3.6 && a.x < 9.5 && a.y > 4.0 && a.y < 11.0 && a.x + a.y < 14.5) return 6;
        if ((a.x > 11.0 && a.x < 12.6 && a.y > 4.4 && a.y < 6.0) || (a.x > 3.6 && a.x < 5.0 && a.y > 12.6 && a.y < 14.4)) return 6;
        vec2 b = vec2(HW - q.x, H - q.y);
        if (b.x > 3.4 && b.x < 7.5 && b.y > 4.2 && b.y < 8.5 && b.x + b.y < 11.5) return 5;
        if (b.x > 3.4 && b.x < 4.6 && b.y > 10.0 && b.y < 13.0) return 5;
        return q.y < 15.0 - q.x * 0.16 + 1.2 * sin(q.x * 0.35) ? 3 : 4;
    }
    if (top) return 5;
    float w = q.z * sign(-q.x);
    if (length(vec2(w + 11.0, (q.y - 36.0) * 0.6)) < 3.2) return 5;
    if (length(vec2(w - 6.0, q.y - 28.0)) < 1.2 || length(vec2(w + 2.0, q.y - 21.0)) < 1.0) return 2;
    return length(vec2(w - 3.0, (q.y - 32.0) * 0.8)) < 9.5 ? 3 : (w > 9.0 ? 2 : 3);
}
int clothColor(vec3 q, vec3 n) {
    float l = dot(n, normalize(vec3(0.35, 0.7, 0.6)));
    if (gMat == 2) {
        float b = gLapel; bool front = q.z > HW - 6.0;
        if (b < 0.7) return 8;
        if (front && abs(q.x) < 0.7) return 8;
        if (front) {
            float notch = abs(abs(q.x) - 12.5 + b * 0.9);
            if (b < 7.5 && b > 1.2 && notch < 0.6) return 8;
            if (abs(b - 8.0) < 0.6 && abs(q.x) > 2.0) return 8;
            if (b < 8.0) return b < 2.0 ? 12 : 11;
        } else if (abs(b - 7.0) < 0.6) return 8;
        else if (b < 7.0) return l > 0.2 ? 11 : 10;
    }
    return l > 0.93 ? 12 : l > 0.5 ? 11 : l > 0.0 ? 10 : 9;
}

void main() {
    vec2 px = floor(qt_TexCoord0 * size) + 0.5;
    vec2 s = vec2(px.x - size * 0.5, size * 0.5 - px.y);
    if (s.x < bounds.x || s.x > bounds.z || s.y < bounds.y || s.y > bounds.w) { fragColor = vec4(0.0); return; }
    float cp = cos(PITCH), sp = sin(PITCH);              // caméra légèrement en plongée
    vec3 dir = vec3(0.0, -sp, -cp), up = vec3(0.0, cp, -sp);
    vec3 o = vec3(s.x, 0.0, 0.0) + up * s.y - dir * 90.0;
    float t = 0.0, d = 0.0; bool hit = false;
    for (int i = 0; i < 100; i++) {
        d = field(o + dir * t);
        if (d < 0.06) { hit = true; break; }
        t += max(d * 0.72, 0.08);
        if (t > 180.0) break;
    }
    if (!hit) { fragColor = vec4(0.0); return; }
    vec3 p = o + dir * t;
    float seen = t; int shine = 0;
    if (gMat == 7) {                                     // à travers le verre : on repart derrière, en grossissant
        int held = gLeft ? 0 : int(kinds.x + 0.5); bool lens = held == 1;
        vec3 g = toolSpace(p, gLeft) - vec3(0.0, LENS_Y, 0.0);
        shine = lens && (length(g.xy + vec2(3.6, -3.6)) < 2.3 || (abs(length(g.xy) - 6.6) < 0.7 && g.x > 2.5 && g.y < -2.0)) ? 7 : 13;
        if (held == 15) { vec2 l = vec2(g.x + 12.0, g.y + 19.0); l.x -= 9.0 * sign(l.x); if (length(l + vec2(3.4, -3.6)) < 1.3) shine = 7; }
        if (held == 6 && abs(g.x * 0.6 + g.y + 27.0) < 0.9 && g.x < 0.0) shine = 7;
        gGlass = false; hit = false;
        vec3 from = p; t = 0.5;
        if (lens) {
            vec3 off = vec3(0.0, LENS_Y, 0.0) * toolR.w;
            off.xz = rot(off.xz, -turnR.x); off.yz = rot(off.yz, turnR.y); off.xy = rot(off.xy, turnR.z);
            from = mix(toolR.xyz + off, p, 0.65);
        }
        for (int i = 0; i < 60; i++) {
            d = field(from + dir * t);
            if (d < 0.06) { hit = true; break; }
            t += max(d * 0.8, 0.1); if (t > 70.0) break;
        }
        if (!hit || shine == 7 || gMat == 6 || gMat == 8) { fragColor = vec4(float(shine) / 255.0, clamp(1.0 - seen / 180.0, 0.0, 1.0), 7.0 / 255.0, 0.6); return; }
        p = from + dir * t;
    }
    int mat = gMat; vec2 e = vec2(0.35, 0.0);
    vec3 n = normalize(vec3(field(p + e.xyy) - field(p - e.xyy), field(p + e.yxy) - field(p - e.yxy), field(p + e.yyx) - field(p - e.yyx)));
    field(p); gMat = mat;
    int c;
    if (mat == 1) c = bodyColor(gRest, n);
    else if (mat == 6 || mat == 8) {
        float l = dot(n, normalize(vec3(-0.45, 0.75, 0.5)));
        c = mat == 6 ? (l > 0.8 ? 15 : l > 0.25 ? 14 : l > -0.3 ? 12 : 10) : (l > 0.6 ? 12 : l > 0.0 ? 10 : 9);
    } else if (mat == 10) c = 22 + (n.y > 0.55 ? 1 : 0);
    else if (mat == 9) {
        bool left = gLeft; float l = dot(n, normalize(vec3(-0.35, 0.65, 0.65)));
        c = toolDetail(toolSpace(p, left), int((left ? kinds.y : kinds.x) + 0.5), left ? turnL.w : turnR.w, gRamp, gRamp + (l > 0.72 ? 2 : l > 0.12 ? 1 : 0));
    } else if (mat >= 4) c = gelColor(n);
    else if (mat == 3) {
        vec2 h = rot(p.xy - hat.xy, -hat.z) / hat.w;
        float r = length(vec2(h.x, p.z / hat.w));
        c = r < 17.0 && h.y > 1.0 && h.y < 5.0 ? 9 : clothColor(gRest, n);
    } else c = clothColor(gRest, n);
    // Matière translucide : épaisseur traversée, et bulles visibles à l'intérieur.
    float thick = 0.0, bubble = 0.0;
    if (mat == 1 || mat == 4 || mat == 5) {
        for (int i = 1; i <= 14; i++) {
            vec3 r = p + dir * (float(i) * 3.0); float f = field(r);
            if (f > 0.0) break;
            thick += 1.0;
            for (int b = 0; b < 4; b++) {
                float k = float(b), y = mod(time * (1.6 + k * 0.5) + k * 13.0, 34.0) + 8.0;
                vec3 o = vec3(sin(k * 2.4 + 0.6) * 13.0 + sin(time * 0.6 + k) * 1.2, y, cos(k * 1.9) * 11.0);
                if (length(gRest - o) < 1.5 + 0.35 * k) bubble = 1.0;
            }
        }
        if (bubble > 0.5 && c >= 2 && c <= 4) c += 1;
    }
    if (shine > 0) { if (c < 6) c += 1; if (mat == 9) seen = min(seen, t); mat = 7; t = seen; }
    fragColor = vec4(float(c) / 255.0, clamp(1.0 - t / 180.0, 0.0, 1.0), float(mat) / 255.0, 0.55 + 0.45 * thick / 14.0);
}
