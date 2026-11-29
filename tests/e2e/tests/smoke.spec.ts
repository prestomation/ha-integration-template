import { test, expect } from '@playwright/test';
import { addItem, openCard, openPanel, trackPanelErrors } from './helpers';
import { PHONE } from '../viewports';

test.describe('Example Integration panel — smoke', () => {
  test('panel renders with title, add button, and no errors', async ({ page }) => {
    const errors = trackPanelErrors(page);
    await openPanel(page);
    const panel = page.locator('example-panel').first();
    await expect(panel.locator('.ex-toolbar-title')).toContainText('Example Integration');
    await expect(panel.locator('#add-btn')).toBeVisible();
    expect(errors, `panel errors:\n${errors.join('\n')}`).toHaveLength(0);
  });

  test('adding an item shows it in the list', async ({ page }) => {
    await openPanel(page);
    await addItem(page, 'Garage shelf', 7);
    const panel = page.locator('example-panel').first();
    await expect(panel.locator('.ex-row', { hasText: 'Garage shelf' })).toBeVisible();
  });
});

test.describe('Example Integration panel — deep linking & Back', () => {
  test('opening an item reflects in the URL', async ({ page }) => {
    await openPanel(page);
    await addItem(page, 'Link target', 1);
    const panel = page.locator('example-panel').first();
    await panel.locator('.detail-open', { hasText: 'Link target' }).first().click();
    await expect(panel.locator('#back-btn')).toBeVisible();
    await expect(page).toHaveURL(/\/example-integration\/items\/.+$/);
  });

  test('browser Back returns to the list, not out of the panel', async ({ page }) => {
    await openPanel(page);
    await addItem(page, 'Back target', 2);
    const panel = page.locator('example-panel').first();
    await panel.locator('.detail-open', { hasText: 'Back target' }).first().click();
    await expect(panel.locator('#back-btn')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/example-integration(\/)?$/);
    await expect(panel.locator('#add-btn')).toBeVisible();
  });
});

test.describe('Example Integration panel — delete asks first', () => {
  test('Cancel and Escape keep the item, and the confirm button deletes it', async ({ page }) => {
    await openPanel(page);
    await addItem(page, 'Confirm target', 5);
    const panel = page.locator('example-panel').first();
    await panel.locator('.detail-open', { hasText: 'Confirm target' }).first().click();
    const dialog = page.getByRole('alertdialog');

    // Cancel keeps the item.
    await panel.locator('#del-btn').click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Delete "Confirm target"?');
    await expect(page.locator('#ex-confirm-cancel')).toBeFocused();
    await page.locator('#ex-confirm-cancel').click();
    await expect(dialog).toHaveCount(0);
    await expect(panel.locator('#ex-edit-form')).toBeVisible();

    // Escape keeps the item, and the focus returns to the Delete button.
    await panel.locator('#del-btn').click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(panel.locator('#del-btn')).toBeFocused();
    await expect(panel.locator('#ex-edit-form')).toBeVisible();

    // The confirm button deletes the item and leaves the detail page.
    await panel.locator('#del-btn').click();
    await page.locator('#ex-confirm-ok').click();
    await expect(dialog).toHaveCount(0);
    await expect(panel.locator('#add-btn')).toBeVisible();
    await expect(panel.locator('.ex-row', { hasText: 'Confirm target' })).toHaveCount(0);
  });
});

test.describe('Example Integration — dashboard card', () => {
  test('the custom card renders on the dashboard', async ({ page }) => {
    const card = await openCard(page);
    await expect(card.locator('ha-card').first()).toBeVisible();
  });
});

test.describe('Example Integration — phone width', () => {
  test.use({ viewport: PHONE });

  test('the panel toolbar and the list fit inside the phone viewport', async ({ page }) => {
    await openPanel(page);
    await addItem(page, 'Phone row', 3);
    const panel = page.locator('example-panel').first();
    const add = await panel.locator('#add-btn').boundingBox();
    const row = await panel.locator('.ex-row', { hasText: 'Phone row' }).first().boundingBox();
    expect(add, 'the add button renders').not.toBeNull();
    expect(row, 'the new row renders').not.toBeNull();
    // The right edge of each control is inside the viewport: nothing needs a sideways scroll.
    expect(add!.x + add!.width).toBeLessThanOrEqual(PHONE.width);
    expect(row!.x + row!.width).toBeLessThanOrEqual(PHONE.width);
  });

  test('the delete dialog fits inside the phone viewport', async ({ page }) => {
    await openPanel(page);
    await addItem(page, 'Phone confirm', 6);
    const panel = page.locator('example-panel').first();
    await panel.locator('.detail-open', { hasText: 'Phone confirm' }).first().click();
    await panel.locator('#del-btn').click();
    const modal = await page.locator('.ex-confirm-modal').boundingBox();
    expect(modal, 'the dialog renders').not.toBeNull();
    expect(modal!.x).toBeGreaterThanOrEqual(0);
    expect(modal!.x + modal!.width).toBeLessThanOrEqual(PHONE.width);
    await page.keyboard.press('Escape');
  });

  test('the card renders inside the phone viewport', async ({ page }) => {
    const card = await openCard(page);
    const box = await card.locator('ha-card').first().boundingBox();
    expect(box, 'the card renders').not.toBeNull();
    expect(box!.x + box!.width).toBeLessThanOrEqual(PHONE.width);
  });
});
