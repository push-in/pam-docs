<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.svg">
  <img src=".github/assets/banner-light.svg" width="880" alt="pam-docs: The complete technical documentation for PAM: runtime, Laravel, Native, Desktop and packages.">
</picture>

**The complete, honest technical record of the PAM platform.**<br>
Architecture, APIs, tutorials, security boundaries, production operations, compatibility, and known limits for every official PAM product. Read it at **[pamphp.com](https://pamphp.com/introduction/)**.

[![Documentation health](https://img.shields.io/github/actions/workflow/status/push-in/pam-docs/docs-health.yml?branch=main&label=docs)](https://github.com/push-in/pam-docs/actions/workflows/docs-health.yml)

[Read the docs](https://pamphp.com/introduction/) · [Explore](#explore-the-platform) · [Local development](#local-development) · [Standard](#documentation-standard) · [Issues](https://github.com/push-in/pam-docs/issues)

</div>

<a id="why-this-exists"></a>
## <picture><img src=".github/assets/icons/sparkle.svg" width="22" height="22" alt=""></picture> Why this exists

Architecture, APIs, tutorials, security boundaries, production operations, compatibility, and known limits for every official PAM product.

| | |
| --- | --- |
| **Role** | Documentation hub |
| **Execution path** | Astro Starlight · Executable documentation checks |
| **This repository owns** | Canonical learning path and cross-repository product map |
| **Boundary** | Source and issue ownership remain in each product repository |

**What you can learn here**

- Choosing the right PAM product
- Building a first production application
- Understanding lifecycle, security, performance, and release evidence

PAM itself is the small persistent PHP runtime and process boundary. HTTP,
Laravel, Native, Desktop, UI and integrations are independent Composer
products built on top of that runtime—like packages around Node.js.

<a id="explore-the-platform"></a>
## <picture><img src=".github/assets/icons/globe.svg" width="22" height="22" alt=""></picture> Explore the platform

| Area | What it covers |
| --- | --- |
| [Introduction](https://pamphp.com/introduction/) | Why PAM exists and how the ecosystem fits together |
| [Server runtime](https://pamphp.com/runtime/how-pam-works/) | Persistent PHP, workers, Fibers, HTTP, async I/O and production |
| [Laravel](https://pamphp.com/laravel/overview/) | Long-lived Laravel, isolation, workers, observability and deployment |
| [PAM Native](https://pamphp.com/native/overview/) | Android/iOS, components, lifecycle, global store, media and native APIs |
| [PAM Desktop](https://pamphp.com/desktop/overview/) | Desktop host, capabilities, plugins, security and distribution |
| [Packages](https://pamphp.com/packages/overview/) | First-party Composer APIs and interoperability |

<a id="source-repositories"></a>
## <picture><img src=".github/assets/icons/layers.svg" width="22" height="22" alt=""></picture> Source repositories

- [PAM runtime](https://github.com/push-in/pam)
- [PAM Native core](https://github.com/push-in/pam-native)
- [PAM Native UI](https://github.com/push-in/pam-native-ui)
- [PAM Native Nitro](https://github.com/push-in/pam-native-nitro)
- [PAM Desktop](https://github.com/push-in/pam-desktop)
- [Laravel on PAM](https://github.com/push-in/pam-laravel)

Install PAM once, then use Composer through its bundled PHP runtime:

```bash
curl -fsSL https://pamphp.com/install | sh
pam doctor
pam composer require pushinbr/pam-native-auth
```

`pam composer` is the canonical ecosystem workflow. Packages use the normal
`composer.json`, `composer.lock`, Packagist metadata and `vendor/bin` tools.

This repository explains that platform without hiding the hard parts. The
documentation records public APIs, architectural ownership, lifecycle,
protocol limits, security boundaries, performance evidence, compatibility
status, release provenance, and known limitations. Ambition is welcome here;
unsupported claims are not.

<a id="local-development"></a>
## <picture><img src=".github/assets/icons/terminal.svg" width="22" height="22" alt=""></picture> Local development

You need Node.js 22.12 or newer.

```bash
npm ci
npm run dev
```

Run the complete quality gate before publishing:

```bash
npm run validate
```

Validation checks Astro content and types, builds the static site, verifies
internal links and the `/llms.txt` index, and runs the accessibility and SEO
contracts.

For code agents, the build also publishes [`/llms.txt`](https://pamphp.com/llms.txt)
([llmstxt.org](https://llmstxt.org/)) through `starlight-llms-txt`: notes for
agents and an index of every page, generated from the same sidebar files as the
site (`src/llms/index.mjs`), then `/llms-full.txt`, `/llms-small.txt` and one
plain-text set per header tab under `/_llms-txt/`. `npm run check:llms-txt`
fails when a link in it has no page in the build, a navigation page is missing, or a text file stops being Markdown (heading anchor text, or a heading or table glued to a paragraph).

`public/og-pam.png`, the link preview of every page, comes from
`scripts/render-social-image.mjs`. Run `npm run render:social-image` after
changing its text or the site's colors. It needs Chrome or Chromium
(`CHROME_BIN` picks one; `CHROME_FLAGS=--no-sandbox` where Chrome's sandbox
cannot start, as in containers).

The site is built with Astro Starlight; content lives in `src/content/docs/`. The [`Documentation health`](.github/workflows/docs-health.yml) workflow runs `npm run validate` on every pull request and, weekly, also compares the docs with the latest PAM release (`npm run check:freshness`).

### Examples that run

`npm run check:doc-examples` checks the code blocks of `getting-started/` and
`basics/` against a real `pam` (the one on `PATH`, or `PAM_BIN`; pass pages or
directories to check others). The `doc-examples` job of
[`Documentation health`](.github/workflows/docs-health.yml) runs it with the
release in `src/components/pam-version.ts`. A failure prints the page and line
and fails the pull request.

- Every ` ```php ` block is linted with `pam -l`. `<?php` is added when the
  block has none; an excerpt of class members (`public function …`,
  `#[Email] public string $email;`) is checked inside a class, and array
  entries (`'email' => ['required'],`) inside an array. A block that mixes
  contexts (a middleware line and a controller method) says `nolint`.
- `test` runs a block in a `pam init` application made for the page (the
  `api` template, or `examples: { template: … }` in the frontmatter). Blocks
  run in page order:
  - ` ```php title="routes.php" test ` writes that file;
  - ` ```php test append=routes.php ` appends a snippet to it (without
    `<?php`, `declare()` and the `use` lines the file already has). A file
    with a top-level `return`, such as `bootstrap/app.php`, cannot take a
    snippet: show the whole file instead;
  - ` ```bash test ` runs the commands in the application with
    `set -euo pipefail`. `curl` fails on an HTTP error status, and
    `127.0.0.1:3000` or `localhost:3000` reach the application, started with
    `pam index.php` (`examples: { server: … }`) and started again when an
    earlier block changed it.
- At the end of a page, every file the `test` blocks wrote must still lint.

Mark a block `test` only when it runs as written: no long-running commands
(`pam dev`, `pam start`), no console transcripts (`$ curl …` followed by its
output; put the output in a ` ```text ` block below), and no command that is
expected to fail.

`scripts/docs-gap-inventory.mjs` lists what users of the ecosystem can touch
(core and package `pam` commands and their flags, the public classes and
functions of `runtime/*.php`, the Nimbus guides of the pam repository, every
package and plugin) and looks each item up in `src/content/docs/`. It prints a
table of gaps per area, the site features it finds, and the `pam` commands in
code blocks that no binary or package provides. It needs a `push-in/pam`
checkout, and optionally the `pam` binary, the list of `push-in` repositories
and their `composer.json` files (the commands of the header comment); add
`--json FILE` for the item-by-item data. It is not part of `npm run validate`.

A PAM release touches these pages in the same pull request: the new `project/release-X-Y-Z.mdx`, a `## Upgrading to X.Y.Z From …` section in `project/upgrade.mdx` (only what someone who upgrades must check or change, with the "Likelihood of impact"; when nothing changes, one line that says so, with the link to the release page), `project/release-notes.mdx`, the archive list in `project.mdx`, `src/components/pam-version.ts` and `getting-started/installation.mdx`. `check:freshness` fails when the release page, the upgrade section or a version marker is missing.

<a id="evaluated-packages"></a>
## Evaluated packages

Runtime dependencies of the site, checked before they were added:

| Package | Version | License | Evaluation |
| --- | --- | --- | --- |
| [`astro`](https://github.com/withastro/astro) | 7.4.14 (exact) | MIT | Upgraded from 7.1.3, which had six advisories up to 7.4.6, among them remote code execution through AVIF image optimization during the build (GHSA-26w7-cxv4-gfx2, fixed in 7.2.8). `npm audit fix` without `--force` took the high-severity transitive fixes: vite 8.4.2, sharp 0.35.6, svgo 4.1.0, devalue 6.0.4, fast-uri 3.1.9, js-yaml 4.3.3, smol-toml 1.9.1, source-map-js 1.3.0 and zod 4.6.7. Maintained by the Astro core team; about 13.6 million weekly downloads; 7.4.14 is from 2026-12-01, has no install scripts and no advisories in OSV; `npm audit` reported 0 vulnerabilities. `@astrojs/starlight` 0.41.4 accepts it (peer `astro ^7.0.2`). Checked on 2026-12-09. On 2026-12-10 its `svgo` 4.1.0 brought `css-what` 7.0.0 with three moderate advisories; see the `css-what` row. |
| [`css-what`](https://github.com/fb55/css-what) | 8.1.0 (`overrides`, `^8.1.0`) | BSD-2-Clause | Not a direct dependency: `svgo` 4.1.0 (via `astro` 7.4.14) and its `css-select` 6.0.0 ask for `^7.0.0` (since 2026-12-25 `css-select` is 7.0.0, which asks for `^8.0.0`, so only `svgo` still needs the override), and every 7.x is affected by GHSA-4x64-245j-54h4 (structural CSS delimiters accepted and re-emitted in selectors), GHSA-2xp8-p559-r942 (deep nesting overflows the parser's stack) and GHSA-9j36-46c5-8qff (serializing a deep selector AST overflows the stack), fixed only in 8.1.0. The override moves both to 8.1.0. Its 8.0 major dropped CommonJS and Node < 20.19 (both consumers are ES modules, CI runs Node 22); the parse and stringify API and types are unchanged. Exposure was the build only: `svgo` reads the repository's own SVGs. With the override, `npm audit --omit=dev` reports 0, `npm run validate` passes and the 446 built HTML pages are byte-identical to the ones before. Maintained by Felix Böhm (fb55, also `css-select`); 8.1.0 is from 2026-12-02. Drop the override once `svgo` asks for `^8.1.0`. Checked on 2026-12-10. |
| [`css-select`](https://github.com/fb55/css-select) | 7.0.0 (`overrides`, `svgo` → `^7.0.0`) | BSD-2-Clause | Not a direct dependency: `svgo` 4.1.0 (via `astro` 7.4.14) asks for `css-select` `^6.0.0`, whose `domutils` 3.2.2 is affected by six high advisories (GHSA-42h4-gpjh-8xhf, GHSA-qx47-vpjg-465w, GHSA-f3vc-4w2g-4762, GHSA-5pwf-qwq7-cwxj, GHSA-pvqx-4ghw-x6gp, GHSA-67qx-9g9r-35qr: quadratic CPU time or stack overflow on deeply nested documents), fixed only in `domutils` 4.x. `css-select` 7.0.0 depends on `domutils` `^4.0.2` (4.1.2 in the lock) and `domhandler` `^6.0.1`. Its major is ES modules only (`svgo` 4 is ES modules); the `Adapter` and `Options` types are the same as in 6.0.0 apart from parameter names, and `svgo` brings its own adapter, so the DOM changes in `domhandler` 6 do not reach it. Exposure was nil in practice: `svgo` only runs when `astro.config.mjs` uses `svgoOptimizer`, which this site does not. Checked by optimizing the repository's 12 SVGs and a fixture with sibling, attribute, `:not`, `:nth-child`, `:has` and deep-nesting selectors through `svgo` 4.1.0 (`preset-default` with `inlineStyles`, `removeAttributesBySelector`, `convertStyleToAttrs`): the output is byte-identical with `css-select` 6.0.0 and 7.0.0. With the override, `npm audit --package-lock-only` reports 0, `npm run validate` passes and the 1,200 files in `dist/` are byte-identical to the ones built from `main`. Maintained by Felix Böhm (fb55, also `domutils`, `domhandler` and `css-what`); about 122 million weekly downloads; 7.0.0 is from 2026-03-22, `domutils` 4.1.2 from 2026-12-04; no install scripts in the four packages; no advisories in OSV. Drop the override once `svgo` asks for `css-select` `^7.0.0`. Checked on 2026-12-25. |
| [`starlight-llms-txt`](https://github.com/delucis/starlight-llms-txt) | 0.12.0 (exact, with `integrity` in the lock) | MIT | Builds `/llms.txt`, `/llms-full.txt`, `/llms-small.txt` and the per-tab sets; writing our own would duplicate its MDX-to-Markdown conversion. Maintained by delucis (Chris Swithinbank), a Starlight maintainer; about 378,000 weekly downloads; 120 GitHub stars; 0.12.0 is from 2026-09-15; peers `astro ^7.0.0` and `@astrojs/starlight >=0.41.0`, which match. No install scripts in it or in the 31 packages it adds (all MIT/ISC; `@bruits/satteri-*` are optional per-platform binaries of its Markdown parser); no advisories in OSV. It brings its own `@astrojs/mdx` 8.1.6 next to Starlight's 7.0.3. `npm audit --omit=dev` lists 8 moderate entries against 7 on `main`: all are the `css-what` advisories reached through `astro` → `svgo`, and the extra entry is this package, listed because it depends on `astro`. Checked on 2026-12-10. |
| [`starlight-sidebar-topics`](https://github.com/HiDeoo/starlight-sidebar-topics) | 0.8.0 (exact, with `integrity` in the lock) | MIT | Maintained by HiDeoo, a Starlight maintainer; about 102,000 weekly downloads; 16 releases, the latest 0.9.0 from 2026-09; no install scripts; no advisories in OSV; its only dependency is `picomatch` `^4.0.3`. Checked on 2026-12-09. |

<a id="documentation-standard"></a>
## <picture><img src=".github/assets/icons/book.svg" width="22" height="22" alt=""></picture> Documentation standard

Every significant capability should include:

- a clear user outcome;
- a copyable example;
- the architecture or ownership boundary that matters;
- security and performance constraints;
- platform or version limitations;
- links from the correct navigation section; and
- executable evidence where the repository provides it.

See the
[documentation contribution guide](https://pamphp.com/community/documentation/)
for the complete publishing contract.

<a id="pam-ecosystem"></a>
## <picture><img src=".github/assets/icons/plug.svg" width="22" height="22" alt=""></picture> Part of the PAM ecosystem

<p align="center"><picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/pam-wordmark-dark.svg">
  <img src=".github/assets/pam-wordmark-light.svg" height="56" alt="PAM">
</picture></p>

PAM runs PHP natively on servers, desktops and phones. This repository is one piece of it.

| [**PAM**](https://github.com/push-in/pam) | [**PAM Desktop**](https://github.com/push-in/pam-desktop) | [**PAM Native**](https://github.com/push-in/pam-native) | [**Ecosystem**](https://pamphp.com/ecosystem/) |
| --- | --- | --- | --- |
| the runtime and CLI | native desktop apps in PHP | native Android and iOS apps in PHP | every official package and plugin |

<sub>Docs: [pamphp.com](https://pamphp.com/introduction/) · [Issues](https://github.com/push-in/pam-docs/issues)</sub>

<p align="center"><sub>No license file yet · Made in Brazil by Pushin</sub></p>
