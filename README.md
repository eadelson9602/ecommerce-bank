# Ecommerce Bank

SPA del checkout en Vue 3 + Vite. El API vive en el repo [`ecommerce-bank-back`](https://github.com/eadelson9602/ecommerce-bank-back).

| Recurso                     | URL                                                                                                                  |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Tienda desplegada (AWS)     | [https://d9j4oa0m8uqzt.cloudfront.net](https://d9j4oa0m8uqzt.cloudfront.net)                                         |
| API y Swagger               | [https://d9j4oa0m8uqzt.cloudfront.net/api/docs](https://d9j4oa0m8uqzt.cloudfront.net/api/docs)                       |
| Diagramas de arquitectura   | [`ecommerce-bank-back/docs/diagramas`](https://github.com/eadelson9602/ecommerce-bank-back/tree/main/docs/diagramas) |
| Tarjeta de prueba (sandbox) | `4242 4242 4242 4242`, cualquier vencimiento futuro y CVV de 3 dígitos                                               |

La UI usa PrimeVue 4 con el preset `Atelier` sobre Aura (`src/app/theme/primevue.ts`) y Tailwind CSS 4 con `tailwindcss-primeui`. Los tokens Material 3 y el shell viven en `src/app/styles/shell.css`; cada feature trae sus estilos en `presentation/styles` y los carga con su ruta.

El estado está en Vuex 4, con un módulo por feature: `catalog` y `checkout`. No se persiste en `localStorage` ni `sessionStorage`: el carrito, el contacto y los metadatos públicos de la transacción en curso (`reference`, `status`, `amountInCents`, `productId`) viven en la sesión de checkout del API, atada a una cookie `HttpOnly`, y se rearman al recargar (`F5`) para continuar exactamente en el paso actual del progreso. La compra es como invitado; no hay cuentas con contraseña. El idioma es español por defecto e inglés, y la elección queda en la cookie `locale`. La fuente `Roboto` se sirve auto-hospedada desde `@fontsource/roboto`, sin llamadas a orígenes de terceros.

El pago sensible vive en la feature `payments` y jamás toca Vuex (ni PAN, ni CVV, ni tokens). El tokenizador y la pasarela de cobro se entregan con provide/inject (`CARD_TOKENIZER`, `PAYMENT_GATEWAY`). La tarjeta va directo a la pasarela con `credentials: 'omit'`, reconociendo logos SVG de Visa y Mastercard desde el prefijo del BIN, y al API solo viajan el token y la aceptación del reglamento con `Idempotency-Key`. El resumen y estado se presentan en un componente **Backdrop** adaptable desde móvil (`375×667` iPhone SE). Mientras el cobro está pendiente la SPA consulta su estado cada 2,5 s. El desafío 3DS se muestra en un iframe con `sandbox` y sin `allow-same-origin`. Al aprobarse, el resultado avisa "Te llevamos al producto en 8 s" y redirige a la página del producto con el stock actualizado; mientras tanto ofrece el seguimiento `/orders/:reference?token=…` con el estado de entrega asignada.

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
| `npm run test:e2e`  | Playwright sobre la tienda desplegada en 5 navegadores          |

Cada función tiene como máximo 100 líneas de código y cada archivo 500. Las pruebas viven junto al código como `*.spec.ts`. Jest compila los SFC `.vue` con `@vue/compiler-sfc` (`test/vue-sfc-transformer.mjs`) y monta páginas y componentes reales con `@vue/test-utils` sobre `jsdom`.

### Cobertura

`npm run test:cov`: 42 suites y 173 pruebas con Jest, sobre todos los componentes `.vue` y módulos `.ts` de `src`. El umbral mínimo es 80 % en cada métrica.

| Métrica    | Cobertura |
| ---------- | --------: |
| Sentencias |   95,39 % |
| Ramas      |   87,71 % |
| Funciones  |   94,03 % |
| Líneas     |   94,86 % |

### Navegadores (E2E)

`npm run test:e2e` corre Playwright contra la tienda desplegada. Revisa que el catálogo cargue sus fotos y recorre el camino del producto al resumen de pago: datos de entrega, tarjeta Visa con su logo, tarifa base, total y botón **Pagar** habilitado. En cada pantalla comprueba que nada desborde a lo ancho. Con `E2E_PAY=1` además paga en sandbox y espera el regreso automático al producto.

El workflow `e2e.yml` lo corre después de cada despliegue. [Última corrida](https://github.com/eadelson9602/ecommerce-bank/actions/runs/50235949913): 10 de 10.

| Perfil              | Motor    | Pantalla   | Resultado |
| ------------------- | -------- | ---------- | --------- |
| Safari · iPhone SE  | WebKit   | 375 × 667  | ✓         |
| Chrome · iPhone SE  | Chromium | 375 × 667  | ✓         |
| Firefox · 375×667   | Gecko    | 375 × 667  | ✓         |
| Chrome · escritorio | Chromium | 1280 × 720 | ✓         |
| Safari · escritorio | WebKit   | 1280 × 720 | ✓         |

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

| Workflow  | Cuándo                  | Qué hace                                                                                                                 |
| --------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `ci.yml`  | push a `main` y cada PR | Auditoría, formato, ESLint, cobertura y build                                                                            |
| `cd.yml`  | push a `main` o manual  | Pruebas, build, artefacto `spa-dist`, sync a S3 (assets inmutables, `index.html` sin caché) e invalidación de CloudFront |
| `e2e.yml` | tras cada CD o manual   | Playwright sobre la tienda desplegada en Safari, Chrome y Firefox; el modo manual puede completar el pago en sandbox     |

El CD publica solo si el repositorio tiene el secret `AWS_ROLE_ARN` (rol asumido por OIDC) y la variable `SPA_BUCKET`. Variables opcionales: `SPA_DISTRIBUTION_ID`, `AWS_REGION` y `VITE_API_BASE`, que queda vacía cuando el API se sirve en el mismo dominio. Dependabot revisa npm cada semana y las actions cada mes.

## Git

Husky instala dos hooks al correr `npm install`:

- `pre-commit`: lint-staged formatea y corrige lo que va al commit, y luego corre `npm test`.
- `commit-msg`: commitlint exige Conventional Commits (`tipo: descripción`, en español, sin punto final) y elimina la línea `Co-authored-by: Grok Build` si aparece.

El repositorio es de evaluación. `package.json` queda en `private` y `UNLICENSED`.
