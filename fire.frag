#version 440
// Flammes de scène : quatre jets qui sortent du bas de l'écran au moment du drop, en gros pixels.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; vec2 dims; vec2 spot; vec4 tip; vec4 foot; vec4 place; float qt_Opacity; float cell; float time; };
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
const float SC = 0.78;                                   // taille des jets
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.29 + noise(p * 4.3 + 3.1) * 0.16; }
void main() {
    vec2 c = floor((qt_TexCoord0 * dims - spot) / cell); vec2 p = c + 0.5; p.y = -p.y;
    float dots = mod(c.x + c.y, 2.0) * 0.05 - 0.025, heat = 0.0, blue = 0.0; vec4 o = vec4(0.0);
    for (int i = 0; i < 4; i++) {
        float x0 = (p.x - place[i]) / SC, y = p.y / SC, sd = float(i) * 17.3, top = tip[i], base = foot[i];
        if (abs(x0) > 34.0 || y < -1.0 || y > 150.0) continue;
        if (top > 2.0 && y > -1.0 && y < top + 46.0) {
            float u = max(y, 0.0) / top;
            vec2 q = vec2(x0, y);
            q.x += (fbm(vec2(y * 0.045 - time * 5.0, sd)) - 0.5) * 20.0 * u * u + (noise(vec2(y * 0.16 - time * 13.0, sd + 5.0)) - 0.5) * 6.0 * u;     // le jet se tord en montant
            float w = 1.9 + 12.0 * pow(clamp(u, 0.0, 1.0), 0.75) * (1.0 - 0.45 * u);
            vec2 g = vec2(q.x * 0.16 + sd, y * 0.075 - time * 10.0); g += 0.9 * vec2(noise(g * 1.7 + 11.0), noise(g * 1.7 + 29.0)) - 0.45;                  // volutes
            float n = fbm(g), h = 1.30 - pow(abs(q.x) / w, 1.35) - 0.85 * pow(u, 1.8) - 5.0 * max(u - 0.95, 0.0) + (n - 0.5) * (0.35 + 2.3 * u);
            h *= smoothstep(base - 6.0, base + 9.0, y + 12.0 * (n - 0.5));                     // coupé, il se détache de la tuyère
            if (h > 0.5 && y < 6.0 && abs(x0) > w * 0.45 && base < 0.0) blue = 1.0;               // gaz bleu à la sortie
            heat = max(heat, h);
            // fumée : quelques volutes pleines qui se défont au-dessus
            float v = (y - top) / 40.0, sm = fbm(vec2(x0 * 0.075 + sd, y * 0.055 - time * 2.6)) - abs(x0 - 5.0 * sin(y * 0.06 + time * 3.0)) / 34.0 - abs(v - 0.35) * 0.55;
            if (heat < 0.14 && o.a == 0.0 && sm > 0.34) o = vec4(sm > 0.42 ? vec3(92, 84, 92) / 255.0 : vec3(66, 60, 70) / 255.0, 0.26);
        }
        // escarbilles : montent en zigzag et s'éteignent
        if (top > 2.0 || base > 0.0) for (int k = 0; k < 4; k++) {
            float f = float(k), life = fract(time * (0.9 + 0.13 * f) + hash(vec2(f, sd))), yy = 20.0 + life * 112.0, xx = (hash(vec2(f, sd + 3.0)) - 0.5) * 44.0 * life + 4.0 * sin(life * 14.0 + f * 2.0);
            if (yy > base && yy < top + 34.0 && abs(x0 - xx) < 0.9 && abs(y - yy) < 0.9) o = vec4(life < 0.5 ? vec3(1.0, 0.86, 0.42) : vec3(1.0, 0.45, 0.14), 1.0);
        }
    }
    float h = heat + dots;
    if (h > 0.14) o = (h > 1.04 ? vec4(255, 253, 236, 255) : h > 0.88 ? vec4(255, 240, 160, 255) : h > 0.70 ? vec4(255, 208, 72, 255) : h > 0.52 ? vec4(255, 158, 40, 255) : h > 0.37 ? vec4(244, 104, 30, 255) : h > 0.25 ? vec4(206, 54, 30, 245) : vec4(118, 26, 36, 205)) / 255.0;
    if (blue > 0.5) o = vec4(vec3(110, 170, 255) / 255.0, 0.95);
    fragColor = vec4(o.rgb * o.a, o.a) * qt_Opacity;
}
