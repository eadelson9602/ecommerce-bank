# Ecommerce Bank

SPA del checkout en Vue 3 + Vite. El API vive en el repo `ecommerce-bank-back`.

La UI usa PrimeVue 4 con el preset `Atelier` sobre Aura (`src/app/theme/primevue.ts`) y Tailwind CSS 4 con `tailwindcss-primeui`. Los tokens Material 3 y el shell viven en `src/app/styles/shell.css`; cada feature trae sus estilos en `presentation/styles` y los carga con su ruta.

El estado está en Vuex 4, con un módulo por feature: `catalog` y `checkout`. No se persiste en el navegador: el carrito y el contacto viven en la sesión de checkout del API, atada a una cookie, y se rearman al recargar. La compra es como invitado; no hay cuentas de cliente. El idioma es español por defecto e inglés, y la elección queda en la cookie `locale`.

El pago vive en la feature `payments` y no pasa por Vuex. El tokenizador y la pasarela de cobro se entregan con provide/inject (`CARD_TOKENIZER`, `PAYMENT_GATEWAY`). La tarjeta va directo a la pasarela y al API solo viajan el token y la aceptación del reglamento, con una clave `Idempotency-Key` por intento. Mientras el cobro está pendiente la SPA consulta su estado cada 2,5 s. El desafío 3DS se muestra en un iframe con `sandbox` y sin `allow-same-origin`. Al aprobarse, el resultado ofrece el enlace de seguimiento `/orders/:reference?token=…`, que consulta la compra con el token del enlace o con la cookie de la sesión.

## Arquitectura

Hexagonal, organizada por features. Cada feature es un contexto con sus propias capas:

```text
src/
  main.ts                 arranque: store, router e i18n
  app/                    composición de la aplicación
    App.vue, layouts/     shell y selector de idioma
    pages/                páginas que no pertenecen a una feature
    router/               rutas con carga diferida
    store/                store raíz que registra los módulos de cada feature
    i18n/                 vue-i18n, idioma inicial y cookie `locale`
    styles/               Tailwind, PrimeIcons, tokens Material 3 y shell
    theme/                preset de PrimeVue
  features/<feature>/
    domain/               modelos, reglas y puertos. Sin Vue ni Vuex
    application/          casos de uso que devuelven `Result`. Solo dependen del dominio
    infrastructure/       adaptadores de los puertos (HTTP al API)
    presentation/         páginas, componentes y módulo Vuex
    index.ts              API pública de la feature
  shared/
    domain/result.ts      `Result` para Railway Oriented Programming
    infrastructure/http/  cliente JSON con credenciales hacia el API
```

ESLint hace cumplir los límites:

- El dominio no importa capas externas ni `vue`, `vuex`, `vue-router` o `vue-i18n`.
- Application no importa `infrastructure` ni `presentation`, ni el framework.
- Una feature no importa `src/app` y solo usa otra feature por su `index.ts`.
- `src/shared` no depende de `src/app` ni de las features.

## Cómo iniciar

Requisito: Node.js `>=22.23.4` (`.nvmrc`).

```bash
cp .env.example .env
npm install
npm run dev
```

La app escucha en `http://localhost:3000`. Con `VITE_API_BASE` vacío, Vite reenvía `/api` y `/media` a `http://127.0.0.1:3001`. Otro destino se define con `API_PROXY_TARGET`.

```bash
npm run build      # vue-tsc + build de producción en dist/
npm run preview
```

## Calidad

| Comando             | Qué hace                                                        |
| ------------------- | --------------------------------------------------------------- |
| `npm run lint`      | ESLint con Prettier, reglas de Vue y límites de la arquitectura |
| `npm run format`    | Prettier sobre `src` y `test`                                   |
| `npm run typecheck` | `vue-tsc` sobre la app y la config de Vite                      |
| `npm test`          | Jest                                                            |
| `npm run test:cov`  | Cobertura. Falla si alguna métrica no supera el 80 %            |

