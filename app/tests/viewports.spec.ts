import { test, expect } from '@playwright/test';

test.describe('Responsive & Viewport Matrix Tests', () => {
  test('Login screen renders with touch targets >= 44px and no horizontal scroll', async ({ page }) => {
    await page.goto('/login');

    // Assert no horizontal scroll
    const isHorizontalScrollable = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(isHorizontalScrollable).toBe(false);

    // Assert login button has >= 44px touch target
    const submitBtn = page.getByRole('button', { name: /sign in/i });
    await expect(submitBtn).toBeVisible();
    const box = await submitBtn.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('Complete login and explore dashboard without overflow', async ({ page }) => {
    await page.goto('/login');

    // Fill form using exact locator for PIN input
    await page.getByLabel(/user id/i).fill('owner');
    await page.locator('input#pin').fill('123456');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Verify Home navigation
    await expect(page.getByText(/hey raj sharma/i)).toBeVisible({ timeout: 10000 });

    // Assert no horizontal scroll on Home
    const isHorizontalScrollable = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(isHorizontalScrollable).toBe(false);

    // Verify metric cards exist
    await expect(page.getByText(/active/i).first()).toBeVisible();
    await expect(page.getByText(/expiring/i).first()).toBeVisible();
    await expect(page.getByText(/expired/i).first()).toBeVisible();
  });
});
