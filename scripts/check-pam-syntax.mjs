import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const content = join(root, 'src', 'content', 'docs');
const failures = [];
const explicitCurrentDirectory = /(?:^|[\s`$(])pam\s[^\n`]*\s+\.(?=\s*(?:\\|`|$)|\s+--)/;
const directComposerCommand = /^\s*composer\s+(?:install|update|require|remove|audit|validate|test|benchmark)\b/;
// Pam\App belongs to pushinbr/pam-http, abandoned for Nimbus: apps that `pam init`
// creates do not have it ("Class \"Pam\App\" not found"). Only the pam-http pages
// (packages/http/) may show it. Sources inside JavaScript strings escape the backslash.
const legacyPamApp = /\buse\s+\\{0,2}Pam\\{1,2}(?:App\b(?!\\)|\{[^}]*(?<![\w\\])App\b(?!\\))|\bnew\s+\\{0,2}Pam\\{1,2}App\s*\(/;
const pamHttpPages = `packages${sep}http${sep}`;
const components = join(root, 'src', 'components');

for (const example of [
  'pam desktop doctor .',
  'pam desktop dev .',
  'pam desktop build .',
  'pam dev . --host 0.0.0.0',
]) {
  if (!explicitCurrentDirectory.test(example)) {
    throw new Error(`PAM syntax detector does not reject: ${example}`);
  }
}

for (const example of ['docker build -t pam-crawl .', 'git clone https://github.com/push-in/pam .']) {
  if (explicitCurrentDirectory.test(example)) {
    throw new Error(`PAM syntax detector rejects a non-PAM command: ${example}`);
  }
}

for (const example of [
  'use Pam\\App;',
  'use Pam\\\\App;',
  'use Pam\\App as Application;',
  'use \\Pam\\App;',
  'use Pam\\{App, Http\\Server};',
  'use Pam\\{ Http\\Server, App };',
  '$app = new Pam\\App();',
  '$app = new \\Pam\\App(discoverPackages: false);',
]) {
  if (!legacyPamApp.test(example)) {
    throw new Error(`Legacy Pam\\App detector does not reject: ${example}`);
  }
}

for (const example of [
  'use Nimbus\\App;',
  'use Pam\\Http\\Server;',
  'use Pam\\Apps\\Thing;',
  'use Pam\\App\\Middleware;',
  'use Pam\\Application;',
  'use Pam\\{Http\\Server, Http\\Request};',
  'use Pam\\{Http\\App};',
]) {
  if (legacyPamApp.test(example)) {
    throw new Error(`Legacy Pam\\App detector rejects: ${example}`);
  }
}

for (const example of ['composer require vendor/package', 'composer install']) {
  if (!directComposerCommand.test(example)) {
    throw new Error(`Composer syntax detector does not reject: ${example}`);
  }
}

for (const file of [...walk(content).filter((path) => extname(path) === '.mdx'), ...walk(components).filter((path) => extname(path) === '.astro')]) {
  const source = readFileSync(file, 'utf8');
  const lines = source.split('\n');
  const pamHttpPage = relative(content, file).startsWith(pamHttpPages);

  lines.forEach((line, index) => {
    if (!pamHttpPage && legacyPamApp.test(line)) {
      failures.push({
        file,
        line: index + 1,
        message: 'Pam\\App is pushinbr/pam-http (abandoned); show Nimbus\\App or the runtime\'s Pam\\Http\\Server outside packages/http/',
      });
    }

    const legacyDirective = line.match(/\bv-(?:for|if|else-if|else|show|bind|on)\b/);
    if (legacyDirective) {
      failures.push({
        file,
        line: index + 1,
        message: `legacy directive ${legacyDirective[0]}; use p-*`,
      });
    }

    if (explicitCurrentDirectory.test(line)) {
      failures.push({
        file,
        line: index + 1,
        message: 'explicit current-directory argument; PAM uses it implicitly',
      });
    }

    // Plain-PHP alternatives (outside PAM) mark the line with "# without PAM".
    if (directComposerCommand.test(line) && !/#\s*without PAM\b/.test(line)) {
      failures.push({
        file,
        line: index + 1,
        message: 'direct Composer command; execute it through pam composer',
      });
    }
  });
}

if (failures.length > 0) {
  console.error('PAM documentation syntax validation failed:');
  for (const failure of failures) {
    const path = relative(root, failure.file).split(sep).join('/');
    console.error(`- ${path}:${failure.line}: ${failure.message}`);
  }
  process.exit(1);
}

console.log('PAM examples use p-* directives and implicit project paths.');

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}
