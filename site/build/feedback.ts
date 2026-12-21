// The suggestion form at the end of every page. Netlify Forms finds it in the built HTML (`data-netlify`) and stores
// the messages; src/feedback.ts sends it without leaving the page. Without JavaScript the browser posts it itself.

/** Form name in Netlify; every page has the same form, `stranka` says which page the message came from. */
export const FEEDBACK_FORM = 'navrhy';

/** What a sent message leaves behind, under the form and in the home page FAQ. Netlify adds the IP address and browser itself. */
export const FEEDBACK_STORED =
  'Text, případný e-mail a stránka, ze které píšete. Služba Netlify, přes kterou formulář běží, k tomu jako většina webových služeb přidá IP adresu a údaje o prohlížeči. K ničemu je nepoužíváme a po vyřízení zprávu smažeme i s nimi.';

/**
 * `action` is the page without its query: a browser without JavaScript would otherwise post to the full address,
 * which carries the seed and the generator's options. `page` is the slug of the identifier page, or `uvod` for the home page.
 */
export function feedbackSection(page: string): string {
  return `
      <section class="block" aria-labelledby="feedback-title">
        <h2 id="feedback-title">Chybí vám tu něco?</h2>
        <form id="feedback" class="feedback" name="${FEEDBACK_FORM}" method="POST" action="./" data-netlify="true" netlify-honeypot="web">
          <input type="hidden" name="form-name" value="${FEEDBACK_FORM}" />
          <input type="hidden" name="stranka" value="${page}" />
          <label hidden>Nevyplňujte: <input name="web" tabindex="-1" autocomplete="off" /></label>
          <label class="field" for="feedback-text"><span>Co byste chtěli přidat nebo upravit?</span>
            <textarea id="feedback-text" name="zprava" rows="4" maxlength="2000" required></textarea></label>
          <label class="field" for="feedback-email"><span>E-mail (nepovinný, jen pokud chcete odpověď)</span>
            <input id="feedback-email" name="email" type="email" maxlength="254" autocomplete="email" /></label>
          <div class="hint">Zprávu po vyřízení smažeme.
            <details><summary>Co se ukládá</summary><p>${FEEDBACK_STORED}</p></details></div>
          <button id="feedback-send" class="button primary" type="submit">Odeslat</button>
        </form>
        <p id="feedback-status" class="feedback-status" role="status"></p>
      </section>`;
}
