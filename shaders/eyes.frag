#version 440
#extension GL_GOOGLE_include_directive : enable
// Ses yeux et ses sourcils seuls, pour l'en-tête de son appli (la bouche reste dans le corps).
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float mouth;        // 1 : visage entier
    mat4 faceA;
    mat4 faceB;
    vec4 look;
};
#include "face.glsl"
void main() {
    vec2 q = qt_TexCoord0 * vec2(38.0, 26.0);
    vec4 f = q.y > 16.0 && mouth < 0.5 ? vec4(0.0) : drawFace(q);
    fragColor = vec4(f.rgb * f.a, f.a) * qt_Opacity;
}
