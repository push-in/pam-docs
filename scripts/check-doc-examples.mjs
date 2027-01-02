#!/usr/bin/env node
/**
 * Runs the code examples of the docs against a real `pam`.
 *
 *   node scripts/check-doc-examples.mjs [page.mdx | directory ...]
 *
 * Without arguments it checks getting-started/, basics/, runtime/,
 * packages/nimbus/, problems/index.mdx, native/components/video-and-audio.mdx
 * and the plugin pages listed in defaultTargets. For each page:
 *
 * - every ```php block is linted with `pam -l`, unless its meta says `nolint`
 *   (a block without `<?php` gets it prepended; class members and array
 *   entries are checked inside a class or an array);
 * - when the page has blocks with the `test` meta, a `pam init` application
 *   is created for it (template from the page's `examples.template`
 *   frontmatter, `api` by default), and the `test` blocks run in page order:
 *   a ```php title="path" test block writes that file, and a ```bash test
 *   block runs in the application directory with `set -euo pipefail`. Its
 *   `curl` fails on an HTTP error status, and `127.0.0.1:3000` or
 *   `localhost:3000` in it point to a server the script starts with
 *   `pam <examples.server>` (`index.php` by default), started again when a
 *   block changed the application since. `examples.env` (`APP_ENV=local`,
 *   pairs separated by spaces) adds environment variables to that server and
 *   to the bash blocks, as a deployment would set them.
 *
 * Failures print `path:line: message`; the exit code is 1 when any example
 * failed. PAM_BIN selects the binary (default `pam` on PATH).
 */
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, connect } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const docsRoot = join(root, 'src/content/docs');
const defaultTargets = [
  'getting-started',
  'basics',
  'runtime',
  'packages/nimbus',
  'problems/index.mdx',
  'native/components/video-and-audio.mdx',
  ...[
    '3d',
    'analytics',
    'auth-session',
    'camera',
    'devtools',
    'gpu',
    'image',
    'live-activities',
    'lottie',
    'nfc',
    'payments',
    'subscriptions',
    'svg',
    'testing',
    'widgets',
  ].map((plugin) => `packages/native-${plugin}.mdx`),
].map((target) => join(docsRoot, target));
const pam = process.env.PAM_BIN || 'pam';
// The PAM Native CLI reference runs its examples in a `native` application.
defaultTargets.push(join(docsRoot, 'reference/mobile-cli.mdx'));
// The core's I18n/Format page runs its PHPUnit example in a `native` application.
defaultTargets.push(join(docsRoot, 'native/localization.mdx'));

/**
 * The fenced code blocks of a Markdown/MDX source: a fence is three or more
 * backticks or tildes at the start of a line (indentation allowed, as inside
 * <TabItem>), closed by the same character, at least as long, with nothing
 * after it.
 */
