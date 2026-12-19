const { readFile } = require('node:fs/promises');
const { test, expect } = require('@playwright/test');

const base = process.env.HAIS_TEST_URL || 'http://localhost:4000/hais/operar/';

test('HAIS home embeds the same persistent PAPER portfolio without broker orders', async ({ page }) => {
  await page.route('https://s3.tradingview.com/**', route => route.abort());
  await page.route('https://api.coingecko.com/**', route => route.abort());
  const writes = [];
  page.on('request', request => {
    if (request.method() !== 'GET') writes.push(request.url());
  });
  await page.goto(new URL('../', base).href);
  await expect(page.getByRole('heading', { name: 'Tu simulación PAPER' })).toBeVisible();
  const terminal = page.frameLocator('#paper-terminal');
  await expect(terminal.locator('#position-count')).toHaveText('0 abiertas');
  page.on('dialog', dialog => dialog.accept());
  await terminal.getByRole('button', { name: 'Registrar compra PAPER' }).click();
  await expect(terminal.locator('#positions-body')).toContainText('AAPL');
  await expect(terminal.locator('#position-count')).toHaveText('1 abiertas');
  await page.reload();
  await expect(terminal.locator('#position-count')).toHaveText('1 abiertas');
  await page.goto(base);
  await expect(page.locator('#position-count')).toHaveText('1 abiertas');
  expect(writes).toEqual([]);
});

test.beforeEach(async ({ page }) => {
  await page.route('**/api/hais/**', route => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ detail: 'Gateway not configured in test' })
  }));
  await page.goto(base);
  await page.evaluate(() => localStorage.removeItem('hais-paper-terminal-v1'));
  await page.reload();
});

test('HAIS shows synthetic values and records PAPER buy/sell locally', async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await expect(page.getByRole('heading', { name: /Operativa y valores/ })).toBeVisible();
  await expect(page.getByText('SYNTHETIC / MANUAL')).toBeVisible();
  await expect(page.locator('#api-status')).toHaveText('API no disponible desde esta web');
  await expect(page.locator('#position-count')).toHaveText('0 abiertas');

  await page.locator('#quantity').fill('2');
  await page.getByRole('button', { name: 'Registrar compra PAPER' }).click();
  await expect(page.locator('#position-count')).toHaveText('1 abiertas');
  await expect(page.locator('#positions-body')).toContainText('AAPL');
  await expect(page.locator('#trades-body')).toContainText('BUY');

  await page.reload();
  await expect(page.locator('#position-count')).toHaveText('1 abiertas');
  await page.locator('#side').selectOption('SELL');
  await page.locator('#quantity').fill('2');
  await page.getByRole('button', { name: 'Registrar venta PAPER' }).click();
  await expect(page.locator('#position-count')).toHaveText('0 abiertas');
  await expect(page.locator('#trades-body')).toContainText('SELL');
});

test('Stop switch blocks PAPER buys and does not attempt backend orders', async ({ page }) => {
  await page.getByRole('button', { name: 'Activar parada de compras' }).click();
  await expect(page.locator('#order-button')).toBeDisabled();
  await expect(page.locator('#halt-status')).toContainText('PARADA ACTIVA');
  await page.locator('#side').selectOption('SELL');
  await expect(page.locator('#order-button')).toBeEnabled();
  await page.locator('#side').selectOption('BUY');
  await page.getByRole('button', { name: 'Reactivar compras PAPER' }).click();
  await expect(page.locator('#order-button')).toBeEnabled();
});

