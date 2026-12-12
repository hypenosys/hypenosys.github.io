const { test, expect } = require('@playwright/test');

const base = process.env.HAIS_MARKETS_TEST_URL || 'http://localhost:4000/hais/';

test.beforeEach(async ({ page }) => {
  // Do not call a real commercial quote source from CI.
  await page.route('https://s3.tradingview.com/**', route => route.abort());
});

test('market overview exposes actual provider instruments, no manufactured quotes', async ({ page }) => {
  await page.route('https://api.coingecko.com/**', route => route.fulfill({ status: 429, body: 'Rate limit' }));
  await page.goto(base);
  await expect(page.getByRole('heading', { name: /Lee el mercado/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cobertura del observatorio' })).toBeVisible();
  await expect(page.locator('a[data-pick="SSE:000300"]')).toContainText('CSI 300');
  await expect(page.locator('a[data-pick="BME:IBC"]')).toContainText('IBEX 35');
  await expect(page.getByRole('button', { name: 'APE / USD' })).toBeVisible();
  await expect(page.locator('#crypto-status')).toContainText('Sin cotización comprobada');
  await expect(page.locator('#crypto-body')).toContainText('Datos no disponibles');
  await expect(page.getByRole('link', { name: 'Operativa PAPER' })).toHaveAttribute('href', /\/hais\/operar\//);
});

test('selected market updates provider link and instrument title', async ({ page }) => {
  await page.route('https://api.coingecko.com/**', route => route.fulfill({ status: 429, body: 'Rate limit' }));
  await page.goto(base);
  await page.getByRole('button', { name: 'IBEX 35' }).click();
  await expect(page.locator('#selected-name')).toHaveText('IBEX 35');
  await expect(page.locator('#provider-link')).toHaveAttribute('href', 'https://www.tradingview.com/symbols/BME-IBC/');
  await page.getByRole('button', { name: 'US 10Y' }).click();
  await expect(page.locator('#selected-detail')).toContainText('TIR bonos soberanos');
  await page.getByRole('button', { name: 'APE / USD' }).click();
  await expect(page.locator('#selected-name')).toHaveText('ApeCoin / USD');
  await expect(page.locator('#provider-link')).toHaveAttribute('href', 'https://www.tradingview.com/symbols/COINBASE-APEUSD/');
});

test('CoinGecko actual-shaped provider response is attributed and time-stamped', async ({ page }) => {
  const now = Math.floor(Date.now() / 1000);
  await page.route('https://api.coingecko.com/**', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({
      bitcoin: { usd: 50234.52, usd_24h_change: -1.25, last_updated_at: now },
      ethereum: { usd: 3210.25, usd_24h_change: 2.5, last_updated_at: now },
      solana: { usd: 120.45, usd_24h_change: 0.54, last_updated_at: now },
      apecoin: { usd: 0.113625, usd_24h_change: -1.27, last_updated_at: now }
    })
  }));
  await page.goto(base);
  await expect(page.locator('#crypto-status')).toContainText('Datos reales recibidos de CoinGecko');
  await expect(page.locator('#crypto-body')).toContainText('Bitcoin');
  await expect(page.locator('#crypto-body')).toContainText('Ethereum');
  await expect(page.locator('#crypto-body')).toContainText('Solana');
  await expect(page.locator('#crypto-body')).toContainText('ApeCoin');
  await expect(page.locator('#crypto-body')).toContainText('0,113625');
});

test('Stale provider quote is rejected instead of shown as current', async ({ page }) => {
  const old = Math.floor(Date.now() / 1000) - 86400;
  await page.route('https://api.coingecko.com/**', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({
      bitcoin: { usd: 1, usd_24h_change: 1, last_updated_at: old },
      ethereum: { usd: 1, usd_24h_change: 1, last_updated_at: old },
      solana: { usd: 1, usd_24h_change: 1, last_updated_at: old },
      apecoin: { usd: 0.1, usd_24h_change: 1, last_updated_at: old }
    })
  }));
  await page.goto(base);
  await expect(page.locator('#crypto-status')).toContainText('Cotización caducada');
  await expect(page.locator('#crypto-body')).toContainText('Datos no disponibles');
});


