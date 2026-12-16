# michelle-relayze-web — AGENTS.md

> Repositorio del ecosistema belentani7. Adaptado automáticamente con superpowers + impeccable.

## Contexto del proyecto

Repositorio clonado de GitHub (belentani7/michelle-relayze-web). Tecnología detectada: has-html.

## Reglas de desarrollo

### Protocolo spec-first

Toda modificación sigue: PRD → SRS → Design Doc → ADR → Plan → Tests GWT.

### Impeccable (diseño frontend)

Registro brand y product. Pre-ship checklist obligatoria:
- Body text contrast >= 4.5:1
- No muted gray on tinted backgrounds
- Line length capped at 65-75ch
- Display letter-spacing >= -0.04em
- No gradient text
- No side-stripe borders
- No eyebrow on every section
- No identical card grids
- No nested cards
- z-index semántico, nunca 999/9999
- Animaciones con prefers-reduced-motion
- No bounce ni elastic easing
- Touch targets >= 44px
- Estados vacío, error y carga diseñados

### Tokens de diseño (CANON)

- Negro vacío: #05030a
- Rojo neón: #ff073a
- Dorado Zion: #d4af37
- Cyan señal: #4de8e0

## Seguridad

- No commitear secretos, API keys, tokens ni credenciales.
- Ejecutar gitleaks antes de cada push.
- CODEOWNERS: @belentani7 revisión requerida.

## Comandos

- Despliegue: copiar archivos (cero build) salvo que el repo tenga package.json o equivalent.

## Convenciones de commit

`type(scope): summary` (feat, fix, docs, chore, refactor, test, perf, style).

<!-- BELENTANI-10X-SMALL-MODELS:BEGIN -->
## Protocolo 10× (Modelos Pequeños) y Taxonomía
- **Manifiesto inmutable:** `C:\Users\USER\.belentani\MANIFESTO_INMUTABLE_BELENTANI.md` (`.sha256` verificable; no editar en silencio).
- **Dividir en 10 lotes (~10% c/u):** En modelos pequeños o contexto acotado, dividir TODA tarea, lectura o cambio en 10 micro-pasos atómicos (`01/10` alcance → `02/10` contrato → `03/10` repro/test → `04..06/10` slices → `07/10` a11y/perf → `08/10` gitleaks → `09/10` lint/build/test → `10/10` smoke + checkpoint). Leer máximo ~100 líneas por vista.
- **Nem toda ferramenta é repositório:** Separar **Repos Git** (código + tests + historial) de **Herramientas/CLIs/MCPs/Skills/Scripts** (`.noiacore/mcp-servers`, `Desktop/VibeClean`, `BELENTANI-AGENT-TOOLS`, `.belentani/agent-harness`, `gh`/`uv`/`gitleaks`) y de **Artefactos/Mídia/Backups** (`G:\Mi unidad`, Desktop dumps). No contar herramientas como repos ni forzar plantillas de app sobre utilidades.
- **Botón Honesto y privacidad:** Reportar solo `PASÓ | FALLÓ | NO EJECUTADO | NO APLICA` con salida real; nunca leer `00_PRIVADO_SENSIBLE/**`, `04_LEGAL_Y_DEFENSA/**` ni credenciales; mantener separados artista, clientes y educación.
<!-- BELENTANI-10X-SMALL-MODELS:END -->
