import { test, expect } from './fixtures/test';
import type { Page } from '@playwright/test';

const DEFAULT_BIRTH_DETAILS = {
  name: 'E2E Seed Chart',
  placeOfBirth: 'Vaishali, Bihar',
  dateTime: '1988-05-08T09:30',
  timeZone: 'Asia/Kolkata',
  latitude: '25.98',
  longitude: '85.21'
};

async function openApp(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Daily Snapshot' })).toBeVisible({ timeout: 120_000 });
  const enterBirthDetails = page.getByRole('button', { name: 'Enter Birth Details' }).first();
  if (await enterBirthDetails.isVisible()) {
    await enterBirthDetails.click();
    await expect(page.getByRole('dialog', { name: 'Calculate Horoscope & Positions' })).toBeVisible();
    await page.getByPlaceholder('e.g. CoreAstro Test Vector 1').fill(DEFAULT_BIRTH_DETAILS.name);
    await page.getByLabel('Birth date and time').fill(DEFAULT_BIRTH_DETAILS.dateTime);
    await page.locator('#birth-time-zone').fill(DEFAULT_BIRTH_DETAILS.timeZone);
    await page.getByPlaceholder('e.g. 23.1793').fill(DEFAULT_BIRTH_DETAILS.latitude);
    await page.getByPlaceholder('e.g. 75.7849').fill(DEFAULT_BIRTH_DETAILS.longitude);
    await page.getByRole('dialog').locator('select').last().selectOption('LAHIRI');
    await page.getByPlaceholder('e.g. Ujjain, Muzaffarpur, London...').fill(DEFAULT_BIRTH_DETAILS.placeOfBirth);
    await expect(page.getByLabel('Birth date and time')).toHaveValue(/1988-05-08/);
    await page.getByRole('button', { name: 'Calculate Chart' }).click();
    try {
      await expect(page.getByRole('dialog')).toBeHidden({ timeout: 15_000 });
    } catch (error) {
      const dialogText = await page.getByRole('dialog').innerText().catch(() => '<unavailable>');
      throw new Error(`Birth dialog did not close. Dialog content:\n${dialogText}`, { cause: error });
    }
  }
  const overview = page.getByRole('heading', { name: 'Unified Life Domain Analysis' });
  if (!(await overview.isVisible())) {
    await page.getByRole('button', { name: 'View full chart summary' }).click();
  }
  await expect(overview).toBeVisible({ timeout: 120_000 });
}

async function openBirthModal(page: Page): Promise<void> {
  const editButton = page.locator('button[title="Edit Birth Details & Ayanamsa"]');
  if (await editButton.isVisible()) {
    await editButton.click();
  } else {
    await page.getByRole('button', { name: 'Enter Birth Details' }).first().click();
  }
  await expect(page.getByRole('dialog', { name: 'Calculate Horoscope & Positions' })).toBeVisible();
}

test('E08-S05 corrupt profile storage is reported without breaking the active chart', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => window.localStorage.setItem('coreastro.chartProfiles', '{broken-json'));
  await page.reload();
  await openApp(page);
  await openBirthModal(page);
  await expect(page.getByRole('alert')).toContainText('Saved chart data is damaged');
  await expect(page.getByRole('heading', { name: 'Saved Chart Profiles' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Unified Life Domain Analysis' })).toBeVisible();
});

test('E08-S05 browser quota failure does not claim that a chart profile was saved', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string): void {
      if (key === 'coreastro.chartProfiles') {
        throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
      }
      originalSetItem.call(this, key, value);
    };
  });

  await openBirthModal(page);
  await page.getByRole('checkbox', { name: /save as chart profile/i }).check();
  await page.getByRole('button', { name: /calculate chart/i }).click();

  await expect(page.getByText('Browser storage is full')).toBeVisible();
  await expect(page.getByText(/The chart was still calculated/)).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden({ timeout: 15_000 });
  const overview = page.getByRole('heading', { name: 'Unified Life Domain Analysis' });
  if (!(await overview.isVisible())) {
    await page.getByRole('button', { name: 'View full chart summary' }).click();
  }
  await expect(overview).toBeVisible({ timeout: 120_000 });
});

test('E08-S05 denied profile storage is surfaced while the chart remains usable', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    const originalGetItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key: string): string | null {
      if (key === 'coreastro.chartProfiles') {
        throw new DOMException('Storage access denied', 'SecurityError');
      }
      return originalGetItem.call(this, key);
    };
  });

  await openBirthModal(page);
  await expect(page.getByRole('alert')).toContainText('Browser storage is unavailable');
  const overview = page.getByRole('heading', { name: 'Unified Life Domain Analysis' });
  if (!(await overview.isVisible())) {
    await page.getByRole('button', { name: 'View full chart summary' }).click();
  }
  await expect(overview).toBeVisible({ timeout: 120_000 });
});

test('E08-S05 malformed share fragment is rejected without replacing current chart inputs', async ({ page }) => {
  await page.goto('/#chart=%%%not-a-valid-share-token%%%');
  await page.getByRole('button', { name: 'Insights', exact: true }).last().click();
  await page.getByRole('menuitem', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('This share link is malformed.');
  await expect(page.getByText(/A shared chart is available to load/)).toHaveCount(0);

  await openApp(page);
  await openBirthModal(page);
  await expect(page.getByRole('heading', { name: 'Saved Chart Profiles' })).toBeVisible();
});
