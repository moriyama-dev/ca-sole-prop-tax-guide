/*
 * 動作確認 / Browser tests
 *
 *   cd tests && npm install && npx playwright install chromium firefox
 *   node run.js chromium                 このレポジトリの index.html を file:// で開いて確認
 *   node run.js firefox  <URL>           公開ページなど、指定した URL で確認
 *
 * 確認する内容: 外部への通信がゼロ、コンソールエラーなし、日英切り替え、合計と CPP の計算、コピー、
 * 書き出しと読み込みの往復（暗号化あり・なし）、全消去、貼り付けモード、照合、問題の報告と要望のリンク。
 * 入れる金額はすべてテスト用の作り物です。書き出したファイルは OS の一時フォルダに置きます。
 */
const pw = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const browserName = process.argv[2] || 'chromium';
const baseUrl = process.argv[3] || pathToFileURL(path.join(__dirname, '..', 'index.html')).href;

const results = [];
function record(name, ok, detail) { results.push({ name, ok, detail: detail || '' }); console.log((ok ? 'OK ' : 'NG ') + name + (detail ? '  — ' + detail : '')); }
async function check(name, fn) {
  try { const d = await fn(); record(name, true, typeof d === 'string' ? d : ''); }
  catch (e) { record(name, false, String(e && e.message || e).split('\n')[0]); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
function eq(a, b, label) { if (a !== b) throw new Error((label || 'value') + ': expected ' + JSON.stringify(b) + ' got ' + JSON.stringify(a)); }

(async () => {
  const browser = await pw[browserName].launch();
  const ctxOpts = { acceptDownloads: true, locale: 'en-CA' };
  const context = await browser.newContext(ctxOpts);
  if (browserName === 'chromium') { try { await context.grantPermissions(['clipboard-read', 'clipboard-write']); } catch (e) {} }
  const page = await context.newPage();

  const base = new URL(baseUrl);
  const baseDir = base.href.replace(/[^/]*$/, '');
  const requests = [];
  const external = [];
  const consoleErrors = [];
  page.on('request', (r) => {
    const u = r.url();
    requests.push(u);
    const same = u.startsWith(baseDir) || u.startsWith('data:') || u.startsWith('blob:');
    if (!same) external.push(u);
  });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') consoleErrors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));

  const out = (id) => page.locator('#out-' + id).innerText();
  const fillIn = async (id, v) => { await page.fill('#in-' + id, v); };
  const status = () => page.locator('#status').innerText();
  const lsDump = () => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  const ready = () => page.waitForSelector('#app[data-ready="true"]');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cstg-test-' + browserName + '-'));

  await page.goto(baseUrl);
  await ready();

  await check('page renders (items present)', async () => {
    const n = await page.locator('article.item').count();
    assert(n > 50, 'only ' + n + ' items');
    return n + ' items';
  });

  await check('disclaimer shown in Japanese and English', async () => {
    const txt = await page.locator('#disclaimer').innerText();
    assert(txt.includes('税務アドバイスではありません') && txt.includes('not tax advice'), 'missing');
    assert(txt.includes('最終責任') && txt.includes('responsible'), 'missing responsibility');
    assert(txt.includes('公認') && /affiliated/.test(txt), 'missing affiliation');
  });

  await check('CSP meta restricts connections', async () => {
    const c = await page.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content');
    assert(/default-src 'none'/.test(c) && /connect-src 'none'/.test(c) && /script-src 'self'/.test(c), c);
    const inline = await page.evaluate(() => Array.from(document.scripts).filter((s) => !s.src).length + document.querySelectorAll('style,[style],[onclick]').length);
    eq(inline, 0, 'inline scripts/styles');
  });

  await check('language switch ja <-> en', async () => {
    await page.click('#lang-en');
    eq(await page.evaluate(() => document.documentElement.lang), 'en', 'lang');
    assert((await page.locator('h1').innerText()).includes('Tax software entry guide'), 'en title');
    assert((await page.locator('#item-8521 h3').innerText()) === 'Advertising', 'en item');
    await page.click('#lang-ja');
    eq(await page.evaluate(() => document.documentElement.lang), 'ja', 'lang');
    assert((await page.locator('h1').innerText()).includes('申告ソフト入力ガイド'), 'ja title');
    eq(await page.locator('#item-8521 h3').innerText(), '広告宣伝費', 'ja item');
  });

  await check('year notice: 2026 shows "2025 values, recheck" / 2025 does not', async () => {
    eq(await page.inputValue('#year-select'), '2026', 'default year');
    const t26 = await page.locator('#year-notice').innerText();
    assert(t26.includes('2025 年分') && t26.includes('公開後に要確認'), 'notice text: ' + t26.slice(0, 80));
    const stale = await page.locator('#item-s8-10 .stale').innerText();
    assert(stale.includes('2025 年分の値です') && stale.includes('2026 年分は公開後に要確認'), stale);
    await page.selectOption('#year-select', '2025'); await ready();
    const t25 = await page.locator('#year-notice').innerText();
    assert(!t25.includes('要確認'), 'unexpected pending notice for 2025');
    eq(await page.locator('#item-s8-10 .stale').count(), 0, 'stale notes in 2025');
  });

  // ---- totals (tax year 2025) ----
  await check('totals: income, expenses, home office, net (2025)', async () => {
    await page.check('#gstMode-regular'); await ready();
    await fillIn('3A', '113,000'); await fillIn('3B', '13000');
    await fillIn('8521', '1000'); await fillIn('8523', '２００'); await fillIn('8810', '300.50');
    await fillIn('7A', '1200'); await fillIn('7B', '900'); await fillIn('7C', '600'); await fillIn('7G', '24000');
    eq(await out('3C'), '100,000.00', '3C'); eq(await out('8299'), '100,000.00', '8299');
    eq(await out('9368'), '1,500.50', '9368'); eq(await out('9369'), '98,499.50', '9369');
    eq(await out('7H'), '26,700.00', '7H');
    await page.fill('#pct-7I', '12.5');
    assert((await page.locator('#pct-suggest-7I').innerText()).includes('23,362.50'), 'suggest');
    await page.click('#pct-apply-7I');
    eq(await page.inputValue('#in-7I'), '23362.50', '7I');
    eq(await out('7J'), '3,337.50', '7J'); eq(await out('7P'), '3,337.50', '7P');
    eq(await out('9945'), '3,337.50', '9945'); eq(await out('9946'), '95,162.00', '9946');
    eq(await page.locator('#card-value-8299').innerText(), '$100,000.00', 'card 8299');
    eq(await page.locator('#card-value-9368').innerText(), '$1,500.50', 'card 9368');
    eq(await page.locator('#card-value-9946').innerText(), '$95,162.00', 'card 9946');
  });

  await check('CPP Schedule 8 Part 4 (2025, above both ceilings)', async () => {
    eq(await out('s8-6'), '9,900.00', 'L6'); eq(await out('s8-9'), '67,800.00', 'L9');
    eq(await out('s8-10'), '6,712.20', 'L10'); eq(await out('s8-11'), '1,356.00', 'L11'); eq(await out('s8-12'), '792.00', 'L12');
    eq(await out('s8-14'), '8,860.20', 'L14 (42100)'); eq(await out('s8-15'), '3,356.10', 'L15 (31000)'); eq(await out('s8-17'), '5,504.10', 'L17 (22200)');
    eq(await out('t1-42100'), '8,860.20', 'T1 42100');
  });

  await check('CPP worked example and published maximums (calc engine)', async () => {
    const r = await page.evaluate(() => {
      const TG = window.TG; const f = (c) => TG.calc.formatMoney(c, true);
      const mk = (net) => ({ values: { '3A': String(net) }, settings: { incomeType: 'professional', gstMode: 'none' } });
      const a = TG.calc.evaluate(mk(50000), 2025);
      const b = TG.calc.evaluate(mk(500000), 2026);
      const c = TG.calc.evaluate(mk(500000), 2025);
      const d = TG.calc.evaluate(mk(3000), 2025);
      const pub = (y, k) => Math.round(TG.rates.years[y].cpp[k].value * 100);
      return {
        ex42100: f(a.value('s8-14')), ex31000: f(a.value('s8-15')), ex22200: f(a.value('s8-17')),
        max26: b.value('s8-10') + b.value('s8-11'), pub26: pub(2026, 'publishedMaxBaseAndFirst'), cpp2_26: b.value('s8-12'), pubCpp2_26: pub(2026, 'publishedMaxSecond'),
        max25: c.value('s8-10') + c.value('s8-11'), pub25: pub(2025, 'publishedMaxBaseAndFirst'), cpp2_25: c.value('s8-12'), pubCpp2_25: pub(2025, 'publishedMaxSecond'),
        low: f(d.value('s8-14'))
      };
    });
    eq(r.ex42100, '5533.50', 'example 42100'); eq(r.ex31000, '2301.75', 'example 31000'); eq(r.ex22200, '3231.75', 'example 22200');
    eq(r.max26, r.pub26, '2026 max base+first vs CRA published'); eq(r.cpp2_26, r.pubCpp2_26, '2026 CPP2 max vs CRA published');
    eq(r.max25, r.pub25, '2025 max base+first vs CRA published'); eq(r.cpp2_25, r.pubCpp2_25, '2025 CPP2 max vs CRA published');
    eq(r.low, '0.00', 'below basic exemption');
    return '2026 max ' + (r.max26 / 100) + ' + CPP2 ' + (r.cpp2_26 / 100);
  });

  await check('home office capped by net income, remainder carried forward', async () => {
    const r = await page.evaluate(() => {
      const TG = window.TG; const f = (c) => TG.calc.formatMoney(c, true);
      const e = TG.calc.evaluate({ values: { '3A': '2000', '7A': '1200', '7B': '900', '7C': '600', '7G': '24000', '7I': '23362.50' }, settings: { incomeType: 'business', gstMode: 'none' } }, 2025);
      const loss = TG.calc.evaluate({ values: { '3A': '1000', '8521': '1500', '7A': '500' }, settings: { incomeType: 'business', gstMode: 'none' } }, 2025);
      return { p: f(e.value('7P')), o: f(e.value('7O')), net: f(e.value('9946')), lossP: f(loss.value('7P')), lossNet: f(loss.value('9946')), lossO: f(loss.value('7O')) };
    });
    eq(r.p, '2000.00', '7P'); eq(r.o, '1337.50', '7O'); eq(r.net, '0.00', '9946');
    eq(r.lossP, '0.00', 'loss 7P'); eq(r.lossNet, '-500.00', 'loss 9946'); eq(r.lossO, '500.00', 'loss 7O');
  });

  await check('quick method lines and professional income labels', async () => {
    const r = await page.evaluate(() => {
      const TG = window.TG; const f = (c) => TG.calc.formatMoney(c, true);
      const e = TG.calc.evaluate({ values: { '3A': '113000', '3B': '13000', '3D': '13000', '3E': '9944' }, settings: { incomeType: 'business', gstMode: 'quick' } }, 2025);
      const n = TG.calc.evaluate({ values: { '3A': '113000', '3B': '13000', '3D': '13000', '3E': '9944' }, settings: { incomeType: 'business', gstMode: 'regular' } }, 2025);
      return { f3: f(e.value('3F')), g3: f(e.value('3G')), reg: f(n.value('3G')) };
    });
    eq(r.f3, '3056.00', '3F'); eq(r.g3, '103056.00', '3G'); eq(r.reg, '100000.00', '3G regular ignores hidden quick lines');
    await page.check('#gstMode-quick'); await ready();
    eq(await page.locator('#item-3D').count(), 1, '3D visible');
    await page.check('#incomeType-professional'); await ready();
    eq(await page.locator('#item-3A .line').innerText(), '3H', 'professional letter');
    eq(await page.locator('#section-cogs').count(), 0, 'COGS hidden for professional');
    assert((await page.locator('#item-t1-gross .line').innerText()).includes('13699'), 'T1 line');
    await page.check('#incomeType-business'); await ready();
    await page.check('#gstMode-regular'); await ready();
    eq(await page.locator('#item-3D').count(), 0, '3D hidden');
    eq(await out('9946'), '95,162.00', 'net unchanged');
  });

  await check('invalid input is flagged, not silently used', async () => {
    await fillIn('8590', '12abc');
    eq(await page.getAttribute('#in-8590', 'aria-invalid'), 'true', 'aria-invalid');
    assert(await page.locator('#err-8590').isVisible(), 'error text');
    eq(await out('9368'), '1,500.50', 'total unchanged');
    await fillIn('8590', '1.234');
    eq(await page.getAttribute('#in-8590', 'aria-invalid'), 'true', '3 decimals rejected');
    await fillIn('8590', '');
    eq(await page.getAttribute('#in-8590', 'aria-invalid'), 'false', 'cleared');
  });

  await check('summary card click moves to the item', async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.click('#card-9946');
    await page.waitForFunction(() => { const r = document.getElementById('item-9946').getBoundingClientRect(); return location.hash === '#item-9946' && r.top >= 0 && r.top < window.innerHeight; }, null, { timeout: 5000 });
    const top = await page.evaluate(() => { const c = document.querySelector('.summary').getBoundingClientRect(); const r = document.getElementById('item-9946').getBoundingClientRect(); return r.top >= c.bottom - 1; });
    assert(top, 'item hidden behind the sticky totals');
  });

  await check('copy button puts the plain amount on the clipboard', async () => {
    await page.click('#item-8299 button.copy');
    await page.waitForTimeout(200);
    assert((await status()).includes('100000.00'), 'status: ' + await status());
    let clip = null;
    try { clip = await page.evaluate(() => navigator.clipboard.readText()); } catch (e) { clip = null; }
    if (clip === null || clip === undefined) {
      await page.fill('#memo-8230', ''); await page.focus('#memo-8230'); await page.keyboard.press('Control+V');
      clip = await page.inputValue('#memo-8230'); await page.fill('#memo-8230', '');
    }
    eq(clip, '100000.00', 'clipboard');
    await page.click('#item-3A button.copy');
    await page.waitForTimeout(200);
    assert((await status()).includes('113000.00'), 'input copy status: ' + await status());
  });

  await check('data persists across reload (localStorage only)', async () => {
    await page.fill('#memo-8230', 'テスト memo');
    await page.reload(); await ready();
    eq(await page.inputValue('#year-select'), '2025', 'year kept');
    eq(await page.inputValue('#in-3A'), '113,000', '3A kept as typed');
    eq(await out('9946'), '95,162.00', 'net after reload');
    const keys = Object.keys(await lsDump());
    assert(keys.length > 0 && keys.every((k) => k.startsWith('cstg:v1:')), 'keys: ' + keys.join(','));
    const cookies = await context.cookies();
    eq(cookies.length, 0, 'cookies');
    return keys.join(', ');
  });

  await check('feedback links: new GitHub issue with tool details only, none of the entered data', async () => {
    const repo = 'https://github.com/moriyama-dev/ca-sole-prop-tax-guide';
    await page.click('#lang-ja'); await ready();
    const links = await page.evaluate(() => Array.from(document.querySelectorAll('.foot-links a')).map((a) => ({ id: a.id, target: a.target, rel: a.rel })));
    eq(links.map((l) => l.id).join(','), 'feedback-report,feedback-request,feedback-repo', 'order');
    assert(links.every((l) => l.target === '_blank' && l.rel.includes('noopener') && l.rel.includes('noreferrer')), 'target/rel');
    eq(await page.locator('#feedback-report').innerText(), '問題を報告', 'ja report'); eq(await page.locator('#feedback-request').innerText(), '要望を伝える', 'ja request');
    eq(await page.getAttribute('#feedback-repo', 'href'), repo, 'repo link');
    const parse = async (id) => new URL(await page.getAttribute(id, 'href'));
    const rep = await parse('#feedback-report'); const req = await parse('#feedback-request');
    eq(rep.origin + rep.pathname, repo + '/issues/new', 'report url'); eq(req.origin + req.pathname, repo + '/issues/new', 'request url');
    eq(rep.searchParams.get('labels'), 'bug', 'report label'); eq(req.searchParams.get('labels'), 'enhancement', 'request label');
    const rb = rep.searchParams.get('body'); const qb = req.searchParams.get('body');
    assert(rb.includes('何が起きたか') && rb.includes('再現手順'), 'report headings');
    assert(qb.includes('してほしいこと') && qb.includes('それがあると何が楽になるか'), 'request headings');
    for (const b of [rb, qb]) {
      assert(b.includes('金額や個人情報は書かないでください'), 'reminder');
      assert(/- Browser: \S+/.test(b) && b.includes('- Language: ja') && b.includes('- Tax year: 2025'), 'details: ' + b);
      assert(/- Time: \d{4}-\d\d-\d\d \d\d:\d\d \(America\/Toronto\)/.test(b), 'Toronto time: ' + b);
      assert(b.includes('- Opened as: ' + (base.protocol === 'file:' ? 'local file' : 'web page')), 'opened as');
      const rest = b.replace(/- (Browser|Time): .*/g, '');
      assert(!/113|13000|24000|23362|300\.50|95162|テスト|file:|https?:/.test(rest), 'entered data or page location in the issue body');
    }
    // the link is rebuilt when pressed (the default action is cancelled here so nothing is opened)
    const refreshed = await page.evaluate(() => {
      const a = document.getElementById('feedback-report');
      a.setAttribute('href', 'about:blank');
      a.addEventListener('click', (e) => e.preventDefault(), { once: true });
      a.click();
      return a.getAttribute('href');
    });
    assert(refreshed.startsWith(repo + '/issues/new?labels=bug&body='), 'href after click: ' + refreshed.slice(0, 60));
    await page.click('#lang-en'); await ready();
    eq(await page.locator('#feedback-report').innerText(), 'Report a problem', 'en report'); eq(await page.locator('#feedback-request').innerText(), 'Send a request', 'en request');
    assert((await parse('#feedback-report')).searchParams.get('body').includes('- Language: en'), 'en language in body');
    await page.click('#lang-ja'); await ready();
  });

  const snapshot = async () => JSON.parse((await lsDump())['cstg:v1:year:2025']);
  const before = await snapshot();
  let plainFile = null; let encFile = null;

  const wipe = async () => { await page.click('#wipe-button'); await page.click('#wipe-confirm .confirm-yes'); await ready(); };

  await check('export without encryption', async () => {
    await page.uncheck('#export-encrypt');
    assert(await page.locator('#export-plain-warn').isVisible(), 'plaintext warning');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export-button')]);
    eq(dl.suggestedFilename(), 'ca-tax-guide-2025.private.json', 'filename');
    plainFile = path.join(tmpDir, 'plain.private.json'); await dl.saveAs(plainFile);
    const j = JSON.parse(fs.readFileSync(plainFile, 'utf8'));
    eq(j.format, 'ca-sole-prop-tax-guide', 'format'); eq(j.taxYear, 2025, 'taxYear'); eq(j.encrypted, false, 'encrypted');
    eq(JSON.stringify(j.data), JSON.stringify(before), 'exported data equals stored data');
  });

  await check('export with encryption (PBKDF2 + AES-GCM), no plaintext in file', async () => {
    await page.check('#export-encrypt');
    await page.fill('#export-password', 'short'); await page.fill('#export-password2', 'short');
    await page.click('#export-button'); await page.waitForTimeout(200);
    assert((await page.locator('#status').getAttribute('class')).includes('status-error'), 'short password accepted');
    await page.fill('#export-password', 'correct horse 42'); await page.fill('#export-password2', 'different');
    await page.click('#export-button'); await page.waitForTimeout(200);
    assert((await page.locator('#status').getAttribute('class')).includes('status-error'), 'mismatch accepted');
    await page.fill('#export-password', 'correct horse 42'); await page.fill('#export-password2', 'correct horse 42');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export-button')]);
    encFile = path.join(tmpDir, 'enc.private.json'); await dl.saveAs(encFile);
    const raw = fs.readFileSync(encFile, 'utf8'); const j = JSON.parse(raw);
    eq(j.encrypted, true, 'encrypted'); eq(j.kdf.name, 'PBKDF2', 'kdf'); eq(j.cipher.name, 'AES-GCM', 'cipher');
    assert(j.kdf.iterations >= 600000, 'iterations'); assert(!('data' in j), 'plaintext data present');
    assert(!raw.includes('113') && !raw.includes('memo') && !raw.includes('values'), 'plaintext leaked');
    return 'iterations ' + j.kdf.iterations;
  });

  await check('erase-all button clears every stored key', async () => {
    await page.click('#wipe-button');
    assert(await page.locator('#wipe-confirm').isVisible(), 'confirm step');
    await page.click('#wipe-confirm .confirm-no');
    assert(Object.keys(await lsDump()).length > 0, 'cancel must not erase');
    await wipe();
    eq(Object.keys(await lsDump()).length, 0, 'remaining keys');
    eq(await page.inputValue('#in-3A'), '', '3A empty');
    await page.reload(); await ready();
    eq(await page.locator('#card-value-9946').innerText(), '$0.00', 'net after wipe+reload');
  });

  await check('round trip: plain export -> erase -> import gives identical data', async () => {
    await page.setInputFiles('#import-file', plainFile);
    await page.click('#import-button'); await ready(); await page.waitForTimeout(200);
    eq(await page.inputValue('#year-select'), '2025', 'switched to file year');
    eq(JSON.stringify(await snapshot()), JSON.stringify(before), 'data');
    eq(await out('9946'), '95,162.00', 'net');
    eq(await page.inputValue('#memo-8230'), 'テスト memo', 'memo');
  });

  await check('round trip: encrypted export -> erase -> wrong password fails -> right password restores', async () => {
    await wipe();
    await page.setInputFiles('#import-file', encFile);
    await page.click('#import-button'); await page.waitForTimeout(300);
    assert((await status()).includes('暗号化') || /encrypted/i.test(await status()), 'no-password message: ' + await status());
    await page.fill('#import-password', 'wrong password');
    await page.click('#import-button');
    await page.waitForFunction(() => /復号できません|Could not decrypt/.test(document.getElementById('status').textContent), null, { timeout: 30000 });
    eq(Object.keys(await lsDump()).filter((k) => k.includes('year:')).length, 0, 'nothing imported with wrong password');
    await page.fill('#import-password', 'correct horse 42');
    await page.click('#import-button');
    await page.waitForFunction(() => /読み込みました|Imported/.test(document.getElementById('status').textContent), null, { timeout: 30000 });
    await ready();
    eq(JSON.stringify(await snapshot()), JSON.stringify(before), 'data');
    eq(await out('9946'), '95,162.00', 'net');
  });

  await check('import asks before overwriting existing entries', async () => {
    await fillIn('8521', '5');
    await page.setInputFiles('#import-file', plainFile);
    await page.click('#import-button'); await page.waitForTimeout(300);
    assert(await page.locator('#import-confirm').isVisible(), 'no confirm');
    eq(await page.inputValue('#in-8521'), '5', 'not yet overwritten');
    await page.click('#import-confirm .confirm-yes'); await ready();
    eq(await page.inputValue('#in-8521'), '1000', 'overwritten after confirm');
  });

  await check('rejects files that are not ours / tampered encrypted file', async () => {
    const bad = path.join(tmpDir, 'bad.json'); fs.writeFileSync(bad, '{"hello":1}');
    await page.setInputFiles('#import-file', bad); await page.click('#import-button'); await page.waitForTimeout(300);
    assert((await page.locator('#status').getAttribute('class')).includes('status-error'), 'bad file accepted');
    const j = JSON.parse(fs.readFileSync(encFile, 'utf8')); j.taxYear = 2026;
    const tam = path.join(tmpDir, 'tampered.json'); fs.writeFileSync(tam, JSON.stringify(j));
    await page.setInputFiles('#import-file', tam); await page.fill('#import-password', 'correct horse 42'); await page.click('#import-button');
    await page.waitForFunction(() => /復号できません|Could not decrypt/.test(document.getElementById('status').textContent), null, { timeout: 30000 });
  });

  await check('previous-year comparison from an exported file', async () => {
    await page.selectOption('#year-select', '2026'); await ready();
    await page.check('#gstMode-regular'); await ready();
    await fillIn('3A', '124300'); await fillIn('3B', '14300'); await fillIn('8521', '1500');
    await page.setInputFiles('#prev-file', encFile); await page.fill('#prev-password', 'correct horse 42');
    await page.click('#prev-button');
    await page.waitForFunction(() => /2025/.test(document.getElementById('prev-state').textContent), null, { timeout: 30000 });
    await ready();
    const p = await page.locator('#item-8299 .prev').innerText();
    assert(p.includes('2025') && p.includes('100,000.00') && p.includes('+10,000.00') && p.includes('+10.0'), 'prev line: ' + p);
    const c = await page.locator('#card-8299 .card-prev').innerText();
    assert(c.includes('100,000.00'), 'card prev: ' + c);
    const pin = await page.locator('#item-8521 .prev').innerText();
    assert(pin.includes('1,000.00') && pin.includes('+500.00'), 'input prev: ' + pin);
    // a same-year file must be refused as "previous year"
    await page.selectOption('#year-select', '2025'); await ready();
    await page.setInputFiles('#prev-file', plainFile); await page.click('#prev-button'); await page.waitForTimeout(300);
    assert((await page.locator('#status').getAttribute('class')).includes('status-error'), 'same-year prev accepted');
    await page.selectOption('#year-select', '2026'); await ready();
    await page.click('#prev-clear'); await ready();
    eq(await page.locator('#item-8299 .prev').isVisible(), false, 'prev cleared');
  });

  await check('2026: CPP uses published 2026 ceilings', async () => {
    await fillIn('3A', '200000'); await fillIn('3B', '0');
    eq(await out('s8-5'), '74,600.00', 'YMPE 2026'); eq(await out('s8-9'), '71,100.00', 'L9');
    eq(await out('s8-12'), '832.00', 'CPP2'); eq(await out('s8-14'), '9,292.90', '42100');
  });

  // ---- paste mode and reconciliation (tax year 2026) ----
  const toMode = async (m) => { await page.click('#mode-' + m); await ready(); };
  const rowIds = () => page.evaluate(() => Array.from(document.querySelectorAll('.tr-row')).map((e) => e.id.replace('tr-', '')));
  const recState = (id) => page.getAttribute('#rec-' + id, 'data-state');
  const recHints = (id) => page.locator('#rec-hints-' + id).innerText();
  const PASTE = ['3A', '3B', '8230', '8521', '8810', '7A', '7G', '7I'];

  await check('paste mode lists only the lines with amounts, grouped by Wealthsimple section', async () => {
    await wipe();
    await page.click('#lang-ja'); await ready();
    await page.selectOption('#year-select', '2026'); await ready();
    await page.check('#gstMode-regular'); await ready();
    await fillIn('3A', '113,000'); await fillIn('3B', '13000'); await fillIn('8230', '250'); await page.fill('#memo-8230', 'refund of deposit');
    await fillIn('8521', '1000'); await fillIn('8810', '300.50');
    await fillIn('7A', '1200'); await fillIn('7G', '24000'); await fillIn('7I', '22050');
    assert((await page.locator('#item-7G .ws-hint').innerText()).includes('Other Expenses'), 'entry-mode Wealthsimple hint');
    await toMode('transfer');
    eq(await page.locator('article.item').count(), 0, 'entry items hidden in paste mode');
    eq(JSON.stringify(await rowIds()), JSON.stringify(PASTE), 'rows');
    eq(await page.locator('#transfer-progress').innerText(), '8 件中 0 件済み', 'progress');
    eq(await page.locator('#tr-value-3A').innerText(), '113,000.00', 'shown value');
    eq(await page.locator('#tr-memo-8230').innerText(), 'refund of deposit', 'memo');
    assert((await page.locator('#tr-group-income').innerText()).includes('Income & Expenses'), 'income screen name');
    assert((await page.locator('#tr-group-home').innerText()).includes('Business-use-of-home expenses'), 'home screen name');
    assert((await page.locator('#transfer').innerText()).includes('Business, Professional, and Commission Income'), 'section to add');
    const links = await page.evaluate(() => Array.from(document.querySelectorAll('#transfer a')).map((a) => a.href));
    assert(links.length > 0 && links.every((u) => u.startsWith('https://help.wealthsimple.com/hc/en-ca/articles/')), 'links: ' + links.join(','));
    eq(await page.locator('#transfer input[type="text"], #transfer input[type="password"]').count(), 0, 'no editable amounts in paste list');
  });

  await check('paste mode: copy marks the line done, moves to the next line, survives reload', async () => {
    await page.click('#tr-copy-3A');
    await page.waitForFunction(() => document.getElementById('tr-3A').classList.contains('tr-done'), null, { timeout: 5000 });
    assert((await status()).includes('113000.00'), 'status: ' + await status());
    eq(await page.isChecked('#tr-done-3A'), true, 'checkbox');
    eq(await page.evaluate(() => document.activeElement.id), 'tr-copy-3B', 'focus moved to next line');
    eq(await page.locator('#transfer-progress').innerText(), '8 件中 1 件済み', 'progress');
    let clip = null;
    try { clip = await page.evaluate(() => navigator.clipboard.readText()); } catch (e) { clip = null; }
    if (clip === null || clip === undefined) {
      await page.focus('#rec-in-8299'); await page.keyboard.press('Control+V');
      clip = await page.inputValue('#rec-in-8299'); await page.fill('#rec-in-8299', '');
    }
    eq(clip, '113000.00', 'clipboard');
    await page.reload(); await ready();
    eq(await page.locator('#mode-transfer').getAttribute('aria-pressed'), 'true', 'mode kept after reload');
    eq(await page.isChecked('#tr-done-3A'), true, 'done kept after reload');
    await page.uncheck('#tr-done-3A');
    eq(await page.locator('#transfer-progress').innerText(), '8 件中 0 件済み', 'manual undo');
    await page.check('#tr-done-3A');
    eq(await page.locator('#transfer-progress').innerText(), '8 件中 1 件済み', 'manual mark');
  });

  await check('paste mode: an amount changed after copying is flagged and no longer counts as done', async () => {
    await toMode('entry');
    await fillIn('3A', '113100');
    await toMode('transfer');
    eq(await page.isChecked('#tr-done-3A'), false, 'done dropped');
    const msg = await page.locator('#tr-changed-3A').innerText();
    assert(msg.includes('113000.00'), 'changed note: ' + msg);
    eq(await page.locator('#transfer-progress').innerText(), '8 件中 0 件済み', 'progress');
    await toMode('entry'); await fillIn('3A', '113,000'); await toMode('transfer');
    eq(await page.isChecked('#tr-done-3A'), true, 'done again when the amount is back');
  });

  await check('paste mode: copying every line reports completion and moves to the check', async () => {
    for (const id of PASTE.slice(1)) {
      await page.click('#tr-copy-' + id);
      await page.waitForFunction((i) => document.getElementById('tr-' + i).classList.contains('tr-done'), id, { timeout: 5000 });
    }
    eq(await page.locator('#transfer-progress').innerText(), '8 件中 8 件済み', 'progress');
    assert((await status()).includes('照合'), 'status: ' + await status());
    eq(await page.evaluate(() => document.activeElement.id), 'reconcile', 'focus on the check');
    await page.click('#transfer-reset');
    eq(await page.locator('#transfer-progress').innerText(), '8 件中 0 件済み', 'reset');
  });

  await check('check: totals match / missing line / entered twice / cents / upstream difference', async () => {
    eq(await page.locator('#rec-tool-8299').innerText(), '100,250.00', 'tool 8299');
    eq(await page.locator('#rec-tool-9368').innerText(), '1,300.50', 'tool 9368');
    eq(await page.locator('#rec-tool-9945').innerText(), '3,150.00', 'tool 9945');
    eq(await page.locator('#rec-tool-9946').innerText(), '95,799.50', 'tool 9946');
    eq(await page.locator('#rec-tool-t1-42100').innerText(), '9,292.90', 'tool 42100');
    eq(await page.locator('#rec-8518').count(), 1, 'COGS row for business income');
    eq(await recState('8299'), 'blank', 'blank at first');
    await page.fill('#rec-in-8299', '100,250.00'); eq(await recState('8299'), 'match', '8299 match');
    await page.fill('#rec-in-8299', '100000');
    eq(await recState('8299'), 'diff', '8299 diff');
    assert((await page.locator('#rec-result-8299').innerText()).includes('-250.00'), 'diff text');
    let hints = await recHints('8299'); assert(hints.includes('8230') && hints.includes('入っていない'), 'missing 8230: ' + hints);
    await page.fill('#rec-in-8299', '113250');
    hints = await recHints('8299'); assert(hints.includes('3B') && hints.includes('入っていない'), 'missing subtraction line 3B: ' + hints);
    await page.fill('#rec-in-9368', '1000');
    hints = await recHints('9368'); assert(hints.includes('8810') && hints.includes('入っていない'), 'missing 8810: ' + hints);
    await page.fill('#rec-in-9368', '2300.50');
    hints = await recHints('9368'); assert(hints.includes('8521') && hints.includes('2 回'), 'double 8521: ' + hints);
    await page.fill('#rec-in-9368', '1300');
    hints = await recHints('9368'); assert(hints.includes('1 ドル未満'), 'cents: ' + hints);
    await page.fill('#rec-in-9368', '1234');
    hints = await recHints('9368'); assert(hints.includes('1 行ずつ'), 'generic: ' + hints);
    await page.fill('#rec-in-9369', '5');
    hints = await recHints('9369'); assert(hints.includes('上の行'), 'upstream: ' + hints);
    await page.fill('#rec-in-9368', '12abc'); eq(await recState('9368'), 'diff', 'invalid input is not a match');
    eq(await page.getAttribute('#rec-summary', 'data-state'), 'diff', 'summary state');
    const vals = { '8299': '100250', '8518': '0', '9368': '1300.50', '9369': '98949.50', '9945': '3150', '9946': '95799.50', 't1-42100': '9292.90' };
    for (const k of Object.keys(vals)) await page.fill('#rec-in-' + k, vals[k]);
    await page.fill('#rec-in-t1-22200', await page.locator('#rec-tool-t1-22200').innerText());
    await page.fill('#rec-in-t1-31000', await page.locator('#rec-tool-t1-31000').innerText());
    eq(await page.getAttribute('#rec-summary', 'data-state'), 'match', 'all match');
    eq(await page.locator('.rec-hints:not([hidden])').count(), 0, 'no hints when everything matches');
    await page.fill('#rec-in-t1-42100', '5000');
    assert((await recHints('t1-42100')).includes('T4'), 'CPP scope hint');
    await page.reload(); await ready();
    eq(await page.inputValue('#rec-in-9946'), '95799.50', 'typed totals kept after reload');
    eq(await recState('t1-42100'), 'diff', 'state kept after reload');
    const ls = await lsDump();
    assert(Object.keys(ls).every((k) => k.startsWith('cstg:v1:')), 'keys');
    assert(!ls['cstg:v1:year:2026'].includes('95799.50'), 'typed totals must not be mixed into the year data (export)');
    await page.click('#rec-clear');
    eq(await page.inputValue('#rec-in-9946'), '', 'cleared');
    eq(await page.getAttribute('#rec-summary', 'data-state'), 'blank', 'summary blank');
  });

  await check('paste mode: summary card moves to the check, English labels, 360px without horizontal scroll', async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.click('#card-9946');
    await page.waitForFunction(() => { const r = document.getElementById('rec-9946').getBoundingClientRect(); return location.hash === '#rec-9946' && r.top >= 0 && r.top < window.innerHeight; }, null, { timeout: 5000 });
    await page.click('#lang-en'); await ready();
    eq(await page.locator('#transfer h2').innerText(), 'Paste (Wealthsimple Tax)', 'en title');
    eq(await page.locator('#transfer-progress').innerText(), '0 of 8 done', 'en progress');
    eq(await page.locator('#reconcile h2').innerText(), 'Check', 'en check title');
    await page.setViewportSize({ width: 360, height: 740 });
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    assert(r.sw <= r.cw + 1, 'scrollWidth ' + r.sw + ' > ' + r.cw);
    await page.screenshot({ path: path.join(tmpDir, 'paste-narrow.png') });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.screenshot({ path: path.join(tmpDir, 'paste-wide.png'), fullPage: true });
    await page.click('#lang-ja'); await ready();
  });

  await check('paste mode: professional income hides COGS; unreadable amounts are reported; empty state; erase-all clears marks', async () => {
    await toMode('entry');
    await page.check('#incomeType-professional'); await ready();
    await fillIn('8590', '12abc');
    await toMode('transfer');
    eq(await page.locator('#rec-8518').count(), 0, 'no COGS check for professional income');
    assert((await page.locator('#tr-3A .line').innerText()) === '3H', 'professional line letter');
    assert((await page.locator('#transfer-invalid').innerText()).includes('8590'), 'invalid line listed');
    eq((await rowIds()).includes('8590'), false, 'invalid line not offered for copying');
    await page.click('#tr-copy-3A');
    await page.waitForFunction(() => document.getElementById('tr-3A').classList.contains('tr-done'), null, { timeout: 5000 });
    assert(Object.keys(await lsDump()).includes('cstg:v1:transfer:2026'), 'transfer key stored');
    await toMode('entry');
    await wipe();
    eq(Object.keys(await lsDump()).length, 0, 'remaining keys after erase-all');
    await toMode('transfer');
    assert(await page.locator('#transfer-empty').isVisible(), 'empty message');
    eq(await page.locator('.tr-row').count(), 0, 'no rows');
    await toMode('entry');
  });

  await check('narrow window (360px) has no horizontal scroll', async () => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    assert(r.sw <= r.cw + 1, 'scrollWidth ' + r.sw + ' > ' + r.cw);
    await page.screenshot({ path: path.join(tmpDir, 'narrow.png') });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(tmpDir, 'wide.png') });
    return tmpDir;
  });

  await wipe();

  // These two are evaluated last, over the whole session.
  record('no console errors or warnings', consoleErrors.length === 0, consoleErrors.slice(0, 5).join(' | '));
  record('zero external network requests (' + requests.length + ' requests, all same-site/data/blob)', external.length === 0, external.slice(0, 5).join(' | '));
  console.log('REQUESTS: ' + Array.from(new Set(requests.map((u) => u.replace(baseDir, './').replace(/^blob:.*/, 'blob:…')))).join(', '));

  // Separate page: confirm the CSP really blocks outbound connections. A local server stands in for "the outside":
  // if anything reaches it, the request left the browser. (This intentionally triggers CSP errors in that page.)
  const http = require('http');
  let hits = 0;
  const srv = http.createServer((q, r) => { hits += 1; r.setHeader('Access-Control-Allow-Origin', '*'); r.end('x'); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const p2 = await context.newPage();
  await p2.goto(baseUrl); await p2.waitForSelector('#app[data-ready="true"]');
  const blocked = await p2.evaluate(async (port) => {
    const r = {}; const u = 'http://127.0.0.1:' + port + '/';
    try { await fetch(u + 'fetch'); r.fetch = 'allowed'; } catch (e) { r.fetch = 'blocked'; }
    r.xhr = await new Promise((res) => { try { const x = new XMLHttpRequest(); x.onload = () => res('allowed'); x.onerror = () => res('blocked'); x.open('GET', u + 'xhr'); x.send(); } catch (e) { res('blocked'); } });
    r.img = await new Promise((res) => { const i = new Image(); i.onload = () => res('allowed'); i.onerror = () => res('blocked'); i.src = u + 'x.png'; setTimeout(() => res('blocked'), 3000); });
    r.script = await new Promise((res) => { const s = document.createElement('script'); s.onload = () => res('allowed'); s.onerror = () => res('blocked'); s.src = u + 'x.js'; document.head.appendChild(s); setTimeout(() => res('blocked'), 3000); });
    try { r.beacon = navigator.sendBeacon(u + 'beacon', 'x') ? 'queued' : 'blocked'; } catch (e) { r.beacon = 'blocked'; }
    return r;
  }, port);
  await p2.waitForTimeout(500);
  srv.close();
  record('CSP blocks outbound fetch, XHR, images, scripts and beacons (probe server received ' + hits + ' requests)',
    hits === 0 && blocked.fetch === 'blocked' && blocked.xhr === 'blocked' && blocked.img === 'blocked' && blocked.script === 'blocked', JSON.stringify(blocked));

  await browser.close();
  const ng = results.filter((r) => !r.ok);
  console.log('\nSUMMARY ' + browserName + ' ' + (base.protocol) + ' : ' + (results.length - ng.length) + '/' + results.length + ' OK');
  fs.writeFileSync(path.join(tmpDir, 'results.json'), JSON.stringify({ browser: browserName, url: baseUrl, results }, null, 2));
  process.exit(ng.length ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(3); });
