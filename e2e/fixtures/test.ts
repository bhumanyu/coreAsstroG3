import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    // Each test receives a fresh browser context. Clear persisted application
    // state before the app's first navigation in that context.
    await page.addInitScript(() => {
      if (!window.sessionStorage.getItem('__coreastro_e2e_context_initialized')) {
        window.localStorage.clear();
        window.sessionStorage.setItem('__coreastro_e2e_context_initialized', 'true');
      }
    });
    await page.route(
      /^https:\/\/geocoding-api\.open-meteo\.com\/v1\/search\?/,
      async (route) => {
        const query = new URL(route.request().url()).searchParams.get('name') ?? '';
        const [name, admin1] = query.split(',').map((part) => part.trim());
        const place = name.toLowerCase() === 'new delhi'
          ? { latitude: 28.6139, longitude: 77.209, timezone: 'Asia/Kolkata' }
          : { latitude: 25.98, longitude: 85.21, timezone: 'Asia/Kolkata' };
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            results: [{
              name: name || 'Vaishali',
              admin1: admin1 || 'Bihar',
              ...place
            }]
          })
        });
      }
    );
    await page.clock.install({ time: new Date('2026-11-10T09:00:00+05:30') });
    await use(page);
  }
});

export { expect };
