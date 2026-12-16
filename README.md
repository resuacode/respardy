# Respardy

Web para crear y jugar partidas de preguntas estilo concurso, con un tablero de categorías × puntuaciones, por equipos o de forma individual. Se usa en el instituto y en cumpleaños.

🌐 https://resuacode.es/respardy/

## Funcionalidades previstas

- Tablero con categorías (columnas) y puntuaciones (filas).
- Equipos configurables, turno activo y marcar acierto o fallo (con robo opcional).
- Tipos de prueba: abierta, con opciones, musical (fragmentos), vídeo (fragmento de serie o película), imagen, e imitación, dibujo o mímica.
- Editor de partidas en la web (se guarda en local, con exportación e importación JSON).
- Bancos de preguntas listos para usar en [`banks/`](banks/).

## Desarrollo

Requisitos: Node ≥ 20.19.

```bash
npm install
npm run dev            # servidor de desarrollo
npm test               # tests unitarios y de componentes (Vitest)
npm run test:watch     # TDD en modo watch
npm run coverage       # cobertura (dominio ≥ 90 %)
npm run e2e            # tests end-to-end (Playwright)
npm run lint && npm run typecheck && npm run format:check
npm run validate:banks # valida banks/*.json
```

## Metodología: SDD + TDD

El proyecto usa [GitHub Spec Kit](https://github.com/github/spec-kit). Los principios están en [`.specify/memory/constitution.md`](.specify/memory/constitution.md). Para cada feature, desde Claude Code:

1. `/speckit-specify <descripción>` crea `specs/NNN-nombre/spec.md`.
2. `/speckit-clarify` (opcional) resuelve ambigüedades.
3. `/speckit-plan` genera el plan técnico.
4. `/speckit-tasks` genera las tareas, con los tests primero.
5. `/speckit-implement` implementa con rojo → verde → refactor.

## Despliegue

Cada push a `main` o `master` ejecuta el CI y, si pasa, publica `dist/` en GitHub Pages ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). El dominio `resuacode.es` viene del user site de GitHub Pages, así que este repo se sirve en `/respardy/` sin necesidad de un CNAME propio.
