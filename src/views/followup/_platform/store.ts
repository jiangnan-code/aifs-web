/**
 * 随访平台状态适配层：独立管理端的 store（roles / permissions / user）改为读本项目的用户 Pinia store。
 */
import { reactive } from 'vue';
import { useUserStore } from '@/store/modules/user';

export const store = reactive({
  get roles() {
    return useUserStore().roles;
  },
  get permissions() {
    return useUserStore().permissions;
  },
  get user() {
    const u = useUserStore();
    return { userId: u.userId, userName: u.name, nickName: u.nickname };
  }
});

export function hasPermi(p?: string | string[]) {
  if (!p) return true;
  const list = Array.isArray(p) ? p : [p];
  const perms: string[] = useUserStore().permissions || [];
  return perms.includes('*:*:*') || list.some((x) => perms.includes(x));
}
