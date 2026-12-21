// Sends the suggestion form (build/feedback.ts) to Netlify Forms and answers on the page.
import { byId, byTypedId } from './dom.js';

/**
 * Posts the fields to the current page, where Netlify picks them up; true when it accepted them. The referrer is
 * cut to the origin, because the address carries the seed and the generator's options.
 */
export async function sendFeedback(fields: URLSearchParams, path: string): Promise<boolean> {
  try {
    const response = await fetch(path, { method: 'POST', body: fields, referrerPolicy: 'strict-origin' });
    return response.ok;
  } catch {
    return false;
  }
}

function fieldsOf(form: HTMLFormElement): URLSearchParams {
  const fields = new URLSearchParams();
  for (const [name, value] of new FormData(form)) {
    if (typeof value === 'string') {
      fields.append(name, name === 'zprava' || name === 'email' ? value.trim() : value);
    }
  }
  return fields;
}

async function submit(form: HTMLFormElement): Promise<void> {
  const status = byId('feedback-status');
  const fields = fieldsOf(form);
  // `required` accepts spaces alone.
  if (fields.get('zprava') === '') {
    status.textContent = 'Napište prosím, co byste chtěli přidat nebo upravit.';
    return;
  }
  const button = byTypedId('feedback-send', HTMLButtonElement);
  button.disabled = true;
  status.textContent = 'Odesílám…';
  const sent = await sendFeedback(fields, location.pathname);
  button.disabled = false;
  form.hidden = sent;
  // After a failure the text stays in the form.
  status.textContent = sent ? 'Děkujeme, návrh dorazil.' : 'Odeslání se nepovedlo. Zkuste to prosím znovu za chvíli.';
}

/** Takes over the submit of the form; called once by both page entries. */
export function wireFeedback(): void {
  const form = byTypedId('feedback', HTMLFormElement);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void submit(form);
  });
}
