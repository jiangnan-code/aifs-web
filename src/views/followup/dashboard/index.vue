<template>
  <div class="p-2 app-container fu-dashboard">
    <div class="toolbar">
      <h3>AI 随访运营看板</h3>
      <el-radio-group v-model="days" size="small" @change="load">
        <el-radio-button :value="7">近 7 天</el-radio-button>
        <el-radio-button :value="30">近 30 天</el-radio-button>
        <el-radio-button :value="90">近 90 天</el-radio-button>
      </el-radio-group>
    </div>
    <el-row v-loading="loading" :gutter="12">
      <el-col v-for="k in kpis" :key="k.key" :lg="4" :md="8" :sm="12" :xs="12">
        <el-card shadow="hover" class="kpi" :class="k.tone">
          <div class="kpi-label">{{ k.label }}</div>
          <div class="kpi-value">
            {{ k.value }}
            <small v-if="k.unit">{{ k.unit }}</small>
          </div>
          <div class="kpi-hint">{{ k.hint }}</div>
        </el-card>
      </el-col>
    </el-row>
    <el-row :gutter="12" class="mt-3">
      <el-col :lg="16" :xs="24">
        <el-card shadow="hover" header="随访趋势（应访 / 完成 / 异常）"><div ref="trendRef" class="chart" /></el-card>
      </el-col>
      <el-col :lg="8" :xs="24">
        <el-card shadow="hover" header="随访结果风险分布"><div ref="riskRef" class="chart" /></el-card>
      </el-col>
    </el-row>
    <el-row :gutter="12" class="mt-3">
      <el-col :lg="12" :xs="24">
        <el-card shadow="hover" header="科室随访覆盖率">
          <el-table :data="data?.depts || []" size="small" max-height="300">
            <el-table-column label="科室" prop="deptName" />
            <el-table-column label="应访" prop="due" width="70" />
            <el-table-column label="完成" prop="completed" width="70" />
            <el-table-column label="覆盖率" width="160">
              <template #default="{ row }">
                <el-progress :percentage="row.coverageRate" :status="row.coverageRate >= 75 ? 'success' : 'warning'" />
              </template>
            </el-table-column>
            <el-table-column label="异常" prop="abnormal" width="70" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :lg="6" :xs="24">
        <el-card shadow="hover" header="异常类型"><div ref="alertRef" class="chart small" /></el-card>
      </el-col>
      <el-col :lg="6" :xs="24">
        <el-card shadow="hover" header="随访通道"><div ref="channelRef" class="chart small" /></el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="FollowupDashboard" lang="ts">
import * as echarts from 'echarts';
import { dashboard } from '@/api/followup';

const days = ref(30);
const loading = ref(false);
const data = ref<any>();
const trendRef = ref<HTMLElement>();
const riskRef = ref<HTMLElement>();
const alertRef = ref<HTMLElement>();
const channelRef = ref<HTMLElement>();
const charts: echarts.ECharts[] = [];

const LABELS: Record<string, string> = {
  NONE: '无异常',
  LOW: '低风险',
  MEDIUM: '中风险',
  HIGH: '高风险',
  SYMPTOM: '症状',
  SAFETY: '安全',
  CONSULT: '咨询',
  EMOTION: '情绪',
  NO_CONTACT: '失联',
  COMPLAINT: '投诉',
  OUTCOME: '结局事件',
  AI_CALL: 'AI 电话',
  SMS_FORM: '短信自填',
  MANUAL: '人工',
  UNKNOWN: '未知'
};
const RISK_COLOR: Record<string, string> = { NONE: '#67c23a', LOW: '#909399', MEDIUM: '#e6a23c', HIGH: '#f56c6c' };