test('Gateway estimates only and never receives local buy/sell orders', async ({ page }) => {
  await page.unroute('**/api/hais/**');
  const called = [];
  await page.route('**/api/hais/**', async route => {
    const request = route.request(), url = new URL(request.url()), path = url.pathname;
    called.push({ method: request.method(), path });
    if (path.endsWith('/health')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":"ok","mode":"PAPER"}' });
    if (path.endsWith('/v1/capabilities')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"mode":"PAPER","live_trading_enabled":false,"broker_connections":false,"orders_persisted":false}' });
    if (path.endsWith('/v1/paper/estimate')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"mode":"PAPER","symbol":"AAPL","quantity":1,"notional":184.25,"executed":false,"persisted":false}' });
    return route.fulfill({ status: 404 });
  });
  page.on('dialog', dialog => dialog.accept());
  await page.locator('#refresh-api').click();
  await expect(page.locator('#api-status')).toContainText('HAIS disponible');
  await page.locator('#estimate').click();
  await expect(page.locator('#feedback')).toContainText('executed=false, persisted=false');
  await page.locator('#order-button').click();
  await expect(page.locator('#position-count')).toHaveText('1 abiertas');
  expect(called.filter(call => call.method === 'POST').map(call => call.path)).toEqual(['/api/hais/v1/paper/estimate']);
  expect(called.some(call => call.path.includes('/orders'))).toBe(false);
});

test('PAPER requires confirmation and calculates unrealized and realized P/L', async ({ page }) => {
  const decisions = [false, true, false, true];
  const confirmations = [];
  const writes = [];
  page.on('request', request => {
    if (request.method() !== 'GET') writes.push(request.url());
  });
  page.on('dialog', async dialog => {
    confirmations.push(dialog.message());
    if (decisions.shift()) await dialog.accept();
    else await dialog.dismiss();
  });
  const price = async (value) => {
    await page.locator('#quote-input').fill(String(value));
    await page.locator('#set-quote').click();
  };
  const submit = page.locator('#order-button');
  const pnl = page.locator('#pnl-value');

  await price(100);
  await page.locator('#quantity').fill('2');
  await submit.click();
  await expect(page.locator('#position-count')).toHaveText('0 abiertas');
  await expect(page.locator('#trades-body')).toContainText('Sin operaciones registradas');

  await submit.click();
  await expect(page.locator('#position-count')).toHaveText('1 abiertas');

  await price(80);
  await expect(pnl).toHaveText(/-40,00/);
  await expect(pnl).toHaveClass('loss');
  await price(120);
  await expect(pnl).toHaveText(/40,00/);
  await expect(pnl).toHaveClass('gain');

  await page.locator('#side').selectOption('SELL');
  await submit.click();
  await expect(page.locator('#position-count')).toHaveText('1 abiertas');
  await expect(page.locator('#trades-body tr')).toHaveCount(1);

  await submit.click();
  await expect(page.locator('#position-count')).toHaveText('0 abiertas');
  await expect(page.locator('#trades-body tr')).toHaveCount(2);
  await price(80);
  await page.reload();
  await expect(pnl).toHaveText(/40,00/);
  await expect(pnl).toHaveClass('gain');
  expect(confirmations).toEqual([
    expect.stringContaining('COMPRA PAPER LOCAL'), expect.stringContaining('COMPRA PAPER LOCAL'),
    expect.stringContaining('VENTA PAPER LOCAL'), expect.stringContaining('VENTA PAPER LOCAL')
  ]);
  expect(writes).toEqual([]);
});

test('PAPER exports fictional local state and resets only after confirmation', async ({ page }) => {
  await expect(page.getByRole('link', { name: 'Trading 212 DEMO · solo lectura' }))
    .toHaveAttribute('href', /\/hais\/trading212\/$/);
  await expect(page.getByText('No se sincroniza entre dispositivos ni reproduce un modelo CFD.', { exact: false })).toBeVisible();

  const decisions = [true, false, true];
  page.on('dialog', async dialog => {
    if (decisions.shift()) await dialog.accept();
    else await dialog.dismiss();
  });
  await page.locator('#quote-input').fill('100');
  await page.locator('#set-quote').click();
  await page.locator('#quantity').fill('2');
  await page.locator('#order-button').click();
  await page.locator('#halt').click();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar JSON' }).click()
  ]);
  expect(download.suggestedFilename()).toBe('hais-paper-local.json');
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(exported.disclaimer).toContain('SIN ÓRDENES REALES');
  expect(exported).toMatchObject({
    cash: 9800,
    positions: { AAPL: { qty: 2, avg: 100 } },
    halted: true,
    trades: [expect.objectContaining({
      side: 'BUY', symbol: 'AAPL', qty: 2, price: 100,
      source: 'SYNTHETIC', mode: 'PAPER', executed_locally: true, executed_on_backend: false
    })]
  });

  const reset = page.getByRole('button', { name: 'Reiniciar toda la simulación' });
  await reset.click();
  await expect(page.locator('#position-count')).toHaveText('1 abiertas');
  await expect(page.locator('#halt-status')).toContainText('PARADA ACTIVA');

  await reset.click();
  await expect(page.locator('#feedback')).toContainText('Simulación reiniciada');
  await page.reload();
  await expect(page.locator('#position-count')).toHaveText('0 abiertas');
  await expect(page.locator('#trades-body')).toContainText('Sin operaciones registradas');
  await expect(page.locator('#order-button')).toBeEnabled();
  await expect(page.locator('#quote-input')).toHaveValue('184.25');
  expect(decisions).toEqual([]);
});
