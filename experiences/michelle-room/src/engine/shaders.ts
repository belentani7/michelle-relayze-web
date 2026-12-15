import * as THREE from 'three';

export interface GlitterUniformHandle {
  uGlitterTime: { value: number };
  uGlitterEnergy: { value: number };
  uGlitterDensity: { value: number };
  uGlitterIntensity: { value: number };
  uGlitterColor: { value: THREE.Color };
}

/**
 * Modular GLSL Pink Glitter micro-facet extension injected into MeshPhysicalMaterial
 * via onBeforeCompile so dresses, stilettos, and couture props keep full PBR lighting
 * + RoomEnvironment reflections while sparkling with animated Rosa Reina & diamond flakes.
 */
export function applyPinkGlitterShader<T extends THREE.MeshStandardMaterial>(
  material: T,
  options?: {
    density?: number;
    intensity?: number;
    glitterColor?: number;
  }
): T {
  const density = options?.density ?? 54.0;
  const intensity = options?.intensity ?? 1.25;
  const glitterColor = new THREE.Color(options?.glitterColor ?? 0xffa6df);

  const uniforms: GlitterUniformHandle = {
    uGlitterTime: { value: 0 },
    uGlitterEnergy: { value: 0 },
    uGlitterDensity: { value: density },
    uGlitterIntensity: { value: intensity },
    uGlitterColor: { value: glitterColor },
  };

  material.userData.glitterUniforms = uniforms;
  material.customProgramCacheKey = () => 'queenhouse-pink-glitter-v1';

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlitterTime = uniforms.uGlitterTime;
    shader.uniforms.uGlitterEnergy = uniforms.uGlitterEnergy;
    shader.uniforms.uGlitterDensity = uniforms.uGlitterDensity;
    shader.uniforms.uGlitterIntensity = uniforms.uGlitterIntensity;
    shader.uniforms.uGlitterColor = uniforms.uGlitterColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vGlitterLocalPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vGlitterLocalPos = position;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uGlitterTime;
        uniform float uGlitterEnergy;
        uniform float uGlitterDensity;
        uniform float uGlitterIntensity;
        uniform vec3 uGlitterColor;
        varying vec3 vGlitterLocalPos;

        float qhHash13(vec3 p3) {
          p3 = fract(p3 * 0.1031);
          p3 += dot(p3, p3.zyx + 31.32);
          return fract((p3.x + p3.y) * p3.z);
        }
        vec3 qhHash33(vec3 p3) {
          p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
          p3 += dot(p3, p3.yxz + 33.33);
          return fract((p3.xxy + p3.yxx) * p3.zyx);
        }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec3 gCoord = vGlitterLocalPos * uGlitterDensity;
          vec3 gCell = floor(gCoord);
          vec3 gFract = fract(gCoord) - 0.5;
          vec3 rnd = qhHash33(gCell);

          // Micro-facet normal aligned differently per glitter flake
          vec3 flakeNormal = normalize(vec3(rnd.x - 0.5, rnd.y - 0.5, (rnd.z - 0.5) * 0.7 + 0.65));
          vec3 viewDirG = normalize(vViewPosition);
          float distCell = length(gFract - (rnd - 0.5) * 0.42);
          float inFlake = smoothstep(0.38, 0.12, distCell);

          float twinkle = 0.55 + 0.45 * sin(uGlitterTime * (3.0 + rnd.x * 4.5) + rnd.y * 6.2831);
          float specGlint = pow(max(dot(flakeNormal, viewDirG), 0.0), 14.0);
          float sparkleMask = step(0.68, rnd.z) * inFlake * specGlint * twinkle;

          vec3 rainbowShift = mix(uGlitterColor, vec3(1.0, 0.96, 0.90), rnd.x);
          float silkFresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDirG)), 2.6) * 0.09;
          totalEmissiveRadiance += rainbowShift * sparkleMask * uGlitterIntensity * (1.0 + uGlitterEnergy * 1.15);
          totalEmissiveRadiance += uGlitterColor * silkFresnel;
        }`
      );
  };

  return material;
}

/**
 * Optical Liquid Pink Crystal shader for architectural prisms, collector accents,
 * and sculptural glass elements (thin-film chromatic Fresnel without cosmic/galaxy motifs).
 */
export function createLiquidOpticalGlassMaterial(
  baseHex = 0xff8ad1,
  edgeHex = 0xfff3c4
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseHex) },
      uEdgeColor: { value: new THREE.Color(edgeHex) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vec3 pos = position;
        float ripple = sin(pos.y * 4.5 + uTime * 2.1) * cos(pos.x * 3.8 - uTime * 1.5);
        pos += normal * ripple * 0.012;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uEnergy;
      uniform vec3 uBaseColor;
      uniform vec3 uEdgeColor;

      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      vec3 prismPalette(float t) {
        vec3 a = vec3(0.75, 0.42, 0.62);
        vec3 b = vec3(0.25, 0.35, 0.35);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.92, 0.25, 0.65);
        return a + b * cos(6.28318 * (c * t + d));
      }

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        if (!gl_FrontFacing) N = -N;

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.1);
        float flow = sin(vLocalPos.y * 6.0 - uTime * 2.4 + vLocalPos.x * 3.0) * 0.5 + 0.5;
        vec3 chromatic = prismPalette(fresnel * 0.8 + flow * 0.28 + uTime * 0.12);

        vec3 col = mix(uBaseColor, chromatic, 0.55 + fresnel * 0.42);
        col += uEdgeColor * pow(fresnel, 2.8) * (0.75 + uEnergy * 0.6);

        float alpha = clamp(0.32 + fresnel * 0.58, 0.28, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * Post-processing Optical Liquid & RGB Chromatic Aberration ShaderPass
 * inspired by optical lens distortion, mouse liquid ripple, and editorial pink vignette.
 */
export const OpticalLiquidChromaticShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uMouseRipple: { value: 0 },
    uAberration: { value: 0.0022 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uMouse;
    uniform float uMouseRipple;
    uniform float uAberration;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;

      // Subtle interactive liquid wave distortion around pointer
      vec2 toMouse = uv - uMouse;
      float mDist = length(toMouse);
      float wave = sin(mDist * 38.0 - uTime * 7.5) * exp(-mDist * 7.5) * uMouseRipple;
      vec2 distortedUv = uv + normalize(toMouse + vec2(0.0001)) * wave * 0.0055;

      // Optical radial RGB chromatic aberration near frame edges
      vec2 dir = distortedUv - 0.5;
      float edgeDist = dot(dir, dir);
      vec2 shift = dir * uAberration * edgeDist * 2.4;

      float r = texture2D(tDiffuse, distortedUv + shift).r;
      float g = texture2D(tDiffuse, distortedUv).g;
      float b = texture2D(tDiffuse, distortedUv - shift).b;
      vec3 col = vec3(r, g, b);

      // Soft warm-pink cinematic rim vignette
      float vig = smoothstep(0.95, 0.34, length(dir));
      col *= mix(0.84, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

/**
 * Custom GLSL thin-film iridescent holographic shader for collector CDs & crystal accents.
 */
export function createHolographicDiscMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: 0 },
      uBaseColor: { value: new THREE.Color(0xf6c3db) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uEnergy;
      uniform vec3 uBaseColor;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      vec3 spectralColor(float t) {
        vec3 a = vec3(0.55, 0.50, 0.58);
        vec3 b = vec3(0.45, 0.42, 0.42);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.85, 0.15, 0.55);
        return a + b * cos(6.28318 * (c * t + d));
      }

      void main() {
        vec3 V = normalize(vViewPos);
        vec3 N = normalize(vNormalView);
        if (!gl_FrontFacing) N = -N;

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 1.8);
        vec2 centered = vUv - vec2(0.5);
        float radius = length(centered);
        float angle = atan(centered.y, centered.x);

        float grooves = sin(radius * 180.0 - uTime * 2.0) * 0.06;
        float spectralPhase = fract(angle * 0.3183 + radius * 1.4 + fresnel * 0.65 + uTime * 0.18);
        vec3 rainbow = spectralColor(spectralPhase);

        float glint = pow(max(0.0, cos(angle * 2.0 + uTime * 2.4)), 10.0) * (0.45 + uEnergy * 0.7);
        vec3 col = mix(uBaseColor, rainbow, 0.72 + fresnel * 0.25) + grooves + vec3(1.0, 0.92, 0.98) * glint;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

/**
 * Custom GLSL animated Queen-Pink rooftop pool water shader with ripples & Fresnel gold speculars.
 */
export function createPinkPoolWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color(0xff84c8) },
      uDeepColor: { value: new THREE.Color(0x881054) },
      uHighlightColor: { value: new THREE.Color(0xfff4d2) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWaveHeight;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float w1 = sin(pos.x * 3.6 + uTime * 1.8) * cos(pos.y * 3.2 - uTime * 1.4);
        float w2 = sin((pos.x + pos.y) * 5.2 - uTime * 2.3) * 0.5;
        float wave = (w1 + w2) * 0.018;
        pos.z += wave;
        vWaveHeight = wave;
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uHighlightColor;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWaveHeight;

      void main() {
        vec2 p = vUv * 7.0;
        float caustic1 = sin(p.x * 2.2 + uTime * 1.6 + sin(p.y * 2.0 - uTime * 1.1));
        float caustic2 = cos(p.y * 2.6 - uTime * 1.4 + cos(p.x * 1.8 + uTime * 0.9));
        float shimmer = smoothstep(0.35, 0.98, 0.5 + 0.25 * (caustic1 + caustic2));

        float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float edgeGlow = 1.0 - smoothstep(0.0, 0.14, edgeDist);

        vec3 base = mix(uDeepColor, uShallowColor, 0.45 + vWaveHeight * 12.0 + edgeGlow * 0.35);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(viewDir.y, 0.0), 2.5);

        vec3 col = base + uHighlightColor * (shimmer * 0.35 + fresnel * 0.45 + edgeGlow * 0.22);
        gl_FragColor = vec4(col, 0.9);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

/**
 * Soft additive volumetric light beam shader for runway & stage spotlights.
 */
export function createVolumetricBeamMaterial(colorHex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: 0.42 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uTime;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vec3 V = normalize(vViewPos);
        vec3 N = normalize(vNormalView);
        float rimFade = pow(abs(dot(N, V)), 1.6);
        float verticalFade = smoothstep(0.0, 0.72, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
        float pulse = 0.88 + 0.12 * sin(uTime * 3.0 + vUv.y * 6.0);
        float alpha = rimFade * verticalFade * uIntensity * pulse;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.55));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Infinite editorial studio backdrop: deep midnight plum fading to a soft
 * Rosa Reina horizon glow, so the dollhouse floats in a lit fashion set
 * instead of a flat background color. Tuned per lighting mood.
 */
export function createStudioBackdropMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0x1a0b14) },
      uMidColor: { value: new THREE.Color(0x3a142a) },
      uBottomColor: { value: new THREE.Color(0x6b264e) },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 1.25 + 0.42, 0.0, 1.0);
        vec3 col = mix(uBottomColor, uMidColor, smoothstep(0.0, 0.46, h));
        col = mix(col, uTopColor, smoothstep(0.42, 1.0, h));

        // Soft studio glow band near the horizon, behind the mansion
        float band = exp(-pow((dir.y - 0.08) * 4.6, 2.0));
        col += uBottomColor * band * 0.22;

        // Very gentle dither to prevent banding on low-bit displays
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        col += grain * 0.012;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
}

/**
 * Custom GLSL twinkling Rosa Reina & champagne-gold glitter dust shader (fashion glamour, no galaxies).
 */
export function createSparklePointsMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aScale;
      attribute vec3 aColor;

      uniform float uTime;
      uniform float uEnergy;
      uniform float uPixelRatio;

      varying float vTwinkle;
      varying float vSpin;
      varying vec3 vColor;

      void main() {
        vColor = aColor;
        vec3 pos = position;
        pos.y += sin(uTime * 0.95 + aPhase) * 0.16;
        pos.x += cos(uTime * 0.6 + aPhase * 1.3) * 0.09;

        vSpin = uTime * 1.4 + aPhase;
        vTwinkle = 0.42 + 0.58 * sin(uTime * 3.2 + aPhase * 3.1);
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aScale * (1.1 + uEnergy * 0.55) * uPixelRatio * (145.0 / max(1.0, -mvPos.z));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying float vTwinkle;
      varying float vSpin;
      varying vec3 vColor;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float c = cos(vSpin);
        float s = sin(vSpin);
        vec2 ruv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
        float d = length(uv);
        if (d > 0.5) discard;

        // 4-point + diagonal 8-point pink glitter star sparkle
        float cross1 = max(0.0, 1.0 - abs(ruv.x) * 10.0) * max(0.0, 1.0 - abs(ruv.y) * 2.3)
                     + max(0.0, 1.0 - abs(ruv.y) * 10.0) * max(0.0, 1.0 - abs(ruv.x) * 2.3);
        float diag = max(0.0, 1.0 - abs(uv.x - uv.y) * 9.0) * max(0.0, 1.0 - abs(uv.x + uv.y) * 3.0);
        float core = smoothstep(0.30, 0.0, d);
        float alpha = clamp((core * 0.85 + (cross1 + diag * 0.45) * 0.78) * vTwinkle, 0.0, 1.0);
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
