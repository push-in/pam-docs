// Per-product documentation: each topic is a header tab with its own sidebar
// (starlight-sidebar-topics). Each section owns one file.
import core from './core.mjs';
import laravel from './laravel.mjs';
import { nativeSidebar, desktopSidebar } from './native-desktop.mjs';
import ecosystem from './ecosystem.mjs';

export const topics = (basePath = '') => [
  { id: 'runtime', label: 'Runtime', link: `${basePath}/introduction/`, items: core },
  { id: 'laravel', label: 'Laravel', link: `${basePath}/laravel/overview/`, items: laravel },
  { id: 'native', label: 'Native', link: `${basePath}/native/overview/`, items: nativeSidebar },
  { id: 'desktop', label: 'Desktop', link: `${basePath}/desktop/overview/`, items: desktopSidebar },
  { id: 'ecosystem', label: 'Ecosystem', link: `${basePath}/ecosystem/`, items: ecosystem[0].items },
];

// Pages that are not listed in a sidebar but still belong to a topic.
export const topicOptions = {
  topics: {
    runtime: ['/project', '/project/**', '/community/**', '/problems/**'],
    native: ['/mobile-ui/**'],
  },
};
