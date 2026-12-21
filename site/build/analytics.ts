// Visitor counting with Umami (no cookies): the script tag for every page. What an event contains: src/analytics.ts.

/** Website ID from Umami (Settings → Websites). It is public, it ends up in the HTML. Empty = no script, nothing is counted. */
export const UMAMI_WEBSITE_ID = 'e0c5040c-5df3-4dcf-9af0-8f438eada826';

/**
 * The script tag for <head>, or nothing without an ID. `data-domains` keeps localhost and deploy previews out;
 * `data-exclude-search` drops the query, which carries the seed and the generator's options.
 */
export function analyticsScript(websiteId: string, siteUrl: string): string {
  if (websiteId === '') {
    return '';
  }
  return `\n    <script defer src="https://cloud.umami.is/script.js" data-website-id="${websiteId}" data-domains="${new URL(siteUrl).hostname}" data-exclude-search="true"></script>`;
}
