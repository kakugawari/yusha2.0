/*
 * ブラウザで実際に動かして確かめるテスト。
 *
 *   npm i -D playwright && npm run test:ui
 *
 * 画面まわりの不具合は node のテストでは捕まらない。ここでは本物の
 * ブラウザを立ち上げ、指の操作をそのまま再現して確かめる。
 *
 * ★ アプリを作ったら「ここにアプリごとの確認を足す」に書き足すこと。
 *   直した不具合には、かならず見張り役をここに置く。
 */
const { spawn } = require('node:child_process');
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');

const PORT = Number(process.env.PORT || 8123);
const URL = `http://localhost:${PORT}/`;
const ROOT = __dirname;
const CHROMIUM = process.env.CHROMIUM_PATH;   // 手元の Chromium を使いたいとき

let passed = 0;
let failed = 0;

function ok(condition, message) {
  if (condition) {
    passed++;
    console.log('  \x1b[32m✓\x1b[0m ' + message);
  } else {
    failed++;
    console.log('  \x1b[31m✗ FAIL\x1b[0m ' + message);
  }
}

function skip(message) {
  console.log('  \x1b[90m- とばした: ' + message + '\x1b[0m');
}

function section(name) {
  console.log('\n' + name);
}

function waitForServer() {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const tick = () => {
      http.get(URL, (res) => { res.resume(); resolve(); })
        .on('error', () => {
          if (Date.now() - started > 10000) reject(new Error('サーバーが起動しない'));
          else setTimeout(tick, 100);
        });
    };
    tick();
  });
}

/**
 * 何かした直後に、その要素が本来の場所からどれだけずれるかを
 * 1 フレームずつ測る。「置いた瞬間に一瞬とぶ」たぐいの不具合はこれで見つかる。
 *
 * @returns {Promise<number>} 最大のずれ (px)
 */
function measureJump(page, selector, act) {
  return page.evaluate(async ({ sel, code }) => {
    const before = document.querySelector(sel).getBoundingClientRect();
    // eslint-disable-next-line no-new-func
    new Function(code)();
    let worst = 0;
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      const el = document.querySelector(sel);
      if (!el) { worst = Infinity; break; }
      const now = el.getBoundingClientRect();
      worst = Math.max(worst, Math.abs(now.left - before.left), Math.abs(now.top - before.top));
    }
    return Math.round(worst);
  }, { sel: selector, code: act });
}

