<template>
  <div class="m">
    <div class="head">
      <div class="title">随访工作台</div>
      <div class="sub">高危工单 {{ highCount }} · 待处置 {{ alerts.length }} · 待补访 {{ tasks.length }}</div>
    </div>
    <el-tabs v-model="tab" stretch class="tabs">
      <el-tab-pane :label="`异常工单 (${alerts.length})`" name="alert" />
      <el-tab-pane :label="`人工补访 (${tasks.length})`" name="task" />
    </el-tabs>

    <div v-loading="loading" class="list">
      <template v-if="tab === 'alert'">
        <el-empty v-if="!alerts.length" description="暂无待处置工单" />
        <div v-for="a in alerts" :key="a.id" class="card" :class="a.alertLevel">
          <div class="row">
            <b>{{ a.patientName }}</b>
            <span class="muted">{{ a.orgName ? a.orgName + ' · ' : '' }}{{ a.deptName }}</span>
            <el-tag size="small" :type="levelType(a.alertLevel)" class="ml-auto">{{ levelText(a.alertLevel) }}</el-tag>
          </div>
          <div class="content">{{ a.content }}</div>
          <div v-if="a.evidence" class="evidence">患者原话：“{{ a.evidence }}”</div>
          <div class="muted small">建议：{{ a.suggestion }}</div>
          <div class="muted small" :class="{ overdue: overdue(a) }">
            时限：{{ a.dueTime }}{{ overdue(a) ? '（已超时）' : '' }}
          </div>
          <div class="actions">
            <el-button size="small" icon="Phone" @click="call(a.patientId)">拨打</el-button>
            <el-button v-if="a.status === 'OPEN'" size="small" @click="claim(a)">认领</el-button>
            <el-button size="small" type="primary" @click="openHandle(a)">处置</el-button>
          </div>
        </div>
      </template>
      <template v-else>
        <el-empty v-if="!tasks.length" description="暂无需人工补访的任务" />
        <div v-for="t in tasks" :key="t.id" class="card">
          <div class="row">
            <b>{{ t.patientName }}</b>
            <span class="muted">{{ t.deptName }}</span>
            <el-tag size="small" type="warning" class="ml-auto">{{ statusText(t.status) }}</el-tag>
          </div>
          <div class="content">{{ t.nodeName }} · {{ t.diagName }}</div>
          <div class="muted small">已尝试 {{ t.attempts || 0 }} 次 · {{ t.remark || '' }}</div>
          <div class="actions">
            <el-button size="small" icon="Phone" @click="call(t.patientId)">拨打</el-button>
            <el-button size="small" type="primary" @click="openManual(t)">录入结果</el-button>
          </div>
        </div>
      </template>
    </div>

    <el-drawer v-model="handle.visible" direction="btt" size="70%" title="处置工单">
      <div v-if="handle.row" class="muted small mb-2">{{ handle.row.patientName }}：{{ handle.row.content }}</div>
      <div class="quick">
        <el-tag v-for="q in quick" :key="q" class="mr-1 mb-1" effect="plain" @click="handle.result = q">{{ q }}</el-tag>
      </div>
      <el-input v-model="handle.result" type="textarea" :rows="4" placeholder="处置结果" />
      <el-button type="primary" class="full mt-2" :disabled="!handle.result" @click="submitHandle">完成处置</el-button>
    </el-drawer>

    <el-drawer
      v-model="manual.visible"
      direction="btt"
      size="90%"
      :title="'补访录入 · ' + (manual.task?.patientName || '')"
    >
      <form-renderer
        v-if="manual.items.length"
        ref="rendererRef"
        v-model="manual.values"
        :items="manual.items"
        mobile
      />
      <el-button type="primary" class="full mt-2" :loading="saving" @click="submitManualForm">提交</el-button>
    </el-drawer>
  </div>
</template>

<script setup name="FollowupMobile" lang="ts">
import { claimAlert, getForm, getPatient, handleAlert, listAlert, listTask, submitManual } from '@/api/followup';
import FormRenderer from '../components/FormRenderer.vue';
import { parseJsonSafe } from '../components/json';

