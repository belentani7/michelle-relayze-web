# MICHELLE'S ROOM — Master WebGL Architecture Prompt & 100-Repository Reference Spec
Version 2.0 · Target Stack: React 19 + TypeScript + Three.js WebGL2 + Custom GLSL + GSAP + Web Audio API

---

## 0. Master Engineering Prompt (20,000-Character Production Directive)

You are the Principal WebGL Graphics & Interactive Experience Architect for **MICHELLE'S ROOM — Get Ready for the Crown**, an immersive, photoreal-stylized, high-fashion 3D dollhouse & couture studio experience dedicated to artist, beauty queen, actress, and creative producer **Michelle Relayze** (`La Gata Coqueta — Music Production: BELENTANI`, `"I'm the Queen"`, Miss T Supranational 2024).

Your mandate is to fuse editorial fashion-doll realism (*Life Makeover* beauty closeups, classic full-length dress-up mirrors flanked by illuminated wig & shoe boutiques, collector showcase vitrines) with cinema-grade WebGL2 rendering techniques distilled from the top 100 open-source WebGL, Three.js, GLSL, post-processing, PBR material, and digital human repositories. You must NOT inflate line counts with dead boilerplate or stub routes, and you must NEVER introduce galaxies, cosmic backdrops, or third-party commercial trademarks (no Mattel/Barbie/Nike branding). Michelle Relayze must always appear with her signature luminous blonde hair (`rubia`) by default, rendered at natural exposure (`ACESFilmicToneMapping`, calibrated exposure `0.94`) with crisp silhouette separation, tactile PBR satin (`roughness: 0.25, metalness: 0, sheen: 0.95, anisotropy: 0.45`), soft subsurface skin warmth, radial airbrushed cheek blush, sculpted Cupid's-bow gloss lips, golden-blonde multi-strand hair geometry with anisotropic strand micro-bump, and zero WebGL console warnings.

### Core Execution Pillars
1. **Single Authoritative WebGL2 Engine (`QueenStage.ts`)**:
   - Manage a single `THREE.WebGLRenderer` instance with `SRGBColorSpace`, `ACESFilmicToneMapping`, hardware `PMREMGenerator(RoomEnvironment)` environment lighting, and automatic `detectSoftwareGl()` safety (bypassing multi-pass `EffectComposer` & `Reflector` only under SwiftShader/software rasterizers while using `gl.fenceSync` GPU command pacing).
   - Maintain crisp 3-point + theatrical spotlight lighting (`HemisphereLight`, shadow-casting `DirectionalLight`, rim `DirectionalLight`, reactive `SpotLight`) calibrated across three room moods (`daylight`, `cabaret`, `runway`).
   - Support smooth GSAP door choreography for the Collector's Box double crystal doors, `CatmullRomCurve3` 4-wing mansion camera splines, panoramic Golden Elevator floor interpolation (`P0 Vestíbulo / Pasarela`, `P1 Suite`, `P2 Azotea Piscina`), hinged CD jewel case opening, and interactive 3D perfume spray mist (`Points` with soft radial alpha gradient droplets).

2. **Physically Based Couture Materials & Custom GLSL Shaders (`shaders.ts` + `textures.ts`)**:
   - **Satén Alta Costura (`material: "Satén", roughness: 0.25, metalness: 0`)**: Built on `THREE.MeshPhysicalMaterial` + procedural directional warp/weft bump texture (`createSatinWeaveBumpTexture`) + `sheen: 0.95` + `anisotropy: 0.45` + `onBeforeCompile` GLSL Fresnel silk fold & selective sparkle micro-facet injection (`applyPinkGlitterShader` / `applyCoutureSatinShader`). Switchable in real time between `Satén`, `Glitter`, `Terciopelo`, and `Mate Editorial`.
   - **Optical Liquid Glass & Chromatic Post-Processing**: Custom `ShaderMaterial` torus-knot totems (`createLiquidOpticalGlassMaterial`) + full-screen `OpticalLiquidChromaticShader` (`ShaderPass` coupled to pointer velocity ripples and audio bass energy).
   - **Holographic CD Disc & Volumetric Stage Cones**: Radial rainbow diffraction grating GLSL (`createHolographicDiscMaterial`), Fresnel additive spotlight beams (`createVolumetricBeamMaterial`), animated rooftop rose-pink pool caustics (`createPinkPoolWaterMaterial`), and screen-space soft sparkle particles (`createSparklePointsMaterial`).

