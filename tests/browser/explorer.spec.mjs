import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function waitForCards(page) {
    await expect(page.locator('#results-container .contrast-card').first()).toBeVisible();
}

test('restores a shared sample and every selected filter', async ({ page }) => {
    await page.goto('/?seed=2343945539&filter=apca_pass_wcag_fail&range=green&wcag=4.5&apca=60');
    await expect(page.locator('#sample-seed')).toHaveValue('2343945539');
    await expect(page.locator('#disagreement-filter')).toHaveValue('apca_pass_wcag_fail');
    await expect(page.locator('#color-range-filter')).toHaveValue('green');
    await waitForCards(page);
});

test('updates the URL when htmx is unavailable', async ({ page }) => {
    await page.route('https://unpkg.com/**', route => route.abort());
    await page.goto('/');
    await page.selectOption('#color-range-filter', 'purple');
    await expect.poll(() => new URL(page.url()).searchParams.get('range')).toBe('purple');
    await waitForCards(page);
});

test('reports an invalid alpha featured color without breaking the page', async ({ page }) => {
    await page.route('https://unpkg.com/**', route => route.abort());
    await page.goto('/');
    await page.locator('#pair-fg').fill('rgba(0, 0, 0, 0.5)');
    await page.locator('#pair-bg').fill('#ffffff');
    await expect(page.locator('#status-msg')).toContainText('valid, opaque CSS color');
    await expect(page.locator('#results-container')).toBeVisible();
});

test('has no critical or serious axe violations on the explorer shell', async ({ page }) => {
    await page.goto('/');
    await waitForCards(page);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const blocking = results.violations.filter(({ impact }) => impact === 'critical' || impact === 'serious');
    expect(blocking).toEqual([]);
});