const tab = ref('alert');
const loading = ref(false);
const saving = ref(false);
const alerts = ref<any[]>([]);
const tasks = ref<any[]>([]);
const quick = ['已电话联系，症状缓解，继续观察', '已指导门诊/急诊就诊', '已通知主管医生', '已核实为误报'];
const highCount = computed(() => alerts.value.filter(a => a.alertLevel === 'HIGH').length);
const levelText = (l: string) => ({ HIGH: '高危', MEDIUM: '中', LOW: '低' })[l] || l;
const levelType = (l: string) => ({ HIGH: 'danger', MEDIUM: 'warning', LOW: 'info' } as any)[l] || 'info';
const statusText = (s: string) =>
  ({ NO_ANSWER: '未接通', ESCALATED: '转人工', LOST: '失访', SMS_SENT: '待自填' })[s] || s;
const overdue = (a: any) => a.dueTime && new Date(a.dueTime.replace(/-/g, '/')) < new Date();

const load = async () => {
  loading.value = true;
  try {
    alerts.value = (await listAlert({ pageNum: 1, pageSize: 100, status: 'OPEN,PROCESSING' })).data.rows;
    tasks.value = (await listTask({ pageNum: 1, pageSize: 100, status: 'NO_ANSWER,ESCALATED,LOST' })).data.rows.filter(
      (t: any) => t.channel !== 'REMIND'
    );
  } finally {
    loading.value = false;
  }
};

const call = async (patientId: string | number) => {
  const p = (await getPatient(patientId)).data;
  if (p?.phone) window.location.href = 'tel:' + p.phone;
};
const claim = async (a: any) => {
  await claimAlert(a.id);
  ElMessage.success('已认领');
  load();
};
const handle = reactive<any>({ visible: false, row: null, result: '' });
const openHandle = (a: any) => Object.assign(handle, { visible: true, row: a, result: '' });
const submitHandle = async () => {
  await handleAlert(handle.row.id, handle.result);
  ElMessage.success('已处置');
  handle.visible = false;
  load();
};

const rendererRef = ref<InstanceType<typeof FormRenderer>>();
const manual = reactive<any>({ visible: false, task: null, items: [], values: {} });
const openManual = async (t: any) => {
  const f = (await getForm(t.formId)).data;
  Object.assign(manual, { visible: true, task: t, items: parseJsonSafe(f.items, []), values: {} });
};
const submitManualForm = async () => {
  const missing = rendererRef.value?.validate();
  if (missing) {
    ElMessage.warning('请填写：' + missing);
    return;
  }
  saving.value = true;
  try {
    await submitManual(manual.task.id, rendererRef.value!.values());
    ElMessage.success('已提交');
    manual.visible = false;
    load();
  } finally {
    saving.value = false;
  }
};

onMounted(load);
</script>

<style scoped lang="scss">
.m {
  max-width: 640px;
  margin: 0 auto;
  min-height: 100vh;
  background: #f4f6f8;
}
.head {
  background: linear-gradient(135deg, #1d4ed8, #3b82f6);
  color: #fff;
  padding: 18px 16px 14px;
  .title {
    font-size: 19px;
    font-weight: 600;
  }
  .sub {
    font-size: 13px;
    opacity: 0.9;
    margin-top: 4px;
  }
}
.tabs {
  background: #fff;
  :deep(.el-tabs__header) {
    margin: 0;
  }
}
.list {
  padding: 10px;
  min-height: 200px;
}
.card {
  background: #fff;
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 10px;
  border-left: 4px solid #c0c4cc;
  &.HIGH {
    border-left-color: #f56c6c;
  }
  &.MEDIUM {
    border-left-color: #e6a23c;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .ml-auto {
    margin-left: auto;
  }
  .content {
    margin: 6px 0 4px;
    font-size: 15px;
  }
  .evidence {
    font-size: 13px;
    color: #606266;
    background: #f5f7fa;
    padding: 4px 8px;
    border-radius: 4px;
    margin-bottom: 4px;
  }
  .actions {
    display: flex;
    gap: 8px;
    margin-top: 8px;
    justify-content: flex-end;
  }
}
.muted {
  color: #909399;
}
.small {
  font-size: 12px;
}
.overdue {
  color: #f56c6c;
}
.full {
  width: 100%;
}
</style>
