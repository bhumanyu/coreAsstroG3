import { test, expect } from '../fixtures/test';
import type { Page } from '@playwright/test';

const DEFAULT_BIRTH_DETAILS = {
  name: 'E2E Seed Chart',
  placeOfBirth: 'Vaishali, Bihar',
  dateTime: '1988-05-08T09:30',
  timeZone: 'Asia/Kolkata',
  latitude: '25.98',
  longitude: '85.21'
};

async function openHome(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Daily Snapshot' })).toBeVisible({ timeout: 120_000 });
}

async function goToOverview(page: Page): Promise<void> {
  try {
    await expect(page.getByRole('dialog')).toBeHidden({ timeout: 120_000 });
  } catch (error) {
    const dialogText = await page.getByRole('dialog').innerText().catch(() => '<unavailable>');
    throw new Error(`Birth dialog did not close. Dialog content:\n${dialogText}`, { cause: error });
  }
  const overviewPage = page.getByTestId('overview-page');
  if (!(await overviewPage.isVisible())) {
    await page.getByRole('button', { name: 'View full chart summary' }).click();
    await expect(overviewPage).toBeVisible({ timeout: 120_000 });
  }
  await expect(overviewPage.getByRole('heading', { name: 'Unified Life Domain Analysis' })).toBeVisible();
  const chartContext = page.getByTestId('birth-context');
  await expect(chartContext).toBeVisible();
  await expect(chartContext).toHaveAttribute('data-chart-name', /.+/);
  await expect(chartContext).toHaveAttribute('data-birth-date-time', /.+/);
  await expect(chartContext).toHaveAttribute('data-birth-time-zone', /.+/);
  await expect(chartContext).toHaveAttribute('data-latitude', /.+/);
  await expect(chartContext).toHaveAttribute('data-longitude', /.+/);
  await expect(page.locator('[aria-label="Natal Chart Sign Positions"]')).toBeVisible();
}

async function openApp(page: Page): Promise<void> {
  await openHome(page);
  const analysisHeading = page.getByRole('heading', { name: 'Unified Life Domain Analysis' });
  const firstRunButton = page.getByRole('button', { name: 'Enter Birth Details' }).first();
  await analysisHeading.or(firstRunButton).waitFor({
    state: 'visible',
    timeout: 120_000
  });
  if (!(await analysisHeading.isVisible())) {
    await submitBirthDetails(page);
  }
  await goToOverview(page);
}

async function openBirthDialog(page: Page): Promise<void> {
  const editButton = page.locator('button[title="Edit Birth Details & Ayanamsa"]');
  const firstRunButton = page.getByRole('button', { name: 'Enter Birth Details' }).first();
  await editButton.or(firstRunButton).waitFor({
    state: 'visible',
    timeout: 120_000
  });
  if (await editButton.isVisible()) {
    await editButton.click();
  } else {
    await firstRunButton.click();
  }
  await expect(page.getByRole('dialog', { name: 'Calculate Horoscope & Positions' })).toBeVisible();
}

async function fillBirthDetails(
  page: Page,
  options: {
    dateTime?: string;
    timeZone?: string;
    name?: string;
    placeOfBirth?: string;
    latitude?: string;
    longitude?: string;
  } = {}
): Promise<void> {
  await page.getByPlaceholder('e.g. CoreAstro Test Vector 1').fill(options.name ?? DEFAULT_BIRTH_DETAILS.name);
  await page.getByLabel('Birth date and time').fill(options.dateTime ?? DEFAULT_BIRTH_DETAILS.dateTime);
  await page.locator('#birth-time-zone').fill(options.timeZone ?? DEFAULT_BIRTH_DETAILS.timeZone);
  await page.getByPlaceholder('e.g. 23.1793').fill(options.latitude ?? DEFAULT_BIRTH_DETAILS.latitude);
  await page.getByPlaceholder('e.g. 75.7849').fill(options.longitude ?? DEFAULT_BIRTH_DETAILS.longitude);
  await page.getByRole('dialog').locator('select').last().selectOption('LAHIRI');
  const placeOfBirth = options.placeOfBirth ?? DEFAULT_BIRTH_DETAILS.placeOfBirth;
  await page.getByPlaceholder('e.g. Ujjain, Muzaffarpur, London...').fill(placeOfBirth);
  const placeName = placeOfBirth.split(',')[0].trim();
  await page.getByRole('button', { name: new RegExp(`^${placeName}\\b`) }).click();
  await expect(page.getByLabel('Birth date and time')).toHaveValue(options.dateTime ?? DEFAULT_BIRTH_DETAILS.dateTime);
}