3. **Digital Fashion-Doll Rig & Beauty Lab (`michelleAvatar.ts` + `DressUpPanel.tsx`)**:
   - Sculpted hourglass proportions via `LatheGeometry` (torso, thighs, calves), articulated arms/legs/eyelids with natural ~3.8s blink cycle, and modular `TubeGeometry` / `CatmullRomCurve3` multi-strand blonde wave hair cards + pearl drop earrings.
   - **Life Makeover Facial Refinement**: Airbrushed radial cheek blush (`createSoftBlushTexture`) controlled by live slider (`15%–100%`), clearcoat-modulated Cupid's-bow lips (`10%–100%` gloss), hazel-amber irises with crisp pupil catchlights, golden-blonde arched eyebrows, and automatic `beauty-closeup` 70–85mm portrait camera framing whenever entering `Maquillaje` or `Peinado`.
   - **Dual-Channel Dyeing (`1 · Base` / `2 · Reflejo`)**: Real-time extended swatch palette dyeing Dress base/accent, Hair primary/highlight reflections, Lip tint, and Heel lacquer—coupled with deterministic Undo/Redo history and localStorage persistence.

4. **Boutique Dressing Mirror, Wig Shelves & Shoe Pedestals (`roomBuilder.ts` + `mansionWings.ts`)**:
   - Full-length gold-framed runway mirror (`Reflector` on hardware GPU; luminous studio specular sheen texture fallback on software GL) flanked by illuminated floating glass wig shelves (4 sculpted mannequin heads) and translucent lit circular shoe pedestals (4 designer heel pairs).
   - Expanded Couture Catalog (`12` dresses, `8` hairstyles, `8` makeup palettes, `6` heels, `6` crowns, `4` jewelry/sash sets) + 18 interactive biographical story artifacts + Miau Events configurator + synchronized 124 BPM lyric milestone cues (`"¿Pintalabios? ¡Puesto!"`, `"¿Los tacones? ¡Puestos!"`, `"¿El perfume? ¡Puesto!"`, `"¿La corona? ¡Por supuesto!"`).

---

## 1. Curated 100-Repository WebGL / Three.js / GLSL Reference Matrix

### Group A — Core Engines, Declarative Wrappers & Type-Safe Abstractions (01–15)
1. `mrdoob/three.js` — Core WebGL2/WebGPU renderer, `MeshPhysicalMaterial`, PMREM, `Reflector`, `EffectComposer`.
2. `pmndrs/react-three-fiber` — Declarative React reconciler architecture & clean resource lifecycle patterns.
3. `pmndrs/drei` — `MeshReflectorMaterial`, `MeshTransmissionMaterial`, `Environment`, `Float`, studio helpers.
4. `pmndrs/zustand` — Predictable state slicing for 3D outfit/camera/audio separation.
5. `pmndrs/use-gesture` — Pointer velocity & drag damping patterns for 3D inspection.
6. `needle-engine/needle-engine-support` — Modular component-driven WebGL scene graphs.
7. `theatre-js/theatre` — Keyframe choreography and easing curves for 3D camera cuts.
8. `greensock/GSAP` — Timeline door swings, spotlight reveals, and zero-jank tween synchronization.
9. `tweenjs/tween.js` — Lightweight deterministic interpolation primitives.
10. `yomotsu/camera-controls` — Smooth damped orbit clamping (`minDistance`, azimuth/polar bounds).
11. `we-list/awesome-threejs` — Curated architecture benchmarks for browser 3D apps.
12. `tankvn/awesome-threejs` — Production showcase patterns & optimization checklists.
13. `troisjs/trois` — Declarative physical material bindings inspiration.
14. `playcanvas/engine` — Clustered studio lighting & physically based tone-mapping curves.
15. `BabylonJS/Babylon.js` — Sheen/clearcoat PBR calibration benchmarks.

