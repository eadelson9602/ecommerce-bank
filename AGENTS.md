# AGENTS.md

SPA en Vue 3 + Vite con Vuex 4, vue-router y vue-i18n. No hay SSR ni Nuxt. El API es `ecommerce-bank-back` y se consume en el mismo origen bajo `/api`.

## Arquitectura

Hexagonal, por features, en `src/features/<feature>/{domain,application,infrastructure,presentation}`:

- `domain`: modelos, reglas puras y puertos (interfaces). No importa capas externas ni el framework.
- `application`: casos de uso. Devuelven `Result` de `@/shared/domain/result` (Railway Oriented Programming). Dependen del dominio y reciben los puertos por parámetro.
- `infrastructure`: adaptadores de los puertos. El HTTP usa `apiJson` de `@/shared/infrastructure/http/api-client`.
- `presentation`: páginas, componentes, composables, estilos, rutas y el módulo Vuex. El módulo se crea con una fábrica (`createCatalogStore(repository)`) que recibe los adaptadores, invoca casos de uso y nunca llama a `fetch`. Las páginas usan el facade `useCatalog()`, no `useStore()` directo.
- `index.ts`: lo único que otras partes importan de la feature: fábrica del store, adaptadores, rutas, facades y componentes reutilizables.

`src/app` compone todo: store raíz, router, i18n, layout y estilos globales. Las features no importan `src/app`. `src/shared` no importa features. ESLint (`no-restricted-imports`) rechaza las dependencias que rompen esas reglas.

Para una feature nueva, crea las cuatro capas y exporta desde `index.ts` la fábrica del store, sus adaptadores y sus rutas. `src/app/store/index.ts` arma el módulo con los adaptadores HTTP (raíz de composición) y lo suma a `RootState`; `src/app/router/routes.ts` suma las rutas. Cada página se carga con `component: () => import(...)` e importa los estilos de su feature (`presentation/styles`).

## Convenciones

- Imports con alias `@/` hacia `src`. Sin extensión `.js`.
- Textos de la UI en `src/app/i18n/locales/{es,en}.json`, con las mismas claves en los dos idiomas. Español por defecto.
- Datos de tarjeta solo en memoria del formulario. Nunca en Vuex, `localStorage` ni en logs.
- Prettier: comillas simples, `printWidth` 100, coma final. Funciones de 100 líneas como máximo.

## Pruebas

Jest con `ts-jest` en modo ESM (`node --experimental-vm-modules`). Las pruebas van junto al código como `*.spec.ts` e importan de `@jest/globals`. La cobertura se mide sobre `src/**/*.ts` y el umbral es 81 % en líneas, sentencias, funciones y ramas. Cubre el comportamiento que cambias con pruebas enfocadas.
