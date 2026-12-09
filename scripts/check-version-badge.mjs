// The version badge of the built site (header and home page) is the constant
// in src/components/pam-version.ts, whatever the build machine has next to the
// checkout. Run after `npm run build`.
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/components/pam-version.ts', import.meta.url), 'utf8');
const constant = source.match(/^export const pamVersion = '(\d+\.\d+\.\d+)';$/m)?.[1];
const failures = [];

if (constant === undefined) {
  failures.push("src/components/pam-version.ts must declare `export const pamVersion = 'X.Y.Z';`");
}
// A build that reads the version from the environment or a neighbouring checkout
// showed v3.0.0 on every page of a machine with an old ../pam next to the docs.
for (const forbidden of ['process.env', 'node:fs', 'node:path', 'readFileSync', 'import ']) {
  if (source.includes(forbidden)) {
    failures.push(`src/components/pam-version.ts must be a constant, without ${forbidden}`);
  }
}

let html = '';
try {
  html = await readFile(new URL('../dist/client/index.html', import.meta.url), 'utf8');
} catch {
  failures.push('dist/client/index.html is missing: run npm run build first');
}
if (constant !== undefined && html !== '') {
  const linked = [...new Set([...html.matchAll(/\/releases\/tag\/v(\d+\.\d+\.\d+)/g)].map((match) => match[1]))];
  if (!linked.includes(constant)) {
    failures.push(`the built home page does not link the v${constant} release`);
  }
  const others = linked.filter((version) => version !== constant);
  if (others.length > 0) {
    failures.push(`the built home page links other releases: v${others.join(', v')}`);
  }
  const header = html.match(/class="pam-version(?: [^"]*)?"[^>]*>\s*v(\d+\.\d+\.\d+)\s*</)?.[1];
  if (header !== constant) {
    failures.push(`the built header shows ${header === undefined ? 'no version' : `v${header}`}, not v${constant}`);
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`The built site shows PAM ${constant}.`);