test('future-dated CoinGecko quote is rejected rather than displayed', async ({ page }) => {
  const now = Math.floor(Date.now() / 1000);
  const future = now + 3600;
  const quotes = Object.fromEntries(['bitcoin', 'ethereum', 'solana', 'apecoin'].map(id => [
    id, { usd: 98765.43, usd_24h_change: 1.5, last_updated_at: id === 'apecoin' ? future : now }
  ]));
  await page.route('https://api.coingecko.com/**', route => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(quotes)
  }));
  await page.goto(base);
  await expect(page.locator('#crypto-status')).toContainText('Cotización caducada');
  await expect(page.locator('#crypto-body')).toContainText('Datos no disponibles');
  await expect(page.locator('#crypto-body')).not.toContainText('98.765');
});

test('incomplete CoinGecko response never becomes a verified price', async ({ page }) => {
  const now = Math.floor(Date.now() / 1000);
  const quotes = Object.fromEntries(['bitcoin', 'ethereum', 'solana', 'apecoin'].map(id => [
    id, { usd: 98765.43, usd_24h_change: 1.5, last_updated_at: now }
  ]));
  delete quotes.ethereum.usd_24h_change;
  await page.route('https://api.coingecko.com/**', route => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(quotes)
  }));
  await page.goto(base);
  await expect(page.locator('#crypto-status')).toContainText('Sin cotización comprobada');
  await expect(page.locator('#crypto-body')).toContainText('Datos no disponibles');
  await expect(page.locator('#crypto-body')).not.toContainText('98.765');
});

test('HAIS gateway accepts only attributed four-coin USD observations (offline fixture)', async ({ page }) => {
  const observed_at = new Date().toISOString();
  const quotes = [
    ['BTC', 'Bitcoin', 50234.52], ['ETH', 'Ethereum', 3210.25],
    ['SOL', 'Solana', 120.45], ['APE', 'ApeCoin', 0.113625]
  ].map(([symbol, name, value]) => ({
    symbol, name, value, currency: 'USD', change_24h_pct: 1.5,
    observed_at, source: 'CoinGecko', kind: 'provider-price'
  }));
  await page.route('**/api/hais/v1/market/crypto', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ mode: 'OBSERVE', source: 'CoinGecko', quotes })
  }));
  await page.route('https://api.coingecko.com/**', route => route.fulfill({ status: 429, body: 'Rate limit' }));
  await page.goto(base);
  await expect(page.locator('#crypto-status')).toContainText('Datos reales recibidos de HAIS / CoinGecko');
  await expect(page.locator('#crypto-body')).toContainText('ApeCoin');
  await expect(page.locator('#crypto-body')).toContainText('0,113625');
});

test('unattributed HAIS crypto is rejected, never shown as verified price', async ({ page }) => {
  const observed_at = new Date().toISOString();
  const quotes = ['BTC', 'ETH', 'SOL', 'APE'].map(symbol => ({
    symbol, value: 123.45, currency: 'USD', change_24h_pct: 0,
    observed_at, source: symbol === 'APE' ? 'synthetic' : 'CoinGecko', kind: 'provider-price'
  }));
  await page.route('**/api/hais/v1/market/crypto', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ mode: 'OBSERVE', source: 'CoinGecko', quotes })
  }));
  await page.route('https://api.coingecko.com/**', route => route.fulfill({ status: 429, body: 'Rate limit' }));
  await page.goto(base);
  await expect(page.locator('#crypto-status')).toContainText('Sin cotización comprobada');
  await expect(page.locator('#crypto-body')).toContainText('Datos no disponibles');
  await expect(page.locator('#crypto-body')).not.toContainText('123,45');
});

