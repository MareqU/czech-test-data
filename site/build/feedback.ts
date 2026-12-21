// The suggestion form at the end of every page. Netlify Forms finds it in the built HTML (`data-netlify`) and stores
// the messages; src/feedback.ts sends it without leaving the page. Without JavaScript the browser posts it itself.

/** Form name in Netlify; every page has the same form, `stranka` says which page the message came from. */
export const FEEDBACK_FORM = 'navrhy';

/** `page` is the slug of the identifier page, or `uvod` for the home page. */
export function feedbackSection(page: string): string {
  return `
      <section class="block" aria-labelledby="feedback-title">
        <h2 id="feedback-title">Chybí vám tu něco?</h2>
        <form id="feedback" class="feedback" name="${FEEDBACK_FORM}" method="POST" data-netlify="true" netlify-honeypot="web">
          <input type="hidden" name="form-name" value="${FEEDBACK_FORM}" />
          <input type="hidden" name="stranka" value="${page}" />
          <label hidden>Nevyplňujte: <input name="web" tabindex="-1" autocomplete="off" /></label>
          <label class="field" for="feedback-text"><span>Co byste chtěli přidat nebo upravit?</span>
            <textarea id="feedback-text" name="zprava" rows="4" maxlength="2000" required></textarea></label>
          <label class="field" for="feedback-email"><span>E-mail (nepovinný, jen pokud chcete odpověď)</span>
            <input id="feedback-email" name="email" type="email" maxlength="254" autocomplete="email" /></label>
          <p class="hint">E-mail použijeme jen k odpovědi a potom ho smažeme. Zprávy ukládá služba Netlify.</p>
          <button id="feedback-send" class="button primary" type="submit">Odeslat</button>
        </form>
        <p id="feedback-status" class="feedback-status" role="status"></p>
      </section>`;
}
