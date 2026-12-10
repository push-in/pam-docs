// Checks the built /llms.txt (llmstxt.org) and its plain-text documentation
// sets: every link in llms.txt points at a file of the build, every page of
// the site navigation is indexed, and each set carries its tab's pages.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { topics } from '../src/sidebar/index.mjs';
import { llmsTxtOptions } from '../src/llms/index.mjs';

const root = resolve(import.meta.dirname, '..');
const distribution = join(root, 'dist');
const output = existsSync(join(distribution, 'client')) ? join(distribution, 'client') : distribution;
const site = process.env.SITE_URL ?? 'https://pamphp.com';
const base = process.env.BASE_PATH ?? '/';
const basePath = base === '/' ? '' : `/${base.replace(/^\/+|\/+$/g, '')}`;
const siteRoot = new URL(`${basePath}/`, site).href;

const failures = [];
const read = (path) => {
  const file = join(output, path);
  if (!existsSync(file)) {
    failures.push(`${path} is missing from the build (run npm run build first)`);
    return '';
  }
  return readFileSync(file, 'utf8');
};

const llms = read('llms.txt');
const lines = llms.split('\n');
if (lines[0] !== '# PAM') failures.push(`llms.txt must start with "# PAM", found ${JSON.stringify(lines[0])}`);
if (!lines.some((line) => line.startsWith('> '))) failures.push('llms.txt has no "> " summary line');

// Every link must be a file of this build: a page (…/ → …/index.html) or a text set.
const links = [...llms.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((match) => match[1]);
for (const link of links) {
  if (!link.startsWith(siteRoot)) {
    failures.push(`llms.txt links outside the site: ${link}`);
    continue;
  }
  const path = decodeURIComponent(link.slice(siteRoot.length).replace(/[?#].*$/, ''));
  const file = path === '' || path.endsWith('/') ? `${path}index.html` : path;
  if (!existsSync(join(output, file))) failures.push(`llms.txt links to ${link}, but the build has no ${file}`);
}

const slugsOf = (items) => items.flatMap((entry) => (entry.items ? slugsOf(entry.items) : [entry.slug]));
const linked = new Set(links);
const options = llmsTxtOptions(site, basePath);
for (const topic of topics) {
  const slugs = slugsOf(topic.items);
  for (const slug of slugs) {
    const url = new URL(`${basePath}/${slug === 'index' ? '' : `${slug}/`}`, site).href;
    if (!linked.has(url)) failures.push(`llms.txt does not index the ${topic.label} page ${slug}`);
  }
  // The set file name is the plugin's slug of the label.
  const set = options.customSets.find((entry) => entry.label === topic.label);
  const setLink = links.find((link) => link.includes('/_llms-txt/') && llms.includes(`[${topic.label}](${link})`));
  if (!set || !setLink) {
    failures.push(`llms.txt has no documentation set for the ${topic.label} tab`);
    continue;
  }
  const pages = (read(setLink.slice(siteRoot.length)).match(/^# /gm) ?? []).length;
  if (pages < slugs.length) {
    failures.push(`the ${topic.label} set has ${pages} pages, but its tab lists ${slugs.length}`);
  }
}

// Every text file must stay Markdown: no heading anchor text, and no heading or table
// row glued to the middle of a line outside code fences.
const textFiles = ['llms.txt', 'llms-full.txt', 'llms-small.txt', ...links
  .filter((link) => link.includes('/_llms-txt/'))
  .map((link) => link.slice(siteRoot.length))];
for (const name of [...new Set(textFiles)]) {
  let fenced = false;
  let anchors = 0;
  let glued = 0;
  for (const line of read(name).split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    if (line.includes('Section titled')) anchors++;
    if (/[^\s#`>*|-] #{2,6} \S/.test(line) || /\S \| ?-{3,}/.test(line) && !line.trimStart().startsWith('|')) glued++;
  }
  if (anchors > 0) failures.push(`${name} has ${anchors} line(s) with Starlight's "Section titled" anchor text`);
  if (glued > 0) failures.push(`${name} has ${glued} line(s) where a heading or a table is glued to other text`);
}

const allSlugs = topics.flatMap((topic) => slugsOf(topic.items));
for (const name of ['llms-full.txt', 'llms-small.txt']) {
  const pages = (read(name).match(/^# /gm) ?? []).length;
  if (pages < allSlugs.length) {
    failures.push(`${name} has ${pages} pages, but the navigation lists ${allSlugs.length}`);
  }
}

if (failures.length > 0) {
  console.error(`llms.txt check failed (${failures.length}):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log(`llms.txt: ${links.length} links resolve, ${allSlugs.length} navigation pages indexed, ${topics.length} topic sets checked.`);
