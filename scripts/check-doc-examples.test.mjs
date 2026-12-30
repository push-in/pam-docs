// node --test scripts/check-doc-examples.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { appendSnippet, examplesConfig, extractBlocks, lintFailure, parseMeta, phpSource } from './check-doc-examples.mjs';

test('extracts fences with their language, meta and first line', () => {
  const blocks = extractBlocks([
    'Intro',
    '',
    '```php title="routes.php" test',
    '<?php',
    '$router->get(\'/\', fn () => \'ok\');',
    '```',
    '',
    '```bash',
    'pam dev',
    '```',
  ].join('\n'));
  assert.equal(blocks.length, 2);
  assert.deepEqual(
    { lang: blocks[0].lang, title: blocks[0].title, test: blocks[0].flags.has('test'), line: blocks[0].line },
    { lang: 'php', title: 'routes.php', test: true, line: 3 },
  );
  assert.equal(blocks[0].code, "<?php\n$router->get('/', fn () => 'ok');");
  assert.equal(blocks[1].lang, 'bash');
  assert.equal(blocks[1].flags.size, 0);
});

test('a longer fence keeps shorter ones as content, and tildes close only tildes', () => {
  const blocks = extractBlocks([
    '````md',
    '```php',
    'echo 1;',
    '```',
    '````',
    '~~~bash test',
    '```',
    'echo inside',
    '~~~',
  ].join('\n'));
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].lang, 'md');
  assert.equal(blocks[0].code, '```php\necho 1;\n```');
  assert.equal(blocks[1].code, '```\necho inside');
  assert.ok(blocks[1].flags.has('test'));
});

test('a fence indented inside <TabItem> loses that indentation', () => {
  const [block] = extractBlocks([
    '<Tabs>',
    '  <TabItem label="Linux">',
    '    ```bash test',
    '    pam --version',
    '      indented more',
    '    ```',
    '  </TabItem>',
    '</Tabs>',
  ].join('\n'));
  assert.equal(block.code, 'pam --version\n  indented more');
  assert.equal(block.line, 3);
});

test('an unclosed fence is not a block', () => {
  assert.deepEqual(extractBlocks('```php\necho 1;\n'), []);
});

test('meta: quoted and bare values, flags, and Expressive Code ranges ignored', () => {
  assert.deepEqual(parseMeta('title="app/My File.php" test {2-3}'), { title: 'app/My File.php', append: null, flags: new Set(['test']) });
  assert.deepEqual(parseMeta("test append=routes.php title='x.php'"), { title: 'x.php', append: 'routes.php', flags: new Set(['test']) });
  assert.deepEqual(parseMeta(''), { title: null, append: null, flags: new Set() });
});

test('examples frontmatter: template and server, api/index.php by default', () => {
  assert.deepEqual(examplesConfig('---\ntitle: X\n---\nbody'), { template: 'api', server: 'index.php', env: {} });
  assert.deepEqual(
    examplesConfig('---\ntitle: X\nexamples:\n  template: raw\n  server: "server.php"\ndescription: y\n---\n'),
    { template: 'raw', server: 'server.php', env: {} },
  );
  assert.deepEqual(
    examplesConfig('---\nexamples:\n  env: APP_ENV=local  CACHE_TTL=\n---\n'),
    { template: 'api', server: 'index.php', env: { APP_ENV: 'local', CACHE_TTL: '' } },
  );
  assert.throws(() => examplesConfig('---\nexamples:\n  env: app-env\n---\n'), /"app-env" is not NAME=value/);
});

test('php source: <?php added once, member excerpts wrapped in a class, lines mapped', () => {
  assert.deepEqual(phpSource('<?php\necho 1;'), { text: '<?php\necho 1;\n', lines: [1, 2], excerpt: false });

  const snippet = phpSource('$x = 1;');
  assert.equal(snippet.text, '<?php\n$x = 1;\n');
  assert.deepEqual(snippet.lines, [0, 1]);

  const excerpt = phpSource('use Pam\\Http\\Request;\n\npublic function show(Request $request): array\n{\n    return [];\n}');
  assert.ok(excerpt.excerpt);
  assert.equal(
    excerpt.text,
    '<?php\nuse Pam\\Http\\Request;\n\nfinal class DocExampleExcerpt {\npublic function show(Request $request): array\n{\n    return [];\n}\n}\n',
  );
  assert.deepEqual(excerpt.lines, [0, 1, 2, 0, 3, 4, 5, 6, 0]);

  // A whole class is not an excerpt, whatever its modifiers.
  assert.equal(phpSource('<?php\n\nfinal readonly class A\n{\n}').excerpt, false);
  assert.equal(phpSource('abstract class A {}').excerpt, false);
  assert.equal(phpSource('private readonly Clock $clock;').excerpt, true);
  assert.equal(phpSource('#[Email, Max(255)] public string $email;').excerpt, true);

  const rules = phpSource("use Nimbus\\Validation\\Rule;\n\n'plan' => ['required', Rule::in(['free'])],");
  assert.equal(rules.text, "<?php\nuse Nimbus\\Validation\\Rule;\n\n$docExampleExcerpt = [\n'plan' => ['required', Rule::in(['free'])],\n];\n");
  assert.equal(phpSource("$a = ['x' => 1];").excerpt, false);
});

test('a lint error is reported on its page line', () => {
  const block = { line: 40 };
  const { lines } = phpSource('$a = 1\n$b = 2;');
  const output = 'PHP Parse error:  syntax error, unexpected variable "$b" in /tmp/x/block-0.php on line 3\nErrors parsing /tmp/x/block-0.php';
  assert.deepEqual(lintFailure(output, block, lines), { line: 42, message: 'syntax error, unexpected variable "$b"' });
  // An error on the closing brace the excerpt wrapper added: the last block line.
  const excerpt = phpSource('public function a(): void\n{');
  const unclosed = 'PHP Parse error:  syntax error, unexpected end of file in /tmp/x/block-1.php on line 5';
  assert.equal(lintFailure(unclosed, block, excerpt.lines).line, 42);
});

test('an appended snippet drops <?php, declare() and imports the file has', () => {
  const file = '<?php\n\ndeclare(strict_types=1);\n\nuse Pam\\Http\\Request;\n\n$router->get(\'/\', fn () => 1);\n';
  const result = appendSnippet(file, "<?php\n\ndeclare(strict_types=1);\nuse Pam\\Http\\Request;\nuse Pam\\Http\\Response;\n$router->get('/b', fn () => 2);");
  assert.equal(
    result,
    file + "\n\nuse Pam\\Http\\Response;\n$router->get('/b', fn () => 2);\n",
  );
});

test('appending to a file with a top-level return fails instead of adding dead code', () => {
  assert.throws(
    () => appendSnippet("<?php\n\n$app = new App();\n\nreturn $app;\n", '$app->routes(__DIR__);'),
    /top-level return/,
  );
  // A return inside a closure or a method is indented: appending is fine.
  assert.doesNotThrow(() => appendSnippet("<?php\n$router->get('/', function () {\n    return 1;\n});\n", '$x = 1;'));
});
