/**
 * 随访菜单检查（无头页面环境 jsdom）：pnpm test:followup
 * 需要后端已启动（默认 http://localhost:8080，可用 VITE_APP_BASE_API 覆盖），见 tests/followup/README.md
 */
import path from 'node:path';
import { defineConfig, mergeConfig } from 'vite';
import base from '../../vite.config';

export default defineConfig((env) =>
  mergeConfig(base({ ...env, mode: 'development' } as any), {
    resolve: { alias: { '@': path.resolve(import.meta.dirname, '../../src') } },
    test: {
      environment: 'jsdom',
      environmentOptions: { jsdom: { url: 'http://localhost:8080/' } },
      include: ['tests/followup/**/*.spec.ts'],
      testTimeout: 1800000,
      hookTimeout: 120000,
      css: false,
      pool: 'forks',
      fileParallelism: false,
      sequence: { concurrent: false }
    }
  })
);
