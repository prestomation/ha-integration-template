/**
 * The confirmation dialog for an action that loses data.
 *
 * The scrim goes on `document.body`, so `position: fixed` resolves against the viewport
 * and a panel re-render does not remove it. The scrim defines its own `--ex-confirm-*`
 * tokens from the Home Assistant theme variables, and every rule reads those tokens.
 *
 * The module holds no panel state. It owns the markup, the keyboard rules and the safe
 * default: Cancel has the keyboard, Escape and a tap outside cancel, and Tab stays
 * inside. On cancel, the focus goes back to the element that had it before the dialog
 * opened, if that element is still on the page.
 */

import { t } from './i18n';

/** What the dialog says and does. */
export interface ConfirmSpec {
  /** Names the item: `Delete "Garage shelf"?` */
  title: string;
  /** Says what is lost. The default is "You cannot undo this action." */
  body?: string;
  /** The action word on the confirm button, such as "Delete item". */
  confirmLabel: string;
  /** Runs after the user selects the confirm button. */
  onConfirm: () => void;
  /** Runs after Cancel, Escape or a tap outside. The dialog is already closed, and the
   *  focus is already back on the opener,
   *  if the opener is still on the page. */
  onCancel?: () => void;
}

export interface ConfirmHandle {
  /** Remove the scrim and the keydown listener. Safe to call twice. */
  close: () => void;
}

const STYLE_ID = 'ex-confirm-style';

// The tokens are defined on the scrim, because that is the one place a rule may write a
// literal value. Each one reads a Home Assistant theme variable first.
const CSS = `
.ex-confirm-scrim {
  --ex-confirm-dim: rgba(0, 0, 0, 0.4);
  --ex-confirm-shadow: rgba(0, 0, 0, 0.24);
  --ex-confirm-surface: var(--ha-card-background, var(--card-background-color, #fff));
  --ex-confirm-ink: var(--primary-text-color, #212121);
  --ex-confirm-ink-soft: var(--secondary-text-color, #666);
  --ex-confirm-accent: var(--primary-color, #03a9f4);
  --ex-confirm-danger: var(--error-color, #db4437);
  --ex-confirm-on-danger: var(--text-primary-color, #fff);
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ex-confirm-dim);
}
.ex-confirm-modal {
  box-sizing: border-box;
  min-width: 280px;
  max-width: min(400px, calc(100vw - 32px));
  padding: 24px;
  border-radius: 28px;
  background: var(--ex-confirm-surface);
  box-shadow: 0 8px 32px var(--ex-confirm-shadow);
  font-family: var(--paper-font-body1_-_font-family, sans-serif);
}
.ex-confirm-title {
  margin: 0 0 16px;
  font-size: 1.25rem;
  font-weight: 500;
  color: var(--ex-confirm-ink);
  overflow-wrap: anywhere;
}
.ex-confirm-body {
  margin: 0 0 24px;
  color: var(--ex-confirm-ink-soft);
  overflow-wrap: anywhere;
}
.ex-confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.ex-confirm-btn {
  cursor: pointer;
  border: none;
  border-radius: 10px;
  padding: 10px 16px;
  font-size: 0.95rem;
  background: transparent;
  color: var(--ex-confirm-accent);
}
.ex-confirm-btn.danger {
  background: var(--ex-confirm-danger);
  color: var(--ex-confirm-on-danger);
}
.ex-confirm-btn:focus-visible {
  outline: 2px solid var(--ex-confirm-accent);
  outline-offset: 2px;
}
`;

let current: ConfirmHandle | null = null;

/** Add the stylesheet once. A second call finds it and does nothing. */
function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

/** Close the open dialog, if any. */
export function closeConfirm(): void {
  current?.close();
}

/**
 * Ask before an action that loses data. Every delete, remove or replace call in the
 * panel sits inside the `onConfirm` of this function: `test/destructive-scan-parity.test.js`
 * checks that. An action that is easy to reverse asks nothing.
 */
export function confirmDestructive(spec: ConfirmSpec): ConfirmHandle {
  // A second call replaces the first dialog, so no scrim or listener stays behind.
  closeConfirm();
  ensureStyle();

  const scrim = document.createElement('div');
  scrim.className = 'ex-confirm-scrim';

  // A modal dialog that asks for an answer. The heading names it, the body describes it.
  const modal = document.createElement('div');
  modal.className = 'ex-confirm-modal';
  modal.setAttribute('role', 'alertdialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'ex-confirm-title');
  modal.setAttribute('aria-describedby', 'ex-confirm-body');

  const title = document.createElement('h2');
  title.id = 'ex-confirm-title';
  title.className = 'ex-confirm-title';
  title.textContent = spec.title;

  const body = document.createElement('p');
  body.id = 'ex-confirm-body';
  body.className = 'ex-confirm-body';
  body.textContent = spec.body ?? t('confirm.cannot_undo');

  const row = document.createElement('div');
  row.className = 'ex-confirm-actions';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.id = 'ex-confirm-cancel';
  cancel.className = 'ex-confirm-btn';
  cancel.textContent = t('panel.cancel');

  const confirm = document.createElement('button');
  confirm.type = 'button';
  confirm.id = 'ex-confirm-ok';
  confirm.className = 'ex-confirm-btn danger';
  confirm.textContent = spec.confirmLabel;

  row.append(cancel, confirm);
  modal.append(title, body, row);
  scrim.appendChild(modal);

  const close = (): void => {
    if (current !== handle) return;
    current = null;
    document.removeEventListener('keydown', onKey);
    scrim.remove();
  };
  const handle: ConfirmHandle = { close };

  const opener = document.activeElement as HTMLElement | null;
  const answerNo = (): void => {
    close();
    // A confirm re-renders the page, so only a cancel returns the focus.
    if (opener?.isConnected) opener.focus();
    spec.onCancel?.();
  };
  const answerYes = (): void => {
    close();
    spec.onConfirm();
  };

  // Escape cancels. Tab and Shift+Tab move between the 2 buttons and never reach the
  // page behind the scrim.
  const buttons = [cancel, confirm];
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      answerNo();
      return;
    }
    if (e.key !== 'Tab') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const step = e.shiftKey ? -1 : 1;
    const next = at < 0 ? (e.shiftKey ? buttons.length - 1 : 0) : at + step;
    buttons[(next + buttons.length) % buttons.length].focus();
  };

  cancel.addEventListener('click', answerNo);
  confirm.addEventListener('click', answerYes);
  scrim.addEventListener('click', (e) => {
    if (e.target === scrim) answerNo();
  });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(scrim);
  current = handle;

  // Cancel takes the keyboard: the safe choice for a destructive dialog.
  cancel.focus();
  return handle;
}
