import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const distribution = join(root, 'dist');
const output = existsSync(join(distribution, 'client'))
  ? join(distribution, 'client')
  : distribution;
const basePath = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');

if (!existsSync(output)) {
  console.error('The dist directory does not exist. Run npm run build first.');
  process.exit(1);
}

const htmlFiles = walk(output).filter((file) => extname(file) === '.html');
const failures = [];
let inspectedLinks = 0;

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const links = html.matchAll(/\bhref=(?:"([^"]+)"|'([^']+)')/g);

  for (const match of links) {
    const href = match[1] ?? match[2];

    if (
      href.startsWith('//') ||
      href.startsWith('#') ||
      href.startsWith('/_') ||
      /^[a-z][a-z\d+.-]*:/i.test(href)
    ) {
      continue;
    }

    inspectedLinks++;

    const sourceRelative = relative(output, file).split(sep).join('/');
    const sourcePathname = sourceRelative.endsWith('index.html')
      ? `/${sourceRelative.slice(0, -'index.html'.length)}`
      : `/${sourceRelative}`;
    const url = new URL(
      href,
      `https://pamphp.com${basePath}${sourcePathname}`,
    );
    const decodedPathname = decodeURIComponent(url.pathname);
    const pathname =
      basePath && decodedPathname.startsWith(`${basePath}/`)
        ? decodedPathname.slice(basePath.length)
        : decodedPathname;
    const target = resolveTarget(output, pathname);

    if (!target) {
      failures.push({
        source: relative(output, file),
        href,
      });
    }
  }
}

if (failures.length > 0) {
  console.error(`Found ${failures.length} broken internal link(s):`);
  for (const failure of failures) {
    console.error(`- ${failure.source}: ${failure.href}`);
  }
  process.exit(1);
}

// `curl -fsSL https://pamphp.com/install | sh` is the documented install
// command: the static host must serve /install with the installer's bytes.
const installer = join(output, 'install.sh');
const installAlias = join(output, 'install');
if (
  !existsSync(installer) ||
  !existsSync(installAlias) ||
  !readFileSync(installer).equals(readFileSync(installAlias))
) {
  console.error('The build must contain /install with the same bytes as /install.sh.');
  process.exit(1);
}

console.log(
  `Checked ${inspectedLinks} internal links across ${htmlFiles.length} HTML files, and /install.`,
);

function resolveTarget(directory, pathname) {
  const cleanPath = pathname.replace(/^\/+/, '');
  const candidates = pathname.endsWith('/')
    ? [join(directory, cleanPath, 'index.html')]
    : [
        join(directory, cleanPath),
        join(directory, `${cleanPath}.html`),
        join(directory, cleanPath, 'index.html'),
      ];

  return candidates.find((candidate) => existsSync(candidate));
}

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}
