// Counts which generator people use and what they click in the article. Only the page slug and the kind of action are
// sent, never a value, an input, the seed or an option. The Umami script comes from build/analytics.ts; without it
// (local run, ad blocker) nothing happens.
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

function track(event: string, data: Readonly<Record<string, string>>): void {
  const { umami } = globalThis as { readonly umami?: Umami };
  umami?.track(event, data);
}

export function trackUse({ id, action }: Use): void {
  track('generator_pouzit', { typ: infoOf(id).slug, akce: action });
}

/**
 * Counts the elements the article marks with `data-track` (build/article.ts), each at most once per page load.
 * The notes start closed, so their first toggle is always an opening.
 */
export function wireArticle(): void {
  for (const element of document.querySelectorAll<HTMLElement>('#article [data-track]')) {
    const action = element.dataset.track ?? '';
    element.addEventListener(element.tagName === 'DETAILS' ? 'toggle' : 'click', () => {
      track('clanek_klik', { akce: action });
    }, { once: true });
  }
}
