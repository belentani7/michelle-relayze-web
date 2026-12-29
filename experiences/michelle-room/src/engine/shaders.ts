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
          float inFlake = 1.0 - smoothstep(0.12, 0.38, distCell);

          float twinkle = 0.55 + 0.45 * sin(uGlitterTime * (2.2 + rnd.x * 3.1) + rnd.y * 6.2831);
          float specGlint = pow(max(dot(flakeNormal, viewDirG), 0.0), 26.0);
          // Seda fina: sólo unas pocas motas, sutiles, en los picos de luz.
          float sparkleMask = step(0.86, rnd.z) * inFlake * specGlint * twinkle;

          vec3 rainbowShift = mix(uGlitterColor, vec3(1.0, 0.94, 0.86), rnd.x);
          float silkFresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDirG)), 3.0) * 0.05;
          totalEmissiveRadiance += rainbowShift * sparkleMask * uGlitterIntensity * 0.45 * (1.0 + uGlitterEnergy * 0.6);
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

        vec3 col = mix(uBaseColor * 0.55, chromatic * 0.7, 0.35 + fresnel * 0.35);
        col += uEdgeColor * pow(fresnel, 3.2) * (0.22 + uEnergy * 0.25);

        float alpha = clamp(0.2 + fresnel * 0.42, 0.18, 0.72);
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
      vec2 distortedUv = uv + normalize(toMouse + vec2(0.0001)) * wave * 0.002;

      // Optical radial RGB chromatic aberration near frame edges
      vec2 dir = distortedUv - 0.5;
      float edgeDist = dot(dir, dir);
      vec2 shift = dir * uAberration * edgeDist * 2.4;

      float r = texture2D(tDiffuse, distortedUv + shift).r;
      float g = texture2D(tDiffuse, distortedUv).g;
      float b = texture2D(tDiffuse, distortedUv - shift).b;
      vec3 col = vec3(r, g, b);

      // Viñeta suave de galería: sólo hunde las esquinas, sin tocar el centro.
      float vig = 1.0 - smoothstep(0.34, 0.72, length(dir));
      col *= mix(0.94, 1.0, vig);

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
        vec3 N = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
        N = normalize(N + vec3(caustic1, 0.0, caustic2) * 0.085);
        float fresnel = pow(1.0 - clamp(dot(viewDir, N), 0.0, 1.0), 3.0);
        vec3 reflected = reflect(-viewDir, N);
        vec3 sky = mix(vec3(0.55,0.12,0.24), vec3(0.09,0.055,0.21), smoothstep(0.0, 0.68, reflected.y));
        float highlight = pow(max(dot(reflected, normalize(vec3(-0.49,0.32,-1.0))), 0.0), 150.0);
        vec3 col = mix(base * 0.62, sky, fresnel);
        col += uHighlightColor * (shimmer * 0.14 + highlight * 1.3 + edgeGlow * 0.17);
        gl_FragColor = vec4(col, 0.86);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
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
        float verticalFade = smoothstep(0.0, 0.72, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
        float pulse = 0.88 + 0.12 * sin(uTime * 3.0 + vUv.y * 6.0);
        float alpha = rimFade * verticalFade * uIntensity * pulse;
        gl_FragColor = vec4(uColor, clamp(alpha * 0.5, 0.0, 0.28));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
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
        float cross1 = max(0.0, 1.0 - abs(ruv.x) * 14.0) * max(0.0, 1.0 - abs(ruv.y) * 3.0)
                     + max(0.0, 1.0 - abs(ruv.y) * 14.0) * max(0.0, 1.0 - abs(ruv.x) * 3.0);
        float core = 1.0 - smoothstep(0.0, 0.22, d);
        float alpha = clamp((core * 0.55 + cross1 * 0.32) * vTwinkle * 0.5, 0.0, 1.0);
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
