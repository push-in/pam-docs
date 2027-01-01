// Inventory of the public PAM ecosystem against the pages of this site.
//
// It lists what users can touch (pam commands and flags, the public PHP API of
// the runtime, the Nimbus packages and topics, the plugins and packages of the
// ecosystem), looks each item up in src/content/docs, and prints a table of
// gaps per area. Nothing is listed by hand: every item comes from the pam
// binary, a pam checkout or the repository list given on the command line.
//
// Usage:
//   gh repo list push-in --limit 300 --no-archived --json name --jq '.[].name' > /tmp/repos.txt
//   node scripts/docs-gap-inventory.mjs --pam-checkout ../pam --pam-bin "$(command -v pam)" \
//     --repos /tmp/repos.txt [--manifests /tmp/manifests] [--pam-native-checkout ../pam-native] [--json /tmp/inventory.json]
//
// --manifests DIR holds the composer.json of each ecosystem repository, to find
// the commands packages add (extra.pam.commands):
//   for r in $(cat /tmp/repos.txt); do gh api repos/push-in/$r/contents/composer.json --jq .content \
//     | base64 -d > /tmp/manifests/$r.json 2>/dev/null || rm -f /tmp/manifests/$r.json; done
//
// --pam-native-checkout DIR adds the `pam mobile` commands of a push-in/pam-native
// checkout. Without --pam-bin, core commands and flags are not listed; without
// --repos, only the packages of the pam checkout and config/ecosystem-packages.json
// are. --php PHP names the PHP binary that reads runtime/*.php (default: php).

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join, relative, resolve } from 'node:path';

// Top-level declarations of runtime/*.php, read with PHP's tokenizer: classes,
// interfaces, enums, traits and functions outside the Internal namespaces and
// without an @internal docblock.
const declarationsScript = String.raw`
$out = [];
foreach (array_slice($argv, 1) as $file) {
    $tokens = PhpToken::tokenize(file_get_contents($file));
    $namespace = ''; $depth = 0; $namespaceDepth = 0; $doc = ''; $pendingNamespace = false;
    foreach ($tokens as $i => $token) {
        if ($token->is(T_DOC_COMMENT)) { $doc = $token->text; continue; }
        if ($token->is([T_WHITESPACE, T_COMMENT])) { continue; }
        if ($token->is(T_NAMESPACE)) { $pendingNamespace = true; $namespace = ''; continue; }
        if ($pendingNamespace) {
            if ($token->is([T_NAME_QUALIFIED, T_STRING])) { $namespace .= $token->text; continue; }
            if ($token->text === '{') { $namespaceDepth = ++$depth; }
            else { $namespaceDepth = $depth; }
            $pendingNamespace = false; $doc = ''; continue;
        }
        if ($token->text === '{' || $token->is([T_CURLY_OPEN, T_DOLLAR_OPEN_CURLY_BRACES])) { $depth++; }
        elseif ($token->text === '}') { $depth--; }
        if ($depth === $namespaceDepth && $token->is([T_CLASS, T_INTERFACE, T_ENUM, T_TRAIT, T_FUNCTION])) {
            for ($j = $i + 1; isset($tokens[$j]) && $tokens[$j]->is(T_WHITESPACE); $j++);
            $previous = $i - 1;
            while ($previous >= 0 && $tokens[$previous]->is([T_WHITESPACE, T_FINAL, T_ABSTRACT, T_READONLY])) { $previous--; }
            $anonymous = $previous >= 0 && $tokens[$previous]->is([T_NEW, T_DOUBLE_COLON]);
            if (isset($tokens[$j]) && $tokens[$j]->is(T_STRING) && !$anonymous) {
                $out[] = ['file' => basename($file), 'namespace' => $namespace, 'name' => $tokens[$j]->text,
                    'kind' => $token->is(T_FUNCTION) ? 'function' : 'class', 'internal' => str_contains($doc, '@internal')];
            }
        }
        if (!$token->is([T_FINAL, T_ABSTRACT, T_READONLY, T_ATTRIBUTE])) { $doc = ''; }
    }
}
echo json_encode($out);
`;

const root = resolve(import.meta.dirname, '..');
const docsRoot = join(root, 'src', 'content', 'docs');

