import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * The PAM runtime version shown in the header. Resolution order:
 * PAM_VERSION env → the runtime's Cargo.toml next to this checkout → pinned fallback.
 */
function resolveVersion(): string {
  if (process.env.PAM_VERSION) return process.env.PAM_VERSION.replace(/^v/, '');
  for (const candidate of ['../Cargo.toml', '../phast/Cargo.toml', '../pam/Cargo.toml']) {
    try {
      const toml = readFileSync(resolve(process.cwd(), candidate), 'utf8');
      if (!/^name\s*=\s*"pam"/m.test(toml)) continue;
      const match = toml.match(/^version\s*=\s*"([^"]+)"/m);
      if (match) return match[1];
    } catch {
      // Not checked out next to the runtime; try the next candidate.
    }
  }
  return '2.2.27';
}

export const pamVersion = resolveVersion();
export const releasesUrl = 'https://github.com/push-in/pam/releases';
