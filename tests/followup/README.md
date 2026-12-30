# 随访菜单检查

- `1-accounts.spec.ts`：用 admin 新建随访运营、随访医生两个随机账号，写到 `FU_ACCOUNTS_FILE`（默认 `/tmp/fu-accounts.json`）。
- `2-menus.spec.ts`：用新账号登录，递归打开组件路径以 `followup/` 开头的菜单入口和首页（jsdom 无头页面环境），
  要求页面能挂载、无 Vue 报错和警告、页面发出的接口都返回 code=200。
- `browser-walk.cjs`：同样的检查，在真实 Chromium 里跑（CI 使用，需要 playwright）。

本地运行：后端按正式配置启动（接口加密开启，`--captcha.enable=false`）后

```bash
VITE_APP_BASE_API=http://localhost:8080 pnpm test:followup
```

部署组合和版本说明见 `docs/随访平台部署与版本清单.md`。
