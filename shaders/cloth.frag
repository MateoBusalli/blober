#version 440
layout(location = 0) in vec2 uv;
layout(location = 1) in float loose;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; mat4 g0; mat4 g1; mat4 g2; mat4 g3; mat4 g4; mat4 g5; mat4 g6; mat4 g7; mat4 g8; mat4 g9; mat4 g10; mat4 g11; vec2 dims; float qt_Opacity; float cell; float front; };
layout(binding = 1) uniform sampler2D source;
void main() {
    if ((front > 0.5) != (loose >= 0.5)) { fragColor = vec4(0.0); return; }  // devant lui ce qui est décollé, derrière le reste ; jamais deux fois
    float c = mix(1.0, cell, smoothstep(0.2, 1.0, loose));                   // devient pixel art en se décollant
    vec2 q = c < 1.5 ? uv : (floor(uv * dims / c) + 0.5) * c / dims;
    fragColor = texture(source, clamp(q, 0.0, 1.0)) * qt_Opacity;            // garde la transparence de la fenêtre
}
