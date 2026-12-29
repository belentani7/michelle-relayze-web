# Michelle’s Room · Dirección de arte y plan gráfico

## PRD

La vitrina presenta a Michelle de cuerpo entero. La corona, el traje y el espejo
deben destacar tanto en el móvil como en la pantalla de escritorio. El jugador
puede elegir la máxima definición desde Pausa sin reiniciar su partida.

## SRS

Conservar la ruta relativa de Pages, el vestidor, las historias, Miau Events,
las cámaras y las fotos. En escritorio con GPU, iniciar en Máxima. En móviles
y WebGL por software, iniciar en Automática. Guardar la elección localmente.
Limitar el tamaño de los búferes y mantener la ruta ligera en software.
Al recuperar velocidad, Automática debe respetar el límite de píxeles.

## Diseño

Ciruela oscura, luz de camerino champán y rosa frambuesa. Componer la portada
con la misma cámara 3D del juego. Reservar un lateral para los controles y
la parte inferior en vertical. Usar pliegues reales en la falda y las cortinas,
luz localizada y sombras de contacto para separar los planos de la habitación.

## ADR

Mantener Three.js y el entorno de estudio local. Las texturas de iluminación
estática se generan al construir la escena. El reflejo planar y el compositor
HDR quedan en la ruta acelerada. La resolución se calcula por superficie,
densidad y límite de textura para evitar asignaciones ilimitadas en pantallas 4K.
Se reutiliza el mismo render para las capturas y para la vista interactiva.

Referencias consultadas para las decisiones técnicas

- [Three.js, materiales físicos](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) y [ejemplo de tejido](https://github.com/mrdoob/three.js/blob/master/examples/webgl_loader_gltf_sheen.html). Respuesta del satén a luces rasantes.
- [Drei, ContactShadows](https://github.com/pmndrs/drei/blob/master/src/core/ContactShadows.tsx) y [ejemplo de Three.js](https://threejs.org/examples/webgl_shadow_contact.html). Caída suave bajo los objetos.
- [Portfolio Ale](https://github.com/aleocampodev/portfolio-ale). Iluminación precalculada de interiores interactivos.
- [Three.js, OutputPass](https://threejs.org/docs/pages/OutputPass.html). Conversión de color al final del compositor.

## Plan

1. Revisar la escena de main, los materiales y las capturas iniciales.
2. Ajustar la cámara, la vitrina, el vestuario y la decoración del camerino.
3. Calibrar luz, reflejos, perfiles de calidad y capturas.
4. Verificar controles y salida de producción en escritorio y móvil.

## Pruebas de aceptación

- Dada la portada, al abrir la vitrina se centra la suite y aparece el HUD.
- Dada una pantalla de alta densidad, al seleccionar Máxima se acota el
  tamaño del búfer y se conserva la selección al recargar.
- Dado un dispositivo sin aceleración, al entrar se mantienen los detalles
  geométricos y la iluminación local sin exigir reflejos ni composición HDR.
- Dado un cambio de tejido, al girar la cámara la costura lateral se mantiene
  cerrada y el borde inferior sigue el relieve de la falda.

## Uso y comprobación

Abrir **Pausa → Calidad gráfica** con el botón de pausa o con P. La elección
se conserva por navegador si el almacenamiento local está disponible.

| Ajuste | Automática | Máxima |
| --- | ---: | ---: |
| Presupuesto de escritorio con GPU | 2,6 Mpx | 5 Mpx |
| Presupuesto móvil con GPU | 0,85 Mpx | 2,2 Mpx |
| Presupuesto por software | 1,1 Mpx | 1,8 Mpx |
| Lado del reflejo en GPU compatible | 512 px | 1024 px en escritorio, 768 px en móvil |
| Anchura de la tira JPG | 1080 px | 2160 px |

Los presupuestos son límites superiores. El detalle de la foto depende del
tamaño real del lienzo. El efecto FXAA se aplica después de la conversión a sRGB.
En equipos sin soporte para los búferes HDR se utiliza el espejo texturizado.

Desde `experiences/michelle-room` ejecutar `npm ci`, `npm run lint`,
`npm test` y `npm run build`. Desde la raíz ejecutar `node scripts/smoke-test.mjs`.
La web sirve `experiences/michelle-room/dist/index.html`. Probar también
`?autostart=1` para entrar directamente en la suite.
