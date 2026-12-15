import { readFile } from 'node:fs/promises';

const response = await fetch(
  'https://api.github.com/repos/push-in/pam/releases/latest',
  {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'pam-docs-release-check',
      ...(process.env.GITHUB_TOKEN
        ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
        : {}),
    },
  },
);

if (!response.ok) {
  throw new Error(
    `GitHub release lookup failed with ${response.status} ${response.statusText}`,
  );
}

const release = await response.json();
const tag = String(release.tag_name ?? '');

if (!/^v\d+\.\d+\.\d+$/.test(tag)) {
  throw new Error(`Unexpected latest release tag: ${JSON.stringify(tag)}`);
}

const version = tag.slice(1);
const files = [
  // Pinned fallback for the header version badge (PamHeader.astro, PamHome.astro).
  'src/components/pam-version.ts',
  'src/content/docs/getting-started/installation.mdx',
  `src/content/docs/project/release-${version.replaceAll('.', '-')}.mdx`,
];

const missing = [];

for (const file of files) {
  let content;

  try {
    content = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
  } catch {
    missing.push(`${file} does not exist`);
    continue;
  }

  if (!content.includes(version)) {
    missing.push(`${file} does not mention ${version}`);
  }
}

// Copy-paste commands that install or pin a release (`pam self-update vX.Y.Z`,
// `PAM_VERSION=vX.Y.Z`, the Docker excerpt) name the latest one; a downgrade
// example uses the vX.Y.Z placeholder. The upgrade guide is checked up to its
// first per-release section, which names older releases on purpose.
const pinnedExamples = [
  ['src/content/docs/getting-started/installation.mdx', (text) => text],
  ['src/content/docs/runtime/security-replay-and-trust.mdx', (text) => text],
  ['src/content/docs/project/upgrade.mdx', (text) => text.split(/^## Upgrading to /m)[0]],
];
for (const [file, scope] of pinnedExamples) {
  let content;
  try {
    content = scope(await readFile(new URL(`../${file}`, import.meta.url), 'utf8'));
  } catch {
    missing.push(`${file} does not exist`);
    continue;
  }
  const stale = [...new Set([...content.matchAll(/\bv(\d+\.\d+\.\d+)\b/g)].map((m) => m[1]))]
    .filter((found) => found !== version);
  if (stale.length > 0) {
    missing.push(`${file} pins ${stale.map((found) => `v${found}`).join(', ')} instead of ${tag}`);
  }
}

// Every release gets a section in the upgrade guide, even one that only says
// that nothing needs to change.
const upgradeGuide = 'src/content/docs/project/upgrade.mdx';
try {
  const guide = await readFile(new URL(`../${upgradeGuide}`, import.meta.url), 'utf8');
  if (!new RegExp(`^## Upgrading to ${version.replaceAll('.', '\\.')} From `, 'm').test(guide)) {
    missing.push(`${upgradeGuide} has no "## Upgrading to ${version} From …" section`);
  }
} catch {
  missing.push(`${upgradeGuide} does not exist`);
}

// What visitors see: the header badge and the home page of the built site.
let home = '';
try {
  home = await readFile(new URL('../dist/client/index.html', import.meta.url), 'utf8');
} catch {
  missing.push('dist/client/index.html is missing: run npm run build first');
}
if (home !== '') {
  const header = home.match(/class="pam-version(?: [^"]*)?"[^>]*>\s*v(\d+\.\d+\.\d+)\s*</)?.[1];
  if (header !== version) {
    missing.push(`the built header shows ${header === undefined ? 'no version' : `v${header}`}`);
  }
  if (!home.includes(`/releases/tag/v${version}`)) {
    missing.push(`the built home page does not link the ${tag} release`);
  }
}

if (missing.length > 0) {
  console.error(`Documentation is behind PAM ${tag}:`);
  for (const failure of missing) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Documentation release markers match ${tag}.`);