Cada función tiene como máximo 100 líneas de código y cada archivo 500. Las pruebas viven junto al código como `*.spec.ts`. Jest no compila SFC: las rutas perezosas resuelven a `test/stubs/component.ts`.

### Cobertura

`npm run test:cov`: 36 suites y 151 pruebas.

| Área                    | Sentencias  | Ramas       | Funciones   | Líneas      |
| ----------------------- | ----------- | ----------- | ----------- | ----------- |
| `src/app`               | 100 %       | 92.31 %     | 100 %       | 100 %       |
| `src/features/catalog`  | 100 %       | 100 %       | 100 %       | 100 %       |
| `src/features/checkout` | 100 %       | 100 %       | 100 %       | 100 %       |
| `src/features/payments` | 99.21 %     | 97.93 %     | 96.92 %     | 99.03 %     |
| `src/shared`            | 100 %       | 100 %       | 100 %       | 100 %       |
| **Total**               | **99.62 %** | **98.68 %** | **98.85 %** | **99.55 %** |

## Seguridad (OWASP Top 10)

| Riesgo                                      | Control en la SPA                                                                                                                                | Dónde se comprueba                                          |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| A01 Control de acceso                       | El seguimiento pide el token del enlace o la cookie de la sesión; un 401 se muestra como enlace ajeno                                            | `http-order-tracker.spec.ts`                                |
| A02 Fallas criptográficas / datos sensibles | La tarjeta va directo a la pasarela con `credentials: 'omit'`; al API solo llegan tokens. No hay `localStorage` ni `sessionStorage`              | `payments/security.spec.ts`, ESLint `no-restricted-globals` |
| A03 Inyección y XSS                         | Sin `v-html`, `eval` ni `new Function`. El desafío 3DS corre en un iframe `sandbox` sin `allow-same-origin`                                      | ESLint, `payments/security.spec.ts`                         |
| A04 Diseño inseguro                         | La feature de pagos no importa Vuex: tarjeta y tokens nunca entran al store. El caso de uso corta cualquier token con forma de número de tarjeta | ESLint `no-restricted-imports`, `charge-checkout.spec.ts`   |
| A08 Integridad                              | Cada intento de cobro lleva su `Idempotency-Key` para que un reenvío no cobre dos veces                                                          | `payments/security.spec.ts`                                 |
| A09 Registro                                | `no-console` en `src`: nada del comprador termina en la consola                                                                                  | ESLint                                                      |

## Despliegue

La SPA se publica en S3 detrás de CloudFront. El stack `spa-cdn` vive en `ecommerce-bank-back/infra`: sirve `/api/*` desde el mismo dominio, así la cookie de sesión es de primer origen, y reescribe a `index.html` toda ruta sin extensión, incluidas `/products/:id` y `/orders/:reference`.

| Workflow | Cuándo                  | Qué hace                                                                                                                 |
| -------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `ci.yml` | push a `main` y cada PR | Auditoría, formato, ESLint, cobertura y build                                                                            |
| `cd.yml` | push a `main` o manual  | Pruebas, build, artefacto `spa-dist`, sync a S3 (assets inmutables, `index.html` sin caché) e invalidación de CloudFront |

El CD publica solo si el repositorio tiene el secret `AWS_ROLE_ARN` (rol asumido por OIDC) y la variable `SPA_BUCKET`. Variables opcionales: `SPA_DISTRIBUTION_ID`, `AWS_REGION` y `VITE_API_BASE`, que queda vacía cuando el API se sirve en el mismo dominio. Dependabot revisa npm cada semana y las actions cada mes.

## Git

Husky instala dos hooks al correr `npm install`:

- `pre-commit`: lint-staged formatea y corrige lo que va al commit, y luego corre `npm test`.
- `commit-msg`: commitlint exige Conventional Commits (`tipo: descripción`, en español, sin punto final) y elimina la línea `Co-authored-by: Grok Build` si aparece.

El repositorio es de evaluación. `package.json` queda en `private` y `UNLICENSED`.