const args = parseArgs(process.argv.slice(2));
if (!args['pam-checkout']) {
  console.error('usage: node scripts/docs-gap-inventory.mjs --pam-checkout DIR [--pam-bin PAM] [--repos FILE] [--manifests DIR] [--pam-native-checkout DIR] [--php PHP] [--json FILE]');
  process.exit(2);
}
const pamCheckout = resolve(args['pam-checkout']);
for (const required of ['runtime', 'packages', 'config/ecosystem-packages.json']) {
  if (!existsSync(join(pamCheckout, required))) {
    console.error(`${pamCheckout} is not a checkout of push-in/pam (missing ${required})`);
    process.exit(2);
  }
}

// Repositories that are not user-facing products: the team board, this site,
// its home, benchmarks, and the forks used for upstream pull requests.
const internalRepository = (name) =>
  ['pam-team', 'pam-docs', 'pam-home', 'pam-native-benchmarks'].includes(name) || name.endsWith('-upstream');

const pages = loadPages(docsRoot);
const items = [];

collectCli();
// Commands that packages declare in extra.pam.commands (`pam <command>` in a
// project that requires them), filled by collectPackageCommands().
const projectCommands = new Set();

const mobileCommands = collectMobileCli();
collectPackageCommands();
collectRuntimeApi();
collectMonorepoPackages();
collectNimbusTopics();
collectRepositories();

// Release notes say that something changed; they do not document it.
const documentationPages = pages.filter((page) => !page.slug.startsWith('project/release-'));
for (const item of items) {
  item.pages = documentationPages.filter((page) => item.match(page)).map((page) => page.slug);
  item.onlyInReference = item.pages.length > 0 && item.pages.every((slug) => slug.startsWith('reference/'));
  item.page = item.dedicated ? pages.find((page) => item.dedicated(page))?.slug ?? null : null;
  delete item.match;
  delete item.dedicated;
}

const pageReport = pages.map(describePage);
const unknownCommands = findUnknownCommands();
const site = siteFeatures();
const summary = summarize(items, pageReport);

if (args.json) {
  writeFileSync(
    args.json,
    `${JSON.stringify({ generatedAt: new Date().toISOString(), pamCheckout: gitHead(pamCheckout), pamVersion: pamVersion(), summary, site, unknownCommands, items, pages: pageReport }, null, 2)}\n`,
  );
}
printMarkdown(summary, site, items, pageReport, unknownCommands);

// ---------------------------------------------------------------------------

// Core commands: `pam catalog --json` (the command authority behind `pam help`)
// plus the names of `pam --help`, which also lists a few aliases.
function collectCli() {
  if (!args['pam-bin']) return;
  const commands = new Set();
  const catalog = JSON.parse(run(args['pam-bin'], ['catalog', '--json'], { stdoutOnly: true }));
  for (const command of catalog.commands ?? []) commands.add(command.name);
  let section = null;
  for (const line of run(args['pam-bin'], ['--help']).split('\n')) {
    const heading = line.match(/^([A-Z][A-Z ]+)$/);
    if (heading) {
      section = heading[1].trim();
      continue;
    }
    if (!section || ['USAGE', 'DISCOVER'].includes(section)) continue;
    const entry = line.match(/^ {2}(\S.*?)\s{2,}\S/);
    if (entry) for (const name of expandCommand(entry[1])) commands.add(name);
  }
  for (const command of [...commands].sort()) {
    const area = command.startsWith('desktop') ? 'Desktop' : command.startsWith('mobile') ? 'PAM Native + plugins' : 'Runtime and CLI';
    addCommand(area, command, 'pam');
    for (const flag of command.includes('*') ? [] : commandFlags(command)) {
      const pattern = commandPattern(command);
      const flagPattern = new RegExp(`(?<![\\w-])${escapeRegExp(flag)}(?![\\w-])`);
      items.push({ area, kind: 'flag', name: `pam ${command} ${flag}`, match: (page) => pattern.test(page.text) && flagPattern.test(page.text) });
    }
  }
}

