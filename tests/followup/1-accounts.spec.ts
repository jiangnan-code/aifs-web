/**
 * 新建测试账号：admin 只用来建号，之后的检查都用新账号登录。
 * 建随访运营（角色 30）、随访医生（角色 31，同时建医生档案）各一个，随机后缀和密码，写到 FU_ACCOUNTS_FILE。
 */
import { expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import fs from 'node:fs';

const FILE = process.env.FU_ACCOUNTS_FILE || '/tmp/fu-accounts.json';

it('新建随访运营、随访医生账号', async () => {
  if (process.env.FU_SKIP_ACCOUNTS) return;
  setActivePinia(createPinia());
  const { useUserStore } = await import('@/store/modules/user');
  await useUserStore().login({ username: process.env.FU_ADMIN_USER || 'admin', password: process.env.FU_ADMIN_PASS || 'admin123' } as any);
  const { get, post } = await import('@/views/followup/_platform/request');
  const suffix = String(Date.now()).slice(-6);
  const password = 'Ci@' + Math.random().toString(36).slice(2, 12);
  const accounts = [
    { username: 'ci_op' + suffix, nickName: 'CI运营' + suffix, roleId: 30 },
    { username: 'ci_doc' + suffix, nickName: 'CI医生' + suffix, roleId: 31 }
  ];
  for (const a of accounts) {
    await post('/system/user', { userName: a.username, nickName: a.nickName, password, status: '0', roleIds: [a.roleId] });
  }
  const r: any = await get('/system/user/list', { userName: accounts[1].username });
  const doc = (r.rows || r.data?.rows)[0];
  expect(doc).toBeTruthy();
  await post('/followup/doctor', { userId: doc.userId, name: accounts[1].nickName, phone: '136' + suffix + '01', hospital: 'CI医院', dept: '内科' });
  fs.writeFileSync(FILE, JSON.stringify(accounts.map((a) => ({ username: a.username, password, roleId: a.roleId }))));
  await useUserStore().logout().catch(() => {});
});
