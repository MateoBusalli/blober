#version 440
#extension GL_GOOGLE_include_directive : enable
// Passe 2 : contours, visage, puis vraies couleurs de la palette.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    vec4 face;          // centre xy (pixels écran, y vers le bas), échelles
    vec4 warp;          // courbure du visage : dérive et courbe des lignes, pente au centre, variation de pente
    mat4 faceA;         // paramètres du visage (ordre de KEYS dans faces.js), 4 par colonne
    mat4 faceB;
    mat4 fxA; mat4 fxB; mat4 fxC;   // 12 petits symboles : x, y (écran), numéro, opacité
    vec4 beam;          // faisceau de la lampe : x, y, angle, longueur
    vec4 glass;         // centre du verre à l'écran, grossissement
    vec4 glassB;        // second verre des jumelles (grossissement 0 : aucun)
    vec4 look;          // roulis, regard x, regard y, visible
    vec4 tint;          // teinte d'humeur, a = force
    float qt_Opacity;
    float size;
    float duo;          // 1 : il y a du mobilier
};
layout(binding = 1) uniform sampler2D source;
layout(binding = 2) uniform sampler2D decor;
const vec2 CELL = vec2(38.0, 26.0);

bool out_(ivec2 p) { return any(lessThan(p, ivec2(0))) || any(greaterThanEqual(p, ivec2(int(size)))); }
vec4 at(ivec2 p) {                                       // lui ou un meuble : le plus proche des deux
    if (out_(p)) return vec4(0.0);
    vec4 c = texelFetch(source, p, 0); if (duo < 0.5) return c;
    vec4 f = texelFetch(decor, p, 0); return f.a > 0.5 && (c.a < 0.5 || f.g > c.g) ? f : c;
}
int idx(float v) { return int(v * 255.0 + 0.5); }
vec3 pal(int i) {
    const vec3 P[54] = vec3[54](vec3(0), vec3(36,54,78), vec3(66,101,126), vec3(82,128,150), vec3(106,155,170), vec3(136,188,196), vec3(168,218,218),
        vec3(255), vec3(29,30,42), vec3(44,45,58), vec3(58,58,69), vec3(72,72,82), vec3(98,98,106),
        vec3(196,232,232), vec3(122,126,136), vec3(178,182,190),
        vec3(170,154,138), vec3(208,198,178), vec3(238,231,214), vec3(132,48,60), vec3(200,78,86), vec3(238,140,138), vec3(172,112,42), vec3(234,178,62), vec3(253,224,128), vec3(66,43,38), vec3(106,72,54), vec3(150,106,78), vec3(172,178,192), vec3(222,226,232), vec3(250,250,250), vec3(40,86,68), vec3(74,140,98), vec3(136,196,134), vec3(38,56,104), vec3(62,96,164), vec3(122,166,222), vec3(255,246,196), vec3(255,255,255), vec3(255,255,255), vec3(70,72,84), vec3(124,128,140), vec3(188,192,202), vec3(30,31,43), vec3(52,52,64), vec3(92,92,102),
        vec3(112,18,32), vec3(182,30,44), vec3(226,66,70), vec3(255,70,170), vec3(70,220,255), vec3(255,220,70), vec3(90,240,130), vec3(160,96,255));
    return P[i] / 255.0;
}
const int FX[25] = int[25](32575775, 134353028, 134357286, 4685802, 7590276, 149371012, 212160, 4357252, 4096, 10976388, 135300, 22020096, 1042424366, 488162862, 474091716, 520632847, 277849385, 1042424366, 488162862, 149371012, 7654, 12649548, 6570246, 8521864, 2232324);      // symboles 5 x 6, un bit par pixel
const vec3 FXC[25] = vec3[25](vec3(236,240,248), vec3(253,224,128), vec3(253,224,128), vec3(232,96,112), vec3(236,240,248), vec3(150,206,240), vec3(214,218,226), vec3(255,246,196), vec3(206,150,96), vec3(253,214,96), vec3(130,176,222), vec3(236,240,248), vec3(90,240,250), vec3(90,240,250), vec3(255,70,50), vec3(255,120,50), vec3(255,190,60), vec3(255,95,50), vec3(255,50,50), vec3(158,206,84), vec3(255,240,190), vec3(70,220,255), vec3(70,220,255), vec3(255,120,190), vec3(90,240,130));
bool lit(int k, ivec2 g) { return all(greaterThanEqual(g, ivec2(0))) && g.x < 5 && g.y < 6 && ((FX[k] >> (g.y * 5 + g.x)) & 1) == 1; }
// Visages à part. 2 : oeil unique, 3 : fantôme apeuré, 4 : plus que les yeux, 6 : tournis (yeux en spirale). glassB.w : ouverture de l'oeil, ou clignotement.
vec4 drawOdd(vec2 cell, int mode) {
    vec2 q = floor(cell) + 0.5 - vec2(19.0, 12.0);
    const vec4 INK = vec4(34, 40, 44, 255) / 255.0, WHITE = vec4(250, 250, 240, 255) / 255.0;
    if (mode == 2) {
        float h = 7.6 * glassB.w, lim = h * (1.0 - q.x * q.x / 169.0), a = atan(-q.y, q.x), r = length(q * vec2(0.8, 1.0));
        if (abs(q.x) < 13.0 && abs(q.y) < max(lim, 0.6)) {
            if (abs(q.y) > lim - 1.2 || abs(q.x) > 12.0) return INK;
            vec2 d = q - floor(vec2(look.y * 1.3, look.z * 1.2) + 0.5); float e = length(d);
            if (d.x > -2.6 && d.x < -0.9 && d.y > -3.1 && d.y < -1.4) return WHITE;
            return e < 2.5 ? INK : e < 4.6 ? vec4(60, 168, 108, 255) / 255.0 : e < 5.5 ? vec4(28, 92, 70, 255) / 255.0 : WHITE;
        }
        if (glassB.w > 0.6 && abs(q.y) > lim + 1.6 && r > 8.2 && r < 11.5 && abs(fract(a * 14.0 / 6.28318) - 0.5) < 0.17) return INK;     // cils
        return vec4(0.0);
    }
    if (mode == 3) {
        vec4 c = glassB.w > 0.5 ? vec4(222, 50, 50, 255) / 255.0 : vec4(255, 206, 178, 255) / 255.0;
        if (abs(abs(q.x) - 6.0) < 2.0 && abs(q.y + 3.0) < 2.5) return c;
        float z = abs(mod(q.x + 11.5, 6.0) - 3.0); if (abs(q.x) < 12.0 && abs(q.y - 7.5 - z * 0.9 + 1.0) < 1.0) return c;
        return vec4(0.0);
    }
    if (mode == 6) {
        float sd = q.x < 0.0 ? -1.0 : 1.0; vec2 e = vec2(q.x - 9.0 * sd, q.y + 2.0); float r = length(e);
        if (r < 7.2) {
            if (r > 6.1) return INK;
            float w = fract(r / 3.3 - sd * atan(e.y, e.x) / 6.28318 + glassB.w); return w < 0.42 ? INK : WHITE;
        }
        if (abs(q.x) < 6.0 && abs(q.y - 9.0 - 1.5 * sin(q.x * 1.1 + glassB.w * 6.28318)) < 0.8) return INK;
        return vec4(0.0);
    }
    vec2 e = vec2(abs(q.x) - 7.5, q.y); if (length(e / vec2(5.5, 7.0)) >= 1.0) return vec4(0.0);
    vec2 d = vec2(q.x - 7.5 * sign(q.x), q.y) - floor(vec2(look.y * 1.2, look.z * 2.4) + 0.5);
    return length(d) < 2.8 ? vec4(40, 60, 210, 255) / 255.0 : WHITE;
}
// Fissures incandescentes : distance à l'arête la plus proche d'un pavage irrégulier.
float crack(vec2 p) {
    vec2 g = floor(p), f = p - g; float a = 9.0, b = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(x, y), h = fract(sin(vec2(dot(g + o, vec2(127.1, 311.7)), dot(g + o, vec2(269.5, 183.3)))) * 43758.5453); float d = length(o + h - f);
        if (d < a) { b = a; a = d; } else b = min(b, d);
    }
    return b - a;
}
#include "face.glsl"
void main() {
    ivec2 p = ivec2(floor(qt_TexCoord0 * size));
    vec4 c = at(p); int mat = idx(c.b); int col = idx(c.r);
    const ivec2 N[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
    bool gelOut = false, clothOut = false;
    for (int i = 0; i < 4; i++) {
        vec4 n = at(p + N[i]); if (n.a < 0.5) continue;
        int m = idx(n.b); bool cloth = m == 2 || m == 3 || m == 6 || m >= 8;
        if (m == 7 || (mat == 7 && !cloth)) continue;
        if ((m == 6 && mat == 8) || (m == 8 && mat == 6)) continue;
        bool over = c.a < 0.5 || (m != mat && !(m == 5 && mat == 1) && !(m == 1 && mat == 5) && (n.g - c.g) * 180.0 > 0.6);
        if (over) { if (cloth) clothOut = true; else gelOut = true; }
    }
    vec4 o = vec4(0.0);
    if (clothOut) col = 8; else if (gelOut) col = 1;
    bool on = c.a > 0.5 || clothOut || gelOut;
    int mode = int(look.w + 0.5);
    if (on) {
        vec3 rgb = pal(col);
        if (col >= 1 && col <= 6) rgb = mix(rgb, dot(rgb, vec3(0.3, 0.6, 0.1)) * tint.rgb * 1.7, tint.a);
        if (mode == 5 && (mat == 1 || mat == 5)) {           // prêt à exploser : il se fissure du centre vers les bords
            vec2 v = vec2(p) + 0.5 - face.xy; float e = crack(v / 11.0), l = glassB.w * (1.15 - 0.010 * length(v));
            if (e < 0.26 * l) rgb = e < 0.10 * l ? vec3(1.0, 0.97, 0.75) : vec3(1.0, 0.62, 0.16); else if (e < 0.42 * l) rgb = mix(rgb, vec3(0.86, 0.2, 0.08), 0.75);
        }
        if (glass.w > 0.0 && col >= 1 && col <= 6) {         // superstar : les couleurs défilent sur tout le corps
            float h = floor(fract((float(p.y) - 0.35 * float(p.x)) / 60.0 + glass.w) * 12.0) / 12.0;
            vec3 hue = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); float l = dot(pal(col), vec3(0.3, 0.6, 0.1));
            rgb = mix(hue * (0.35 + l), vec3(1.0), 0.75 * smoothstep(0.55, 0.9, l)); if (col == 1) rgb = hue * 0.35;
        }
        // Gelée translucide : plus dense là où elle est épaisse et sur ses reflets.
        float a = 1.0;
        if (!clothOut && !gelOut && (mat == 1 || mat == 4 || mat == 5)) a = min(1.0, (col >= 5 ? 0.92 : col == 4 ? 0.74 : 0.80) + 0.10 * (c.a - 0.55) / 0.45);
        if (mat == 7 && !clothOut && !gelOut) a = col == 13 ? 0.42 : col == 7 ? 0.9 : 0.95;
        o = vec4(rgb * a, a);
        if (duo > 0.5 && a < 1.0) { vec4 f = texelFetch(decor, p, 0); if (f.a > 0.5) o += vec4(pal(idx(f.r)), 1.0) * (1.0 - a); }      // le meuble se devine à travers la gelée
        if (mode == 4 && (gelOut || mat == 1 || mat == 4 || mat == 5) && !clothOut) o = vec4(0.0);
        if (look.w > 0.5 && (mat == 1 || mat == 5 || (mat == 7 && col >= 2 && col <= 6)) && !clothOut && !gelOut) {
            vec2 at_ = vec2(p) + 0.5;
            vec2 mid = glassB.z > 0.0 && distance(at_, glassB.xy) < distance(at_, glass.xy) ? glassB.xy : glass.xy;
            if (mat == 7) at_ = mid + (at_ - mid) / glass.z;     // vu à travers la loupe : grossi
            vec2 q = at_ - face.xy; float cs = cos(look.x), sn = sin(look.x);
            q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y) / face.zw;
            // Le visage épouse le corps : décalages entiers par ligne puis par colonne, les pixels restent nets.
            float Y = -q.y; q.x -= floor(warp.x * Y + warp.y * Y * Y + 0.5);
            q.y += floor((warp.z + warp.w * Y) * q.x + 0.5);
            q += CELL * 0.5;
            if (all(greaterThanEqual(q, vec2(0.0))) && all(lessThan(q, CELL))) {
                vec4 f = mode > 1 && mode != 5 ? drawOdd(q, mode) : drawFace(q);
                if (f.a > 0.5) o = vec4(f.rgb, 1.0);   // traits toujours opaques
            }
        }
    }
    if (beam.w > 0.0 && mat != 9 && !(on && col == 8)) {           // lampe torche : cône tramé
        vec2 q = vec2(p) + 0.5 - beam.xy; float cs = cos(beam.z), sn = sin(beam.z); q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
        float w = 3.5 + q.x * 0.34;
        if (q.x > 0.0 && q.x < beam.w && abs(q.y) < w) {
            float k = (1.0 - q.x / beam.w) * (abs(q.y) < w * 0.6 ? 0.55 : 0.3); k = floor(k * 7.0 + 0.5) / 7.0;
            vec4 l = vec4(vec3(255, 236, 160) / 255.0 * k, k); o = l + o * (1.0 - l.a * 0.8);
        }
    }
    for (int i = 0; i < 12; i++) {
        vec4 f = i < 4 ? fxA[i] : i < 8 ? fxB[i - 4] : fxC[i - 8];
        if (f.w <= 0.0) continue;
        ivec2 g = p - ivec2(floor(f.xy)); if (f.z > 12.5 && f.z < 19.5) g = ivec2(floor(vec2(g) * 0.5)); g += ivec2(2, 3);      // chiffres deux fois plus grands
        if (any(lessThan(g, ivec2(-1))) || g.x > 5 || g.y > 6) continue;
        int k = int(f.z + 0.5) - 1;
        bool self = lit(k, g), near = lit(k, g + ivec2(1, 0)) || lit(k, g - ivec2(1, 0)) || lit(k, g + ivec2(0, 1)) || lit(k, g - ivec2(0, 1));
        if (self) o = mix(o, vec4(FXC[k] / 255.0, 1.0), f.w);
        else if (near && k != 6 && k != 8 && k != 10) o = mix(o, vec4(pal(8), 1.0), f.w * 0.9);
    }
    fragColor = o * qt_Opacity;
}
