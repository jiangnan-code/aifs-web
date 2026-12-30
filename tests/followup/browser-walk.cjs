/**
 * 真实浏览器（Playwright Chromium）按角色递归打开菜单入口。
 * 用法：前端 `pnpm dev --port 5173` 与后端启动后
 *   NODE_PATH=<装了 playwright 的 node_modules> node tests/followup/browser-walk.cjs
 * 环境变量：UI_URL（默认 http://localhost:5173）、FU_ACCOUNTS_FILE（新建账号，默认 /tmp/fu-accounts.json）、
 *           FU_PREFIX（只检查该组件前缀的页面，默认 followup/，设为空则检查全部）、SHOT_DIR（截图目录，可选）
 * 判定：每个入口打开后无页面报错、无控制台错误和 Vue 警告、页面发出的接口都返回 code=200、不是 404 页。有问题退出码为 1。
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BASE = (process.env.UI_URL || 'http://localhost:5173').replace(/\/$/, '');
const FILE = process.env.FU_ACCOUNTS_FILE || '/tmp/fu-accounts.json';
const PREFIX = process.env.FU_PREFIX ?? 'followup/';
const SHOT_DIR = process.env.SHOT_DIR || '';
const accounts = JSON.parse(fs.readFileSync(FILE, 'utf8'));

function collect(routes, base = '') {
  const out = [];
  for (const r of routes || []) {
    const p = r.path.startsWith('/') ? r.path : `${base.replace(/\/$/, '')}/${r.path}`;
    if (r.children && r.children.length) out.push(...collect(r.children, p));
    else if (r.component && !['Layout', 'ParentView', 'InnerLink'].includes(r.component)) out.push({ path: p, title: r.meta && r.meta.title, component: r.component });
  }
  return out;
}

(async () => {
  const browser = await chromium.launch();
  const problems = [];
  let opened = 0;
  for (const acc of accounts) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    let cur = `${acc.username} 登录`;
    page.on('console', (m) => {
      const t = m.text();
      if (m.type() === 'error' || (m.type() === 'warning' && /Vue warn/.test(t))) problems.push(`[${cur}] console ${m.type()}: ${t.slice(0, 300)}`);
    });
    page.on('pageerror', (e) => problems.push(`[${cur}] pageerror: ${e.message.slice(0, 300)}`));
    page.on('response', async (r) => {
      const u = r.url();
      if (!u.includes('/dev-api/')) return;
      if (r.status() >= 400) return problems.push(`[${cur}] HTTP ${r.status()} ${u.split('/dev-api')[1]}`);
      // 加密的响应体是密文，解析失败时跳过，由页面自己的报错兜底
      try {
        const j = await r.json();
        if (j && typeof j.code === 'number' && j.code !== 200) problems.push(`[${cur}] API ${u.split('/dev-api')[1]} -> ${j.code} ${j.msg}`);
      } catch (e) {}
    });

    await page.goto(`${BASE}/login`, { waitUntil: 'networkidle', timeout: 120000 });
    await page.fill('input[placeholder="用户名"]', acc.username);
    await page.fill('input[placeholder="密码"]', acc.password);
    await page.click('button:has-text("登 录")');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 60000 });
    await page.waitForLoadState('networkidle');

    // 用页面里的令牌取当前账号的菜单
    const routes = await page.evaluate(async (clientid) => {
      const res = await fetch('/dev-api/system/menu/getRouters', {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('Admin-Token'), clientid }
      });
      return (await res.json()).data;
    }, process.env.FU_CLIENT_ID || 'e5cd7e4891bf95d1d19206ce24a7b32e');
    const menus = [{ path: '/index', title: '首页', component: 'index' }].concat(collect(routes).filter((m) => !PREFIX || m.component.startsWith(PREFIX)));
    console.log(`${acc.username}: ${menus.length} 个入口`);
    for (const m of menus) {
      cur = `${acc.username} ${m.title}(${m.path})`;
      const before = problems.length;
      await page.goto(BASE + m.path, { waitUntil: 'networkidle', timeout: 120000 });
      await page.waitForTimeout(800);
      opened++;
      if (await page.$('.wscn-http404-container')) problems.push(`[${cur}] 打开后是 404 页`);
      if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `${acc.username}${m.path.replace(/\//g, '_')}.png`) });
      console.log(`${problems.length === before ? 'OK  ' : 'FAIL'} ${cur}`);
    }
    await context.close();
  }
  await browser.close();
  console.log(`共打开 ${opened} 次，问题 ${problems.length} 条`);
  if (problems.length) {
    console.log('---- problems ----\n' + problems.join('\n'));
    process.exitCode = 1;
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
