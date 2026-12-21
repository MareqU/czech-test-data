// Small DOM helpers; the page has no framework.
import { trackUse } from './analytics.js';
import type { Use } from './analytics.js';

type Attributes = Readonly<Record<string, string | boolean | undefined>>;

/** Creates an element; `true` sets an empty attribute, `false` and `undefined` leave it out. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
  ...children: readonly (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === true) {
      element.setAttribute(name, '');
    } else if (typeof value === 'string') {
      element.setAttribute(name, value);
    }
  }
  element.append(...children);
  return element;
}

/** The element with this id; the page markup guarantees it exists. */
export function byId(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (element === null) {
    throw new Error(`#${id} is missing`);
  }
  return element;
}

/** The element with this id, or null on pages without it (the home page has no list or validator). */
export function optionalById(id: string): HTMLElement | null {
  return document.getElementById(id);
}

/** The element with this id, checked to be of `type`. */
export function byTypedId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = byId(id);
  if (!(element instanceof type)) {
    throw new TypeError(`#${id} is not a ${type.name}`);
  }
  return element;
}

/**
 * Rows that scroll sideways on phones (variant chips, page navigation): scrolls the row so that `item` is in view
 * instead of past the faded right edge.
 */
export function revealInRow(item: Element | null): void {
  const row = item?.parentElement;
  if (!item || !row) {
    return;
  }
  const itemBox = item.getBoundingClientRect();
  const rowBox = row.getBoundingClientRect();
  if (itemBox.right > rowBox.right - 40 || itemBox.left < rowBox.left) {
    row.scrollLeft += itemBox.left - rowBox.left - 24;
  }
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

/** A short message at the bottom of the screen. */
export function toast(message: string): void {
  const element = byId('toast');
  element.textContent = message;
  element.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    element.classList.remove('visible');
  }, 1600);
}

/**
 * Copies text and confirms it; clipboard errors (e.g. no permission) are reported, not thrown.
 * A successful copy is counted as `use`; leave it out for text that is not generated data.
 */
export async function copyText(text: string, what = 'Zkopírováno', use?: Use): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    toast('Kopírování se nepovedlo – označte text ručně.');
    return;
  }
  toast(what);
  if (use !== undefined) {
    trackUse(use);
  }
}

/** Saves `text` as a file through a temporary link; the text never leaves the browser, only `use` is counted. */
export function downloadText(fileName: string, text: string, type: string, use: Use): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = h('a', { href: url, download: fileName });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  trackUse(use);
}