async function run() {
  let chromium;
  let devices;
  try {
    ({ chromium, devices } = require('playwright'));
  } catch (e) {
    console.error('playwright が必要です:  npm i -D playwright');
    process.exit(1);
  }

  const server = spawn(process.execPath, [path.join(ROOT, 'serve.js'), String(PORT)], {
    stdio: 'ignore'
  });
  await waitForServer();

  const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
  const errors = [];

  try {
    // ------------------------------------------------ スマホで開く
    section('スマホで開く');
    const context = await browser.newContext({ ...devices['iPhone 13'] });
    const phone = await context.newPage();
    phone.on('pageerror', (e) => errors.push('スマホ: ' + e.message));
    phone.on('console', (m) => { if (m.type() === 'error') errors.push('スマホ: ' + m.text()); });
    await phone.goto(URL, { waitUntil: 'load' });
    ok(true, 'ページが開く');

    const fit = await phone.evaluate(() => ({
      wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      title: document.title.trim(),
      painted: document.body.innerText.trim().length + document.querySelectorAll('canvas, svg, img').length
    }));
    ok(fit.wide <= 1, 'スマホ幅で横スクロールが出ない');
    ok(fit.title.length > 0, `ページの名前 (title) がある (${fit.title})`);
    ok(fit.painted > 0, '画面に何か出ている (真っ白ではない)');

    // ホーム画面から開いたとき、時計や電池の帯の下まで描く指定がそろっている
    // (無いと、画面のいちばん上が theme-color の板になる。帯そのものは実機でしか見られない)
    const bar = await phone.evaluate(() => {
      const meta = (n) => (document.querySelector(`meta[name="${n}"]`) || {}).content || '';
      return {
        capable: meta('apple-mobile-web-app-capable'),
        style: meta('apple-mobile-web-app-status-bar-style'),
        cover: /viewport-fit=cover/.test(meta('viewport')),
        theme: meta('theme-color')
      };
    });
    ok(bar.capable === 'yes' && bar.style === 'black-translucent' && bar.cover,
      `ホーム画面から開くと帯の下まで描く指定がある (${JSON.stringify(bar)})`);
    ok(/^#[0-9a-f]{6}$/i.test(bar.theme), `帯の色 (theme-color) が決めてある (${bar.theme})`);

    // ------------------------------------------------ ここにアプリごとの確認を足す
    section('アプリの操作 (ちいさなゆうしゃ２)');
    {
      // iPhone 16 Plus の大きさ。乱数は決め打ち (0.5) にして、歩いてもモンスターが出ないようにする
      const yctx = await browser.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
      await yctx.addInitScript(() => { Math.random = () => 0.5; });
      const yp = await yctx.newPage();
      yp.on('pageerror', (e) => errors.push('ゆうしゃ２: ' + e.message));
      await yp.goto(URL, { waitUntil: 'load' });
      const A = () => yp.locator('#bA').tap({ force: true });
      const Bb = () => yp.locator('#bB').tap({ force: true });
      const Y = () => yp.evaluate(() => { const a = window.__app, P = a.P(); return { state: a.state(), busy: a.busy(), menu: a.menuOpen() ? a.menu() : null, x: P && P.x, y: P && P.y, area: P && P.area }; });
      const finish = async () => { for (let i = 0; i < 120; i++) { const y = await Y(); if (y.state === 'field' && !y.busy && !y.menu) break; await A(); await yp.waitForTimeout(220); } };
      // メニューが出るまで A でおはなしを送り、出たら その中の name を えらぶ
      const pickMenu = async (name) => {
        for (let i = 0; i < 20; i++) { const y = await Y(); if (y.menu && y.menu.some((t) => t.replace(' ★', '') === name)) break; await A(); await yp.waitForTimeout(250); }
        const i = await yp.evaluate((n) => window.__app.menu().findIndex((t) => t.replace(' ★', '') === n), name);
        if (i < 0) return false;
        await yp.locator('#menu button').nth(i).tap({ force: true }); await yp.waitForTimeout(350); return true;
      };
      const stepFrom = async (x, y, dir) => { await yp.evaluate(([x, y]) => { const P = window.__app.P(); P.x = x; P.y = y; }, [x, y]); await yp.waitForTimeout(100);
        await yp.keyboard.down(dir); await yp.waitForTimeout(120); await yp.keyboard.up(dir); await yp.waitForTimeout(600); };

      await yp.waitForFunction(() => window.__app && window.__app.menuOpen(), null, { timeout: 5000 }).catch(() => {});
      const t0 = await Y();
      ok(t0.state === 'title' && t0.menu && t0.menu[0] === 'はじめから', `はじめはタイトルで「はじめから」をえらべる (${JSON.stringify(t0.menu)})`);
      // A で「はじめから」→ おはなしを A で送って、そとに出る
      await A();
      for (let i = 0; i < 12; i++) { const y = await Y(); if (y.state === 'field' && !y.busy) break; await yp.waitForTimeout(400); await A(); }
      const f0 = await Y();
      ok(f0.state === 'field' && !f0.busy, `A でおはなしを送ると、そとを歩ける (${f0.state})`);
      // 十字キーの右を押しつづけると、右へ歩く
      await yp.evaluate(() => {
        const j = document.getElementById('joy').getBoundingClientRect(), x = j.right - j.width * 0.12, y = j.top + j.height / 2;
        const ev = (t) => document.getElementById('joy').dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: x, clientY: y, bubbles: true }));
        ev('pointerdown'); return new Promise((r) => setTimeout(() => { ev('pointerup'); r(); }, 700));
      });
      const f1 = await Y();
      ok(f1.x > f0.x && f1.y === f0.y, `十字キーの右を押すと、ゆうしゃが右へ歩く (x ${f0.x} → ${f1.x})`);
      // B でメニュー。はなす・ずかん・そうび がある。もう一度 B でとじる
      await Bb(); await yp.waitForTimeout(200);
      const m = await Y();
      await Bb(); await yp.waitForTimeout(300);
      ok(m.menu && ['つよさ', 'そうび', 'はなす', 'ずかん', 'もくひょう'].every((t) => m.menu.includes(t)), `B でメニューが開く (${JSON.stringify(m.menu)})`);
      // 開き直すと「つづきから」で、歩いた所から続く
      await yp.reload({ waitUntil: 'load' });
      await yp.waitForFunction(() => window.__app && window.__app.menuOpen(), null, { timeout: 5000 }).catch(() => {});
      const r0 = await Y();
      await A(); await yp.waitForTimeout(300);
      const r1 = await Y();
      ok(r0.menu && r0.menu[0] === 'つづきから' && r1.state === 'field' && r1.x === f1.x, `開き直すと「つづきから」で、歩いた所から続く (x ${r1.x})`);

      // ずかんは 15 ひき。どれも 絵と せつめいが ある
      const zk = await yp.evaluate(() => { const a = window.__app, z = a.zukan(), d = a.drawn(), t = a.told(); return { n: z.length, uniq: new Set(z).size, noPic: z.filter((id) => !d.includes(id)), noText: z.filter((id) => !t.includes(id)) }; });
      ok(zk.n === 15 && zk.uniq === 15 && zk.noPic.length === 0 && zk.noText.length === 0, `ずかんは 15 ひきで、どれも 絵と せつめいが ある (${JSON.stringify(zk)})`);

      // たからばこ: どうくつと しまの どれも、入り口から 中ボスを こえずに たどりつける
      const reach = await yp.evaluate(() => { const a = window.__app, P = a.P(), keep = P.area, bad = [];
        for (const [area, start] of [['cave', 'E'], ['isle', 'S']]) {
          P.area = area; let s = null;
          for (let y = 0; y < 30 && !s; y++) for (let x = 0; x < 40 && !s; x++) if (a.tile(x, y) === start) s = [x, y];
          const walls = a.guards().filter((g) => g.area === area).map((g) => g.x + ',' + g.y), seen = new Set([s + '']), q = [s];
          while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (!seen.has(k) && !walls.includes(k) && !'^~#'.includes(a.tile(nx, ny))) { seen.add(k); q.push([nx, ny]); } } }
          a.chests().filter((c) => c.area === area).forEach((c) => { if (!seen.has(c.x + ',' + c.y) || a.tile(c.x, c.y) !== 'c') bad.push(c.k); });
        }
        P.area = keep; return { bad, n: a.chests().length }; });
      ok(reach.bad.length === 0 && reach.n === 7, `たからばこ 7 こは どれも たどりつける場所にある (だめ: ${JSON.stringify(reach.bad)})`);

      // はじまりの まち: かじや・さかば が あり、まおうの前は ふねが ない
      const pos = await yp.evaluate(() => window.__app.pos());
      await stepFrom(pos.T.x + 1, pos.T.y, 'ArrowLeft');
      for (let i = 0; i < 10; i++) { const y = await Y(); if (y.menu && y.menu.length > 4) break; await A(); await yp.waitForTimeout(250); }
      const tm = (await Y()).menu || [];
      await pickMenu('まちを でる'); await finish();
      ok(['かじや', 'さかば', 'ぶきや', 'ぼうぐや'].every((t) => tm.some((s) => s.startsWith(t))) && !tm.some((s) => s.startsWith('ふね')), `まちに かじや・さかば・ぶきや・ぼうぐや が あり、まだ ふねは ない (${JSON.stringify(tm)})`);

      // どうくつに 入って、たからばこから ぎんのかけらを もらう
      await stepFrom(pos.D.x, pos.D.y - 1, 'ArrowDown');
      await pickMenu('はいる'); await finish();
      const c0 = await Y();
      const ore0 = await yp.evaluate(() => window.__app.P().ore);
      await stepFrom(4, 5, 'ArrowLeft'); await finish(); // c2 (3,5) ぎんのかけら 2
      const ore1 = await yp.evaluate(() => [window.__app.P().ore, !!window.__app.P().chest.c2]);
      ok(c0.area === 'cave' && ore1[0] === ore0 + 2 && ore1[1], `どうくつに 入り、たからばこで ぎんのかけらが ふえる (${c0.area}・かけら ${ore0}→${ore1[0]})`);

      // かじやで +1 に きたえると、ぶきに しるしが つく
      await yp.evaluate(() => { const P = window.__app.P(); P.area = 'world'; P.gold = 5000; P.ore = 9; P.party[0].own = [...new Set([...(P.party[0].own || []), 1])]; P.party[0].w = 1; });
      await stepFrom(pos.T.x + 1, pos.T.y, 'ArrowLeft');
      await pickMenu('かじや');
      for (let i = 0; i < 10; i++) { const y = await Y(); if (y.menu && y.menu.some((t) => /→\+1|^もどる$/.test(t)) && y.menu.length >= 2 && !y.menu.includes('やどや')) break; await A(); await yp.waitForTimeout(250); }
      await yp.locator('#menu button').first().tap({ force: true }); await yp.waitForTimeout(350);
      await pickMenu('きたえる');
      for (let i = 0; i < 40; i++) { const up = await yp.evaluate(() => (window.__app.P().party[0].up || {})[1]); if (up) break; await A(); await yp.waitForTimeout(250); }
      const up = await yp.evaluate(() => [(window.__app.P().party[0].up || {})[1], window.__app.P().ore]);
      for (let i = 0; i < 20; i++) { const y = await Y(); if (y.state === 'field' && !y.busy && !y.menu) break; if (y.menu) await yp.locator('#menu button').last().tap({ force: true }); else await A(); await yp.waitForTimeout(250); }
      ok(up[0] === 1 && up[1] < 9, `かじやで ぶきを +1 に きたえられる (+${up[0]}・かけら のこり ${up[1]})`);

      // 4 にんの なかまで たたかう。ゆうしゃには れんけい が ある
      await yp.evaluate(() => { const a = window.__app; ['gou', 'lili', 'sora'].forEach((id) => a.add(id)); a.P().party.forEach((o) => { o.hp = o.mhp = 999; o.str = 99; o.agi = 99; }); a.battle('poteri', 1); });
      let cm = null;
      for (let i = 0; i < 20; i++) { const y = await Y(); if (y.menu && y.menu.includes('たたかう')) { cm = y.menu; break; } await A(); await yp.waitForTimeout(250); }
      await finish();
      const pt = await yp.evaluate(() => [window.__app.P().party.map((o) => o.id), window.__app.state()]);
      ok(cm && cm.includes('れんけい') && pt[0].length === 4 && pt[1] === 'field', `4 にんで たたかい、ゆうしゃは れんけい を えらべる (${JSON.stringify([cm, pt])})`);

      // やどや・やくそう・まおうの しろ。アーティファクトでは fade・pickAlly・castle が 無くて、ここで 止まっていた
      await yp.evaluate(() => { window.__app.P().party[0].hp = 1; });
      await stepFrom(pos.T.x + 1, pos.T.y, 'ArrowLeft'); await pickMenu('やどや'); await pickMenu('はい');
      for (let i = 0; i < 30; i++) { if (await yp.evaluate(() => { const o = window.__app.P().party[0]; return o.hp === o.mhp; })) break; await A(); await yp.waitForTimeout(250); }
      const inn = await yp.evaluate(() => { const o = window.__app.P().party[0]; return o.hp === o.mhp; });
      await pickMenu('まちを でる'); await finish();
      const herb0 = await yp.evaluate(() => { const P = window.__app.P(); P.party[1].hp = 5; P.herb = Math.max(P.herb, 1); return P.herb; });
      await Bb(); await yp.waitForTimeout(200); await pickMenu('どうぐ'); await pickMenu('やくそう');
      await yp.locator('#menu button').nth(1).tap({ force: true }); await yp.waitForTimeout(300);
      for (let i = 0; i < 30; i++) { const y = await Y(); if (y.state === 'field' && !y.busy && !y.menu) break; if (y.menu) await yp.locator('#menu button').last().tap({ force: true }); else await A(); await yp.waitForTimeout(250); }
      const herb1 = await yp.evaluate(() => [window.__app.P().herb, window.__app.P().party[1].hp]);
      ok(inn && herb1[0] === herb0 - 1 && herb1[1] > 5, `やどやで かいふくし、やくそうで なかまを えらんで なおせる (やくそう ${herb0}→${herb1[0]}・HP ${herb1[1]})`);
      await yp.evaluate(() => { window.__app.P().party.forEach((o) => { o.hp = o.mhp = 9999; o.str = 999; o.vit = 999; }); });
      await stepFrom(pos.C.x, pos.C.y + 1, 'ArrowUp'); await pickMenu('はいる'); await finish();
      const boss = await yp.evaluate(() => window.__app.P().boss);
      ok(boss === true, `まおうの しろに 入り、ノクタールを たおせる (${boss})`);
      // まおうの あと、みずべの むらから ふねで みなみの しまへ
      await stepFrom(pos.V.x - 1, pos.V.y, 'ArrowRight');
      await pickMenu('ふね'); await pickMenu('いく'); await finish();
      const isle = await Y();
      ok(isle.area === 'isle', `まおうの あと ふねで みなみの しまへ 行ける (${isle.area})`);

      // なかまの きずな: いっしょに かつと ふえ、♥3 で あたらしい れんけいわざ
      await yp.evaluate(() => { const P = window.__app.P(); P.area = 'world'; P.bond.gou = 59; window.__app.battle('poteri', 1); });
      await finish();
      const h3 = await yp.evaluate(() => [window.__app.heart('gou'), window.__app.P().bond.gou]);
      await yp.evaluate(() => { window.__app.battle('poteri', 1); });
      let cb = null;
      for (let i = 0; i < 20; i++) { const y = await Y(); if (y.menu && y.menu.includes('れんけい')) break; await A(); await yp.waitForTimeout(250); }
      if (await pickMenu('れんけい')) cb = (await Y()).menu;
      await pickMenu('ギガントスラッシュ'); await finish();
      const h3b = await yp.evaluate(() => window.__app.P().bond.gou);
      ok(h3[0] === 3 && cb && cb.includes('ギガントスラッシュ') && h3b > h3[1], `きずなが 60 で ♥3 になり、れんけいに ギガントスラッシュが 出る (♥${h3[0]}・${JSON.stringify(cb)}・きずな ${h3[1]}→${h3b})`);

      // とうぎじょう: みずべの むらに あり、ブロンズを かちぬくと はじめだけ かけら 2 と 200G
      await yp.evaluate(() => { const P = window.__app.P(); P.area = 'world'; P.ore = 0; P.gold = 1000; });
      await stepFrom(pos.V.x - 1, pos.V.y, 'ArrowRight');
      await pickMenu('とうぎじょう'); await pickMenu('ブロンズ');
      for (let i = 0; i < 120; i++) { if (await yp.evaluate(() => !!window.__app.P().arena['ブロンズ'])) break; await A(); await yp.waitForTimeout(220); }
      const ar = await yp.evaluate(() => { const P = window.__app.P(); return [!!P.arena['ブロンズ'], P.ore, P.gold]; });
      await pickMenu('もどる'); await pickMenu('まちを でる'); await finish();
      // とうぎじょうの てきは わざも つよく なる (HP と こうげき だけ つよく していたら、かんたん すぎた)
      const sp = await yp.evaluate(() => { const a = window.__app; a.abattle('munya', 3, 4); const e = a.enemy(); return [e.hp, e.sp.min, e.sp.max]; });
      await finish();
      ok(sp[0] === 192 && sp[1] === 24 && sp[2] === 36, `とうぎじょうの ムーニャ (4 ばい) は HP 192・わざ 24〜36 (${sp})`);
      ok(ar[0] && ar[1] === 2 && ar[2] === 1200, `とうぎじょうの ブロンズを かちぬくと かけら 2 と 200G (かけら ${ar[1]}・${ar[2]}G)`);
      // まけても ゴールドは へらず、まちの まえへ とばされない
      const lose = await yp.evaluate(async () => { const a = window.__app, P = a.P(); P.party.forEach((o) => { o.hp = 1; o.mhp = 1; o.str = 1; o.vit = 0; }); P.pals = []; const g = P.gold, x = P.x, y = P.y;
        const busyEnd = new Promise((r) => { const t = setInterval(() => { if (!a.busy()) { clearInterval(t); r(); } }, 50); });
        const r = a.abattle('dora', 5, 1); return { g, x, y, r: await Promise.race([r, new Promise((res) => setTimeout(() => res('wait'), 50))]) }; });
      await finish();
      const lose2 = await yp.evaluate(() => { const P = window.__app.P(); return { g: P.gold, x: P.x, y: P.y, hp: P.party[0].hp }; });
      ok(lose2.g === lose.g && lose2.x === lose.x && lose2.y === lose.y && lose2.hp > 0, `とうぎじょうで まけても ゴールドは へらず、その ばに いる (${lose.g}→${lose2.g}G)`);

      // 実機の安全域 (上 59・下 34) を入れても、画面とボタンが収まり、ボタンは押しやすい大きさ
      const fit2 = await yp.evaluate(() => {
        const app = document.getElementById('app'), pad = document.getElementById('pad');
        app.style.paddingTop = '59px'; pad.style.paddingBottom = (18 + 34) + 'px';
        const r = (q) => document.querySelector(q).getBoundingClientRect();
        const o = { top: Math.round(r('#screen').top), scr: Math.round(r('#screen').width), bot: Math.round(Math.max(r('#bA').bottom, r('#bB').bottom, r('#joy').bottom)), btn: Math.round(r('#bA').width) };
        app.style.paddingTop = ''; pad.style.paddingBottom = ''; return o;
      });
      ok(fit2.top >= 59 && fit2.bot <= 932 - 34 && fit2.btn >= 44, `安全域を入れても収まる (画面 ${fit2.scr}pt 角・上 ${fit2.top}・ボタンの下 ${fit2.bot})。A は ${fit2.btn}pt`);
      // 十字キーは 4 方向とも出ている。広告ブロッカーが隠す名前 (ad・ads・banner など) を class / id に使わない
      // (第一弾で 下ボタンの class が "ad" で、実機の Safari で下だけ消えた。第二弾の元の絵も "ad" だった)
      const keys = await yp.evaluate(() => {
        const bad = /^(ad|ads|adv|advert|advertisement|ad-.*|ads-.*|banner|sponsor|promo|popup)$/i, hit = [];
        document.querySelectorAll('*').forEach((e) => { [...e.classList, e.id].forEach((n) => { if (n && bad.test(n)) hit.push(n); }); });
        const vis = [...document.querySelectorAll('#joy b')].slice(0, 4).map((b) => { const r = b.getBoundingClientRect(); return r.width > 20 && r.height > 20 && getComputedStyle(b).display !== 'none'; });
        return { hit, vis };
      });
      ok(keys.hit.length === 0, `広告と見なされる名前を使っていない (${JSON.stringify(keys.hit)})`);
      ok(keys.vis.length === 4 && keys.vis.every(Boolean), `十字キーの上・右・下・左が出ている (${JSON.stringify(keys.vis)})`);
      await yp.screenshot({ path: path.join(require('node:os').tmpdir(), 'yusha2-430.png') }).catch(() => {});
      await yctx.close();

      // だい1だんの きろく (おなじ ばしょの localStorage) で まおうを たおしていたら、はじめに 1 かいだけ おくりもの
      const lctx = await browser.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true });
      await lctx.addInitScript(() => { Math.random = () => 0.5; if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear(); localStorage.setItem('chiisana-yuusha-v1', JSON.stringify({ boss: true, star: true, pals: [{ id: 'homu', lv: 12 }, { id: 'poteri', lv: 3 }], box: [] })); } });
      const lp = await lctx.newPage();
      lp.on('pageerror', (e) => errors.push('ゆうしゃ２ (前作): ' + e.message));
      await lp.goto(URL, { waitUntil: 'load' });
      const LY = () => lp.evaluate(() => { const a = window.__app; return { state: a.state(), busy: a.busy(), menu: a.menuOpen() ? a.menu() : null }; });
      await lp.waitForFunction(() => window.__app && window.__app.menuOpen(), null, { timeout: 5000 }).catch(() => {});
      for (let i = 0; i < 40; i++) { const y = await LY(); if (y.state === 'field' && !y.busy && !y.menu) break; await lp.locator('#bA').tap({ force: true }); await lp.waitForTimeout(250); }
      const lg = await lp.evaluate(() => { const P = window.__app.P(); return { pals: P.pals.map((p) => p.id + (p.old ? '*' : '')), ore: P.ore, gold: P.gold, legacy: P.legacy }; });
      ok(lg.pals.join() === 'homu*' && lg.ore === 3 && lg.gold === 340 && lg.legacy === 2, `まえの きろくで、いちばん つよかった なかま・300G・かけら 3 を もらう (${JSON.stringify(lg)})`);
      await lp.reload({ waitUntil: 'load' });
      await lp.waitForFunction(() => window.__app && window.__app.menuOpen(), null, { timeout: 5000 }).catch(() => {});
      for (let i = 0; i < 20; i++) { const y = await LY(); if (y.state === 'field' && !y.busy && !y.menu) break; await lp.locator('#bA').tap({ force: true }); await lp.waitForTimeout(250); }
      const lg2 = await lp.evaluate(() => window.__app.P().pals.length + window.__app.P().box.length);
      ok(lg2 === 1, `つづきからでは もう もらわない (なかま ${lg2})`);
      await lctx.close();
    }

    // ------------------------------------------------ 明るい画面・暗い画面
    section('明るい画面と暗い画面');
    for (const scheme of ['light', 'dark']) {
      const themed = await browser.newContext({ ...devices['iPhone 13'], colorScheme: scheme });
      const page = await themed.newPage();
      page.on('pageerror', (e) => errors.push(scheme + ': ' + e.message));
      await page.goto(URL, { waitUntil: 'load' });
      const colors = await page.evaluate(() => ({
        bg: getComputedStyle(document.body).backgroundColor,
        fg: getComputedStyle(document.body).color
      }));
      ok(colors.bg !== colors.fg, `${scheme}: 文字と背景の色が違う (${colors.bg} / ${colors.fg})`);
      await themed.close();
    }

    // ------------------------------------------------ アイコン (用意していれば)
    section('アイコン');
    const desk = await browser.newPage();
    await desk.goto(URL);
    const apple = await desk.evaluate(() =>
      document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href'));
    // 対象は iPhone のホーム画面から開く使い方なので、無ければとばさずに落とす
    // (とばしにしていたら、れんだメーターでアイコンが無いまま公開した。CLAUDE.md の落とし穴)
    ok(!!apple, 'ホーム画面用のアイコン (apple-touch-icon) の指定がある');
    if (apple) {
      // iOS は SVG のアイコンを使えない
      ok(apple.endsWith('.png'), `ホーム画面用アイコンが PNG (${apple})`);
      const res = await desk.request.get(URL + apple.replace('./', ''));
      ok(res.ok(), `${apple} が配信される`);
    }

    // ------------------------------------------------ 更新とオフライン (sw.js があれば)
    section('更新とオフライン');
    if (!fs.existsSync(path.join(ROOT, 'sw.js'))) {
      skip('サービスワーカーはまだ無い (オフライン対応するときに用意する)');
    } else {
      const swCtx = await browser.newContext();
      const swPage = await swCtx.newPage();
      await swPage.goto(URL, { waitUntil: 'load' });
      ok(await swPage.evaluate(() => navigator.serviceWorker.ready.then((r) => !!r.active).catch(() => false)),
        'サービスワーカーが動く');
      await swPage.waitForTimeout(800);

      // 直したものが 1 回のリロードで出るか (キャッシュ優先だと古い画面が出る)
      const indexPath = path.join(ROOT, 'index.html');
      const original = fs.readFileSync(indexPath, 'utf8');
      // 画面を JS で描くアプリもあるので、<h1> ではなく <title> を書き換えて見る
      const marker = original.match(/<title[^>]*>([^<]*)<\/title>/);
      fs.writeFileSync(indexPath, original.replace(marker[0], '<title>こうしんかくにん</title>'));
      await swPage.reload();
      await swPage.waitForTimeout(400);
      const title = await swPage.title();
      fs.writeFileSync(indexPath, original);
      ok(title.trim() === 'こうしんかくにん', `直したものが 1 回のリロードで出る (${title.trim()})`);

      await swPage.reload();
      await swPage.waitForTimeout(500);
      await swCtx.setOffline(true);
      await swPage.reload().catch(() => {});
      await swPage.waitForTimeout(400);
      // 画面が絵だけで字が無いアプリもあるので、字の量ではなくページの名前で見る (はんにんダンスで踏んだ)
      ok(await swPage.evaluate(() => document.title.length > 0 && document.body.children.length > 0).catch(() => false),
        'ネットにつながらなくても開ける');
      await swCtx.setOffline(false);
    }

    section('エラー');
    ok(errors.length === 0, errors.length ? '画面のエラー: ' + errors.join(' / ') : 'JS エラーなし');
  } finally {
    await browser.close();
    server.kill();
  }

  console.log(`\n${passed} 件合格 / ${failed} 件失敗`);
  process.exit(failed ? 1 : 0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
