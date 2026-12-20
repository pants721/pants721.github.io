// Last commit info, read from git once at build time for the footer.
import { execSync } from 'node:child_process';

function git(args: string): string | null {
  try {
    return execSync(`git ${args}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null; // no git (e.g. a host that builds without .git)
  }
}

const iso = git('log -1 --format=%cI');

/** Short commit hash, e.g. "a3f9c1". */
export const commitHash = git('rev-parse --short=6 HEAD');

/** Last commit date, e.g. "dec 19". */
export const lastUpdated = iso
  ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toLowerCase()
  : null;