// Package commands: `extra.pam.commands` of the composer.json files in the pam
// checkout's packages/ and in --manifests DIR (one composer.json per package,
// named <repository>.json). They exist in projects that install the package.
function collectPackageCommands() {
  const manifests = [];
  const packagesDir = join(pamCheckout, 'packages');
  for (const dir of readdirSync(packagesDir)) {
    if (existsSync(join(packagesDir, dir, 'composer.json'))) manifests.push(join(packagesDir, dir, 'composer.json'));
  }
  if (args.manifests) {
    for (const file of readdirSync(args.manifests).filter((name) => name.endsWith('.json'))) manifests.push(join(args.manifests, file));
  }
  const seen = new Set(items.filter((item) => item.kind === 'command').map((item) => item.name));
  for (const manifest of manifests.sort()) {
    let composer;
    try {
      composer = JSON.parse(readFileSync(manifest, 'utf8'));
    } catch {
      continue;
    }
    const commands = composer?.extra?.pam?.commands;
    if (!commands || typeof commands !== 'object') continue;
    const name = composer.name ?? basename(manifest, '.json');
    const area = /pam-native/.test(name) ? 'PAM Native + plugins' : /pam-desktop/.test(name) ? 'Desktop' : /pam-laravel|pam-octane/.test(name) ? 'Laravel on PAM' : /nimbus/.test(name) ? 'Nimbus' : 'Packages';
    for (const command of Object.keys(commands).sort()) {
      // A project command runs as `pam <command>` even when the inventory
      // lists it once, under `pam mobile <command>`.
      projectCommands.add(command);
      if (seen.has(`pam ${command}`) || (name === 'pushinbr/pam-native' && mobileCommands.has(command))) continue;
      seen.add(`pam ${command}`);
      addCommand(area, command, name);
    }
  }
}

function commandPattern(command) {
  return new RegExp(`\\bpam ${escapeRegExp(command)}(?![\\w:-])`);
}

function addCommand(area, command, provider) {
  const pattern = commandPattern(command);
  items.push({ area, kind: 'command', name: `pam ${command}`, provider, match: (page) => pattern.test(page.text) });
}

// `pam mobile <command>` runs the pam-native tool of pushinbr/pam-native; its
// command list is packages/native/cli/usage.txt in a pam-native checkout.
function collectMobileCli() {
  if (!args['pam-native-checkout']) return new Set();
  const usage = join(resolve(args['pam-native-checkout']), 'packages', 'native', 'cli', 'usage.txt');
  if (!existsSync(usage)) {
    console.error(`${usage} not found: --pam-native-checkout is not a checkout of push-in/pam-native`);
    process.exit(2);
  }
  const names = new Set();
  for (const line of readFileSync(usage, 'utf8').split('\n').slice(1)) {
    for (const entry of line.replace(/\[[^\]]*\]|<[^>]*>(?:\.\.\.)?/g, '').trim().split(/,\s*/)) {
      const name = entry.split(/\s+/)[0];
      if (/^[a-z][a-z0-9:-]*$/.test(name)) names.add(name);
    }
  }
  for (const name of [...names].sort()) {
    // pam-native also registers most of them as project commands (`pam build`,
    // `pam ios:run`) and as `pam native <command>`: any of the forms counts
    const pattern = new RegExp(`(?:\\bpam (?:mobile |native )?|\\bpam-native )${escapeRegExp(name)}(?![\\w:-])`);
    items.push({ area: 'PAM Native + plugins', kind: 'command', name: `pam mobile ${name}`, match: (page) => pattern.test(page.text) });
  }
  return names;
}