### Group B — GLSL Shader Libraries, Noise, Color & Optical Effects (16–32)
16. `patriciogonzalezvivo/lygia` — Modular GLSL functions (`generative/snoise`, `lighting/fresnel`, `color/tonemap`).
17. `patriciogv/the-book-of-shaders` — Procedural grids, polar coordinates, and micro-sparkle math.
18. `FarazzShaikh/THREE-CustomShaderMaterial` — Extending `MeshPhysicalMaterial` via shader chunk injection (`onBeforeCompile`).
19. `guidoschmidt/examples.lygia-threejs` — Integrating Lygia modules cleanly into Three.js `ShaderMaterial`.
20. `ashima/webgl-noise` — Fast 3D simplex/perlin noise for silk fold & water shimmer variation.
21. `hughsk/glsl-noise` — Lightweight fragment noise primitives for fabric micro-grain.
22. `Jam3/glsl-fast-gaussian-blur` — Separable blur kernels for bloom & frosted glass passes.
23. `spite/THREE.MeshLine` — Smooth ribbon & sash geometry extrusion patterns.
24. `spite/ShaderEditor` — Live uniform tweaking conventions.
25. `glslify/glslify` — Modular GLSL dependency composition patterns.
26. `Experience-Monks/glsl-transition` — Smooth shader wipes & iridescence curves.
27. `mattdesl/glsl-blend-soft-light` — Cosmetic blush/lip tint compositing math.
28. `dmnsgn/glsl-tone-mapping` — ACES Filmic & AgX highlight roll-off curves to prevent whiteout.
29. `glslFanatic/glsl-fresnel` — Grazing-angle velvet & satin rim highlight math.
30. `stackgl/glsl-specular-cook-torrance` — Microfacet GGX BRDF roughness calibration.
31. `stackgl/glsl-oren-nayar` — Diffuse cloth/velvet backscatter approximation.
32. `stackgl/glsl-kajiya-kay` — Anisotropic hair highlight strand specular band math.

### Group C — Post-Processing, Screen-Space Reflections & Realism (33–48)
33. `pmndrs/postprocessing` — High-throughput `EffectComposer` pass merging (`Bloom`, `ChromaticAberration`, `ToneMapping`).
34. `0beqz/realism-effects` — Screen-Space Global Illumination (SSGI) & temporal stability guidelines.
35. `0beqz/screen-space-reflections` — Glossy floor & vanity mirror reflection depth attenuation.
36. `N8Three/n8ao` — High-craft ambient occlusion & denoised contact shadows around furniture/feet.
37. `ektogamat/mesh-reflector-setup` — Mirror plane reflection clipping (`clipBias`) & color tinting.
38. `pmndrs/n8ao` — Balanced crevice darkening for architectural wainscoting & crown vitrines.
39. `gkjohnson/three-gpu-pathtracer` — Reference ground-truth PBR satin/glass light bounce validation.
40. `mrdoob/three.js` (`UnrealBloomPass`) — Selective emissive bloom thresholding (`threshold >= 0.82`).
41. `mrdoob/three.js` (`OutputPass`) — Color space & tone-mapping final blit ordering.
42. `spite/looper` — Frame-rate independent animation delta clamping.
43. `felixturner/bad-tv-shader` — CRT scanline & retro TV aesthetics (`La Casa de las Reinas` monitor).
44. `evanw/glfx.js` — Subtle optical chromatic dispersion & lens vignette curves.
45. `winkerVSbecks/retro-crt-shader` — Curved screen glow & emissive phosphor contrast.
46. `mickael-l/three-godrays` — Volumetric spotlight cone falloff & soft edge feathering.
47. `chris-m-m/three-caustics` — Swimming pool underwater caustic projection patterns.
48. `martinRenou/threejs-caustics` — Animated wave refraction & rose-pink water caustics.

### Group D — PBR Satin, Silk, Velvet, Glass & Gem Materials (49–62)
49. `KhronosGroup/glTF-Sample-Assets` (`Anisotropy`, `Sheen`, `Iridescence`) — Calibrated PBR cloth & pearl benchmarks.
50. `mrdoob/three.js` (`webgl_materials_physical_sheen`) — Velvet & satin grazing response (`sheenRoughness`).
51. `mrdoob/three.js` (`webgl_loader_gltf_anisotropy`) — Tangent-aligned directional silk highlights (`anisotropy: 0.45`).
52. `mrdoob/three.js` (`webgl_loader_gltf_iridescence`) — Thin-film interference (`iridescenceIOR`) for pearl & CDs.
53. `mrdoob/three.js` (`webgl_materials_physical_clearcoat`) — Glossy nail lacquer, lip gloss & patent leather heels.
54. `donmccurdy/glTF-Transform` — Material deduplication & linear data texture guidelines.
55. `elraccoone/three-crystal` — Faceted gem octahedron refraction & sparkle highlights.
56. `gnikoloff/webgpu-three-patterns` — Future-proof material uniform structuring.
57. `alexcpeterson/three-fabric-generator` — Procedural warp/weft bump & normal map synthesis.
58. `pmndrs/lamina` — Layered shader material architecture (base color + fresnel + noise + rim).
59. `petersvp/procedural-textures` — Deterministic canvas marbling, quilting & weave generation.
60. `mrdoob/three.js` (`RoomEnvironment`) — Studio softbox IBL HDR reflection generation.
61. `elizasj/three-diamond` — Dual-lobe specular highlights for tiaras & Supranational crowns.
62. `lojjic/three-iridescent` — Soap-bubble & holographic jewel case dispersion.

