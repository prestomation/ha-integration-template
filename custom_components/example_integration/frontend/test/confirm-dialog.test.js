import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closeConfirm, confirmDestructive } from '../src/confirm-dialog.ts';
import { setLanguage } from '../src/i18n.ts';

const spec = (over = {}) => ({
  title: 'Delete "Shelf"?',
  confirmLabel: 'Delete item',
  onConfirm: vi.fn(),
  onCancel: vi.fn(),
  ...over,
});
const scrim = () => document.querySelector('.ex-confirm-scrim');
const key = (k, init = {}) =>
  document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...init }));

describe('confirmDestructive', () => {
  beforeEach(() => setLanguage('en'));
  afterEach(() => {
    closeConfirm();
    document.body.innerHTML = '';
  });

  it('shows an alertdialog that names the item and describes the loss', () => {
    confirmDestructive(spec());
    const modal = document.querySelector('[role="alertdialog"]');
    expect(modal.getAttribute('aria-modal')).toBe('true');
    const title = document.getElementById(modal.getAttribute('aria-labelledby'));
    const body = document.getElementById(modal.getAttribute('aria-describedby'));
    expect(title.textContent).toBe('Delete "Shelf"?');
    expect(body.textContent).toBe('You cannot undo this action.');
    expect(document.getElementById('ex-confirm-ok').textContent).toBe('Delete item');
  });

  it('uses the body that the caller gives', () => {
    confirmDestructive(spec({ body: '3 notes go with it.' }));
    expect(document.getElementById('ex-confirm-body').textContent).toBe('3 notes go with it.');
  });

  it('writes the title as text, never as markup', () => {
    confirmDestructive(spec({ title: '<img src=x onerror=alert(1)>' }));
    expect(document.querySelector('.ex-confirm-modal img')).toBeNull();
  });

  it('puts the keyboard on Cancel', () => {
    confirmDestructive(spec());
    expect(document.activeElement.id).toBe('ex-confirm-cancel');
  });

  it('runs onConfirm once, and closes first', () => {
    const s = spec();
    s.onConfirm.mockImplementation(() => expect(scrim()).toBeNull());
    confirmDestructive(s);
    document.getElementById('ex-confirm-ok').click();
    expect(s.onConfirm).toHaveBeenCalledTimes(1);
    expect(s.onCancel).not.toHaveBeenCalled();
    expect(scrim()).toBeNull();
  });

  it('cancels on the Cancel button, on Escape and on a tap outside', () => {
    for (const act of [
      () => document.getElementById('ex-confirm-cancel').click(),
      () => key('Escape'),
      () => scrim().click(),
    ]) {
      const s = spec();
      confirmDestructive(s);
      act();
      expect(s.onCancel).toHaveBeenCalledTimes(1);
      expect(s.onConfirm).not.toHaveBeenCalled();
      expect(scrim()).toBeNull();
    }
  });

  it('returns the focus to the opener on cancel, and not on confirm', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    confirmDestructive(spec());
    expect(document.activeElement.id).toBe('ex-confirm-cancel');
    key('Escape');
    expect(document.activeElement).toBe(opener);

    confirmDestructive(spec());
    document.getElementById('ex-confirm-ok').click();
    expect(document.activeElement).not.toBe(opener);
  });

  it('does not fail when the opener left the page', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const s = spec();
    confirmDestructive(s);
    opener.remove();
    key('Escape');
    expect(s.onCancel).toHaveBeenCalledTimes(1);
  });

  it('keeps Tab from reaching a listener that the page added after it', () => {
    confirmDestructive(spec());
    const later = vi.fn();
    document.addEventListener('keydown', later);
    key('Tab');
    document.removeEventListener('keydown', later);
    expect(later).not.toHaveBeenCalled();
  });

  it('does not cancel on a tap inside the dialog', () => {
    const s = spec();
    confirmDestructive(s);
    document.querySelector('.ex-confirm-modal').click();
    expect(s.onCancel).not.toHaveBeenCalled();
    expect(scrim()).not.toBeNull();
  });

  it('keeps Tab inside the 2 buttons, in both directions', () => {
    confirmDestructive(spec());
    const cancel = document.getElementById('ex-confirm-cancel');
    const ok = document.getElementById('ex-confirm-ok');
    key('Tab');
    expect(document.activeElement).toBe(ok);
    key('Tab');
    expect(document.activeElement).toBe(cancel);
    key('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(ok);
    // Focus outside the dialog comes back in.
    document.activeElement.blur();
    key('Tab');
    expect(document.activeElement).toBe(cancel);
    document.activeElement.blur();
    key('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(ok);
  });

  it('stops Escape from reaching a listener that the page added after it', () => {
    confirmDestructive(spec());
    const later = vi.fn();
    document.addEventListener('keydown', later);
    key('Escape');
    document.removeEventListener('keydown', later);
    expect(later).not.toHaveBeenCalled();
  });

  it('prevents the browser default of Escape', () => {
    confirmDestructive(spec());
    const e = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    document.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
  });

  it('lets other keys through', () => {
    const s = spec();
    confirmDestructive(s);
    key('a');
    key('Enter');
    expect(s.onCancel).not.toHaveBeenCalled();
    expect(scrim()).not.toBeNull();
  });

  it('keeps 1 dialog and 1 stylesheet when it opens twice', () => {
    const first = spec();
    confirmDestructive(first);
    confirmDestructive(spec());
    expect(document.querySelectorAll('.ex-confirm-scrim')).toHaveLength(1);
    expect(document.querySelectorAll('#ex-confirm-style')).toHaveLength(1);
    // The first dialog's listener is gone: Escape closes only the second.
    key('Escape');
    expect(first.onCancel).not.toHaveBeenCalled();
  });

  it('removes its listener on close, and close twice is safe', () => {
    const s = spec();
    const handle = confirmDestructive(s);
    handle.close();
    handle.close();
    key('Escape');
    expect(s.onCancel).not.toHaveBeenCalled();
    expect(scrim()).toBeNull();
  });

  it('reads the German text for a German user', () => {
    setLanguage('de');
    confirmDestructive({ title: 'x', confirmLabel: 'y', onConfirm: () => {} });
    expect(document.getElementById('ex-confirm-body').textContent).toBe(
      'Diese Aktion lässt sich nicht rückgängig machen.',
    );
    expect(document.getElementById('ex-confirm-cancel').textContent).toBe('Abbrechen');
  });
});
