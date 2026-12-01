<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="head">
          <span>
            人员工作量统计
            <span class="tip">（医联体绩效考核依据：随访录入、工单处置、转诊、专家下沉会诊、质控）</span>
          </span>
          <div>
            <el-radio-group v-model="days" size="small" @change="load">
              <el-radio-button :value="30">近 30 天</el-radio-button>
              <el-radio-button :value="90">近 90 天</el-radio-button>
              <el-radio-button :value="365">近一年</el-radio-button>
            </el-radio-group>
            <el-button size="small" icon="Download" class="ml-2" @click="exportCsv">导出</el-button>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" :data="rows" border show-summary>
        <el-table-column label="人员" prop="name" min-width="120" />
        <el-table-column label="人工随访录入" prop="followups" align="center" />
        <el-table-column label="工单处置" prop="alerts" align="center" />
        <el-table-column label="发起转诊" prop="referralApplied" align="center" />
        <el-table-column label="接收处理转诊" prop="referralHandled" align="center" />
        <el-table-column label="下沉 / 会诊次数" prop="consults" align="center" />
        <el-table-column label="会诊时长(h)" prop="consultHours" align="center" />
        <el-table-column label="质控复核" prop="qc" align="center" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup name="FollowupWorkload" lang="ts">
import { workloadStats } from '@/api/followup';

const days = ref(30);
const rows = ref<any[]>([]);
const loading = ref(false);
const load = async () => {
  loading.value = true;
  try {
    rows.value = (await workloadStats(days.value)).data;
  } finally {
    loading.value = false;
  }
};
const exportCsv = () => {
  const head = [
    '人员',
    '人工随访录入',
    '工单处置',
    '发起转诊',
    '接收处理转诊',
    '下沉会诊次数',
    '会诊时长(h)',
    '质控复核'
  ];
  const keys = ['name', 'followups', 'alerts', 'referralApplied', 'referralHandled', 'consults', 'consultHours', 'qc'];
  const csv =
    '﻿' +
    [head, ...rows.value.map(r => keys.map(k => String(r[k] ?? '').replace(/[",\n]/g, ' ')))]
      .map(r => r.join(','))
      .join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `工作量统计_近${days.value}天.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
};
onMounted(load);
</script>

<style scoped lang="scss">
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.tip {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
</style>