test('FRED gateway accepts recent daily observations, never execution prices', async ({ page }) => {
  const observation_date = new Date().toISOString().slice(0, 10);
  await page.route('**/api/hais/v1/market/treasury', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({
      mode: 'OBSERVE', source: 'FRED',
      quotes: ['DGS2', 'DGS10'].map((symbol, i) => ({
        symbol, value: 4.1 + i / 10, unit: 'percent_yield',
        change_previous_bps: 2, observation_date, source: 'FRED / US Treasury'
      }))
    })
  }));
  await page.route('https://api.coingecko.com/**', route => route.fulfill({ status: 429, body: 'Rate limit' }));
  await page.goto(base);
  await expect(page.locator('#treasury-status')).toContainText('Dato validado de HAIS / FRED');
  await expect(page.locator('#treasury-body')).toContainText('DGS2');
  await expect(page.locator('#treasury-body')).toContainText('DGS10');
});

test('future FRED observation is rejected without fabricated fallback', async ({ page }) => {
  const future = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  await page.route('**/api/hais/v1/market/treasury', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({
      mode: 'OBSERVE', source: 'FRED',
      quotes: ['DGS2', 'DGS10'].map(symbol => ({
        symbol, value: 99.9, unit: 'percent_yield',
        change_previous_bps: 2, observation_date: future, source: 'FRED / US Treasury'
      }))
    })
  }));
  await page.route('https://api.coingecko.com/**', route => route.fulfill({ status: 429, body: 'Rate limit' }));
  await page.goto(base);
  await expect(page.locator('#treasury-status')).toContainText('Gateway no conectado o fuente no disponible');
  await expect(page.locator('#treasury-body')).toContainText('Sin lectura FRED disponible');
  await expect(page.locator('#treasury-body')).not.toContainText('99.900');
});

test('stale FRED gateway yields are rejected without presenting a fabricated rate', async ({ page }) => {
  const observation_date = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
  await page.route('**/api/hais/v1/market/treasury', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({
      mode: 'OBSERVE', source: 'FRED',
      quotes: ['DGS2', 'DGS10'].map(symbol => ({
        symbol, value: 99.9, unit: 'percent_yield',
        change_previous_bps: 2, observation_date, source: 'FRED / US Treasury'
      }))
    })
  }));
  // Offline fixture: no actual provider prices, and no stale yields displayed.
  await page.route('https://api.coingecko.com/**', route => route.fulfill({ status: 429, body: 'Rate limit' }));
  await page.goto(base);
  await expect(page.locator('#treasury-status')).toContainText('Gateway no conectado o fuente no disponible');
  await expect(page.locator('#treasury-body')).toContainText('Sin lectura FRED disponible');
  await expect(page.locator('#treasury-body')).not.toContainText('99.900');
});

test('stale HAIS gateway crypto is not shown as current even with valid attribution', async ({ page }) => {
  const observed_at = new Date(Date.now() - 86400000).toISOString();
  const quotes = [
    ['BTC', 'Bitcoin'], ['ETH', 'Ethereum'],
    ['SOL', 'Solana'], ['APE', 'ApeCoin']
  ].map(([symbol, name]) => ({
    symbol, name, value: 98765.4321, currency: 'USD',
    change_24h_pct: 1.5, observed_at, source: 'CoinGecko',
    kind: 'provider-price'
  }));
  await page.route('**/api/hais/v1/market/crypto', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ mode: 'OBSERVE', source: 'CoinGecko', quotes })
  }));
  // No live upstream in CI: the stale gateway must never become a verified quote.
  await page.route('https://api.coingecko.com/**', route => route.fulfill({ status: 429, body: 'Rate limit' }));
  await page.goto(base);
  await expect(page.locator('#crypto-status')).toContainText('Cotización caducada');
  await expect(page.locator('#crypto-body')).toContainText('Datos no disponibles');
  await expect(page.locator('#crypto-body')).not.toContainText('98.765');
});

