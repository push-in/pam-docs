<!-- pam:product-page:start -->
<div align="center">

# PAM Documentation

**The complete, honest technical record of the PAM platform.**

Architecture, APIs, tutorials, security boundaries, production operations, compatibility, and known limits for every official PAM product.

[![Release](https://img.shields.io/github/v/release/push-in/pam-docs?style=flat-square&label=stable)](https://github.com/push-in/pam-docs/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/push-in/pam-docs/pages.yml?branch=main&style=flat-square&label=CI)](https://github.com/push-in/pam-docs/actions)
![PHP](https://img.shields.io/badge/PHP-8.5-777BB4?style=flat-square&logo=php&logoColor=white)
![License](https://img.shields.io/github/license/push-in/pam-docs?style=flat-square)

**[Documentation](https://pamphp.com/introduction/) · [Why this exists](#why-this-exists) · [What you can build](#what-you-can-build) · [Quick start](#quick-start) · [Issues](https://github.com/push-in/pam-docs/issues)**

</div>

---

## Why this exists

Architecture, APIs, tutorials, security boundaries, production operations, compatibility, and known limits for every official PAM product.

| | |
| --- | --- |
| **Role** | Documentation hub |
| **Execution path** | Astro Starlight · Executable documentation checks |
| **This repository owns** | Canonical learning path and cross-repository product map |
| **Boundary** | Source and issue ownership remain in each product repository |

## What you can build

- Choosing the right PAM product
- Building a first production application
- Understanding lifecycle, security, performance, and release evidence

## Quick start

```bash
open https://pamphp.com/introduction/
```

The **[PAM documentation](https://pamphp.com/introduction/)** covers prerequisites, production setup, and the complete workflow. PAM projects keep normal manifests and lockfiles; product features stay in the package that owns them.
<!-- pam:product-page:end -->

PAM itself is the small persistent PHP runtime and process boundary. HTTP,
Laravel, Native, Desktop, UI and integrations are independent Composer
products built on top of that runtime—like packages around Node.js.

## Source repositories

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

## Explore the platform

| Area | What it covers |
| --- | --- |
| [Introduction](https://pamphp.com/introduction/) | Why PAM exists and how the ecosystem fits together |
| [Server runtime](https://pamphp.com/runtime/how-pam-works/) | Persistent PHP, Tokio, Fibers, HTTP, async I/O and production |
| [Laravel](https://pamphp.com/laravel/overview/) | Long-lived Laravel, isolation, workers, observability and deployment |
| [PAM Native](https://pamphp.com/native/overview/) | Android/iOS, components, lifecycle, global store, media and native APIs |
| [PAM Desktop](https://pamphp.com/desktop/overview/) | Servo host, capabilities, plugins, security and distribution |
| [Packages](https://pamphp.com/packages/overview/) | First-party Composer APIs and interoperability |

## Local development

```bash
npm install
npm run dev
```

Run the complete quality gate before publishing:

```bash
npm run validate
```

Validation checks Astro content and types, builds the static site, verifies
internal links, and runs the accessibility contract.

## Documentation standard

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
