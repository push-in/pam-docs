import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * The PAM runtime version shown in the header. Resolution order:
 * PAM_VERSION env → `PAMC_VERSION` in the runtime's `c/src/pamc.h` next to this
 * checkout → pinned fallback.
 */
function resolveVersion(): string {
  if (process.env.PAM_VERSION) return process.env.PAM_VERSION.replace(/^v/, '');
  for (const candidate of ['../pam', '../phast', '..']) {
    try {
      const header = readFileSync(resolve(process.cwd(), candidate, 'c/src/pamc.h'), 'utf8');
      const match = header.match(/^#define\s+PAMC_VERSION\s+"([^"]+)"/m);
      if (match) return match[1];
    } catch {
      // Not checked out next to the runtime; try the next candidate.
    }
  }
  return '2.2.29';
}

export const pamVersion = resolveVersion();
export const releasesUrl = 'https://github.com/push-in/pam/releases';