test('Spanish sovereign debt has an independent attributed widget and selectable maturities', async ({ page }) => {
  await page.route('**/api/hais/v1/market/**', route => route.fulfill({ status: 404, body: 'Unavailable' }));
  await page.route('https://api.coingecko.com/**', route => route.fulfill({ status: 429, body: 'Rate limit' }));
  await page.goto(base);
  const section = page.locator('#treasury-es');
  await expect(section.getByRole('heading')).toContainText('España');
  await expect(section).toContainText('PROVEEDOR EXTERNO');
  await expect(section.getByRole('link', { name: 'series oficiales del Banco de España' })).toHaveAttribute('href', 'https://datos.bde.es/datos/es/datasets/000/035.html');
  const config = JSON.parse(await section.locator('#spain-bond-widget').textContent());
  expect(config.tabs[0].symbols.map(x => x.s)).toEqual(["TVC:ES03MY","TVC:ES06MY","TVC:ES09MY","TVC:ES01Y","TVC:ES02Y","TVC:ES03Y","TVC:ES05Y","TVC:ES10Y","TVC:ES15Y","TVC:ES30Y"]);
  for (const { s } of config.tabs[0].symbols) {
    await section.locator('[data-pick="' + s + '"]').click();
    await expect(page.locator('#selected-detail')).toContainText(s);
    await expect(page.locator('#provider-link')).toHaveAttribute('href', 'https://www.tradingview.com/symbols/' + s.replace(':', '-') + '/');
  }
  await expect(page.locator('#treasury-status')).toContainText('HTTP 404');
  await expect(section).toContainText('no suministra datos numéricos a HAIS');
});

const bdeSymbols=["DPUDTES00U7","DPUG0B1F0ZN","DPUG0B1F0ZO","DPUG0B1F0ZP","DPUG0B1F0ZQ","DPUG0B1F0ZR","DPUDNBBN308","DPUG0B1F0ZPD"];
function bdeFixture(){
 const now=Date.now(),day=n=>new Date(now-n*86400000).toISOString().slice(0,10);
 return {mode:'OBSERVE',source:'Banco de España',retrieved_at:new Date(now).toISOString(),quotes:bdeSymbols.map(symbol=>({
 symbol,source:'Banco de España',unit:symbol==='DPUG0B1F0ZPD'?'percentage_points':'percent_yield',kind:symbol==='DPUG0B1F0ZPD'?'daily-spread':'daily-yield',value:symbol==='DPUG0B1F0ZPD'?0.546:3.721,change_previous_bps:0.4,observation_date:day(1),previous_observation_date:day(2)
 }))};
}
test('BdE observations show explicit dates, official spread in bp and source independent from FRED',async({page})=>{
 await page.route('**/api/hais/v1/market/treasury',r=>r.fulfill({status:404}));
 await page.route('**/api/hais/v1/market/treasury/es',r=>r.fulfill({json:bdeFixture()}));
 await page.route('https://api.coingecko.com/**',r=>r.fulfill({status:429}));
 await page.goto(base);
 await expect(page.locator('#bde-status')).toContainText('Datos recibidos de HAIS / Banco de España');
 await expect(page.locator('#bde-body tr')).toHaveCount(8);
 await expect(page.locator('#bde-body')).toContainText('54.6 pb');
 await expect(page.locator('#bde-body')).toContainText('3.721 %');
 await expect(page.locator('#treasury-status')).toContainText('HTTP 404');
});
for(const fault of ['http404','missing','duplicate','stale','future','wrongUnit','oldRetrieval']){
 test('BdE rejects '+fault+' without invented values',async({page})=>{
  const data=bdeFixture();
  if(fault==='missing')data.quotes.pop();
  if(fault==='duplicate')data.quotes[7].symbol=data.quotes[0].symbol;
  if(fault==='stale')data.quotes[0].observation_date=new Date(Date.now()-12*86400000).toISOString().slice(0,10);
  if(fault==='future')data.quotes[0].observation_date=new Date(Date.now()+86400000).toISOString().slice(0,10);
  if(fault==='wrongUnit')data.quotes[7].unit='percent_yield';
  if(fault==='oldRetrieval')data.retrieved_at=new Date(Date.now()-3600000).toISOString();
  await page.route('**/api/hais/v1/market/treasury/es',r=>fault==='http404'?r.fulfill({status:404}):r.fulfill({json:data}));
  await page.route('https://api.coingecko.com/**',r=>r.fulfill({status:429}));
  await page.goto(base);
  await expect(page.locator('#bde-body')).toContainText('Sin lectura BdE disponible');
  await expect(page.locator('#bde-body')).not.toContainText('3.721');
 });
}
