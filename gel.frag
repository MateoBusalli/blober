#version 440
// Sa peau quand il devient fenêtre : un grand rectangle de gelée en pixels, mêmes couleurs que son corps.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    vec2 dims;          // taille, en pixels d'écran logiques
    float cell;
    float time;
    float wobble;       // amplitude des vagues du bord, en pixels du slime
    float radius;
};
void main() {
    vec2 n = floor(dims / cell), g = floor(qt_TexCoord0 * dims / cell) + 0.5, p = g - n * 0.5;
    vec2 w = vec2(sin(g.y * 0.075 + time * 5.0) + 0.6 * sin(g.y * 0.03 - time * 3.1), sin(g.x * 0.06 + time * 4.3) + 0.6 * sin(g.x * 0.025 - time * 3.7)) * wobble;
    vec2 h = n * 0.5 - 1.0 - 1.6 * wobble + w * sign(p) * vec2(1.0); vec2 q = abs(p) - h + radius;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    if (d > 0.0) { fragColor = vec4(0.0); return; }
    vec3 c = vec3(82, 128, 150); float a = 0.93, low = (g.y / n.y);
    if (low > 0.74 + 0.012 * sin(g.x * 0.041 + time * 0.6) + 0.008 * sin(g.x * 0.017 - time * 0.4)) c = vec3(66, 101, 126);
    if (low < 0.17 + 0.008 * sin(g.x * 0.033 - time * 0.5) + 0.006 * sin(g.x * 0.013 + time * 0.3)) c = vec3(106, 155, 170);
    bool lit = p.x + p.y * 1.4 < 0.0;                                      // lumière en haut à gauche
    if (d > -1.0) { c = vec3(36, 54, 78); a = 1.0; }
    else if (d > -2.0) c = lit ? vec3(168, 218, 218) : vec3(66, 101, 126);
    else if (d > -4.0) c = lit ? vec3(136, 188, 196) : vec3(66, 101, 126);
    // reflets : un trait dans le coin, et quelques bulles qui montent
    vec2 k = vec2(g.x, g.y) - vec2(9.0, 8.0);
    if (d < -4.0 && ((k.y >= 0.0 && k.y < 2.0 && k.x > 0.0 && k.x < 14.0) || (k.x >= 0.0 && k.x < 2.0 && k.y > 0.0 && k.y < 9.0))) c = vec3(196, 232, 232);
    for (int i = 0; i < 9; i++) {
        float s = fract(sin(float(i) * 78.2) * 4375.5), v = fract(s * 7.3 + time * (0.012 + 0.012 * s)), r = 1.5 + 2.0 * fract(s * 13.0);
        vec2 b = g - floor(vec2(n.x * fract(s * 31.7) + 2.0 * sin(time * 0.7 + s * 9.0), n.y * (1.0 - v))) - 0.5; float e = length(b);
        if (d < -5.0 && e < r) c = e > r - 1.0 ? vec3(136, 188, 196) : c * 1.06;
    }
    fragColor = vec4(c / 255.0 * a, a) * qt_Opacity;
}