async function submitBirthDetails(
  page: Page,
  options: {
    dateTime?: string;
    timeZone?: string;
    name?: string;
    placeOfBirth?: string;
    latitude?: string;
    longitude?: string;
  } = {}
): Promise<void> {
  await openBirthDialog(page);
  await fillBirthDetails(page, options);
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await goToOverview(page);
}

async function navigate(page: any, label: string): Promise<void> {
  const navigationLabel = label === 'Overview' ? 'Analysis Hub' : label;
  await page.getByRole('button', { name: navigationLabel, exact: true }).last().click();
}

async function selectPeriodByRelation(page: any, relation: 'Past' | 'Current' | 'Future'): Promise<void> {
  await navigate(page, 'Dasha & Timing');
  await expect(page.getByText('Select Dasha Period')).toBeVisible({ timeout: 60_000 });

  const mahadasha = await page.locator('#mahadasha-select option').evaluateAll((options, wanted) => {
    const option = options.find(item => item.textContent?.includes(`(${wanted})`) && (item as HTMLOptionElement).value && !(item as HTMLOptionElement).disabled);
    return option ? (option as HTMLOptionElement).value : '';
  }, relation);
  expect(mahadasha, `No valid ${relation} Mahadasha is available in this chart.`).not.toBe('');

  await page.locator('#mahadasha-select').selectOption(mahadasha);
  const antardasha = await page.locator('#antardasha-select option').evaluateAll((options, wanted) => {
    const option = options.find(item => item.textContent?.includes(`(${wanted})`) && (item as HTMLOptionElement).value);
    return option ? (option as HTMLOptionElement).value : '';
  }, relation);
  expect(antardasha, `No valid ${relation} Antardasha is available under the selected Mahadasha.`).not.toBe('');

  await page.locator('#antardasha-select').selectOption(antardasha);
  await page.getByRole('button', { name: 'Analyze Selected Period' }).click();
  await expect(page.getByText('Selected Period Analysis', { exact: true })).toBeVisible({ timeout: 60_000 });
}

test('E08-S01 first-time user enters exact birth details and reaches the canonical overview', async ({ page }) => {
  await openHome(page);
  await submitBirthDetails(page, {
    name: 'First Time Browser Chart',
    dateTime: '1990-05-15T10:30',
    timeZone: 'Asia/Kolkata'
  });
  const chartContext = page.getByTestId('birth-context');
  await expect(chartContext).toHaveAttribute('data-chart-name', 'First Time Browser Chart');
  await expect(chartContext).toHaveAttribute('data-place-of-birth', DEFAULT_BIRTH_DETAILS.placeOfBirth);
  await expect(chartContext).toHaveAttribute('data-birth-date-time', '1990-05-15T05:00:00.000Z');
  await expect(chartContext).toHaveAttribute('data-birth-time-zone', 'Asia/Kolkata');
  await expect(chartContext).toHaveAttribute('data-latitude', DEFAULT_BIRTH_DETAILS.latitude);
  await expect(chartContext).toHaveAttribute('data-longitude', DEFAULT_BIRTH_DETAILS.longitude);
  await expect(page.locator('[aria-label="Natal Chart Sign Positions"]')).toBeVisible();
});

test('E08-S02 editing birth details recalculates rather than retaining the previous chart', async ({ page }) => {
  await openHome(page);
  await submitBirthDetails(page, { name: 'Chart A', dateTime: '1990-05-15T10:30', timeZone: 'Asia/Kolkata' });
  await openBirthDialog(page);
  await page.getByPlaceholder('e.g. CoreAstro Test Vector 1').fill('Chart B');
  await page.getByLabel('Birth date and time').fill('1991-06-16T11:31');
  await expect(page.getByLabel('Birth date and time')).toHaveValue('1991-06-16T11:31');
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await expect(page.getByText('Chart B', { exact: true }).first()).toBeVisible({ timeout: 120_000 });
  await expect(page.getByText('Chart A', { exact: true })).toHaveCount(0);
});

test('E08-S03 manual IANA timezone resolution is explicit before chart calculation', async ({ page }) => {
  await openHome(page);
  await openBirthDialog(page);
  await fillBirthDetails(page, { timeZone: '' });
  await page.locator('#birth-time-zone').fill('');
  await expect(page.getByText(/Timezone is unresolved/)).toBeVisible();
  await page.locator('#birth-time-zone').fill('Asia/Kolkata');
  await expect(page.getByText(/Resolved instant:/)).toBeVisible();
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await goToOverview(page);
});

