/**
 * The PAM runtime version shown in the site header and on the home page.
 *
 * A constant on purpose: the docs pull request of each release changes it, and
 * `npm run check:freshness` fails while it lags the latest release. Nothing here
 * reads the environment or a neighbouring checkout, so every build shows the same
 * version (`scripts/check-version-badge.mjs` keeps it that way).
 */
export const pamVersion = '2.2.33';
export const releasesUrl = 'https://github.com/push-in/pam/releases';
