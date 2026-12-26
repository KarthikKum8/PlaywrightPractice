import type { Locator } from '@playwright/test';

/** Attachment name that carries a healing record from a test to the healing report. */
export const HEALING_ATTACHMENT = 'healing-record';

export type HealingRecord = {
  name: string;
  brokenLocator: string;
  healedBy: string;
};

export type ResolvedLocator = {
  locator: Locator;
  /** The backup that was used, or undefined if the primary locator worked. */
  healedBy?: Locator;
};

/**
 * Waits for the primary locator or any backup to show a visible element, then returns the first
 * one, in the order given, that matches exactly one. Locators matching several elements are
 * skipped, because using one could act on the wrong element.
 */
export async function resolveLocator(name: string, primary: Locator, backups: Locator[]): Promise<ResolvedLocator> {
  const candidates = [primary, ...backups].map((candidate) => ({
    original: candidate,
    visible: candidate.filter({ visible: true }),
  }));
  const anyCandidate = candidates
    .map((candidate) => candidate.visible)
    .reduce((combined, candidate) => combined.or(candidate));

  try {
    await anyCandidate.first().waitFor();
  } catch {
    throw new Error(`Self-healing failed for "${name}". No visible element matched: ${describe(candidates)}`);
  }

  const tried: string[] = [];
  for (const candidate of candidates) {
    const count = await candidate.visible.count();
    if (count === 1) {
      return {
        locator: candidate.visible,
        healedBy: candidate.original === primary ? undefined : candidate.original,
      };
    }
    tried.push(`${candidate.original} matched ${count}`);
  }
  throw new Error(`Self-healing failed for "${name}". No locator matched exactly one element: ${tried.join('; ')}`);
}

function describe(candidates: { original: Locator }[]): string {
  return candidates.map((candidate) => String(candidate.original)).join('; ');
}
