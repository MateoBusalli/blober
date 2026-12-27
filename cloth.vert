#version 440
// La fenêtre gobée : une toile lisse passant par 8 x 6 points (x, y, part décollée).
layout(location = 0) in vec4 qt_Vertex;
layout(location = 1) in vec2 qt_MultiTexCoord0;
layout(location = 0) out vec2 uv;
layout(location = 1) out float loose;
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; mat4 g0; mat4 g1; mat4 g2; mat4 g3; mat4 g4; mat4 g5; mat4 g6; mat4 g7; mat4 g8; mat4 g9; mat4 g10; mat4 g11; vec2 dims; float qt_Opacity; float cell; float front; };
vec3 node(int i, int j) {
    int n = j * 8 + i, k = n / 4, c = n - k * 4;
    mat4 m = k == 0 ? g0 : k == 1 ? g1 : k == 2 ? g2 : k == 3 ? g3 : k == 4 ? g4 : k == 5 ? g5 : k == 6 ? g6 : k == 7 ? g7 : k == 8 ? g8 : k == 9 ? g9 : k == 10 ? g10 : g11;
    return m[c].xyz;
}
vec3 spline(vec3 a, vec3 b, vec3 c, vec3 d, float t) { return b + 0.5 * t * (c - a + t * (2.0 * a - 5.0 * b + 4.0 * c - d + t * (3.0 * (b - c) + d - a))); }
vec3 row(int j, float x) {
    int i = int(min(floor(x), 6.0)); vec3 b = node(i, j), c = node(i + 1, j);
    return spline(i > 0 ? node(i - 1, j) : 2.0 * b - c, b, c, i < 6 ? node(i + 2, j) : 2.0 * c - b, x - float(i));
}
void main() {
    uv = qt_MultiTexCoord0;
    float y = uv.y * 5.0, x = uv.x * 7.0; int j = int(min(floor(y), 4.0)); vec3 b = row(j, x), c = row(j + 1, x);
    vec3 p = spline(j > 0 ? row(j - 1, x) : 2.0 * b - c, b, c, j < 4 ? row(j + 2, x) : 2.0 * c - b, y - float(j));
    loose = clamp(p.z, 0.0, 1.0);
    gl_Position = qt_Matrix * vec4(p.xy, 0.0, 1.0);
}
