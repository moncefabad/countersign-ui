# Third Party Notices

Countersign is MIT-licensed. It uses the third-party software and assets below, under their own licences, unmodified.

## What ships

| Where | Asset | Licence | Notes |
|---|---|---|---|
| Registry components (installed into your project by `npx shadcn add @countersign/...`) | `radix-ui`, `clsx`, `tailwind-merge` | MIT | npm dependencies, installed from npm with their own licence files |
| | `class-variance-authority` | Apache-2.0 | npm dependency; no NOTICE file in the package |
| | `lucide-react` | ISC (portions MIT, from Feather) | Interface icons; licence text below |
| | Tailwind CSS v4 | MIT | Required in your project (peer) |
| Figma library | Lucide icons (`lucide-static` 0.460.0) | ISC | Interface icons in Figma; licence text below |
| Figma library and docs site | Geist and Geist Mono (npm `geist` 1.9.2) | SIL Open Font License 1.1 | Fonts aren't committed to this repository; the docs site loads them from the `geist` package. Licence text below |

**shadcn/ui:** no shadcn/ui component source is copied. Countersign's components are written for this system; the shadcn CLI (MIT) only builds the registry JSON and installs it.

**Glyphs, tokens and the countersign stroke** are original to Countersign (MIT).

## Licence rule

1. **What ships must be permissive:** MIT, ISC, Apache-2.0, BSD, 0BSD or OFL. "What ships" means the registry items (and the npm dependencies they install) and the docs site's client bundle.
2. **Dev-only tools may use any OSI-approved licence**, used unmodified. They never ship in a registry item or the client bundle.
3. **Named exceptions:** `sentry` (FSL, not OSI-approved) is allowed inside Lighthouse only while Lighthouse error reporting stays off; `caniuse-lite` (CC-BY-4.0, a data licence) is allowed with the attribution below.

## Dev-only packages under rule 2 or 3

None of these ships in the registry or in the docs site's client bundle.

| Package | Licence | Pulled in by | Rule |
|---|---|---|---|
| `@axe-core/playwright`, `axe-core` | MPL-2.0 (OSI) | Accessibility tests (Playwright); also `eslint-plugin-jsx-a11y` | Rule 2: test tool, unmodified |
| `lightningcss` | MPL-2.0 (OSI) | Vite (Vitest) and Tailwind CSS v4 | Rule 2: build tool, unmodified |
| `@img/sharp-libvips-*` | LGPL-3.0-or-later (OSI) | Optional dependency of Next.js (`sharp`, image optimisation) | Rule 2: not used (the site has no `next/image`); dynamically linked binary, unmodified |
| `sentry` | FSL-1.1-Apache-2.0 | `@sentry/node`, a dependency of Lighthouse | Rule 3: Lighthouse sends nothing unless `--enable-error-reporting` is passed; `scripts/lighthouse.mjs` never passes it |
| `caniuse-lite` | CC-BY-4.0 | browserslist (Next.js, shadcn) | Rule 3: browser-support data. Attribution: Can I Use, https://caniuse.com |
| `type-fest` | MIT OR CC0-1.0 | various | Rule 1 (MIT option); types only |

<!-- generated:dependencies:start (python3 -I scripts/third_party.py) -->
## Direct npm dependencies

| Package | Version | Kind | Licence | Used for |
|---|---|---|---|---|
| `class-variance-authority` | 0.7.1 | dependency | Apache-2.0 | Component variants (registry) |
| `clsx` | 2.1.1 | dependency | MIT | Class names (registry) |
| `geist` | 1.9.2 | dependency | SIL OPEN FONT LICENSE | Fonts (docs site; recommended for consumers) |
| `lucide-react` | 1.86.0 | dependency | ISC | Interface icons (registry) |
| `marked` | 18.4.0 | dependency | MIT | Renders DESIGN.md on the For AI agents page (server-side, at build time) |
| `next` | 16.4.6 | dependency | MIT | Docs site framework |
| `radix-ui` | 1.8.1 | dependency | MIT | Accessible primitives: dialog, select, tabs, tooltip, toast, checkbox, switch (registry) |
| `react` | 19.3.1 | dependency | MIT | UI runtime |
| `react-dom` | 19.3.1 | dependency | MIT | UI runtime |
| `tailwind-merge` | 3.7.3 | dependency | MIT | Class merging (registry) |
| `@axe-core/playwright` | 4.14.1 | devDependency | MPL-2.0 | Accessibility tests |
| `@playwright/test` | 1.65.2 | devDependency | Apache-2.0 | Keyboard and axe tests |
| `@tailwindcss/postcss` | 4.3.5 | devDependency | MIT | Tailwind build |
| `@testing-library/jest-dom` | 8.0.0 | devDependency | MIT | Unit tests |
| `@testing-library/react` | 16.3.3 | devDependency | MIT | Unit tests |
| `@testing-library/user-event` | 14.6.14 | devDependency | MIT | Unit tests |
| `@types/node` | 24.19.4 | devDependency | MIT | Types |
| `@types/react` | 19.3.3 | devDependency | MIT | Types |
| `@types/react-dom` | 19.3.0 | devDependency | MIT | Types |
| `@vitejs/plugin-react` | 6.3.1 | devDependency | MIT | Unit tests |
| `ai` | 7.1.1 | devDependency | Apache-2.0 | AI SDK connection tests and example (scripted model, no network) |
| `eslint` | 10.16.0 | devDependency | MIT | Linting |
| `eslint-config-next` | 16.4.6 | devDependency | MIT | Lint rules |
| `jsdom` | 31.0.1 | devDependency | MIT | Unit tests |
| `lighthouse` | 13.6.0 | devDependency | Apache-2.0 | Local Lighthouse |
| `rolldown` | 1.3.4 | devDependency | MIT | Bundle-size measurement (scripts/bundle-size.mjs) |
| `shadcn` | 4.23.1 | devDependency | MIT | Registry build and install (CLI) |
| `tailwindcss` | 4.3.5 | devDependency | MIT | Styling (registry peer) |
| `typescript` | 6.0.3 | devDependency | Apache-2.0 | Type checking |
| `vitest` | 5.1.2 | devDependency | MIT | Unit tests |

## All installed packages

725 packages are installed by `npm ci` (direct and transitive). By licence: MIT 602, Apache-2.0 49, ISC 24, BSD-2-Clause 14, BSD-3-Clause 13, BlueOak-1.0.0 8, MPL-2.0 5, (MIT OR CC0-1.0) 2, 0BSD 2, SIL OPEN FONT LICENSE 1, LGPL-3.0-or-later 1, FSL-1.1-Apache-2.0 1, CC-BY-4.0 1, (AFL-2.1 OR BSD-3-Clause) 1, CC0-1.0 1.