const kpis = computed(() => {
  const k = data.value?.kpi || {};
  return [
    {
      key: 'coverage',
      label: '随访覆盖率',
      value: k.coverageRate ?? '-',
      unit: '%',
      hint: `应访 ${k.due ?? 0} / 完成 ${k.completed ?? 0}`,
      tone: (k.coverageRate ?? 0) >= 75 ? 'ok' : 'warn'
    },
    { key: 'contact', label: '触达成功率', value: k.contactRate ?? '-', unit: '%', hint: '完成 / 已尝试', tone: '' },
    {
      key: 'abnormal',
      label: '异常检出率',
      value: k.abnormalRate ?? '-',
      unit: '%',
      hint: '完成随访中发现异常',
      tone: ''
    },
    {
      key: 'alerts',
      label: '待处置工单',
      value: k.openAlerts ?? 0,
      unit: '',
      hint: `高危 ${k.openHigh ?? 0} · 超时 ${k.overdueAlerts ?? 0}`,
      tone: (k.openHigh ?? 0) > 0 ? 'danger' : ''
    },
    {
      key: 'close',
      label: '异常闭环率',
      value: k.alertCloseRate ?? '-',
      unit: '%',
      hint: '统计期内工单关闭比例',
      tone: ''
    },
    {
      key: 'lost',
      label: '失访',
      value: k.lost ?? 0,
      unit: '',
      hint: `今日待执行 ${k.todayPending ?? 0} · 在访患者 ${k.patients ?? 0}`,
      tone: ''
    }
  ];
});

const pie = (el: HTMLElement | undefined, map: Record<string, number>, colors?: Record<string, string>) => {
  if (!el) return;
  const c = echarts.getInstanceByDom(el) || echarts.init(el);
  if (!charts.includes(c)) charts.push(c);
  c.setOption({
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, type: 'scroll' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '68%'],
        center: ['50%', '45%'],
        data: Object.entries(map || {}).map(([k, v]) => ({
          name: LABELS[k] || k,
          value: v,
          itemStyle: colors?.[k] ? { color: colors[k] } : undefined
        }))
      }
    ]
  });
};

const render = () => {
  const d = data.value;
  if (!d) return;
  if (trendRef.value) {
    const c = echarts.getInstanceByDom(trendRef.value) || echarts.init(trendRef.value);
    if (!charts.includes(c)) charts.push(c);
    c.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['应访', '完成', '异常'], top: 0 },
      grid: { left: 40, right: 20, bottom: 30, top: 36 },
      xAxis: { type: 'category', data: d.trend.map((t: any) => t.date.substring(5)) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        { name: '应访', type: 'bar', data: d.trend.map((t: any) => t.due), itemStyle: { color: '#c0c4cc' } },
        { name: '完成', type: 'bar', data: d.trend.map((t: any) => t.completed), itemStyle: { color: '#409eff' } },
        {
          name: '异常',
          type: 'line',
          smooth: true,
          data: d.trend.map((t: any) => t.abnormal),
          itemStyle: { color: '#f56c6c' }
        }
      ]
    });
  }
  pie(riskRef.value, d.risk, RISK_COLOR);
  pie(alertRef.value, d.alertTypes);
  pie(channelRef.value, d.channels);
};

const load = async () => {
  loading.value = true;
  try {
    data.value = (await dashboard(days.value)).data;
    await nextTick();
    render();
  } finally {
    loading.value = false;
  }
};
const resize = () => charts.forEach(c => c.resize());
onMounted(() => {
  load();
  window.addEventListener('resize', resize);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', resize);
  charts.forEach(c => c.dispose());
});
</script>

<style scoped lang="scss">
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  h3 {
    margin: 0;
  }
}
.kpi {
  margin-bottom: 12px;
  .kpi-label {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }
  .kpi-value {
    font-size: 28px;
    font-weight: 600;
    margin: 4px 0;
    small {
      font-size: 14px;
      margin-left: 2px;
    }
  }
  .kpi-hint {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
  &.ok .kpi-value {
    color: var(--el-color-success);
  }
  &.warn .kpi-value {
    color: var(--el-color-warning);
  }
  &.danger .kpi-value {
    color: var(--el-color-danger);
  }
}
.chart {
  height: 300px;
  &.small {
    height: 300px;
  }
}
</style>
