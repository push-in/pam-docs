// Options for starlight-llms-txt: /llms.txt, /llms-full.txt, /llms-small.txt
// and one /_llms-txt/<topic>.txt per header tab. The page index in llms.txt
// is built from the same sidebar files as the site, so it never lists a page
// the navigation does not have.
import { topics, topicOptions } from '../sidebar/index.mjs';

const pageUrl = (site, basePath, slug) =>
  new URL(`${basePath}/${slug === 'index' ? '' : `${slug}/`}`, site).href;

const indexLines = (items, site, basePath, depth) =>
  items.flatMap((entry) => {
    const indent = '  '.repeat(depth);
    if (entry.items) {
      return [`${indent}- ${entry.label}`, ...indexLines(entry.items, site, basePath, depth + 1)];
    }
    return [`${indent}- [${entry.label}](${pageUrl(site, basePath, entry.slug)})`];
  });

const topicSlugs = (items) => items.flatMap((entry) => (entry.items ? topicSlugs(entry.items) : [entry.slug]));

export function llmsTxtOptions(site, basePath) {
  const notes = [
    'Notes for code agents:',
    '',
    '- A PAM worker boots the application once and serves many requests from it. Statics, globals and singletons live for the whole worker and are shared by every request on it: keep request data in local variables or request scope ([Memory & State](' +
      pageUrl(site, basePath, 'runtime/memory-and-state') +
      ')).',
    '- Run project code through the `pam` CLI, not a system `php`: `pam dev` (watch and reload), `pam test` (Pest or PHPUnit inside PAM), `pam composer`, `pam exec <script.php>`, `pam start` (multi-worker cluster). `pam help <command>` shows each one ([The PAM CLI](' +
      pageUrl(site, basePath, 'getting-started/cli') +
      ')).',
    '- These docs describe PAM 2.2. Every page below is HTML; the documentation sets at the end of this file carry the same content as plain text.',
  ];
  const index = topics.flatMap((topic) => [
    `- ${topic.label}`,
    ...indexLines(topic.items, site, basePath, 1),
  ]);
  return {
    projectName: 'PAM',
    description:
      'PAM keeps PHP always in memory: a persistent runtime written in C for servers, Laravel, native mobile and desktop apps.',
    details: [...notes, '', 'Pages, in the order of the site navigation:', '', ...index].join('\n'),
    customSets: topics.map((topic) => ({
      label: topic.label,
      description: `the full text of every page under the ${topic.label} tab`,
      paths: [
        ...topicSlugs(topic.items),
        ...(topicOptions.topics[topic.id] ?? []).map((pattern) => pattern.replace(/^\//, '')),
      ],
    })),
    promote: ['index', 'introduction', 'getting-started/**'],
    demote: ['project/**', 'community/**', 'problems/**'],
    // llms-small.txt keeps the product docs: release notes and community pages stay in llms-full.txt.
    exclude: ['project/**', 'community/**'],
    // Collapsing whitespace would put headings and table rows in the middle of a paragraph.
    minify: { whitespace: false },
    // Starlight's heading anchors ("Section titled …") are noise in plain text.
    customSelectors: { all: ['.sl-anchor-link'] },
  };
}
