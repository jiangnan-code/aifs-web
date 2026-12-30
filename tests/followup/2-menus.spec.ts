/**
 * 按角色递归打开菜单入口（无头页面环境 jsdom）：组件能找到、能挂载、无 Vue 报错和警告、页面发出的接口都返回 code=200。
 * 账号取自 FU_ACCOUNTS（JSON）或 FU_ACCOUNTS_FILE（1-accounts.spec.ts 新建的账号），默认只检查组件路径以 followup/ 开头的页面和首页。
 */
import { expect, it } from 'vitest';
import { createApp, h } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import fs from 'node:fs';

const OUT = process.env.FU_OUT || '/tmp/fu-walk.json';
const FILE = process.env.FU_ACCOUNTS_FILE || '/tmp/fu-accounts.json';
const ACCOUNTS = JSON.parse(
  process.env.FU_ACCOUNTS || (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '[{"username":"admin","password":"admin123"}]')
);
const PREFIX = process.env.FU_PREFIX ?? 'followup/';
const views = import.meta.glob('/src/views/**/*.vue');

function collect(routes: any[], base = ''): any[] {
  const out: any[] = [];
  for (const r of routes || []) {
    const p = r.path?.startsWith('/') ? r.path : base + '/' + r.path;
    if (r.children?.length) out.push(...collect(r.children, p));
    else if (r.component && !['Layout', 'ParentView', 'InnerLink'].includes(r.component)) out.push({ path: p, title: r.meta?.title, component: r.component });
    else if (r.meta?.link) out.push({ path: p, title: r.meta?.title, link: r.meta.link });
  }
  return out;
}

it('按角色打开全部菜单入口', async () => {
  const results: any[] = [];
  const { default: req } = await import('@/utils/request');
  const { default: fuReq } = await import('@/views/followup/_platform/request');
  let inflight = 0;
  let current: any = null;
  for (const svc of [req, fuReq] as any[]) {
    svc.interceptors.request.use((c: any) => { inflight++; return c; });
    svc.interceptors.response.use(
      (r: any) => {
        inflight--;
        const d = r?.data ?? r;
        const code = d && typeof d === 'object' ? d.code : undefined;
        if (current && code !== undefined && code !== 200) current.errors.push(`API ${r.config?.url} code=${code} ${d.msg || ''}`);
        return r;
      },
      (e: any) => { inflight--; if (current) current.errors.push(`API ${e?.config?.url || ''} ${e?.message || e}`); return Promise.reject(e); }
    );
  }
  const origErr = console.error;
  console.error = (...a: any[]) => { if (current) current.errors.push('console.error ' + a.map(String).join(' ').slice(0, 300)); };
  process.on('unhandledRejection', (e: any) => { if (current) current.errors.push('unhandled ' + String(e?.message || e).slice(0, 200)); });

  const ElementIcons = (await import('@/plugins/svgicon')).default;
  const directive = (await import('@/directive')).default;
  const plugins = (await import('@/plugins/index')).default;
  const i18n = (await import('@/lang/index')).default;
  const router = (await import('@/router')).default;
  const HighLight = (await import('@highlightjs/vue-plugin')).default;
  const VxeUIPlugin = (await import('vxe-pc-ui')).default;
  const VxeTablePlugin = (await import('vxe-table')).default;

  for (const acc of ACCOUNTS) {
    localStorage.clear();
    const pinia = createPinia();
    setActivePinia(pinia);
    const { useUserStore } = await import('@/store/modules/user');
    const { getRouters } = await import('@/api/menu');
    const us = useUserStore();
    try {
      await us.login({ username: acc.username, password: acc.password } as any);
      await us.getInfo();
    } catch (e: any) {
      results.push({ account: acc.username, path: '(login)', errors: ['login failed ' + (e?.message || e)] });
      continue;
    }
    const menus = collect(((await getRouters()) as any).data).filter((m) => !PREFIX || m.component?.startsWith(PREFIX));
    try { const { usePermissionStore } = await import('@/store/modules/permission'); await usePermissionStore().generateRoutes(); } catch (e: any) { results.push({ account: acc.username, path: '(routes)', errors: ['generateRoutes ' + (e?.message || e)] }); }
    menus.unshift({ path: '/index', title: '首页', component: 'index' });
    for (const m of menus) {
      current = { account: acc.username, ...m, errors: [] as string[] };
      results.push(current);
      if (m.link) { current.note = 'external link'; continue; }
      const loader = views[`/src/views/${m.component}.vue`];
      if (!loader) { current.errors.push('component not found: ' + m.component); continue; }
      const el = document.createElement('div');
      document.body.appendChild(el);
      let app: any;
      try {
        const Comp: any = (await loader()).default;
        app = createApp({ render: () => h(Comp) });
        app.config.errorHandler = (e: any) => current.errors.push('vue error ' + String(e?.stack || e).slice(0, 1500));
        app.config.warnHandler = (msg: string, _i: any, trace: string) => current.errors.push('vue warn ' + msg.slice(0, 200) + ' ' + trace.split('\n')[1]?.trim());
        app.use(pinia).use(router).use(i18n).use(ElementIcons).use(plugins).use(HighLight).use(VxeUIPlugin).use(VxeTablePlugin);
        directive(app);
        app.mount(el);
        const t0 = Date.now();
        let idle = 0;
        while (Date.now() - t0 < 10000) {
          await new Promise((r) => setTimeout(r, 100));
          idle = inflight <= 0 ? idle + 100 : 0;
          if (idle >= 600) break;
        }
        current.text = (el.textContent || '').replace(/\s+/g, ' ').slice(0, 120);
        current.rows = el.querySelectorAll('.el-table__body tr').length;
      } catch (e: any) {
        current.errors.push('mount ' + String(e?.stack || e).slice(0, 300));
      } finally {
        try { app?.unmount(); } catch {}
        el.remove();
        document.body.innerHTML = '';
        inflight = 0;
      }
    }
    current = null;
    await us.logout().catch(() => {});
  }
  console.error = origErr;
  fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
  const bad = results.filter((r) => r.errors.length);
  for (const acc of ACCOUNTS) console.log(`${acc.username}: 打开 ${results.filter((r) => r.account === acc.username).length} 个入口`);
  bad.forEach((r) => console.log(`FAIL ${r.account} ${r.path} ${r.title || ''}\n  ` + r.errors.slice(0, 3).join('\n  ')));
  console.log(`共打开 ${results.length} 次，异常 ${bad.length} 个`);
  expect(results.length).toBeGreaterThan(0);
  expect(bad.map((r) => `${r.account} ${r.path}`)).toEqual([]);
});
