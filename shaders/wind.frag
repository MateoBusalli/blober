#version 440
// Souffle aspiré : filets d'air en spirale, en gros pixels, dans un cône tourné vers la fenêtre.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; vec2 dims; vec2 mouth; vec2 aim; float qt_Opacity; float cell; float time; float force; float reach; };
float hash(float n) { return fract(sin(n * 91.7) * 43758.5); }
void main() {
    vec2 p = (floor(qt_TexCoord0 * dims / (cell * 1.5)) + 0.5) * cell * 1.5 - mouth;
    float r = length(p), k = r / reach;
    float cone = dot(p / max(r, 1.0), normalize(aim));
    if (force <= 0.0 || k > 1.0 || r < cell * 10.0 || cone < 0.35) { fragColor = vec4(0.0); return; }
    float a = atan(p.y, p.x) + 0.9 * log(k + 0.05), s = a * 5.4, lane = floor(s), id = hash(lane + 3.0);
    float run = fract(log(k + 0.03) * 0.42 + time * (1.3 + 0.7 * id) + id * 7.0);
    float line = abs(fract(s) - 0.5) * r / 5.4, thick = cell * (1.0 + 0.9 * k);
    float on = step(line, thick) * step(run, 0.34 + 0.16 * id);
    float v = on * force * smoothstep(1.0, 0.6, k) * smoothstep(0.35, 0.6, cone); v = floor(v * 4.0 + 0.5) / 4.0;
    fragColor = vec4(vec3(0.92, 0.98, 1.0), 1.0) * v * 0.85 * qt_Opacity;
}
