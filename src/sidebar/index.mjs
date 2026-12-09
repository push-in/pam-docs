// Per-product documentation: each topic is a header tab with its own sidebar
// (starlight-sidebar-topics). Each section owns one file.
import core from './core.mjs';
import laravel from './laravel.mjs';
import { nativeSidebar, desktopSidebar } from './native-desktop.mjs';
import ecosystem from './ecosystem.mjs';

// Topic links are written without the site's base path, like any Starlight
// sidebar link: the plugin passes them through Astro's getRelativeLocaleUrl(),
// which adds BASE_PATH. Adding it here too doubles it (/pam-docs/pam-docs/...).
export const topics = [
  { id: 'runtime', label: 'Runtime', link: '/introduction/', items: core },
  { id: 'laravel', label: 'Laravel', link: '/laravel/overview/', items: laravel },
  { id: 'native', label: 'Native', link: '/native/overview/', items: nativeSidebar },
  { id: 'desktop', label: 'Desktop', link: '/desktop/overview/', items: desktopSidebar },
  { id: 'ecosystem', label: 'Ecosystem', link: '/ecosystem/', items: ecosystem[0].items },
];

// Pages that are not listed in a sidebar but still belong to a topic.
export const topicOptions = {
  topics: {
    runtime: ['/project', '/project/**', '/community/**', '/problems/**'],
    native: ['/mobile-ui/**'],
  },
};