test('E08-S04 invalid birth date is blocked before analysis', async ({ page }) => {
  await openHome(page);
  await openBirthDialog(page);
  await fillBirthDetails(page);
  const dateTime = page.getByLabel('Birth date and time');
  await dateTime.fill('');
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  expect(await dateTime.evaluate(element => (element as HTMLInputElement).validity.valueMissing)).toBe(true);
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('E08-S05 ambiguous daylight-saving birth time requires the user to select the recorded offset', async ({ page }) => {
  await openHome(page);
  await openBirthDialog(page);
  await fillBirthDetails(page, {
    dateTime: '2025-11-02T01:30',
    timeZone: 'America/New_York'
  });
  await page.getByLabel('Birth date and time').fill('2025-11-02T01:30');
  await page.locator('#birth-time-zone').fill('America/New_York');
  await expect(page.getByText(/This local time occurs twice/)).toBeVisible();
  const ambiguity = page.locator('#birth-time-ambiguity');
  await expect(ambiguity).toBeVisible();
  await ambiguity.selectOption({ index: 1 });
  await expect(page.getByText(/Selected instant:/)).toBeVisible();
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await goToOverview(page);
});

test('E08-EXTRA-01 completed chart is shown in Overview with its natal sign positions', async ({ page }) => {
  await openApp(page);
  await expect(page.getByLabel('Natal Chart Sign Positions')).toBeVisible();
  await expect(page.getByText('Ascendant', { exact: true })).toBeVisible();
  await expect(page.getByText('Moon Sign', { exact: true })).toBeVisible();
});

test('E08-S06 Career page renders the canonical C11 conclusion and evidence', async ({ page }) => {
  await openApp(page);
  await navigate(page, 'Career');
  await expect(page.getByRole('heading', { name: 'Your Career Outlook' })).toBeVisible();
  await expect(page.getByText('This is the integrated conclusion from the career assessment.'))
    .toBeVisible();
  await expect(page.getByText(/Evidence/i).first()).toBeVisible();
});

test('E08-S07 Wealth page keeps D2 explicitly unavailable and shows canonical dimensions', async ({ page }) => {
  await openApp(page);
  await navigate(page, 'Wealth');
  await expect(page.getByRole('heading', { name: 'Wealth & Financial Prosperity' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hora (D2) Divisional Alignment' })).toBeVisible();
  await expect(page.getByText(/D2 calculation and interpretation have not passed independent validation/)).toBeVisible();
  await expect(page.getByText(/Accumulation/i).first()).toBeVisible();
  await expect(page.getByText(/Speculation/i).first()).toBeVisible();
});

test('E08-S08 Dasha page exposes the active temporal state', async ({ page }) => {
  await openApp(page);
  await navigate(page, 'Dasha & Timing');
  await expect(page.getByText('Select Dasha Period')).toBeVisible({ timeout: 60_000 });
});

test('E08-S09 past Mahadasha–Antardasha selection produces a qualified period report', async ({ page }) => {
  await openApp(page);
  await openBirthDialog(page);
  // J2000 Astronomical Epoch values (previously a preset test profile)
  await page.getByPlaceholder('e.g. CoreAstro Test Vector 1').fill('J2000 Epoch');
  await page.getByLabel('Birth date and time').fill('2000-01-01T12:00');
  await page.locator('#birth-time-zone').fill('UTC');
  await page.getByPlaceholder('e.g. 23.1793').fill('51.4769');
  await page.getByPlaceholder('e.g. 75.7849').fill('0.0005');
  await page.getByRole('dialog').locator('select').selectOption('LAHIRI');
  // Fill place last: autocomplete results may overlay fields below it.
  await page.getByPlaceholder('e.g. Ujjain, Muzaffarpur, London...').fill('Greenwich, London, UK');
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await goToOverview(page);
  await selectPeriodByRelation(page, 'Past');
  await expect(page.getByText('Past', { exact: true }).first()).toBeVisible();
});

test('E08-S10 current Mahadasha–Antardasha selection produces a qualified period report', async ({ page }) => {
  await openApp(page);
  await selectPeriodByRelation(page, 'Current');
  await expect(page.getByText('Current', { exact: true }).first()).toBeVisible();
});

test('E08-S11 future Mahadasha–Antardasha selection produces a qualified period report', async ({ page }) => {
  await openApp(page);
  await selectPeriodByRelation(page, 'Future');
  await expect(page.getByText('Future', { exact: true }).first()).toBeVisible();
});

test('E08-S12 Career-only partial evidence remains visible without requiring Wealth conclusions', async ({ page }) => {
  await openApp(page);
  await openBirthDialog(page);
  // New Delhi Birth Chart values (previously a preset test profile)
  await page.getByPlaceholder('e.g. CoreAstro Test Vector 1').fill('Sample New Delhi');
  await page.getByLabel('Birth date and time').fill('1995-10-24T12:00');
  await page.locator('#birth-time-zone').fill('Asia/Kolkata');
  await page.getByPlaceholder('e.g. 23.1793').fill('28.6139');
  await page.getByPlaceholder('e.g. 75.7849').fill('77.2090');
  await page.getByRole('dialog').locator('select').selectOption('LAHIRI');
  // Fill place last: autocomplete results may overlay fields below it.
  await page.getByPlaceholder('e.g. Ujjain, Muzaffarpur, London...').fill('New Delhi, India');
  await page.getByRole('button', { name: /^New Delhi\b/ }).click();
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await goToOverview(page);
  await navigate(page, 'Career');
  await expect(page.getByRole('heading', { name: 'Your Career Outlook' })).toBeVisible();
  await expect(page.locator('#career-pathways')).toContainText(/PARTIAL|UNAVAILABLE|NOT_IDENTIFIED|CONDITIONAL|INSUFFICIENT_DATA|UNRESOLVED/i);
});

test('E08-S13 Wealth-only partial evidence remains visible without requiring Career conclusions', async ({ page }) => {
  await openApp(page);
  await openBirthDialog(page);
  // J2000 Astronomical Epoch values (previously a preset test profile)
  await page.getByPlaceholder('e.g. CoreAstro Test Vector 1').fill('J2000 Epoch');
  await page.getByLabel('Birth date and time').fill('2000-01-01T12:00');
  await page.locator('#birth-time-zone').fill('UTC');
  await page.getByPlaceholder('e.g. 23.1793').fill('51.4769');
  await page.getByPlaceholder('e.g. 75.7849').fill('0.0005');
  await page.getByRole('dialog').locator('select').selectOption('LAHIRI');
  // Fill place last: autocomplete results may overlay fields below it.
  await page.getByPlaceholder('e.g. Ujjain, Muzaffarpur, London...').fill('Greenwich, London, UK');
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await goToOverview(page);
  await navigate(page, 'Wealth');
  await expect(page.getByRole('heading', { name: 'Wealth & Financial Prosperity' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hora (D2) Divisional Alignment' })).toBeVisible();
  await expect(page.getByText(/D2 calculation and interpretation have not passed independent validation/)).toBeVisible();
});

test('E08-S14 selected-period AI status is surfaced without replacing deterministic analysis', async ({ page }) => {
  await openApp(page);
  await selectPeriodByRelation(page, 'Current');
  await expect(page.getByText('Selected Period Analysis', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Technical evidence' }).click();
  await expect(page.getByText('AI explanation status')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/AI provider|Success|Partial|Error|Unavailable/).first()).toBeVisible();
  const selectedPeriodAi = page.getByTestId('ai-explanation-status-axes').last();
  await expect(selectedPeriodAi).toHaveAttribute('data-task', 'SELECTED_PERIOD_ANALYSIS');
  await expect(selectedPeriodAi).toContainText('Provider execution');
  await expect(selectedPeriodAi).toContainText('Structured output and evidence resolution');
  await expect(selectedPeriodAi).toContainText('Deterministic analysis');
  await expect(page.getByText(/AI provider:/).last()).toBeVisible();
  await expect(page.getByText('Selected Period Analysis', { exact: true })).toBeVisible();
});

test('E08-S15 saved chart profiles survive reload and can be restored', async ({ page }) => {
  await openApp(page);
  await openBirthDialog(page);
  await page.getByPlaceholder('e.g. CoreAstro Test Vector 1').fill('E08 Persistent Profile');
  await page.getByRole('checkbox', { name: /save as chart profile/i }).check();
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await goToOverview(page);

  await page.reload();
  await openBirthDialog(page);
  await page.getByRole('button', { name: 'E08 Persistent Profile', exact: true }).click();
  await expect(page.getByPlaceholder('e.g. CoreAstro Test Vector 1')).toHaveValue('E08 Persistent Profile');
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await goToOverview(page);
});

test('E08-S16 share-link recipient preview requires explicit load before replacing chart inputs', async ({ page }) => {
  // v1 payload: { version: 1, dateTimeStr: '2024-05-15T12:00:00Z', timeZone: 'UTC',
  //   latitude: 23.1793, longitude: 75.7849, ayanamsa: 'LAHIRI' } (default chart)
  const shareUrl = '/#chart=v1.eyJ2ZXJzaW9uIjoxLCJkYXRlVGltZVN0ciI6IjIwMjQtMDUtMTVUMTI6MDA6MDBaIiwidGltZVpvbmUiOiJVVEMiLCJsYXRpdHVkZSI6MjMuMTc5MywibG9uZ2l0dWRlIjo3NS43ODQ5LCJheWFuYW1zYSI6IkxBSElSSSJ9';
  const recipient = await page.context().newPage();
  await recipient.goto(shareUrl);
  await expect(recipient.getByText(/A shared chart is available to load/)).toBeVisible({ timeout: 120_000 });
  await recipient.getByRole('button', { name: 'Load shared chart inputs' }).click();
  const recipientHeading = recipient.getByRole('heading', { name: 'Unified Life Domain Analysis' });
  await expect(recipientHeading).toBeVisible({ timeout: 120_000 });
  await recipient.close();
});

test('E08-S17 canonical chart and report JSON export produces a validated download', async ({ page }) => {
  await openApp(page);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export chart and report JSON' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/-chart-export\.json$/);
  await expect(page.getByText('Validated chart JSON download initiated.')).toBeVisible();
});

test('E08-S18 Detailed Analysis includes the canonical Career and Wealth product report', async ({ page }) => {
  await openApp(page);
  await navigate(page, 'Detailed Analysis');
  await expect(page.getByRole('heading', { name: 'Career & Wealth Analysis' })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('region', { name: 'Career — C11 conclusion' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Wealth — CW-05 conclusion' })).toBeVisible();
  const report = page.getByTestId('product-analysis-report');
  const aiExplanation = page.getByTestId('product-ai-explanation');
  await expect(aiExplanation).toBeVisible({ timeout: 60_000 });
  await expect(aiExplanation).toHaveAttribute('data-analysis-id', await report.getAttribute('data-analysis-id'));
  await expect(aiExplanation.getByTestId('ai-explanation-status-axes'))
    .toHaveAttribute('data-task', 'LIFE_ANALYSIS_EXPLANATION');
  await expect(aiExplanation.getByTestId('ai-explanation-status-axes'))
    .toContainText('Provider execution');
  await expect(aiExplanation.getByTestId('ai-explanation-status-axes'))
    .toContainText('Structured output and evidence resolution');
  await expect(aiExplanation.getByTestId('ai-explanation-status-axes'))
    .toContainText('Deterministic analysis');
  await expect(aiExplanation).toContainText(/AI provider:/);
});

test('E08-EXTRA-02 out-of-range birth coordinates are blocked and can be corrected', async ({ page }) => {
  await openApp(page);
  await openBirthDialog(page);
  const latitude = page.getByPlaceholder('e.g. 23.1793');
  await latitude.fill('100');
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await expect(page.getByRole('dialog', { name: 'Calculate Horoscope & Positions' })).toBeVisible();
  await expect(page.getByText(/Latitude must be between -90 and 90/)).toBeVisible();
  await latitude.fill('23.1793');
  await page.getByRole('button', { name: 'Calculate Chart' }).click();
  await goToOverview(page);
});

test('E08-S19 analysis AI explanation stays subordinate and exposes provider metadata', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Explain This Result' }).click();
  await expect(page.getByText('AI Explanation').first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('heading', { name: 'Unified Life Domain Analysis' })).toBeVisible();
  await page.getByRole('button', { name: 'Generate explanation' }).click();
  const explanationAxes = page.getByTestId('ai-explanation-status-axes').last();
  await expect(explanationAxes).toHaveAttribute('data-task', 'CHART_SYNTHESIS');
  await expect(explanationAxes).toHaveAttribute('data-provider-outcome', 'SUCCESS');
  await expect(explanationAxes).toContainText('Provider execution');
  await expect(explanationAxes).toContainText('Structured output and evidence resolution');
  await expect(explanationAxes).toContainText('Deterministic analysis');
  const experience = page.getByTestId('ai04-explanation-experience').last();
  await experience.getByText(/technical details/i).click();
  await expect(experience.getByTestId('ai04-claim-validation')).toHaveAttribute('data-outcome', 'PASS');
  await expect(experience.getByTestId('ai04-accepted-claims')).toHaveText(/^[1-9]\d*$/);
  await expect(experience.getByTestId('ai04-explanation-text')).toBeVisible();
  await expect(experience.getByTestId('ai04-explanation-text')).not.toBeEmpty();
  const providerMetadata = page.getByTestId('ai-explanation-provider-metadata').last();
  await expect(providerMetadata).toHaveAttribute('data-provider-id', 'local-vedic-rules');
  await expect(providerMetadata).toHaveAttribute('data-provider-kind', 'LOCAL_RULES');
  await expect(providerMetadata).toHaveAttribute('data-routing-mode', 'LOCAL_ONLY');
});