// One help line can name several commands: "ps | logs | monit",
// "add | remove target <name>" (add target, remove target),
// "dashboard:start|status|stop". "production certify" is one command and
// "make:*" stays one item. Arguments (<x>, [x]) and options end the name.
function expandCommand(text) {
  const words = [];
  for (const word of text.split(/\s+/)) {
    if (/^[[<]/.test(word) || word.startsWith('-')) break;
    words.push(word);
  }
  const parts = words.join(' ').split(/\s+\|\s+/);
  const last = parts[parts.length - 1].split(' ');
  const suffix = parts.length > 1 ? last.slice(1) : [];
  const alternatives = parts.length > 1 ? [...parts.slice(0, -1), last[0]] : [parts[0]];
  const names = [];
  for (const alternative of alternatives) {
    const colon = alternative.match(/^([a-z-]+):(.+)$/);
    const expanded = colon && colon[2].includes('|') ? colon[2].split('|').map((sub) => `${colon[1]}:${sub}`) : [alternative];
    for (const name of expanded) names.push([name, ...suffix].join(' '));
  }
  return names.filter((name) => /^[a-z][a-z0-9:* -]*$/.test(name));
}

function commandFlags(command) {
  if (!args['pam-bin'] || command.includes(':') || ['desktop', 'mobile'].includes(command)) return [];
  let help;
  try {
    help = run(args['pam-bin'], ['help', command]);
  } catch {
    return [];
  }
  const options = help.split(/\n(?=[A-Z][A-Z ]+\n)/).find((block) => block.startsWith('OPTIONS'));
  if (!options) return [];
  return [...new Set([...options.matchAll(/^ {2}(--[a-z][a-z0-9-]*)/gm)].map((match) => match[1]))];
}

function collectRuntimeApi() {
  const runtimeDir = join(pamCheckout, 'runtime');
  const files = readdirSync(runtimeDir).filter((name) => name.endsWith('.php')).sort().map((name) => join(runtimeDir, name));
  const declarations = JSON.parse(execFileSync(args.php ?? 'php', ['-r', declarationsScript, '--', ...files], { encoding: 'utf8' }));
  for (const { file, namespace, name, kind, internal } of declarations) {
    if (!namespace.startsWith('Pam') || /\\Internal\b/.test(namespace) || internal) continue;
    const fqcn = `${namespace}\\${name}`;
    const area = namespace.startsWith('Pam\\Laravel') ? 'Laravel on PAM' : 'Runtime and CLI';
    const short = new RegExp(`(?<![\\w$>:])${escapeRegExp(name)}(?![\\w])`);
    const escaped = fqcn.replace(/\\/g, '\\\\');
    items.push({
      area,
      kind,
      name: fqcn,
      source: `runtime/${file}`,
      // the FQCN, or the short name in code on a page that names the namespace
      match: (page) => page.text.includes(fqcn) || page.text.includes(escaped) || (page.text.includes(namespace) && short.test(page.code)),
    });
  }
}

function collectMonorepoPackages() {
  const packagesDir = join(pamCheckout, 'packages');
  for (const dir of readdirSync(packagesDir).sort()) {
    const composer = join(packagesDir, dir, 'composer.json');
    if (!existsSync(composer)) continue;
    const name = JSON.parse(readFileSync(composer, 'utf8')).name;
    if (!name) continue;
    const area = dir.startsWith('nimbus') ? 'Nimbus' : 'Packages';
    items.push(packageItem(area, name, dir));
  }
}

// A package has its own page when packages/<slug> (or a section under it)
// exists. pam-native, pam-desktop and pam-laravel own a whole section.
function packageItem(area, composerName, slugHint) {
  const repo = composerName.split('/')[1];
  const mention = new RegExp(`(?<![\\w-])(?:${escapeRegExp(composerName)}|${escapeRegExp(repo)})(?![\\w-])`);
  const bare = repo.replace(/^pam-/, '');
  const slugs = new Set([repo, bare, bare.replace(/-runtime$/, ''), slugHint, slugHint.replace(/^pam-/, '')]);
  const sections = { 'pam-native': 'native/', 'pam-desktop': 'desktop/', 'pam-laravel': 'laravel/' };
  return {
    area,
    kind: 'package',
    name: composerName,
    match: (page) => mention.test(page.text),
    dedicated: (page) =>
      (sections[repo] !== undefined && page.slug.startsWith(sections[repo])) ||
      [...slugs].some((slug) => page.slug === `packages/${slug}` || page.slug.startsWith(`packages/${slug}/`)),
  };
}

// Each Nimbus guide in the pam repository (docs/nimbus, pt-BR) should have an
// English page here. The table only translates the slug; the page is found by
// slug anywhere in the site.
function collectNimbusTopics() {
  const english = {
    admin: ['admin', 'nimbus-admin'], auditoria: ['audit', 'nimbus-audit'], autenticacao: ['authentication'],
    autorizacao: ['authorization'], banco: ['database'], cache: ['cache'], configuracao: ['configuration'],
    console: ['console', 'cli'], controllers: ['controllers'], 'core-enxuto': ['lean-core'], deploy: ['deployment'],
    desempenho: ['performance'], 'dois-fatores': ['two-factor', 'nimbus-2fa'], email: ['mail', 'email'], erros: ['errors'],
    eventos: ['events'], factories: ['factories'], filas: ['queues'], grafana: ['grafana', 'observability'], 'http-client': ['http-client'],
    instalacao: ['installation'], integridade: ['integrity', 'nimbus-integrity'], manutencao: ['maintenance', 'operations'],
    mcp: ['mcp', 'nimbus-mcp'], 'migracao-laravel': ['migrating-from-laravel'], notificacoes: ['notifications'],
    observabilidade: ['observability'], openapi: ['openapi', 'nimbus-openapi'], operacao: ['operations'],
    'painel-filas': ['queue-dashboard', 'nimbus-queue-dashboard'], permissoes: ['permissions', 'nimbus-permission'],
    'primeiros-passos': ['first-app', 'getting-started'], redis: ['redis'], resiliencia: ['resilience'],
    respostas: ['responses'], rotas: ['routing'], seguranca: ['security'], sessao: ['session'], storage: ['storage', 'filesystem'],
    tenancy: ['tenancy', 'nimbus-tenancy'], testes: ['testing'], traducao: ['localization', 'translation'],
    validacao: ['validation'], views: ['views'],
  };
  const dir = join(pamCheckout, 'docs', 'nimbus');
  if (!existsSync(dir)) return;
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.md') && name !== 'index.md').sort()) {
    const topic = file.replace(/\.md$/, '');
    const candidates = english[topic] ?? [topic];
    items.push({
      area: 'Nimbus',
      kind: 'guide',
      name: `docs/nimbus/${file}`,
      // Nimbus guides live under basics/ and packages/ here; runtime/ pages with
      // the same slug describe the runtime primitive, not the Nimbus feature
      match: () => false,
      dedicated: (page) => candidates.includes(basename(page.slug)) && !page.slug.startsWith('runtime/') && !page.slug.startsWith('laravel/') && !page.slug.startsWith('native/') && !page.slug.startsWith('desktop/'),
      english: candidates[0],
    });
  }
}

