// Counts which generator people use. Only the page slug and the kind of action are sent, never a value, an input,
// the seed or an option. The Umami script comes from build/analytics.ts; without it (local run, ad blocker)
// nothing happens.
import { infoOf } from './catalog.js';
import type { IdentifierId } from './catalog.js';

/** What was taken from the page: a value (or the whole list), or the form-check kit. */
export interface Use {
  readonly id: IdentifierId;
  readonly action: 'hodnota' | 'sada';
}

interface Umami {
  readonly track: (event: string, data: Readonly<Record<string, string>>) => unknown;
}

export function trackUse({ id, action }: Use): void {
  const { umami } = globalThis as { readonly umami?: Umami };
  umami?.track('generator_pouzit', { typ: infoOf(id).slug, akce: action });
}