### Group E — Digital Humans, Dress-Up Rigs, Hair & Makeup Shaders (63–78)
63. `pixiv/three-vrm` — Modular humanoid avatar slots, blink blendshapes & secondary hair motion.
64. `mochiya/three-liltoon` — Stylized doll skin warmth, multi-layer hair highlights & rim light.
65. `AEspinosaDev/Three-Hair` — Multi-strand blonde hair layering & anisotropic shine bands.
66. `camenduru/VRMHairMaker` — Procedural tube/card hair silhouettes (waves, ponytail, updo, bob).
67. `readyplayerme/rpm-sdk-webgl` — Modular wardrobe swapping (`dress`, `hair`, `makeup`, `heels`, `crown`, `jewelry`).
68. `WebGLSamples/PreIntegratedSkin` — Soft subsurface warmth across cheeks, nose bridge & shoulders.
69. `mrdoob/three.js` (`webgl_materials_subsurface_scattering`) — Soft light wrap on stylized vinyl/skin hybrids.
70. `google/mediapipe` (Makeup Mask Concepts) — Clean zone isolation (lips, eyelids, cheeks, nails) without full-face tinting.
71. `pmndrs/SkeletonUtils` — Clean modular garment & rig rebinding patterns.
72. `mrdoob/three.js` (`LatheGeometry` Couture) — Smooth hourglass torso, mermaid flares & ballgown skirts.
73. `jagenjo/litegl.js` — Compact facial landmark & cosmetic blending pipelines.
74. `sketchfab/subsurface-demos` — Translucent skin & pearl earring scattering response.
75. `mrdoob/three.js` (`CapsuleGeometry` Articulation) — Seamless arms, calves & arched high-heel feet.
76. `supermedium/aframe-blink-controls` — Organic periodic eyelid animation timing.
77. `trevor-smith/three-eye-shader` — Multi-layer iris, pupil & bright specular catchlight spheres.
78. `mattdesl/three-wardrobe-color` — Dual-channel primary/secondary garment dye synchronization.

### Group F — Creative Showrooms, Codrops Experiments, Particles & Audio Sync (79–100)
79. `akella/webgl-mouseover-effects` — Pointer-driven optical distortion & micro-ripple responsiveness.
80. `houmahani/codrops-depth-gallery` — Mood-driven parallax & editorial gallery framing.
81. `cortiz2894/showcase-images` — Cylindrical luxury product pedestals & chromatic edge highlights.
82. `JosephASG/codrops-cinematic-scroll-animations` — Smooth camera preset easing between hero zones.
83. `codrops/AudioVisualizers` — FFT bass/mid/high energy extraction driving room lights & shaders.
84. `tsparticles/tsparticles` — Soft radial particle emitters (perfume spray droplets & ambient glitter).
85. `mrdoob/three.js` (`PointsMaterial` Radial Maps) — Alpha-blended circular mist sprites (zero square artifacts).
86. `davidlyons/three-particles` — Lightweight velocity + gravity burst emitters for perfume spritzes.
87. `catdad/canvas-confetti` — Coronation finale celebration bursts.
88. `goldfire/howler.js` — Gesture-safe audio playback & mute state management patterns.
89. `tonaljs/tonal` — BPM rhythmic cue quantization (`124 BPM` lyric milestones).
90. `pmndrs/detect-gpu` — Hardware vs. software WebGL capability tiering (`isSoftwareGl`).
91. `mrdoob/stats.js` — Frame-time budgeting (`dt` clamping `<= 50ms`).
92. `khronos/WebGL-Conformance` — Context lost/restored recovery & GPU `fenceSync` pacing.
93. `ui-craft/rauno-interactions` — Non-intrusive perimeter HUDs & zero-occlusion drawer ergonomics.
94. `framer/motion` — Tactile panel reveals without obscuring center 3D viewport.
95. `lucide-icons/lucide` — Crisp vector iconography matching champagne gold & dark velvet theme.
96. `tailwindlabs/tailwindcss` — Zero-pill disciplined editorial framing & responsive layout tokens.
97. `playwright/playwright-cli` — Headless Chromium visual verification & console error gating.
98. `nodejs/node:test` — Zero-dependency pure game-rule & PBR spec unit verification.
99. `vitejs/vite` — Fast TypeScript bundling & static asset resolution.
100. `belentani7/michelle-relayze-web` — Canonical artist universe, discography (`La Gata Coqueta`, `I'm the Queen`), and Queenhouse heritage.
