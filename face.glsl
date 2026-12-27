// Partagé par ink.frag et eyes.frag : a besoin de faceA, faceB et look.
// Une case du visage -> couleur, a = 0 si rien.
vec4 drawFace(vec2 cell) {
    vec2 q = floor(cell) + 0.5;
    vec4 E = faceA[0], L = faceA[1], P = faceA[2], B = faceA[3], S = faceB[0], M = faceB[1], O = faceB[2];
    const vec4 INK = vec4(34, 50, 74, 255) / 255.0, WHITE = vec4(246, 250, 250, 255) / 255.0, SOFT = vec4(74, 115, 139, 255) / 255.0, RED = vec4(190, 92, 92, 255) / 255.0;
    float side = q.x < 19.0 ? -1.0 : 1.0;
    float x = (q.x - 19.0) * side - E.x;                 // > 0 vers l'extérieur
    float inward = -x / E.z;
    // sourcils
    float len = B.y, u = -x / max(len, 0.01);
    if (len > 0.6 && abs(x) < len) {
        float by = side < 0.0 ? B.z + S.x * u + S.y * u * u : B.w + S.z * u + S.w * u * u;
        if (floor(by) == floor(q.y)) return INK;
    }
    // yeux
    float ex = x + (E.y - q.y) * L.x, ey = q.y - E.y;     // penchés
    float e = length(vec2(ex / E.z, ey / E.w)), inner = length(vec2(ex / max(E.z - 1.0, 0.1), ey / max(E.w - 1.0, 0.1)));
    float lid = (side < 0.0 ? L.y : L.z) + L.w * pow(abs(ex) / E.z, L.w > 0.0 ? 2.0 : 6.0) + P.x * inward;
    float lidWide = lid < E.y ? E.z * sqrt(max(0.0, 1.0 - pow((lid - E.y) / E.w, 2.0))) : E.z;
    if (floor(lid) == floor(q.y) && abs(ex) < lidWide) return INK;
    if (e < 1.0 && floor(q.y) > floor(lid)) {
        if (inner >= 1.0) return mix(SOFT, INK, clamp(P.y, 0.0, 1.0));
        vec2 c = vec2(19.0 + side * (E.x + P.w), B.x) + look.yz;
        c = floor(c) + 0.5;                              // la pupille avance de pixel en pixel
        vec2 d = q - c;
        if (faceB[2].w > 0.5 && d == vec2(-1.0)) return WHITE;
        if (length(d) < P.z) return INK;
        return WHITE;
    }
    // bouche
    float m = (q.x - O.z) / max(M.y, 0.1);
    if (abs(m) < 1.0) {
        float y0 = M.x + max(O.x - 5.0, 0.0) * 0.5 * (1.0 - sqrt(1.0 - m * m)) + M.z * m * m + M.w * smoothstep(-0.3, -0.7, m), y1 = y0 + max(O.x, 0.0) * sqrt(1.0 - m * m * 0.8);
        if (floor(q.y) >= floor(y0) && floor(q.y) <= floor(y1))
            return O.y > 0.5 && O.x > 2.5 && q.y > y0 + O.x * 0.5 && floor(q.y) < floor(y1) && abs(m) < 0.55 ? RED : INK;
    }
    return vec4(0.0);
}
