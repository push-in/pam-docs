import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightSidebarTopics from 'starlight-sidebar-topics';
import starlightLlmsTxt from 'starlight-llms-txt';
import { topics, topicOptions } from './src/sidebar/index.mjs';
import { sectionRedirects } from './src/redirects/index.mjs';
import { llmsTxtOptions } from './src/llms/index.mjs';

const site = process.env.SITE_URL ?? 'https://pamphp.com';
const base = process.env.BASE_PATH ?? '/';
const basePath = base === '/' ? '' : `/${base.replace(/^\/+|\/+$/g, '')}`;
const asset = (file) => `${basePath}/${file}`;
const socialImage = new URL(asset('og-pam.png'), site).href;

export default defineConfig({
  site,
  base,
  // Keep Vite's regenerable cache outside node_modules. Local/containerized
  // builds can otherwise leave a root-owned node_modules/.vite directory and
  // prevent the next documentation deployment from starting.
  vite: {
    cacheDir: '.astro/vite-cache',
  },
  redirects: {
    ...Object.fromEntries(Object.entries(sectionRedirects).map(([from, to]) => [from, `${basePath}${to}`])),
    '/introduction/getting-started/choose-a-target': `${basePath}/getting-started/choose-a-target`,
    '/mobile-ui': `${basePath}/packages/mobile-ui`,
    '/mobile-ui/overview': `${basePath}/packages/mobile-ui`,
  },
  integrations: [
    starlight({
      title: 'PAM',
      titleDelimiter: '—',
      description:
        'PAM keeps PHP always in memory: a persistent runtime written in C for servers, Laravel, native mobile and desktop apps.',
      logo: {
        src: './src/assets/pam-mark.svg',
        alt: 'PAM',
        replacesTitle: true,
      },
      favicon: '/favicon.svg',
      // The 404 page is a custom Starlight page in src/pages/404.astro.
      disable404Route: true,
      lastUpdated: false,
      // "On this page" lists only the main (##) sections.
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 2 },
      // One tab per product (Runtime, Laravel, Native, Desktop, Ecosystem), each with its own sidebar.
      // /llms.txt (llmstxt.org) with the page index, plus the docs as plain text for code agents.
      plugins: [starlightSidebarTopics(topics, topicOptions), starlightLlmsTxt(llmsTxtOptions(site, basePath))],
      head: [
        // Google Analytics 4 (property "PAM (pamphp.com)"), only on the production host. The page
        // view is queued at once; gtag.js (187 KB, about 90 ms of main-thread work) loads at the
        // first interaction or 5 s after the load event, so it stays out of the page's startup.
        {
          tag: 'script',
          content: "if (location.hostname === 'pamphp.com') { window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'G-LSZZ5QHE9X'); let loaded = false; const load = () => { if (loaded) return; loaded = true; const script = document.createElement('script'); script.async = true; script.src = 'https://www.googletagmanager.com/gtag/js?id=G-LSZZ5QHE9X'; document.head.append(script); }; for (const event of ['pointerdown', 'keydown', 'scroll', 'touchstart']) addEventListener(event, load, { once: true, passive: true }); addEventListener('load', () => setTimeout(load, 5000), { once: true }); }",
        },
        { tag: 'link', attrs: { rel: 'icon', href: asset('favicon.ico'), sizes: '32x32' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: asset('apple-touch-icon.png') } },
        { tag: 'link', attrs: { rel: 'manifest', href: asset('site.webmanifest') } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#fcfcfa', media: '(prefers-color-scheme: light)' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0e0e0c', media: '(prefers-color-scheme: dark)' } },
        { tag: 'meta', attrs: { property: 'og:image', content: socialImage } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: 'PAM — PHP, always in memory' } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: socialImage } },
        { tag: 'meta', attrs: { name: 'twitter:image:alt', content: 'PAM — PHP, always in memory' } },
      ],
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/push-in/pam' }],
      editLink: {
        baseUrl: 'https://github.com/push-in/pam-docs/edit/main/',
      },
      expressiveCode: {
        themes: ['vesper'],
        useStarlightUiThemeColors: false,
        styleOverrides: {
          borderRadius: '0.75rem',
          borderColor: 'var(--pam-code-border)',
          codeBackground: '#121210',
          codeFontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
          codeFontSize: '0.8125rem',
          codeLineHeight: '1.65',
          codePaddingBlock: '1.1rem',
          codePaddingInline: '1.25rem',
          uiFontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
          uiFontSize: '0.8125rem',
          focusBorder: '#ff6b3d',
          scrollbarThumbColor: 'rgba(255,255,255,0.18)',
          scrollbarThumbHoverColor: 'rgba(255,255,255,0.32)',
          frames: {
            shadowColor: 'transparent',
            frameBoxShadowCssValue: 'none',
            editorBackground: '#121210',
            editorTabBarBackground: '#1a1a17',
            editorTabBarBorderBottomColor: '#2a2925',
            editorActiveTabBackground: '#121210',
            editorActiveTabForeground: '#f2f1ec',
            editorActiveTabBorderColor: 'transparent',
            editorActiveTabIndicatorTopColor: 'transparent',
            editorActiveTabIndicatorBottomColor: '#ff6b3d',
            editorActiveTabIndicatorHeight: '2px',
            terminalBackground: '#121210',
            terminalTitlebarBackground: '#1a1a17',
            terminalTitlebarForeground: '#a3a19a',
            terminalTitlebarDotsForeground: '#4a4842',
            terminalTitlebarDotsOpacity: '1',
            terminalTitlebarBorderBottomColor: '#2a2925',
            inlineButtonBackground: '#2a2925',
            inlineButtonBackgroundIdleOpacity: '0.6',
            inlineButtonBackgroundHoverOrFocusOpacity: '1',
            inlineButtonForeground: '#f2f1ec',
            inlineButtonBorder: '#3a3833',
            tooltipSuccessBackground: '#ff6b3d',
            tooltipSuccessForeground: '#140600',
          },
          textMarkers: {
            markBackground: 'rgba(255,107,61,0.14)',
            markBorderColor: 'rgba(255,107,61,0.7)',
          },
        },
      },
      customCss: ['./src/styles/fonts.css', './src/styles/pam.css', './src/styles/legacy.css'],
      components: {
        Header: './src/components/PamHeader.astro',
        Footer: './src/components/PamFooter.astro',
        PageTitle: './src/components/PamPageTitle.astro',
        Head: './src/components/PamHead.astro',
        Sidebar: './src/components/PamSidebar.astro',
      },
    }),
  ],
});
