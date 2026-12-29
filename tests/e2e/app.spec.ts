import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { strToU8, zipSync } from 'fflate';

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.goto('/');
  await expect(heading(page)).toHaveText('12 lines to read twice');
});

const heading = (page: Page) => page.getByRole('region', { name: 'Summary' }).getByRole('heading');
const contract = (page: Page) => page.getByRole('article', { name: 'Contract' });
const upload = (page: Page, name: string, mimeType: string, buffer: Buffer) =>
  page.getByLabel('Contract file').setInputFiles({ name, mimeType, buffer });

test('opens with a contract that has already been scanned', async ({ page }) => {
  await expect(contract(page).getByText('The joining fee is non-refundable.')).toBeVisible();
  await expect(contract(page).getByRole('heading', { name: 'No money back' })).toBeVisible();
  await expect(page.getByText('This is not legal advice.')).toBeVisible();
  expect(problems).toEqual([]);
});

test('switches between the samples', async ({ page }) => {
  await page.getByRole('button', { name: 'Job offer' }).click();
  await expect(contract(page).getByRole('heading', { name: /elsewhere/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Job offer' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('hides one kind of clause and shows it again', async ({ page }) => {
  const money = page.getByRole('button', { name: /Can cost you money/ });
  const note = contract(page).getByRole('heading', { name: 'No money back' });
  await money.click();
  await expect(note).toBeHidden();
  await money.click();
  await expect(note).toBeVisible();
});

test('reads pasted text', async ({ page }) => {
  await page.getByRole('button', { name: 'or paste the text' }).click();
  await page.getByLabel('Text').fill('Your plan will automatically renew every single year.');
  await page.getByRole('button', { name: 'Scan it' }).click();
  await expect(heading(page)).toHaveText('1 line to read twice');
  await expect(contract(page).locator('mark')).toHaveText(/automatically renew/);
});

test('shows pasted code as plain text', async ({ page }) => {
  await page.getByRole('button', { name: 'or paste the text' }).click();
  await page.getByLabel('Text').fill('<img src=x onerror="document.title=1"> <b>hello</b>');
  await page.getByRole('button', { name: 'Scan it' }).click();
  await expect(heading(page)).toHaveText('Nothing lit up');
  await expect(contract(page)).toContainText('<b>hello</b>');
  await expect(page).toHaveTitle(/Fine Print/);
});

test('reads a PDF', async ({ page, browser }) => {
  const printer = await browser.newPage();
  await printer.setContent(
    `<body style="width:300px;font:14px serif"><h1>Lease</h1>
     <p>The Landlord may enter the property at any time without notice to the Tenant.</p>
     <p style="break-before:page">The deposit is non-refundable in every case and for everyone.</p>`,
  );
  const pdf = await printer.pdf();
  await printer.close();
  await upload(page, 'lease.pdf', 'application/pdf', pdf);
  await expect(contract(page)).toContainText('at any time without notice to the Tenant.');
  await expect(contract(page).getByRole('heading', { name: 'They can come in' })).toBeVisible();
  await expect(contract(page).getByRole('heading', { name: 'No money back' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('reads a Word file', async ({ page }) => {
  const xml = `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
    <w:p><w:r><w:t>Offer &amp; terms</w:t></w:r></w:p>
    <w:p><w:r><w:t xml:space="preserve">You must repay all </w:t></w:r><w:r><w:t>training costs if you leave.</w:t></w:r></w:p>
  </w:body></w:document>`;
  const file = Buffer.from(zipSync({ 'word/document.xml': strToU8(xml) }));
  await upload(page, 'offer.docx', 'application/zip', file);
  await expect(contract(page)).toContainText('Offer & terms');
  await expect(contract(page).locator('mark')).toHaveText(
    'You must repay all training costs if you leave.',
  );
});

test('explains a file that cannot be read, and keeps the last contract', async ({ page }) => {
  await upload(page, 'broken.pdf', 'application/pdf', Buffer.from('not a pdf at all'));
  await expect(page.getByRole('alert')).toHaveText('This PDF is damaged or cannot be read.');
  await expect(heading(page)).toHaveText('12 lines to read twice');
});

const reply = (text: string, stop = 'end_turn') => ({
  status: 200,
  headers: { 'access-control-allow-origin': '*' },
  json: {
    id: 'msg_1',
    type: 'message',
    role: 'assistant',
    model: 'claude-opus-5-6',
    content: [{ type: 'text', text }],
    stop_reason: stop,
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  },
});

async function askClaude(page: Page) {
  await page.getByRole('button', { name: 'Read deeper with Claude' }).click();
  await page.getByLabel('Anthropic API key').fill('test-key');
  await page.getByRole('button', { name: 'Send and read' }).click();
}

test('adds what Claude finds, but only with real quotes', async ({ page }) => {
  let sent: { model?: string; messages?: { content: string }[] } = {};
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      });
    }
    sent = route.request().postDataJSON();
    const rest = { means: 'Meaning.', ask: 'Question?', group: 'control' };
    return route.fulfill(
      reply(
        JSON.stringify({
          clauses: [
            { quote: 'Lockers are emptied every night.', title: 'Lockers are emptied', ...rest },
            { quote: 'Members must sell their car.', title: 'Invented', ...rest },
          ],
        }),
      ),
    );
  });
  await askClaude(page);
  await expect(contract(page).getByRole('heading', { name: 'Lockers are emptied' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('1 more were left out');
  await expect(page.getByText('Invented')).toHaveCount(0);
  expect(sent.model).toBe('claude-opus-5-6');
  expect(sent.messages?.[0]?.content).toContain('IRONLEAF');
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).toBe(
    '{}',
  );
});

test('says why Claude could not read it', async ({ page }) => {
  await page.route('https://api.anthropic.com/**', (route) =>
    route.fulfill({
      status: 401,
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      json: { type: 'error', error: { type: 'authentication_error', message: 'invalid' } },
    }),
  );
  await askClaude(page);
  await expect(page.getByRole('alert')).toHaveText('Anthropic did not accept this key.');
});

test('sends nothing anywhere unless asked', async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on('request', (request) => {
    const { origin, protocol } = new URL(request.url());
    if (protocol.startsWith('http') && origin !== baseURL) outside.push(request.url());
    if (request.method() !== 'GET') outside.push(request.url());
  });
  await page.reload();
  await upload(page, 'a.txt', 'text/plain', Buffer.from(`The fee is non-refundable for all. `));
  await expect(heading(page)).toHaveText('1 line to read twice');
  expect(outside).toEqual([]);
});

test('has no accessibility problems', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(heading(page)).toBeVisible();
  await page.waitForTimeout(200);
  const check = async () => (await new AxeBuilder({ page }).analyze()).violations;
  expect(await check()).toEqual([]);
  for (const name of ['How far to trust this', 'or paste the text', 'Read deeper with Claude']) {
    await page.getByRole('button', { name }).click();
    expect(await check()).toEqual([]);
    await page.getByRole('button', { name: 'Close' }).click();
  }
  const width = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(width).toBeLessThanOrEqual(0);
});