<details>
<summary>Full inventory</summary>

| Package | Version | Licence |
|---|---|---|
| `@adobe/css-tools` | 4.5.0 | MIT |
| `@ai-sdk/gateway` | 4.0.163 | Apache-2.0 |
| `@ai-sdk/provider` | 4.0.40 | Apache-2.0 |
| `@ai-sdk/provider-utils` | 5.0.88 | Apache-2.0 |
| `@alloc/quick-lru` | 5.3.0 | MIT |
| `@axe-core/playwright` | 4.14.1 | MPL-2.0 |
| `@babel/code-frame` | 7.29.7 | MIT |
| `@babel/compat-data` | 7.29.7 | MIT |
| `@babel/core` | 7.29.16 | MIT |
| `@babel/generator` | 7.29.16 | MIT |
| `@babel/helper-annotate-as-pure` | 7.29.7 | MIT |
| `@babel/helper-compilation-targets` | 7.29.13 | MIT |
| `@babel/helper-create-class-features-plugin` | 7.29.16 | MIT |
| `@babel/helper-globals` | 7.29.7 | MIT |
| `@babel/helper-member-expression-to-functions` | 7.29.14 | MIT |
| `@babel/helper-module-imports` | 7.29.7 | MIT |
| `@babel/helper-module-transforms` | 7.29.16 | MIT |
| `@babel/helper-optimise-call-expression` | 7.29.7 | MIT |
| `@babel/helper-plugin-utils` | 7.29.7 | MIT |
| `@babel/helper-replace-supers` | 7.29.16 | MIT |
| `@babel/helper-skip-transparent-expression-wrappers` | 7.29.13 | MIT |
| `@babel/helper-string-parser` | 7.29.15 | MIT |
| `@babel/helper-validator-identifier` | 7.29.7 | MIT |
| `@babel/helper-validator-option` | 7.29.7 | MIT |
| `@babel/helpers` | 7.29.16 | MIT |
| `@babel/parser` | 7.29.15 | MIT |
| `@babel/plugin-syntax-jsx` | 7.29.7 | MIT |
| `@babel/plugin-syntax-typescript` | 7.29.7 | MIT |
| `@babel/plugin-transform-modules-commonjs` | 7.29.16 | MIT |
| `@babel/plugin-transform-typescript` | 7.29.16 | MIT |
| `@babel/preset-typescript` | 7.29.16 | MIT |
| `@babel/runtime` | 7.29.16 | MIT |
| `@babel/template` | 7.29.7 | MIT |
| `@babel/traverse` | 7.29.16 | MIT |
| `@babel/types` | 7.29.15 | MIT |
| `@cacheable/memory` | 2.2.0 | MIT |
| `@cacheable/utils` | 2.5.0 | MIT |
| `@dotenvx/dotenvx` | 1.75.1 | BSD-3-Clause |
| `@dotenvx/primitives` | 0.8.0 | BSD-3-Clause |
| `@emnapi/core` | 1.11.3 | MIT |
| `@emnapi/runtime` | 1.11.3 | MIT |
| `@emnapi/wasi-threads` | 1.2.3 | MIT |
| `@eslint-community/eslint-utils` | 4.10.1 | MIT |
| `@eslint-community/eslint-utils` | 4.9.1 | MIT |
| `@eslint-community/regexpp` | 4.12.4 | MIT |
| `@eslint/config-array` | 0.23.7 | Apache-2.0 |
| `@eslint/config-helpers` | 0.7.0 | Apache-2.0 |
| `@eslint/core` | 1.2.1 | Apache-2.0 |
| `@eslint/object-schema` | 3.0.5 | Apache-2.0 |
| `@eslint/plugin-kit` | 0.7.3 | Apache-2.0 |
| `@exodus/bytes` | 1.16.0 | MIT |
| `@floating-ui/core` | 1.8.0 | MIT |
| `@floating-ui/dom` | 1.8.0 | MIT |
| `@floating-ui/react-dom` | 2.1.9 | MIT |
| `@floating-ui/utils` | 0.2.12 | MIT |
| `@formatjs/ecma402-abstract` | 2.3.6 | MIT |
| `@formatjs/fast-memoize` | 2.2.7 | MIT |
| `@formatjs/icu-messageformat-parser` | 2.11.4 | MIT |
| `@formatjs/icu-skeleton-parser` | 1.8.16 | MIT |
| `@formatjs/intl-localematcher` | 0.6.2 | MIT |
| `@humanfs/core` | 0.19.2 | Apache-2.0 |
| `@humanfs/node` | 0.16.8 | Apache-2.0 |
| `@humanfs/types` | 0.15.0 | Apache-2.0 |
| `@humanwhocodes/module-importer` | 1.0.1 | Apache-2.0 |
| `@humanwhocodes/retry` | 0.4.3 | Apache-2.0 |
| `@img/colour` | 1.1.0 | MIT |
| `@img/sharp-darwin-arm64` | 0.35.6 | Apache-2.0 |
| `@img/sharp-libvips-darwin-arm64` | 1.3.5 | LGPL-3.0-or-later |
| `@isaacs/nonrecursive-glob-match` | 1.1.0 | BlueOak-1.0.0 |
| `@jridgewell/gen-mapping` | 0.3.13 | MIT |
| `@jridgewell/remapping` | 2.3.5 | MIT |
| `@jridgewell/resolve-uri` | 3.1.3 | MIT |
| `@jridgewell/sourcemap-codec` | 1.6.0 | MIT |
| `@jridgewell/trace-mapping` | 0.3.31 | MIT |
| `@keyv/bigmap` | 1.3.1 | MIT |
| `@keyv/serialize` | 1.1.1 | MIT |
| `@modelcontextprotocol/core` | 2.4.0 | Apache-2.0 |
| `@modelcontextprotocol/server` | 2.4.0 | Apache-2.0 |
| `@napi-rs/wasm-runtime` | 1.2.2 | MIT |
| `@next/env` | 16.4.6 | MIT |
| `@next/eslint-plugin-next` | 16.4.6 | MIT |
| `@next/swc-darwin-arm64` | 16.4.6 | MIT |
| `@nodelib/fs.scandir` | 2.1.5 | MIT |
| `@nodelib/fs.stat` | 2.0.5 | MIT |
| `@nodelib/fs.walk` | 1.2.8 | MIT |
| `@nolyfill/is-core-module` | 1.0.39 | MIT |
| `@opentelemetry/api` | 1.10.0 | Apache-2.0 |
| `@oxc-parser/binding-darwin-arm64` | 0.152.0 | MIT |
| `@oxc-project/types` | 0.152.0 | MIT |
| `@oxc-project/types` | 0.160.0 | MIT |
| `@paulirish/trace_engine` | 0.0.67 | BSD-3-Clause |
| `@playwright/test` | 1.65.2 | Apache-2.0 |
| `@puppeteer/browsers` | 3.3.0 | Apache-2.0 |
| `@radix-ui/number` | 1.1.3 | MIT |
| `@radix-ui/primitive` | 1.2.0 | MIT |
| `@radix-ui/react-accessible-icon` | 1.2.0 | MIT |
| `@radix-ui/react-accordion` | 1.3.1 | MIT |
| `@radix-ui/react-alert-dialog` | 1.2.1 | MIT |
| `@radix-ui/react-arrow` | 1.1.17 | MIT |
| `@radix-ui/react-aspect-ratio` | 1.2.0 | MIT |
| `@radix-ui/react-avatar` | 1.3.1 | MIT |
| `@radix-ui/react-checkbox` | 1.4.1 | MIT |
| `@radix-ui/react-collapsible` | 1.2.1 | MIT |
| `@radix-ui/react-collection` | 1.2.0 | MIT |
| `@radix-ui/react-compose-refs` | 1.1.5 | MIT |
| `@radix-ui/react-context` | 1.3.0 | MIT |
| `@radix-ui/react-context-menu` | 2.4.1 | MIT |
| `@radix-ui/react-dialog` | 1.3.1 | MIT |
| `@radix-ui/react-direction` | 1.2.0 | MIT |
| `@radix-ui/react-dismissable-layer` | 1.2.1 | MIT |
| `@radix-ui/react-dropdown-menu` | 2.2.1 | MIT |
| `@radix-ui/react-focus-guards` | 1.2.0 | MIT |
| `@radix-ui/react-focus-scope` | 1.3.1 | MIT |
| `@radix-ui/react-form` | 0.3.0 | MIT |
| `@radix-ui/react-hover-card` | 1.2.1 | MIT |
| `@radix-ui/react-id` | 1.1.4 | MIT |
| `@radix-ui/react-label` | 2.1.17 | MIT |
| `@radix-ui/react-menu` | 2.2.1 | MIT |
| `@radix-ui/react-menubar` | 1.2.1 | MIT |
| `@radix-ui/react-navigation-menu` | 1.4.1 | MIT |
| `@radix-ui/react-one-time-password-field` | 0.2.1 | MIT |
| `@radix-ui/react-password-toggle-field` | 0.2.1 | MIT |
| `@radix-ui/react-popover` | 1.3.1 | MIT |
| `@radix-ui/react-popper` | 1.4.0 | MIT |
| `@radix-ui/react-portal` | 1.2.0 | MIT |
| `@radix-ui/react-presence` | 1.1.11 | MIT |
| `@radix-ui/react-primitive` | 2.2.0 | MIT |
| `@radix-ui/react-progress` | 1.2.1 | MIT |
| `@radix-ui/react-radio-group` | 1.5.1 | MIT |
| `@radix-ui/react-roving-focus` | 1.2.1 | MIT |
| `@radix-ui/react-scroll-area` | 1.4.0 | MIT |
| `@radix-ui/react-select` | 2.4.1 | MIT |
| `@radix-ui/react-separator` | 1.2.0 | MIT |
| `@radix-ui/react-slider` | 1.6.1 | MIT |
| `@radix-ui/react-slot` | 1.5.0 | MIT |
| `@radix-ui/react-switch` | 1.4.1 | MIT |
| `@radix-ui/react-tabs` | 1.2.1 | MIT |
| `@radix-ui/react-toast` | 1.3.1 | MIT |
| `@radix-ui/react-toggle` | 1.2.1 | MIT |
| `@radix-ui/react-toggle-group` | 1.2.1 | MIT |
| `@radix-ui/react-toolbar` | 1.2.1 | MIT |
| `@radix-ui/react-tooltip` | 1.4.1 | MIT |
| `@radix-ui/react-use-callback-ref` | 1.1.5 | MIT |
| `@radix-ui/react-use-controllable-state` | 1.3.0 | MIT |
| `@radix-ui/react-use-effect-event` | 0.0.5 | MIT |
| `@radix-ui/react-use-escape-keydown` | 1.1.6 | MIT |
| `@radix-ui/react-use-is-hydrated` | 0.1.3 | MIT |
| `@radix-ui/react-use-layout-effect` | 1.1.4 | MIT |
| `@radix-ui/react-use-previous` | 1.1.4 | MIT |
| `@radix-ui/react-use-rect` | 1.1.4 | MIT |
| `@radix-ui/react-use-size` | 1.1.5 | MIT |
| `@radix-ui/react-visually-hidden` | 1.2.13 | MIT |
| `@radix-ui/rect` | 1.1.3 | MIT |
| `@rolldown/binding-darwin-arm64` | 1.3.4 | MIT |
| `@rolldown/pluginutils` | 1.1.1 | MIT |
| `@rtsao/scc` | 1.1.0 | MIT |
| `@sec-ant/readable-stream` | 0.4.1 | MIT |
| `@sentry/bundler-plugins` | 11.22.0 | MIT |
| `@sentry/conventions` | 0.37.0 | MIT |
| `@sentry/core` | 11.22.0 | MIT |
| `@sentry/node` | 11.22.0 | MIT |
| `@sentry/opentelemetry` | 11.22.0 | MIT |
| `@sentry/server-runtime-injection` | 11.22.0 | MIT |
| `@sentry/server-utils` | 11.22.0 | MIT |
| `@shadcn/registry` | 0.2.2 | MIT |
| `@sindresorhus/merge-streams` | 4.0.0 | MIT |
| `@standard-schema/spec` | 1.1.0 | MIT |
| `@swc/helpers` | 0.5.23 | Apache-2.0 |
| `@tailwindcss/node` | 4.3.5 | MIT |
| `@tailwindcss/oxide` | 4.3.5 | MIT |
| `@tailwindcss/oxide-darwin-arm64` | 4.3.5 | MIT |
| `@tailwindcss/oxide-wasm32-wasi` | 4.3.5 | MIT |
| `@tailwindcss/postcss` | 4.3.5 | MIT |
| `@testing-library/dom` | 10.4.2 | MIT |
| `@testing-library/jest-dom` | 8.0.0 | MIT |
| `@testing-library/react` | 16.3.3 | MIT |
| `@testing-library/user-event` | 14.6.14 | MIT |
| `@ts-morph/common` | 0.29.1 | MIT |
| `@tybys/wasm-util` | 0.10.3 | MIT |
| `@types/aria-query` | 5.0.4 | MIT |
| `@types/chai` | 5.2.3 | MIT |
| `@types/deep-eql` | 4.0.2 | MIT |
| `@types/esrecurse` | 4.3.1 | MIT |
| `@types/estree` | 1.0.11 | MIT |
| `@types/json-schema` | 7.0.15 | MIT |
| `@types/json5` | 0.0.29 | MIT |
| `@types/node` | 24.19.4 | MIT |
| `@types/react` | 19.3.3 | MIT |
| `@types/react-dom` | 19.3.0 | MIT |
| `@types/validate-npm-package-name` | 4.0.2 | MIT |
| `@typescript-eslint/eslint-plugin` | 8.74.0 | MIT |
| `@typescript-eslint/parser` | 8.74.0 | MIT |
| `@typescript-eslint/project-service` | 8.74.0 | MIT |
| `@typescript-eslint/scope-manager` | 8.74.0 | MIT |
| `@typescript-eslint/tsconfig-utils` | 8.74.0 | MIT |
| `@typescript-eslint/type-utils` | 8.74.0 | MIT |
| `@typescript-eslint/types` | 8.74.0 | MIT |
| `@typescript-eslint/typescript-estree` | 8.74.0 | MIT |
| `@typescript-eslint/utils` | 8.74.0 | MIT |
| `@typescript-eslint/visitor-keys` | 8.74.0 | MIT |
| `@unrs/resolver-binding-darwin-arm64` | 1.13.0 | MIT |
| `@vercel/oidc` | 3.2.0 | Apache-2.0 |
| `@vitejs/plugin-react` | 6.3.1 | MIT |
| `@vitest/mocker` | 5.1.2 | MIT |
| `@vitest/spy` | 5.1.2 | MIT |
| `@workflow/serde` | 4.1.0 | Apache-2.0 |
| `acorn` | 8.19.0 | MIT |
| `acorn-jsx` | 5.3.2 | MIT |
| `ai` | 7.1.1 | Apache-2.0 |
| `ajv` | 6.15.0 | MIT |
| `ajv` | 8.20.0 | MIT |
| `ajv-formats` | 2.1.1 | MIT |
| `ajv-formats` | 3.0.1 | MIT |
| `ansi-colors` | 4.1.3 | MIT |
| `ansi-regex` | 5.0.1 | MIT |
| `ansi-regex` | 6.6.0 | MIT |
| `ansi-styles` | 5.2.0 | MIT |
| `ansi-styles` | 6.2.3 | MIT |
| `aria-hidden` | 1.2.6 | MIT |
| `aria-query` | 5.3.0 | Apache-2.0 |
| `aria-query` | 5.3.2 | Apache-2.0 |
| `array-buffer-byte-length` | 1.0.2 | MIT |
| `array-includes` | 3.2.0 | MIT |
| `array.prototype.findlast` | 1.2.5 | MIT |
| `array.prototype.findlastindex` | 1.2.6 | MIT |
| `array.prototype.flat` | 1.3.3 | MIT |
| `array.prototype.flatmap` | 1.3.3 | MIT |
| `array.prototype.tosorted` | 1.1.4 | MIT |
| `arraybuffer.prototype.slice` | 1.0.4 | MIT |
| `assertion-error` | 2.0.1 | MIT |
| `ast-types` | 0.16.3 | MIT |
| `ast-types-flow` | 0.0.8 | MIT |
| `async-function` | 1.0.0 | MIT |
| `atomically` | 1.7.0 | MIT |
| `atomically` | 2.1.1 | MIT |
| `available-typed-arrays` | 1.0.7 | MIT |
| `axe-core` | 4.14.0 | MPL-2.0 |
| `axe-core` | 4.14.1 | MPL-2.0 |
| `axobject-query` | 4.1.0 | Apache-2.0 |
| `balanced-match` | 1.0.2 | MIT |
| `balanced-match` | 4.0.4 | MIT |
| `baseline-browser-mapping` | 2.11.41 | Apache-2.0 |
| `bcp-47` | 2.1.2 | MIT |
| `bcp-47-match` | 2.0.3 | MIT |
| `brace-expansion` | 1.1.22 | MIT |
| `brace-expansion` | 5.1.2 | MIT |
| `braces` | 3.0.3 | MIT |
| `browserslist` | 4.29.6 | MIT |
| `bundle-name` | 4.1.1 | MIT |
| `cacheable` | 2.5.0 | MIT |
| `call-bind` | 1.0.9 | MIT |
| `call-bind-apply-helpers` | 1.0.2 | MIT |
| `call-bound` | 1.0.4 | MIT |
| `caniuse-lite` | 1.0.30001829 | CC-BY-4.0 |
| `chai` | 6.3.0 | MIT |
| `chalk` | 5.6.2 | MIT |
| `chrome-launcher` | 1.2.3 | Apache-2.0 |
| `chromium-bidi` | 157.0.8090-0 | Apache-2.0 |
| `class-variance-authority` | 0.7.1 | Apache-2.0 |
| `cli-cursor` | 5.0.0 | MIT |
| `cli-spinners` | 2.9.2 | MIT |
| `client-only` | 0.0.1 | MIT |
| `cliui` | 9.0.1 | ISC |
| `clsx` | 2.1.1 | MIT |
| `cn` | 0.2.6 | MIT |
| `code-block-writer` | 13.0.3 | MIT |
| `commander` | 11.1.0 | MIT |
| `commander` | 14.0.3 | MIT |
| `concat-map` | 0.0.1 | MIT |
| `conf` | 10.2.0 | MIT |
| `configstore` | 8.0.0 | BSD-2-Clause |
| `convert-source-map` | 2.0.0 | MIT |
| `cross-spawn` | 7.1.2 | MIT |
| `csp_evaluator` | 1.1.8 | Apache-2.0 |
| `css.escape` | 1.5.1 | MIT |
| `csstype` | 3.2.4 | MIT |
| `damerau-levenshtein` | 1.0.8 | BSD-2-Clause |
| `data-urls` | 8.0.0 | MIT |
| `data-view-buffer` | 1.0.2 | MIT |
| `data-view-byte-length` | 1.0.2 | MIT |
| `data-view-byte-offset` | 1.0.1 | MIT |
| `debounce-fn` | 4.0.0 | MIT |
| `debug` | 3.2.7 | MIT |
| `debug` | 4.4.3 | MIT |
| `decimal.js` | 10.6.0 | MIT |
| `dedent` | 1.7.2 | MIT |
| `deep-is` | 0.1.4 | MIT |
| `deepmerge` | 4.3.1 | MIT |
| `default-browser` | 5.5.1 | MIT |
| `default-browser-id` | 5.0.1 | MIT |
| `define-data-property` | 1.1.4 | MIT |
| `define-lazy-prop` | 2.0.0 | MIT |
| `define-lazy-prop` | 3.0.0 | MIT |
| `define-properties` | 1.2.1 | MIT |
| `dequal` | 2.0.3 | MIT |
| `detect-libc` | 2.1.2 | Apache-2.0 |
| `detect-node-es` | 1.1.0 | MIT |
| `devtools-protocol` | 0.0.1724436 | BSD-3-Clause |
| `devtools-protocol` | 0.0.1727723 | BSD-3-Clause |
| `diff` | 8.0.4 | BSD-3-Clause |
| `doctrine` | 2.1.0 | Apache-2.0 |
| `dom-accessibility-api` | 0.5.16 | MIT |
| `dom-accessibility-api` | 0.6.3 | MIT |
| `dot-prop` | 10.2.0 | MIT |
| `dot-prop` | 6.0.1 | MIT |
| `dotenv` | 17.4.2 | BSD-2-Clause |
| `dunder-proto` | 1.0.1 | MIT |
| `electron-to-chromium` | 1.5.497 | ISC |
| `emoji-regex` | 10.6.0 | MIT |
| `emoji-regex` | 9.2.2 | MIT |
| `enhanced-resolve` | 5.27.1 | MIT |
| `enquirer` | 2.4.1 | MIT |
| `entities` | 9.0.0 | BSD-2-Clause |
| `env-paths` | 2.2.1 | MIT |
| `es-abstract` | 1.24.2 | MIT |
| `es-abstract-get` | 1.0.0 | MIT |
| `es-define-property` | 1.0.1 | MIT |
| `es-errors` | 1.3.0 | MIT |
| `es-iterator-helpers` | 1.4.0 | MIT |
| `es-module-lexer` | 2.3.2 | MIT |
| `es-object-atoms` | 1.1.2 | MIT |
| `es-set-tostringtag` | 2.1.0 | MIT |
| `es-shim-unscopables` | 1.1.0 | MIT |
| `es-to-primitive` | 1.3.4 | MIT |
| `escalade` | 3.2.0 | MIT |
| `escape-string-regexp` | 4.0.0 | MIT |
| `eslint` | 10.16.0 | MIT |
| `eslint-config-next` | 16.4.6 | MIT |
| `eslint-import-resolver-node` | 0.3.10 | MIT |
| `eslint-import-resolver-typescript` | 3.10.1 | ISC |
| `eslint-module-utils` | 2.14.0 | MIT |
| `eslint-plugin-import` | 2.32.0 | MIT |
| `eslint-plugin-jsx-a11y` | 6.10.2 | MIT |
| `eslint-plugin-react` | 7.37.5 | MIT |
| `eslint-plugin-react-hooks` | 7.1.1 | MIT |
| `eslint-scope` | 9.1.2 | BSD-2-Clause |
| `eslint-visitor-keys` | 3.4.3 | Apache-2.0 |
| `eslint-visitor-keys` | 5.0.1 | Apache-2.0 |
| `espree` | 11.2.0 | BSD-2-Clause |
| `esprima` | 4.0.1 | BSD-2-Clause |
| `esquery` | 1.7.0 | BSD-3-Clause |
| `esrecurse` | 4.3.0 | BSD-2-Clause |
| `estraverse` | 5.3.0 | BSD-2-Clause |
| `estree-walker` | 3.0.3 | MIT |
| `esutils` | 2.0.3 | BSD-2-Clause |
| `eventsource-parser` | 3.1.1 | MIT |
| `execa` | 5.1.1 | MIT |
| `execa` | 9.6.1 | MIT |
| `expect-type` | 1.4.0 | Apache-2.0 |
| `fast-deep-equal` | 3.1.3 | MIT |
| `fast-glob` | 3.3.1 | MIT |
| `fast-glob` | 3.3.3 | MIT |
| `fast-json-stable-stringify` | 2.1.0 | MIT |
| `fast-levenshtein` | 2.0.6 | MIT |
| `fast-uri` | 3.1.9 | BSD-3-Clause |
| `fastq` | 1.20.3 | ISC |
| `fdir` | 6.5.0 | MIT |
| `figures` | 6.1.0 | MIT |
| `file-entry-cache` | 11.1.5 | MIT |
| `fill-range` | 7.1.1 | MIT |
| `find-up` | 3.0.0 | MIT |
| `find-up` | 5.0.0 | MIT |
| `flat-cache` | 6.1.23 | MIT |
| `flatted` | 3.5.1 | ISC |
| `for-each` | 0.3.5 | MIT |
| `fs-extra` | 11.4.1 | MIT |
| `fsevents` | 2.3.3 | MIT |
| `function-bind` | 1.1.2 | MIT |
| `function.prototype.name` | 1.2.0 | MIT |
| `functions-have-names` | 1.2.3 | MIT |
| `fuzzysort` | 3.1.0 | MIT |
| `geist` | 1.9.2 | SIL OPEN FONT LICENSE |
| `generator-function` | 2.0.1 | MIT |
| `gensync` | 1.0.0-beta.2 | MIT |
| `get-caller-file` | 2.0.5 | ISC |
| `get-east-asian-width` | 1.7.0 | MIT |
| `get-intrinsic` | 1.3.0 | MIT |
| `get-nonce` | 1.0.1 | MIT |
| `get-own-enumerable-keys` | 1.0.0 | MIT |
| `get-proto` | 1.0.1 | MIT |
| `get-stream` | 6.0.1 | MIT |
| `get-stream` | 9.0.1 | MIT |
| `get-symbol-description` | 1.1.0 | MIT |
| `get-tsconfig` | 4.14.3 | MIT |
| `glob` | 14.0.7 | BlueOak-1.0.0 |
| `glob-parent` | 5.1.2 | ISC |
| `glob-parent` | 6.0.2 | ISC |
| `globals` | 16.4.0 | MIT |
| `globalthis` | 1.0.4 | MIT |
| `gopd` | 1.2.0 | MIT |
| `graceful-fs` | 4.2.12 | BlueOak-1.0.0 |
| `has-bigints` | 1.1.0 | MIT |
| `has-property-descriptors` | 1.0.2 | MIT |
| `has-proto` | 1.2.0 | MIT |
| `has-symbols` | 1.1.0 | MIT |
| `has-tostringtag` | 1.0.2 | MIT |
| `hashery` | 1.5.1 | MIT |
| `hasown` | 2.0.4 | MIT |
| `hermes-estree` | 0.25.1 | MIT |
| `hermes-parser` | 0.25.1 | MIT |
| `hookified` | 1.15.1 | MIT |
| `hookified` | 2.2.0 | MIT |
| `html-encoding-sniffer` | 7.0.0 | MIT |
| `http-link-header` | 1.1.4 | MIT |
| `human-signals` | 2.1.0 | Apache-2.0 |
| `human-signals` | 8.0.1 | Apache-2.0 |
| `ignore` | 5.3.2 | MIT |
| `ignore` | 7.0.17 | MIT |
| `image-ssim` | 0.2.0 | MIT |
| `imurmurhash` | 0.1.4 | MIT |
| `indent-string` | 4.0.0 | MIT |
| `internal-slot` | 1.1.0 | MIT |
| `intl-messageformat` | 10.7.18 | BSD-3-Clause |
| `ip-address` | 10.7.7 | MIT |
| `is-alphabetical` | 2.0.1 | MIT |
| `is-alphanumerical` | 2.0.1 | MIT |
| `is-array-buffer` | 3.0.5 | MIT |
| `is-async-function` | 2.1.1 | MIT |
| `is-bigint` | 1.1.0 | MIT |
| `is-boolean-object` | 1.2.2 | MIT |
| `is-bun-module` | 2.0.0 | MIT |
| `is-callable` | 1.2.7 | MIT |
| `is-core-module` | 2.18.0 | MIT |
| `is-data-view` | 1.0.2 | MIT |
| `is-date-object` | 1.1.0 | MIT |
| `is-decimal` | 2.0.1 | MIT |
| `is-docker` | 2.2.1 | MIT |
| `is-docker` | 3.0.0 | MIT |
| `is-document.all` | 1.0.0 | MIT |
| `is-extglob` | 2.1.1 | MIT |
| `is-finalizationregistry` | 1.1.1 | MIT |
| `is-generator-function` | 1.1.2 | MIT |
| `is-glob` | 4.0.3 | MIT |
| `is-in-ssh` | 1.0.0 | MIT |
| `is-inside-container` | 1.0.0 | MIT |
| `is-interactive` | 2.0.0 | MIT |
| `is-map` | 2.0.3 | MIT |
| `is-negative-zero` | 2.0.3 | MIT |
| `is-number` | 7.0.0 | MIT |
| `is-number-object` | 1.1.1 | MIT |
| `is-obj` | 2.0.0 | MIT |
| `is-obj` | 3.0.0 | MIT |
| `is-plain-obj` | 4.1.0 | MIT |
| `is-potential-custom-element-name` | 1.0.1 | MIT |
| `is-regex` | 1.2.1 | MIT |
| `is-regexp` | 3.1.0 | MIT |
| `is-safe-filename` | 0.1.1 | MIT |
| `is-set` | 2.0.3 | MIT |
| `is-shared-array-buffer` | 1.0.4 | MIT |
| `is-stream` | 2.0.1 | MIT |
| `is-stream` | 4.0.1 | MIT |
| `is-string` | 1.1.1 | MIT |
| `is-symbol` | 1.1.1 | MIT |
| `is-typed-array` | 1.1.15 | MIT |
| `is-unicode-supported` | 1.3.0 | MIT |
| `is-unicode-supported` | 2.1.0 | MIT |
| `is-weakmap` | 2.0.2 | MIT |
| `is-weakref` | 1.1.1 | MIT |
| `is-weakset` | 2.0.4 | MIT |
| `is-wsl` | 2.2.0 | MIT |
| `is-wsl` | 3.1.1 | MIT |
| `isarray` | 2.0.5 | MIT |
| `isexe` | 2.0.0 | ISC |
| `isexe` | 3.1.5 | BlueOak-1.0.0 |
| `iterator.prototype` | 1.1.5 | MIT |
| `jiti` | 2.7.0 | MIT |
| `jpeg-js` | 0.4.4 | BSD-3-Clause |
| `js-library-detector` | 6.7.0 | MIT |
| `js-tokens` | 4.0.0 | MIT |
| `jsdom` | 31.0.1 | MIT |
| `jsesc` | 3.1.0 | MIT |
| `json-schema` | 0.4.0 | (AFL-2.1 OR BSD-3-Clause) |
| `json-schema-traverse` | 0.4.1 | MIT |
| `json-schema-traverse` | 1.0.0 | MIT |
| `json-schema-typed` | 7.0.3 | BSD-2-Clause |
| `json-stable-stringify-without-jsonify` | 1.0.1 | MIT |
| `json5` | 1.0.2 | MIT |
| `json5` | 2.2.3 | MIT |
| `jsonfile` | 6.2.1 | MIT |
| `jsx-ast-utils` | 3.3.5 | MIT |
| `keyv` | 5.6.0 | MIT |
| `kleur` | 3.0.3 | MIT |
| `kleur` | 4.1.5 | MIT |
| `language-subtag-registry` | 0.3.23 | CC0-1.0 |
| `language-tags` | 1.0.9 | MIT |
| `levn` | 0.4.1 | MIT |
| `lighthouse` | 13.6.0 | Apache-2.0 |
| `lighthouse-logger` | 2.0.2 | Apache-2.0 |
| `lighthouse-stack-packs` | 1.12.3 | Apache-2.0 |
| `lightningcss` | 1.33.0 | MPL-2.0 |
| `lightningcss-darwin-arm64` | 1.33.0 | MPL-2.0 |
| `locate-path` | 3.0.0 | MIT |
| `locate-path` | 6.0.0 | MIT |
| `log-symbols` | 6.0.0 | MIT |
| `loose-envify` | 1.4.0 | MIT |
| `lru-cache` | 11.5.4 | BlueOak-1.0.0 |
| `lru-cache` | 5.1.1 | ISC |
| `lucide-react` | 1.86.0 | ISC |
| `lz-string` | 1.5.0 | MIT |
| `magic-string` | 1.4.5 | MIT |
| `marked` | 18.4.0 | MIT |
| `marky` | 1.3.0 | Apache-2.0 |
| `math-intrinsics` | 1.1.0 | MIT |
| `merge-stream` | 2.0.0 | MIT |
| `merge2` | 1.4.1 | MIT |
| `micromatch` | 4.0.8 | MIT |
| `mimic-fn` | 2.1.0 | MIT |
| `mimic-fn` | 3.1.0 | MIT |
| `mimic-function` | 5.0.1 | MIT |
| `min-indent` | 1.0.1 | MIT |
| `minimatch` | 11.0.10 | BlueOak-1.0.0 |
| `minimatch` | 3.1.5 | ISC |
| `minimist` | 1.2.8 | MIT |
| `minipass` | 7.1.3 | BlueOak-1.0.0 |
| `mitt` | 3.0.1 | MIT |
| `modern-tar` | 0.8.7 | MIT |
| `ms` | 2.1.3 | MIT |
| `nanoid` | 3.3.20 | MIT |
| `napi-postinstall` | 0.3.8 | MIT |
| `natural-compare` | 1.4.0 | MIT |
| `next` | 16.4.6 | MIT |
| `node-exports-info` | 1.6.2 | MIT |
| `node-releases` | 2.0.67 | MIT |
| `npm-run-path` | 4.0.1 | MIT |
| `npm-run-path` | 6.0.0 | MIT |
| `object-assign` | 4.1.1 | MIT |
| `object-inspect` | 1.14.0 | MIT |
| `object-keys` | 1.1.1 | MIT |
| `object-treeify` | 1.1.33 | MIT |
| `object.assign` | 4.1.7 | MIT |
| `object.entries` | 1.1.9 | MIT |
| `object.fromentries` | 2.0.8 | MIT |
| `object.groupby` | 1.0.3 | MIT |
| `object.values` | 1.2.1 | MIT |
| `obug` | 3.0.0 | MIT |
| `onetime` | 5.1.2 | MIT |
| `onetime` | 7.0.0 | MIT |
| `open` | 11.0.4 | MIT |
| `open` | 8.4.2 | MIT |
| `optionator` | 0.9.4 | MIT |
| `ora` | 8.2.0 | MIT |
| `own-keys` | 1.0.2 | MIT |
| `oxc-parser` | 0.152.0 | MIT |
| `p-limit` | 2.3.0 | MIT |
| `p-limit` | 3.1.0 | MIT |
| `p-locate` | 3.0.0 | MIT |
| `p-locate` | 5.0.0 | MIT |
| `p-try` | 2.2.0 | MIT |
| `parse-ms` | 4.0.0 | MIT |
| `parse5` | 8.1.1 | MIT |
| `parse5-parser-stream` | 8.1.1 | MIT |
| `path-browserify` | 1.0.1 | MIT |
| `path-exists` | 3.0.0 | MIT |
| `path-exists` | 4.0.0 | MIT |
| `path-key` | 3.1.1 | MIT |
| `path-key` | 4.0.0 | MIT |
| `path-parse` | 1.0.7 | MIT |
| `path-scurry` | 3.0.3 | BlueOak-1.0.0 |
| `picocolors` | 1.1.1 | ISC |
| `picomatch` | 2.3.2 | MIT |
| `picomatch` | 4.0.7 | MIT |
| `pkg-up` | 3.1.0 | MIT |
| `playwright` | 1.65.2 | Apache-2.0 |
| `playwright-core` | 1.65.2 | Apache-2.0 |
| `possible-typed-array-names` | 1.1.0 | MIT |
| `postcss` | 8.5.23 | MIT |
| `postcss` | 8.5.34 | MIT |
| `postcss-selector-parser` | 7.2.1 | MIT |
| `powershell-utils` | 0.2.1 | MIT |
| `prelude-ls` | 1.2.1 | MIT |
| `pretty-format` | 27.5.1 | MIT |
| `pretty-ms` | 9.3.1 | MIT |
| `prompts` | 2.4.2 | MIT |
| `prop-types` | 15.8.1 | MIT |
| `punycode` | 2.3.1 | MIT |
| `puppeteer-core` | 25.19.0 | Apache-2.0 |
| `qified` | 0.10.1 | MIT |
| `queue-microtask` | 1.2.3 | MIT |
| `radix-ui` | 1.8.1 | MIT |
| `react` | 19.3.1 | MIT |
| `react-dom` | 19.3.1 | MIT |
| `react-is` | 16.13.1 | MIT |
| `react-is` | 17.0.2 | MIT |
| `react-remove-scroll` | 2.7.2 | MIT |
| `react-remove-scroll-bar` | 2.3.8 | MIT |
| `react-style-singleton` | 2.2.3 | MIT |
| `recast` | 0.23.21 | MIT |
| `redent` | 3.0.0 | MIT |
| `reflect.getprototypeof` | 1.0.10 | MIT |
| `regexp.prototype.flags` | 1.5.4 | MIT |
| `require-from-string` | 2.0.2 | MIT |
| `resolve` | 2.0.0-next.7 | MIT |
| `resolve-pkg-maps` | 1.0.0 | MIT |
| `restore-cursor` | 5.1.0 | MIT |
| `reusify` | 1.1.0 | MIT |
| `robots-parser` | 3.1.2 | MIT |
| `rolldown` | 1.3.4 | MIT |
| `run-applescript` | 7.1.0 | MIT |
| `run-parallel` | 1.2.0 | MIT |
| `safe-array-concat` | 1.1.4 | MIT |
| `safe-push-apply` | 1.0.0 | MIT |
| `safe-regex-test` | 1.1.0 | MIT |
| `saxes` | 6.0.0 | ISC |
| `scheduler` | 0.28.0 | MIT |
| `semver` | 6.3.2 | ISC |
| `semver` | 7.8.6 | ISC |
| `sentry` | 0.50.0 | FSL-1.1-Apache-2.0 |
| `set-function-length` | 1.2.2 | MIT |
| `set-function-name` | 2.0.2 | MIT |
| `set-proto` | 1.0.0 | MIT |
| `shadcn` | 4.23.1 | MIT |
| `sharp` | 0.35.6 | Apache-2.0 |
| `shebang-command` | 2.0.0 | MIT |
| `shebang-regex` | 3.0.0 | MIT |
| `side-channel` | 1.1.1 | MIT |
| `side-channel-list` | 1.0.1 | MIT |
| `side-channel-map` | 1.0.1 | MIT |
| `side-channel-weakmap` | 1.0.2 | MIT |
| `signal-exit` | 3.0.7 | ISC |
| `signal-exit` | 4.1.0 | ISC |
| `sisteransi` | 1.0.5 | MIT |
| `smart-buffer` | 4.2.0 | MIT |
| `socks` | 2.8.11 | MIT |
| `source-map` | 0.6.1 | BSD-3-Clause |
| `source-map-js` | 1.3.0 | BSD-3-Clause |
| `speedline-core` | 1.4.3 | MIT |
| `stable-hash` | 0.0.5 | MIT |
| `std-env` | 4.3.0 | MIT |
| `stdin-discarder` | 0.2.2 | MIT |
| `stop-iteration-iterator` | 1.1.0 | MIT |
| `string-width` | 7.2.0 | MIT |
| `string-width` | 8.3.0 | MIT |
| `string.prototype.includes` | 2.0.1 | MIT |
| `string.prototype.matchall` | 4.1.0 | MIT |
| `string.prototype.repeat` | 1.0.0 | MIT |
| `string.prototype.trim` | 1.2.11 | MIT |
| `string.prototype.trimend` | 1.0.10 | MIT |
| `string.prototype.trimstart` | 1.0.8 | MIT |
| `stringify-object` | 5.0.0 | BSD-2-Clause |
| `strip-ansi` | 6.0.1 | MIT |
| `strip-ansi` | 7.2.0 | MIT |
| `strip-bom` | 3.0.0 | MIT |
| `strip-final-newline` | 2.0.0 | MIT |
| `strip-final-newline` | 4.0.0 | MIT |
| `strip-indent` | 3.0.0 | MIT |
| `stubborn-fs` | 2.0.0 | MIT |
| `stubborn-utils` | 1.0.2 | MIT |
| `styled-jsx` | 5.1.6 | MIT |
| `supports-preserve-symlinks-flag` | 1.0.0 | MIT |
| `systeminformation` | 5.33.31 | MIT |
| `tagged-tag` | 1.0.0 | MIT |
| `tailwind-merge` | 3.7.3 | MIT |
| `tailwindcss` | 4.3.5 | MIT |
| `tapable` | 2.3.4 | MIT |
| `third-party-web` | 0.30.0 | MIT |
| `tiny-invariant` | 1.3.3 | MIT |
| `tinybench` | 6.2.5 | MIT |
| `tinyexec` | 1.4.0 | MIT |
| `tinyglobby` | 0.2.17 | MIT |
| `tldts` | 7.6.4 | MIT |
| `tldts-core` | 7.6.4 | MIT |
| `tldts-icann` | 7.6.4 | MIT |
| `to-regex-range` | 5.0.1 | MIT |
| `tough-cookie` | 6.1.0 | BSD-3-Clause |
| `tr46` | 7.0.0 | MIT |
| `ts-api-utils` | 2.5.0 | MIT |
| `ts-morph` | 28.0.0 | MIT |
| `tsconfig-paths` | 3.15.0 | MIT |
| `tsconfig-paths` | 4.2.0 | MIT |
| `tslib` | 2.8.1 | 0BSD |
| `tslib` | 2.9.1 | 0BSD |
| `type-check` | 0.4.0 | MIT |
| `type-fest` | 4.41.0 | (MIT OR CC0-1.0) |
| `type-fest` | 5.10.0 | (MIT OR CC0-1.0) |
| `typed-array-buffer` | 1.0.3 | MIT |
| `typed-array-byte-length` | 1.0.3 | MIT |
| `typed-array-byte-offset` | 1.0.5 | MIT |
| `typed-array-length` | 1.0.8 | MIT |
| `typed-query-selector` | 2.12.4 | MIT |
| `typescript` | 6.0.3 | Apache-2.0 |
| `typescript-eslint` | 8.74.0 | MIT |
| `unbox-primitive` | 1.1.0 | MIT |
| `undici` | 7.30.3 | MIT |
| `undici` | 8.14.0 | MIT |
| `undici-types` | 7.24.6 | MIT |
| `unicorn-magic` | 0.3.0 | MIT |
| `universalify` | 2.0.1 | MIT |
| `unrs-resolver` | 1.13.0 | MIT |
| `update-browserslist-db` | 1.4.0 | MIT |
| `uri-js` | 4.4.1 | BSD-2-Clause |
| `use-callback-ref` | 1.3.3 | MIT |
| `use-sidecar` | 1.1.3 | MIT |
| `util-deprecate` | 1.0.2 | MIT |
| `validate-npm-package-name` | 7.0.2 | ISC |
| `vite` | 8.4.1 | MIT |
| `vitest` | 5.1.2 | MIT |
| `w3c-xmlserializer` | 6.0.0 | MIT |
| `webdriver-bidi-protocol` | 1.0.2 | Apache-2.0 |
| `webidl-conversions` | 8.0.1 | BSD-2-Clause |
| `whatwg-mimetype` | 5.0.0 | MIT |
| `whatwg-url` | 17.3.0 | MIT |
| `when-exit` | 2.1.5 | MIT |
| `which` | 2.0.2 | ISC |
| `which` | 4.0.0 | ISC |
| `which-boxed-primitive` | 1.1.1 | MIT |
| `which-builtin-type` | 1.2.1 | MIT |
| `which-collection` | 1.0.2 | MIT |
| `which-typed-array` | 1.1.24 | MIT |
| `why-is-node-running` | 3.2.1 | MIT |
| `word-wrap` | 1.2.5 | MIT |
| `wrap-ansi` | 9.0.2 | MIT |
| `ws` | 8.23.1 | MIT |
| `wsl-utils` | 1.0.1 | MIT |
| `xdg-basedir` | 5.1.0 | MIT |
| `xml-name-validator` | 5.0.0 | Apache-2.0 |
| `xmlchars` | 2.2.0 | MIT |
| `y18n` | 5.0.8 | ISC |
| `yallist` | 3.1.1 | ISC |
| `yargs` | 18.2.0 | MIT |
| `yargs-parser` | 22.0.0 | ISC |
| `yocto-queue` | 0.1.0 | MIT |
| `yocto-spinner` | 1.2.2 | MIT |
| `yoctocolors` | 2.2.0 | MIT |
| `zod` | 4.6.7 | MIT |
| `zod-validation-error` | 4.0.2 | MIT |

</details>
<!-- generated:dependencies:end -->

---

## Lucide: ISC License

```
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

---

## Geist and Geist Mono: SIL Open Font License 1.1

```
Copyright (c) 2023 Vercel, in collaboration with basement.studio

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL

-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION AND CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```
