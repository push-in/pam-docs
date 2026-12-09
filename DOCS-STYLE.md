# PAM documentation style guide (docs-v2)

Goal: documentation as clear, complete and pleasant as the Laravel docs (laravel.com/docs).

## Voice and structure
- English, second person ("you"), friendly and direct. No marketing fluff, no hype words.
- Every page opens with 2–3 sentences of plain text (no `## Introduction` heading): what it is and why you'd use it.
  Do not put card grids or asides above that text; cards belong on the home and hub pages only.
- Use `##` for main sections and `###` for sub-sections; keep sections short and scannable.
- Teach by example: every concept gets a small, complete, copy-pasteable example that actually works.
  Show the file path as the code block title: ```php title="routes/api.php"
- Use Starlight asides sparingly: `:::tip`, `:::note`, `:::caution`, `:::danger`.
- Use `<Tabs>`/`<TabItem>` (from `@astrojs/starlight/components`) when showing alternatives (e.g. PAM vs PHP-FPM, Linux vs macOS).
- Link generously to related pages; end long pages with a short "Next steps" list when useful.
- Frontmatter: `title` (short, Title Case like Laravel: "Routing", "Request Lifecycle") and a one-sentence `description`.
- Neutral examples only: example.com, Alice, Acme. Never company or app names from private projects.

## Accuracy (non-negotiable)
- Never invent APIs, CLI flags, config keys, defaults or numbers. Verify every one against the source:
  runtime and CLI in the push-in/pam repository (src/*.rs, runtime/*.php, docs/*.md, packages/*),
  ecosystem packages in their own repositories. Prefer the code over older docs when they disagree.
- Run examples with the PAM CLI (`pam ...`) in a scratch directory when feasible.
- If something is experimental or limited, say so plainly.

## Mechanics
- Pages live in `src/content/docs/<section>/` as `.mdx`. Keep existing slugs; when you must move a page,
  add a redirect in `src/redirects/<your-section>.mjs`.
- Sidebar: edit only your section's file in `src/sidebar/`. Use Laravel-style group names. Each product
  (Runtime, Laravel, Native, Desktop, Ecosystem) is a header tab with its own sidebar (`src/sidebar/index.mjs`).
  "On this page" lists only `##` headings.
- Build check: `SITE_URL=https://pamphp.com npx astro build` must pass; run `node scripts/check-links.mjs` if present.
- Do not edit astro.config.mjs, src/components, src/styles, src/pages (the design owner does) or other sections' files.
