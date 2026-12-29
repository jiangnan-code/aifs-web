<template>
  <div class="home">
    <section class="hero-panel">
      <div>
        <h1>{{ greeting }}，{{ userStore.nickname || userStore.name }}</h1>
        <p>{{ slogan }}</p>
      </div>
      <span class="hero-date">{{ today }}</span>
    </section>

    <!-- 随访工作台：指标、平台概览、定时任务手动触发（无工作台权限时不显示） -->
    <div v-if="canDashboard" class="fu-platform">
      <Dashboard />
    </div>

    <section v-if="groups.length" class="section-card">
      <h2>业务导航</h2>
      <div class="group-grid">
        <article v-for="g in groups" :key="g.path" class="group-card">
          <h3>{{ g.title }}</h3>
          <div class="links">
            <router-link v-for="c in g.children" :key="c.path" :to="c.path" class="link">{{ c.title }}</router-link>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup name="Index" lang="ts">
import Dashboard from '@/views/followup/_platform/pages/dashboard.vue';
import '@/views/followup/_platform/style.css';
import { hasPermi } from '@/views/followup/_platform/store';
import { usePermissionStore } from '@/store/modules/permission';
import { useUserStore } from '@/store/modules/user';

const slogan = import.meta.env.VITE_APP_SLOGAN;
const userStore = useUserStore();
const permissionStore = usePermissionStore();
const canDashboard = computed(() => hasPermi('followup:stats:dashboard'));

const hour = new Date().getHours();
const greeting = hour < 11 ? '早上好' : hour < 13 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
const today = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });

// 系统管理、系统监控等平台菜单不放进业务导航
const PLATFORM_PATHS = ['/system', '/monitor', '/tool'];
const join = (base: string, p: string) => (p.startsWith('/') ? p : `${base.replace(/\/$/, '')}/${p}`);

const groups = computed(() =>
  (permissionStore.getSidebarRoutes() as any[])
    .filter((r) => !r.hidden && r.path && r.path !== '/' && r.children?.length && !PLATFORM_PATHS.includes(r.path))
    .map((r) => ({
      path: r.path,
      title: r.meta?.title,
      children: r.children
        .filter((c: any) => !c.hidden && !c.children?.length)
        .map((c: any) => ({ path: join(r.path, c.path), title: c.meta?.title }))
    }))
    .filter((g) => g.children.length)
);
</script>

<style scoped lang="scss">
.home {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.hero-panel {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 24px 28px;
  border-radius: 16px;
  background: linear-gradient(120deg, rgba(22, 119, 255, 0.1), rgba(22, 119, 255, 0.02));
  border: 1px solid var(--el-border-color-lighter);
  h1 {
    margin: 0 0 8px;
    font-size: 24px;
    color: var(--el-text-color-primary);
  }
  p {
    margin: 0;
    color: var(--el-text-color-regular);
  }
}
.hero-date {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.fu-platform :deep(.page) {
  padding: 0;
}
.section-card {
  padding: 20px 24px;
  border-radius: 16px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  h2 {
    margin: 0 0 16px;
    font-size: 18px;
  }
}
.group-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}
.group-card {
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--el-fill-color-lighter);
  h3 {
    margin: 0 0 10px;
    font-size: 15px;
  }
}
.links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
}
.link {
  color: var(--el-color-primary);
  font-size: 13px;
}
</style>
