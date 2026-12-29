# Dirección visual — referencias técnicas aplicadas

> Registro histórico de la rama recuperada `feature/michelle-room-import` (`c7d06495185718e5b8e9d8fd5c72492404d5ca16`). Los parámetros y capturas describen esa variante, no el render vigente. La implementación actual y sus requisitos se documentan en `graficos.md`; los diseños alternativos se conservan en el historial Git.

Documento corto de las referencias estudiadas (código real, no solo descripciones)
y lo que se implementó en este repositorio. Three.js puro, sin React Three Fiber.

## Referencias estudiadas

| Repositorio | Qué se leyó | Qué se aplicó aquí |
| --- | --- | --- |
| [pmndrs/drei](https://github.com/pmndrs/drei) `src/core/Lightformer.tsx` | Un Lightformer es un mesh con `MeshBasicMaterial`, `toneMapped: false`, color × intensidad, dentro de una escena que se hornea con `PMREMGenerator.fromScene`. | `src/engine/studioEnvironment.ts`: escena propia de paneles emisivos horneada una sola vez. |
| [pmndrs/react-three-examples](https://github.com/pmndrs/react-three-examples) `src/examples/scene/tonemapping.tsx` | Operadores disponibles: ACES, AgX, Neutral. Neutral conserva la saturación del color. | `renderer.toneMapping = THREE.NeutralToneMapping` en `QueenStage.ts`. Evita que el rosa vire a blanco/amarillo con ACES. |
| [ksajayar/interactive-3d-product-showcase](https://github.com/ksajayar/interactive-3d-product-showcase) `src/scenes/Experience.tsx` y `src/scenes/PostFX.tsx` (MIT) | Entorno sintético a resolución 512 con softbox, tira cenital estrecha y un "flag" oscuro cerca del origen para dar contraste al reflejo. Ambiente bajo (~0.2) y luz clave fuerte (~2.4) para subir contraste, no para oscurecer. Bloom con umbral de luminancia y SMAA. | Entorno con seis paneles + flag oscuro, `environmentIntensity` 0.75, perfiles de luz con ambiente 0.14–0.20 y clave 0.85–1.05. Bloom con umbral 0.86. |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) `examples/jsm/postprocessing/*` y `webgl_tonemapping` | `EffectComposer(renderer, renderTarget)` acepta un render target propio; `WebGLRenderTarget` admite `samples` para MSAA; `OutputPass` respeta el tone mapping del renderer. | Render target HDR (`HalfFloatType`) con `samples: 4` en escritorio para no perder el antialiasing dentro del compositor. |

No se instaló ninguna dependencia nueva ni se copió código de los repositorios.

## Cambios de dirección artística

- **Paleta** (`src/engine/artDirection.ts`): rosa empolvado profundo, ciruela, oro cepillado, mármol, champán.
- **Iluminación** (`src/engine/QueenStage.ts`): rig de ambiente + clave con sombras + relleno + borde + foco + acento. Cada ala (suite, vestíbulo, pasarela, estudio, azotea) tiene su propio perfil con transición de 0,9 s.
- **Materiales**: oro con mapa de rugosidad cepillado procedural (`createBrushedMetalRoughnessTexture`), paredes y terciopelos más mates, menos purpurina, conos de luz estrechos y sin mezcla aditiva.
- **Escena**: plano de suelo oscuro reflectante para que la mansión no flote en el vacío; menos niebla.
- **Cámara**: campo de visión 40° en escritorio (56° en móvil); encuadres nuevos para `overview`, `grand-foyer`, `runway`, `studio-booth` y `rooftop-pool`.
- **Interfaz**: panel de ambiente oculto en modo pasarela (no choca con la barra de desfile), botón Cine compacto en móvil, `Esc` cierra paneles abiertos sin pausar el juego.

## Segunda pasada: personaje, arquitectura y encuadres

- **Vestido de gala** (`src/engine/michelleAvatar.ts`): la falda de campana pasó de dos conos apilados a un perfil torneado continuo (`LatheGeometry`, 48 segmentos, perfil de abajo hacia arriba) con una sobre-falda de tul translúcida de material propio (`tulleMat`, opacidad 0,16, `depthWrite: false`). Se añadió `dispose` implícito por el recorrido de mallas existente.
- **Michelle**: pelo con 9 mechones más finos (radio 0,021–0,027), mechones de la cara más delgados, brazos más estilizados y rostro de un solo volumen (se quitó la esfera de mentón que dejaba costura en primeros planos); iris, pupila y labios reducidos.
- **Pasarela**: la orientación al caminar usa signo de `sin(runwayPhase)`, así que Michelle mira hacia donde avanza (antes caminaba de espaldas media pasarela).
- **Arquitectura** (`src/engine/roomBuilder.ts`, `src/engine/textures.ts`): zócalo oscuro, friso dorado, pilastras con capitel y pie, tres apliques de pared con tulipa emisiva y relieve de yeso (`createPlasterBumpTexture`).
- **Cámaras** (`src/content/manifest.ts`): `overview` dentro de la suite frente al escenario (antes quedaba fuera y la caja tapaba la escena); `mirror` de cuerpo entero con el espejo detrás; `runway` más lejos y con el cartel completo visible.
- **Interfaz**: el control de sonido ambiente es ahora un botón compacto con deslizador desplegable; `Esc` cierra también la ficha de objeto y el panel de misiones sin pausar.
- **Capturas de esta pasada**: `qa-*.png` y `final-*.png` en `C:\Users\USER\AppData\Local\Temp\mrshots\`.

## Tercera pasada: paleta editorial y todas las alas

- **Paleta** (`src/engine/artDirection.ts`): paredes en malva ahumado, molduras y zócalo alto en marfil cálido (`plasterLight`), mármol marfil/greige con junta de latón (`createMarbleFloorTexture`), alfombra de terciopelo vino con ribete dorado. El rosa queda como acento (vestido, carteles, cortinas), no como color de todo.
- **Michelle** (`src/engine/michelleAvatar.ts`, `src/engine/QueenStage.ts`): cabeza 10% menor (~7,3 cabezas), párpados más finos e iris algo mayor, colorete suave (opacidad 0,42), sombra de ojos translúcida, hombros más pequeños y raya del pelo abierta; luz de belleza puntual (`beautyLight`) sobre rostro y escote. Tonos de pelo en champán/miel (`src/content/manifest.ts`).
- **Vestíbulo** (`src/engine/mansionWings.ts`): techo de yeso cálido con vigas doradas y downlights, alfombra vino, ascensor con cristaleras y montantes dorados; cámara `grand-foyer` dentro del vestíbulo.
- **Azotea**: piscina de agua turquesa (`src/engine/shaders.ts`) con mosaico aqua (`src/engine/textures.ts`) y terraza de travertino; contraste complementario con la ciudad rosa.
- **Estudio**: tarima oscura, alfombra circular ciruela, panel acústico de lamas de nogal en la cabina, muro de fondo con lámpara de línea, consola en nogal oscuro y nueva cámara `studio-booth`.
- **Pasarela**: esculturas de cristal neutro más finas y apartadas del eje; `overview` recentrada en el eje de la puerta.
- **Capturas de esta pasada**: `r2-*.png`, `fin-*.png`, `fin2-*.png` en `C:\Users\USER\AppData\Local\Temp\mrshots\`.

## Cuarta pasada: alta costura en Michelle y HUD móvil

- **Vestido** (`src/engine/michelleAvatar.ts`): bandas drapeadas off-shoulder sobre los hombros en todos los vestidos, broche de joya en la cintura, y en el vestido de gala lazo trasero con dos colas de cinta que caen sobre la falda (se ve en pasarela y en el reflejo del espejo). Sobre-falda de tul más discreta (opacidad 0,12).
- **Pose en reposo**: contraposto suave (cadera y piernas asimétricas) y brazos relajados ligeramente separados, en vez de la postura recta y simétrica.
- **HUD móvil** (`src/components/RoomHUD.tsx`, `src/App.tsx`): los botones de utilidad pasan a una rejilla 4+3 en móvil (fila en escritorio) y el control de sonido queda justo debajo.
- **Capturas de esta pasada**: `r3-*.png`, `final3-*.png` en `C:\Users\USER\AppData\Local\Temp\mrshots\`.

## Quinta pasada: investigación de referencias WebGL aplicada

Código fuente inspeccionado directamente (no solo descripciones):

- [ksajayar/interactive-3d-product-showcase](https://github.com/ksajayar/interactive-3d-product-showcase) — `src/scenes/Experience.tsx` y `src/scenes/PostFX.tsx` (MIT).
- [pmndrs/drei](https://github.com/pmndrs/drei) — `src/core/ContactShadows.tsx`.
- Ya aplicados en pasadas anteriores: [mrdoob/three.js](https://github.com/mrdoob/three.js), [pmndrs/react-three-examples](https://github.com/pmndrs/react-three-examples), Lightformer/Environment de drei.

Técnicas adoptadas:

- **Luz de silueta fría y neutra** (`silhouetteLight`, 0.7) y **kicker cálido a baja altura** (`kickerLight`, 0.4) en `src/engine/QueenStage.ts`. Hemisferio 0.4→0.34 y relleno 0.3→0.24: subir el ambiente aplana el lado en sombra, como documenta `Experience.tsx`.
- **Raya de brillo diagonal** ("hero streak") en `src/engine/studioEnvironment.ts`: Lightformer estrecho a 45° (intensidad 2.8) que recorre el borde de la falda y los metales.
- **`envMapIntensity` explícito por material** (`roomBuilder.ts`, `michelleAvatar.ts`): oro 1.3, vidrio 1.3, suelo de mármol 0.5, yeso 0.4, zócalo 0.45, satén 0.8, terciopelo 0.5, piel 0.4, pelo 0.85, vestido 0.9/0.8.
- **Espejo de respaldo sin GPU corregido**: antes tenía `roughness 0.08` + `clearcoat 1` y reflejaba el softbox del entorno como un manchón blanco; ahora `roughness 0.42`, `clearcoat 0.25`, `envMapIntensity 0.18`. El Reflector real usa color `0xd9ccd2`.
- **Cámara `mirror`** alejada a 3,85 m para ver la figura completa entre HUD y barra; labios de Michelle afinados.
- **Regresión corregida**: el muro de fondo del estudio se redujo a 4,0 m y se desplazó a la izquierda para no tapar la cámara del vestíbulo.
- No se adoptó el pase de `ContactShadows` por render de profundidad de drei: el proyecto ya combina sombras de contacto en canvas con la sombra de la luz clave en GPU, y esa ruta no se puede verificar en este entorno.
- Capturas de esta pasada: `r4-*.png`, `r5-*.png`, `final4-*.png`.

## Límites conocidos

- Los anuncios, pósters y portadas son texturas 2D en canvas sobre planos; no hay modelos GLB de personajes ni prendas.
- El render de las capturas de verificación corre sobre SwiftShader: el camino de GPU (sombras, compositor, MSAA, bloom) no se pudo inspeccionar visualmente aquí.
- El cristal líquido y el agua de la piscina son shaders planos: en plano corto no tienen volumen real.
