#version 440
// Fond de la roue des formes : anneau de 12 parts et disque central, en gros pixels.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; vec2 dims; float qt_Opacity; float cell; float inner; float outer; float sel; float now; };   // sel, now : part visée, part actuelle (12 = centre)
void main() {
    vec2 p = (floor(qt_TexCoord0 * dims / cell) + 0.5) * cell - dims * 0.5; float r = length(p);
    float a = mod(atan(p.x, -p.y) + 6.2831853 + 0.2617994, 6.2831853) / 0.5235988, id = floor(a), side = (0.5 - abs(fract(a) - 0.5)) * 0.5235988 * r;
    float hub = inner - 4.0 * cell; vec4 o = vec4(0.0);
    const vec3 BG = vec3(27, 22, 28) / 255.0, LINE = vec3(97, 94, 101) / 255.0, WARM = vec3(251, 204, 162) / 255.0, LIT = vec3(74, 56, 62) / 255.0;
    bool ring = r > inner && r < outer, mid = r < hub; float me = mid ? 12.0 : id;
    if (ring || mid) {
        bool on = me == sel; float edge = mid ? hub - r : min(min(r - inner, outer - r), side);
        o = vec4(on ? LIT : BG, 0.93);
        if (!mid && side < cell * 0.6) o = vec4(LINE * 0.6, 0.93);
        if ((mid ? hub - r : min(r - inner, outer - r)) < cell) o = vec4(LINE, 1.0);
        if (on && edge < cell * 1.5) o = vec4(WARM, 1.0);
        else if (me == now && edge > cell * 2.0 && edge < cell * 3.2) o = vec4(vec3(106, 155, 170) / 255.0, 1.0);
    }
    fragColor = vec4(o.rgb * o.a, o.a) * qt_Opacity;
}