export function extractBlocks(source) {
  const lines = source.split('\n');
  const blocks = [];
  let open = null;
  lines.forEach((line, index) => {
    if (open === null) {
      const match = /^(\s*)(`{3,}|~{3,})([^\s`]*)\s*(.*)$/.exec(line);
      if (match) {
        open = { indent: match[1].length, fence: match[2], lang: match[3].toLowerCase(), meta: match[4].trim(), line: index + 1, body: [] };
      }
      return;
    }
    const close = /^\s*(`{3,}|~{3,})\s*$/.exec(line);
    if (close && close[1][0] === open.fence[0] && close[1].length >= open.fence.length) {
      const { indent, fence, ...block } = open;
      blocks.push({ ...block, ...parseMeta(block.meta), code: block.body.join('\n') });
      open = null;
      return;
    }
    // Content indented like the fence (a block inside <TabItem>) loses that indentation.
    open.body.push(line.slice(Math.min(open.indent, /^\s*/.exec(line)[0].length)));
  });
  return blocks.map(({ body, ...block }) => block);
}

/** `title="routes.php" test lint append=routes.php` → { title, append, flags }. */
export function parseMeta(meta) {
  const value = (key) => {
    const match = new RegExp(`(?:^|\\s)${key}=(?:"([^"]*)"|'([^']*)'|(\\S+))`).exec(meta);
    return match ? match[1] ?? match[2] ?? match[3] : null;
  };
  const rest = meta.replace(/(?:^|\s)\w+=(?:"[^"]*"|'[^']*'|\S+)/g, ' ').replace(/\{[^}]*\}/g, ' ');
  return {
    title: value('title'),
    append: value('append'),
    flags: new Set(rest.split(/\s+/).filter(Boolean)),
  };
}

/** The `examples:` frontmatter of a page: { template, server, env }. */
export function examplesConfig(source) {
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(source);
  const config = { template: 'api', server: 'index.php', env: {} };
  if (!frontmatter) {
    return config;
  }
  const section = /^examples:\s*\n((?:[ \t]+.*\n?)*)/m.exec(frontmatter[1] + '\n');
  for (const line of section ? section[1].split('\n') : []) {
    const entry = /^\s+(template|server):\s*['"]?([^'"\s]+)['"]?\s*$/.exec(line);
    if (entry) {
      config[entry[1]] = entry[2];
      continue;
    }
    const env = /^\s+env:\s*['"]?(.*?)['"]?\s*$/.exec(line);
    for (const pair of env ? env[1].split(/\s+/).filter(Boolean) : []) {
      const variable = /^([A-Z_][A-Z0-9_]*)=(.*)$/.exec(pair);
      if (!variable) {
        throw new Error(`examples.env: "${pair}" is not NAME=value`);
      }
      config.env[variable[1]] = variable[2];
    }
  }
  return config;
}

/**
 * The PHP of a block as a file: `<?php` first when the block has none, and an
 * excerpt of class members (`public function …` after the `use` imports, as
 * a page shows one method of a controller) inside a class. `lines[n]` is the
 * block line (1-based) of the file's line n + 1, or 0 for an added line.
 */
export function phpSource(code) {
  const input = code.split('\n');
  const output = [];
  const lines = [];
  const add = (text, line) => { output.push(text); lines.push(line); };
  if (!/^\s*<\?php/.test(code)) {
    add('<?php', 0);
  }
  const first = input.findIndex((line) => !/^\s*(<\?php.*|declare\(.*|use\s.*|namespace\s.*|\/\/.*)?$/.test(line));
  const opening = first >= 0 ? input[first] : '';
  const members = /^\s*(?:#\[.*\]\s*)*(?:(?:public|protected|private|static|abstract|final|readonly)\s+)+(?!(?:(?:abstract|final|readonly)\s+)*(?:class|interface|trait|enum)\b)/.test(opening);
  // `'email' => ['required'],`: entries of an array (validation rules).
  const entries = !members && /^\s*(['"]).*?\1\s*=>/.test(opening);
  const [open, close] = members ? ['final class DocExampleExcerpt {', '}'] : entries ? ['$docExampleExcerpt = [', '];'] : [null, null];
  input.forEach((line, index) => {
    if (open !== null && index === first) {
      add(open, 0);
    }
    add(line, index + 1);
  });
  if (close !== null) {
    add(close, 0);
  }
  return { text: `${output.join('\n')}\n`, lines, excerpt: open !== null };
}

/**
 * A snippet appended to an application file (`append=routes.php`): without its
 * `<?php` and `declare()`, and without the `use` imports the file already has
 * (an alias imported twice is a fatal error).
 */
export function appendSnippet(file, code) {
  if (/^return\b/m.test(file)) {
    // bootstrap/app.php ends with `return $app;`: what comes after it never runs.
    throw new Error('the file has a top-level return, so an appended snippet would never run: show the whole file with title= instead');
  }
  const present = new Set(file.split('\n').map((line) => line.trim()).filter((line) => /^use\s/.test(line)));
  const kept = code
    .split('\n')
    .filter((line) => !/^\s*(<\?php|declare\(strict_types=1\);)\s*$/.test(line) && !present.has(line.trim()));
  return `${file.replace(/\n*$/, '\n')}\n${kept.join('\n')}\n`;
}

/** PHP's `Parse error: <message> in <file> on line <n>` → [, message, line]. */
export function phpError(output) {
  return /(?:Parse|Fatal) error:\s*(.*) in \S+ on line (\d+)/.exec(output);
}

/** The line of `pam -l` output (`… on line N`), mapped back to the page. */
export function lintFailure(output, block, lines) {
  const match = phpError(output);
  if (!match) {
    return { line: block.line, message: output.trim().split('\n')[0] || 'pam -l failed' };
  }
  // An error on an added line (the closing brace) belongs to the block line before it.
  const generated = Math.min(Number(match[2]), lines.length);
  const blockLine = lines.slice(0, generated).reduce((last, line) => (line > 0 ? line : last), 1);
  return { line: block.line + blockLine, message: match[1] };
}

// Plugin pages whose examples run in a `native` application.
defaultTargets.push(...['auth', 'bluetooth', 'feature-flags', 'firebase', 'health', 'intents', 'plugin-kit', 'scanner', 'sync']
  .map((name) => join(docsRoot, `packages/native-${name}.mdx`)));

function pages(targets) {
  const found = [];
  const walk = (path) => {
    if (statSync(path).isDirectory()) {
      for (const entry of readdirSync(path).sort()) {
        walk(join(path, entry));
      }
    } else if (/\.mdx?$/.test(path)) {
      found.push(path);
    }
  };
  targets.forEach((target) => walk(resolve(target)));
  return found;
}

function freePort() {
  return new Promise((done, fail) => {
    const server = createServer();
    server.unref();
    server.on('error', fail);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
  });
}

function listening(port) {
  return new Promise((done) => {
    const socket = connect(port, '127.0.0.1');
    socket.once('connect', () => { socket.destroy(); done(true); });
    socket.once('error', () => done(false));
  });
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

class AppServer {
  constructor(directory, script, env = {}) {
    this.directory = directory;
    this.script = script;
    this.env = env;
    this.process = null;
    this.output = '';
  }

  async start() {
    this.port = await freePort();
    this.output = '';
    this.process = spawn(pam, [this.script], {
      cwd: this.directory,
      env: { ...process.env, ...this.env, PAM_PORT: String(this.port) },
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true,
    });
    const collect = (chunk) => { this.output = (this.output + chunk).slice(-4000); };
    this.process.stdout.on('data', collect);
    this.process.stderr.on('data', collect);
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
      if (this.process.exitCode !== null) {
        throw new Error(`pam ${this.script} exited with ${this.process.exitCode}: ${this.output.trim()}`);
      }
      if (await listening(this.port)) {
        return;
      }
      await sleep(100);
    }
    throw new Error(`pam ${this.script} did not listen on ${this.port} in 30 s: ${this.output.trim()}`);
  }

  async stop() {
    if (this.process === null) {
      return;
    }
    const child = this.process;
    this.process = null;
    if (child.exitCode !== null) {
      return;
    }
    const exited = new Promise((done) => child.once('exit', done));
    try { process.kill(-child.pid, 'SIGTERM'); } catch {}
    if (await Promise.race([exited.then(() => true), sleep(5000).then(() => false)]) === false) {
      try { process.kill(-child.pid, 'SIGKILL'); } catch {}
      await exited;
    }
  }
}

const templates = new Map();

/** One `pam init` per template, copied for each page. */
function templateApp(template, workspace) {
  if (!templates.has(template)) {
    const directory = join(workspace, `template-${template}`);
    const result = spawnSync(pam, ['init', directory, '--template', template], { encoding: 'utf8', timeout: 600_000 });
    if (result.status !== 0) {
      throw new Error(`pam init --template ${template} failed (${result.status}): ${(result.stdout + result.stderr).trim().slice(-2000)}`);
    }
    templates.set(template, directory);
  }
  return templates.get(template);
}

const PORT = /\b(?:127\.0\.0\.1|localhost):3000\b/;
const PORTS = new RegExp(PORT.source, 'g');

function bashPrelude() {
  return [
    'set -euo pipefail',
    // An HTTP error status fails the block, with the body in the output.
    'curl() { command curl --fail-with-body --silent --show-error --max-time 15 "$@"; }',
    '',
  ].join('\n');
}

async function checkPage(path, workspace, report) {
  const source = readFileSync(path, 'utf8');
  const blocks = extractBlocks(source);
  const where = (line) => `${relative(root, path)}:${line}`;
  let failed = 0;
  const fail = (line, message) => {
    failed++;
    report(`${where(line)}: ${message}`);
  };

  const lintDirectory = mkdtempSync(join(workspace, 'lint-'));
  const linted = blocks.filter((block) => block.lang === 'php' && !block.flags.has('nolint'));
  linted.forEach((block, index) => {
      const { text, lines } = phpSource(block.code);
      const file = join(lintDirectory, `block-${index}.php`);
      writeFileSync(file, text);
      const result = spawnSync(pam, ['-l', file], { encoding: 'utf8', timeout: 60_000 });
      if (result.status !== 0) {
        const { line, message } = lintFailure(`${result.stdout}\n${result.stderr}`, block, lines);
        fail(line, `pam -l: ${message}`);
      }
    });

  const tests = blocks.filter((block) => block.flags.has('test'));
  if (tests.length === 0) {
    return { failed, tests: 0, linted: linted.length };
  }
  let config;
  try {
    config = examplesConfig(source);
  } catch (error) {
    fail(tests[0].line, error.message);
    return { failed, tests: tests.length, linted: linted.length };
  }
  let app;
  try {
    app = join(workspace, `app-${relative(root, path).replace(/\.mdx?$/, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+/, '')}`);
    cpSync(templateApp(config.template, workspace), app, { recursive: true, verbatimSymlinks: true });
  } catch (error) {
    fail(tests[0].line, error.message);
    return { failed, tests: tests.length, linted: linted.length };
  }
  const server = new AppServer(app, config.server, config.env);
  let dirty = true;
  // file → the last block that wrote it: the files still lint at the end of the page.
  const written = new Map();
  try {
    for (const block of tests) {
      if (block.lang === 'php') {
        const name = block.append ?? block.title;
        if (name === null) {
          fail(block.line, 'a php test block needs title="<file>" or append="<file>"');
          continue;
        }
        const target = resolve(app, name);
        if (!target.startsWith(app + sep)) {
          fail(block.line, `"${name}" is outside the application`);
          continue;
        }
        if (block.append !== null) {
          let current;
          try {
            current = readFileSync(target, 'utf8');
          } catch {
            fail(block.line, `append="${name}": the application has no such file`);
            continue;
          }
          let appended;
          try {
            appended = appendSnippet(current, block.code);
          } catch (error) {
            fail(block.line, `append="${name}": ${error.message}`);
            continue;
          }
          writeFileSync(target, appended);
          written.set(target, block);
          dirty = true;
          continue;
        }
        const file = phpSource(block.code);
        if (file.excerpt) {
          fail(block.line, `title="${block.title}" is an excerpt (class members or array entries), not a whole file: it cannot run`);
          continue;
        }
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, file.text);
        written.set(target, block);
        dirty = true;
        continue;
      }
      if (block.lang !== 'bash' && block.lang !== 'sh' && block.lang !== 'shell') {
        fail(block.line, `the test meta runs php and bash blocks, not ${block.lang || 'untyped'} ones`);
        continue;
      }
      let script = block.code;
      if (PORT.test(script)) {
        if (dirty || server.process === null) {
          await server.stop();
          try {
            await server.start();
          } catch (error) {
            fail(block.line, error.message);
            break;
          }
          dirty = false;
        }
        script = script.replace(PORTS, `127.0.0.1:${server.port}`);
      } else {
        dirty = true;
      }
      const pamDirectory = pam.includes('/') ? dirname(resolve(pam)) : null;
      const result = spawnSync('bash', ['-c', bashPrelude() + script], {
        cwd: app,
        encoding: 'utf8',
        timeout: 120_000,
        env: {
          ...process.env,
          ...config.env,
          PATH: pamDirectory ? `${pamDirectory}:${process.env.PATH}` : process.env.PATH,
          PAM_PORT: String(server.port ?? 3000),
        },
      });
      if (result.status !== 0) {
        const output = `${result.stdout}${result.stderr}`.trim().split('\n').slice(-12).join('\n');
        const log = server.output.trim() === '' ? '' : `\n  server log:\n${server.output.trim().split('\n').slice(-8).join('\n')}`;
        fail(block.line, `bash block exited with ${result.status ?? result.signal}:\n${output}${log}`);
      }
    }
    for (const [file, block] of written) {
      const result = spawnSync(pam, ['-l', file], { encoding: 'utf8', timeout: 60_000 });
      if (result.status !== 0) {
        const output = `${result.stdout}\n${result.stderr}`;
        const message = phpError(output);
        fail(block.line, `${relative(app, file)} after this block: ${message ? `${message[1]} (line ${message[2]} of the file)` : output.trim()}`);
      }
    }
  } finally {
    await server.stop();
    rmSync(app, { recursive: true, force: true });
  }
  return { failed, tests: tests.length, linted: linted.length };
}

async function main() {
  const targets = process.argv.slice(2);
  const files = pages(targets.length > 0 ? targets : defaultTargets);
  const version = spawnSync(pam, ['--version'], { encoding: 'utf8' });
  if (version.status !== 0) {
    console.error(`check-doc-examples: cannot run ${pam} (set PAM_BIN): ${version.error?.message ?? version.stderr}`);
    process.exit(2);
  }
  console.log(`check-doc-examples: ${files.length} page(s) with ${version.stdout.trim().split('\n')[0]}`);
  const workspace = mkdtempSync(join(tmpdir(), 'pam-doc-examples-'));
  const started = Date.now();
  let failed = 0;
  let tests = 0;
  let linted = 0;
  try {
    for (const file of files) {
      const result = await checkPage(file, workspace, (line) => console.error(line));
      failed += result.failed;
      tests += result.tests;
      linted += result.linted;
    }
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`check-doc-examples: ${linted} linted, ${tests} test block(s), ${failed} failure(s), ${seconds} s`);
  process.exit(failed > 0 ? 1 : 0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}