function collectRepositories() {
  const ecosystem = JSON.parse(readFileSync(join(pamCheckout, 'config', 'ecosystem-packages.json'), 'utf8')).packages;
  const composerByRepo = new Map(ecosystem.map((entry) => [entry.repository, entry.composerName]));
  const known = new Set(items.filter((item) => item.kind === 'package').map((item) => item.name));
  const repos = new Set(ecosystem.map((entry) => entry.repository));
  // repositories kept only for old installs, listed by check-repository-coverage.mjs
  const coverage = readFileSync(join(root, 'scripts', 'check-repository-coverage.mjs'), 'utf8');
  const compatibility = new Set([...(coverage.match(/compatibilityRepositories = \[([\s\S]*?)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]));
  if (args.repos) {
    for (const line of readFileSync(args.repos, 'utf8').split('\n')) {
      const name = line.trim();
      if (/^(pam|nimbus|arcano)/.test(name)) repos.add(name);
    }
  }
  for (const repo of [...repos].sort()) {
    if (internalRepository(repo) || repo === 'pam' || compatibility.has(repo)) continue;
    const manifest = readManifest(repo);
    if (manifest?.abandoned) continue;
    const composerName = manifest?.name ?? composerByRepo.get(repo) ?? `pushinbr/${repo}`;
    // a split of a monorepo package, or two repositories of one package
    if (known.has(composerName)) continue;
    known.add(composerName);
    const area = repo.startsWith('arcano')
      ? 'Arcano'
      : repo.startsWith('nimbus')
        ? 'Nimbus'
        : repo === 'pam-desktop'
          ? 'Desktop'
          : repo === 'pam-laravel' || repo === 'pam-octane'
            ? 'Laravel on PAM'
            : repo.startsWith('pam-native') || repo === 'pam-mobile-ui'
              ? 'PAM Native + plugins'
              : 'Packages';
    // pam-native-php is the source repository of pushinbr/pam-native
    const item = packageItem(area, composerName, repo.replace(/^pam-native-/, 'native-'));
    item.repository = repo;
    items.push(item);
  }
}

function readManifest(repo) {
  if (!args.manifests || !existsSync(join(args.manifests, `${repo}.json`))) return null;
  try {
    return JSON.parse(readFileSync(join(args.manifests, `${repo}.json`), 'utf8'));
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------

function loadPages(dir) {
  const result = [];
  const walk = (current) => {
    for (const entry of readdirSync(current).sort()) {
      const path = join(current, entry);
      if (statSync(path).isDirectory()) walk(path);
      else if (['.md', '.mdx'].includes(extname(entry))) {
        const raw = readFileSync(path, 'utf8');
        const frontmatter = raw.match(/^---\n([\s\S]*?)\n---\n/);
        const body = frontmatter ? raw.slice(frontmatter[0].length) : raw;
        const blocks = [...body.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((match) => match[1]);
        // project commands the page itself declares in a pam.json example: `pam <name>` runs them
        const declaredCommands = new Set();
        for (const match of body.matchAll(/```json[^\n]*pam\.json[^\n]*\n([\s\S]*?)```/g)) {
          try {
            const commands = JSON.parse(match[1]).commands ?? {};
            for (const name of Array.isArray(commands) ? commands.map((command) => command?.name) : Object.keys(commands)) {
              if (typeof name === 'string') declaredCommands.add(name);
            }
          } catch {
            // not JSON (an excerpt with comments): declares nothing
          }
        }
        const inline = [...body.replace(/```[\s\S]*?```/g, '').matchAll(/`([^`\n]+)`/g)].map((match) => match[1]);
        // code blocks and inline code spans: where a class or function name counts
        const code = [...blocks, ...inline].join('\n');
        result.push({
          slug: relative(dir, path).replace(/\.(md|mdx)$/, '').replace(/\/index$/, ''),
          title: frontmatter?.[1].match(/^title:\s*(.+)$/m)?.[1].replace(/^['"]|['"]$/g, '') ?? '',
          text: body,
          code,
          blocks: blocks.join('\n'),
          declaredCommands,
          headings: [...body.matchAll(/^#{2,3}\s+(.+)$/gm)].map((match) => match[1].trim()),
          codeBlocks: [...body.matchAll(/^```(\S*)/gm)].length / 2,
        });
      }
    }
  };
  walk(dir);
  return result;
}

function describePage(page) {
  const headings = page.headings.join('\n');
  const prose = page.text.replace(/```[\s\S]*?```/g, ' ').replace(/<[^>]+>/g, ' ');
  return {
    slug: page.slug,
    area: pageArea(page.slug),
    title: page.title,
    words: prose.split(/\s+/).filter(Boolean).length,
    codeBlocks: Math.floor(page.codeBlocks),
    language: language(prose),
    installation: /install|setup|requirements/i.test(headings) || /\b(?:pam )?composer require\b|install\.sh|pamphp\.com\/install/.test(page.code),
    quickStart: /quick start|getting started|usage|first|example|basic/i.test(headings) || page.codeBlocks >= 1,
    reference: /reference|api|options|configuration|methods|events|properties|commands|flags|environment/i.test(headings) || /^\|.+\|\s*$/m.test(page.text),
    troubleshooting: /troubleshoot|problems|faq|common (?:errors|issues)|limitations|known|caveats|debugging/i.test(headings),
  };
}

function pageArea(slug) {
  const top = slug.split('/')[0];
  if (['runtime', 'operations', 'reference', 'getting-started'].includes(top)) return 'Runtime and CLI';
  if (top === 'basics' || top === 'problems' || slug === 'packages/nimbus') return 'Nimbus';
  if (top === 'laravel') return 'Laravel on PAM';
  if (top === 'native' || slug.startsWith('packages/native-') || slug.startsWith('packages/mobile-ui')) return 'PAM Native + plugins';
  if (top === 'desktop') return 'Desktop';
  if (top === 'packages') return 'Packages';
  if (slug === 'index') return 'Home';
  return 'Project and community';
}

function language(prose) {
  const words = prose.toLowerCase().match(/[a-zà-ú]+/g) ?? [];
  const pt = new Set(['não', 'você', 'para', 'com', 'uma', 'são', 'também', 'quando', 'então', 'pelo', 'pela', 'isso', 'aplicação']);
  const en = new Set(['the', 'and', 'you', 'with', 'when', 'this', 'that', 'your', 'from', 'application']);
  let ptCount = 0;
  let enCount = 0;
  for (const word of words) {
    if (pt.has(word)) ptCount++;
    else if (en.has(word)) enCount++;
  }
  if (ptCount + enCount < 5) return 'unknown';
  return ptCount > enCount ? 'pt-BR' : 'en';
}

// `pam <word>` in a fenced code block (inline code also names commands that
// do not exist, on purpose) where <word> is neither a command of the pam
// binary nor a script: the example fails as written (PAM-E001, the word is
// opened as a file). Needs --pam-bin. Release notes are skipped.
function findUnknownCommands() {
  if (!args['pam-bin']) return [];
  const known = new Set(['help', 'self-update', ...projectCommands]);
  for (const item of items) {
    if (item.kind === 'command') known.add(item.name.split(' ')[1]);
  }
  const found = new Map();
  for (const page of documentationPages) {
    for (const match of page.blocks.matchAll(/(?:^|[\s$;&|(])pam[ \t]+([a-z][a-z0-9:*-]*)(?=\s|$)/gm)) {
      // "pam start or pam up:" in a command's output: the colon ends the sentence
      const word = match[1].replace(/:$/, '');
      if (known.has(word) || page.declaredCommands.has(word) || [...known].some((name) => name.endsWith(':*') && word.startsWith(name.slice(0, -1)))) continue;
      const entry = found.get(word) ?? { command: `pam ${word}`, occurrences: 0, pages: new Set() };
      entry.occurrences++;
      entry.pages.add(page.slug);
      found.set(word, entry);
    }
  }
  return [...found.values()]
    .map((entry) => ({ ...entry, pages: [...entry.pages].sort() }))
    .sort((left, right) => right.occurrences - left.occurrences);
}

function siteFeatures() {
  const config = readFileSync(join(root, 'astro.config.mjs'), 'utf8');
  const read = (path) => (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : '');
  const header = read('src/components/PamHeader.astro');
  const footer = read('src/components/PamFooter.astro');
  const pageTitle = read('src/components/PamPageTitle.astro');
  const pkg = JSON.parse(read('package.json'));
  const workflows = existsSync(join(root, '.github', 'workflows'))
    ? readdirSync(join(root, '.github', 'workflows')).map((file) => read(`.github/workflows/${file}`)).join('\n')
    : '';
  const validate = pkg.scripts?.validate ?? '';
  const ciRuns = (script) => validate.includes(script) && /npm run validate/.test(workflows);
  return [
    ['Local search', /<Search\b/.test(header) && !/pagefind:\s*false/.test(config), 'Starlight Pagefind, Search in PamHeader.astro'],
    ['"Edit this page"', /editLink:\s*{/.test(config), 'editLink in astro.config.mjs'],
    ['Previous / next', /<Pagination\b/.test(footer), 'Pagination in PamFooter.astro'],
    ['2.2.x version note', /2\.2|version/i.test(pageTitle + header) || Boolean(pkg.scripts?.['check:version-badge']), 'version badge + check:version-badge'],
    ['Copy button on code', /expressiveCode:/.test(config) && !/showCopyToClipboardButton:\s*false/.test(config), 'Expressive Code default'],
    ['i18n en / pt-BR', /locales:\s*{/.test(config), 'locales in astro.config.mjs'],
    ['Link checker in CI', ciRuns('check:links'), 'npm run validate in .github/workflows'],
    ['Doc tests in CI (examples run)', /run-examples|doc-tests|examples:run/.test(validate + workflows), 'a step that runs the code blocks'],
  ].map(([feature, present, evidence]) => ({ feature, present, evidence }));
}

function summarize(allItems, report) {
  const areas = ['Runtime and CLI', 'Nimbus', 'Arcano', 'Laravel on PAM', 'PAM Native + plugins', 'Desktop', 'Packages', 'Home', 'Project and community'];
  return areas.map((area) => {
    const areaItems = allItems.filter((item) => item.area === area);
    const areaPages = report.filter((page) => page.area === area);
    const undocumented = areaItems.filter((item) => item.pages.length === 0 && (item.kind !== 'guide' && item.kind !== 'package' || !item.page));
    const packages = areaItems.filter((item) => item.kind === 'package');
    const guides = areaItems.filter((item) => item.kind === 'guide');
    return {
      area,
      items: areaItems.length,
      undocumented: undocumented.length,
      byKind: Object.fromEntries(
        [...new Set(areaItems.map((item) => item.kind))].map((kind) => [
          kind,
          { total: areaItems.filter((item) => item.kind === kind).length, missing: undocumented.filter((item) => item.kind === kind).length },
        ]),
      ),
      onlyInReference: areaItems.filter((item) => item.onlyInReference).length,
      packagesWithoutPage: packages.filter((item) => !item.page).length,
      guidesWithoutPage: guides.filter((item) => !item.page).length,
      pages: areaPages.length,
      pagesPtBr: areaPages.filter((page) => page.language === 'pt-BR').length,
      pagesWithoutInstallation: areaPages.filter((page) => !page.installation).length,
      pagesWithoutReference: areaPages.filter((page) => !page.reference).length,
      pagesWithoutTroubleshooting: areaPages.filter((page) => !page.troubleshooting).length,
      pagesUnder150Words: areaPages.filter((page) => page.words < 150).length,
    };
  });
}

function printMarkdown(summaryRows, features, allItems, report, unknown) {
  const out = [];
  out.push(`Inventory: pam ${pamVersion() ?? '(no binary)'}, pam checkout ${gitHead(pamCheckout) ?? '?'}, pam-docs ${gitHead(root) ?? '?'}`);
  out.push('');
  out.push('| Area | Items | Undocumented | Missing by kind | Only in reference/ | Packages without page | Nimbus guides without page | Pages | pt-BR | No install | No reference | No troubleshooting | < 150 words |');
  out.push('|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const row of summaryRows) {
    const kinds = Object.entries(row.byKind).map(([kind, count]) => `${kind} ${count.missing}/${count.total}`).join(', ');
    out.push(`| ${row.area} | ${row.items} | ${row.undocumented} | ${kinds || '-'} | ${row.onlyInReference} | ${row.packagesWithoutPage} | ${row.guidesWithoutPage} | ${row.pages} | ${row.pagesPtBr} | ${row.pagesWithoutInstallation} | ${row.pagesWithoutReference} | ${row.pagesWithoutTroubleshooting} | ${row.pagesUnder150Words} |`);
  }
  out.push('');
  out.push('| Site feature | Present | Checked in |');
  out.push('|---|---|---|');
  for (const feature of features) out.push(`| ${feature.feature} | ${feature.present ? 'yes' : 'no'} | ${feature.evidence} |`);
  out.push('');
  out.push('Undocumented items (no page mentions them; packages and guides: no page and no mention):');
  for (const area of summaryRows.map((row) => row.area)) {
    const missing = allItems.filter((item) => item.area === area && item.pages.length === 0 && !item.page);
    if (missing.length === 0) continue;
    out.push(`- ${area} (${missing.length}): ${missing.map((item) => item.name).join(', ')}`);
  }
  if (unknown.length > 0) {
    out.push(`\nCommands in code blocks that the pam binary does not have (${unknown.reduce((sum, entry) => sum + entry.occurrences, 0)} occurrences):`);
    for (const entry of unknown) out.push(`- \`${entry.command}\` ×${entry.occurrences}: ${entry.pages.join(', ')}`);
  }
  const thin = report.filter((page) => page.words < 150 && page.area !== 'Project and community');
  if (thin.length > 0) out.push(`\nPages under 150 words (${thin.length}): ${thin.map((page) => page.slug).join(', ')}`);
  console.log(out.join('\n'));
}

// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index++) {
    const match = argv[index].match(/^--([a-z-]+)(?:=(.*))?$/);
    if (!match) {
      console.error(`unexpected argument: ${argv[index]}`);
      process.exit(2);
    }
    parsed[match[1]] = match[2] ?? argv[++index];
  }
  return parsed;
}

// pam prints help on stderr: both streams are read
function run(command, commandArgs, { stdoutOnly = false } = {}) {
  const result = spawnSync(command, commandArgs, { encoding: 'utf8', cwd: '/', env: { ...process.env, NO_COLOR: '1', PAM_COLOR: 'never' } });
  if (result.error) throw result.error;
  return stdoutOnly ? result.stdout : `${result.stdout}${result.stderr}`;
}

function pamVersion() {
  if (!args['pam-bin']) return null;
  try {
    return run(args['pam-bin'], ['--version']).match(/\d+\.\d+\.\d+/)?.[0] ?? null;
  } catch {
    return null;
  }
}

function gitHead(dir) {
  try {
    return execFileSync('git', ['-C', dir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
