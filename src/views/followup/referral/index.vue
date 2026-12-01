<template>
  <div class="p-2 app-container">
    <el-row :gutter="12" class="mb-2">
      <el-col v-for="c in cards" :key="c.k" :lg="4" :md="8" :xs="12">
        <el-card shadow="hover" class="stat">
          <div class="label">{{ c.t }}</div>
          <div class="value" :class="c.cls">
            {{ c.v }}
            <small v-if="c.u">{{ c.u }}</small>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-tabs v-model="tab" @tab-change="getList">
      <el-tab-pane label="上转（社区 → 专科）" name="UP" />
      <el-tab-pane label="下转（专科 → 社区）" name="DOWN" />
      <el-tab-pane label="专家下沉 / 会诊" name="CONSULT" />
    </el-tabs>

    <el-card v-if="tab !== 'CONSULT'" shadow="hover">
      <template #header>
        <el-form :inline="true">
          <el-form-item label="患者">
            <el-input v-model="query.patientName" clearable @keyup.enter="getList" />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="query.status" clearable style="width: 120px" @change="getList">
              <el-option v-for="d in fu_referral_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-checkbox v-model="greenOnly" @change="getList">仅绿色通道</el-checkbox>
          </el-form-item>
          <el-form-item>
            <el-button v-hasPermi="['followup:referral:apply']" type="primary" icon="Plus" @click="openCreate">
              发起{{ tab === 'UP' ? '上转' : '下转' }}
            </el-button>
          </el-form-item>
        </el-form>
      </template>
      <el-table
        v-loading="loading"
        :data="list"
        border
        :row-class-name="
          ({ row }: any) =>
            row.greenChannel === 'Y' && !['CLOSED', 'REJECTED', 'CANCELLED'].includes(row.status) ? 'row-green' : ''
        "
      >
        <el-table-column label="患者" width="100">
          <template #default="{ row }">
            <el-link type="primary" @click="openDetail(row)">{{ row.patientName }}</el-link>
          </template>
        </el-table-column>
        <el-table-column label="通道" width="90" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.greenChannel === 'Y'" type="danger" size="small">绿色通道</el-tag>
            <span v-else>普通</span>
          </template>
        </el-table-column>
        <el-table-column label="转出 → 转入" min-width="260">
          <template #default="{ row }">
            {{ row.fromOrg }} {{ row.fromDept }} →
            <b>{{ row.toOrg }}</b>
            {{ row.toDept }}
          </template>
        </el-table-column>
        <el-table-column label="指征" prop="indication" min-width="160" show-overflow-tooltip />
        <el-table-column label="来源" width="70">
          <template #default="{ row }">{{ row.source === 'AUTO' ? '自动' : '手工' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }"><dict-tag :options="fu_referral_status" :value="row.status" /></template>
        </el-table-column>
        <el-table-column label="申请" width="160">
          <template #default="{ row }">
            {{ row.applicantName }}
            <br />
            <span class="muted">{{ row.applyTime }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="230" fixed="right">
          <template #default="{ row }">
            <template v-if="canHandle">
              <el-button v-if="row.status === 'PENDING'" link type="primary" @click="act(row, 'accept')">
                接收
              </el-button>
              <el-button
                v-if="row.status === 'ACCEPTED' && row.direction === 'UP'"
                link
                type="primary"
                @click="act(row, 'visit')"
              >
                登记就诊
              </el-button>
              <el-button
                v-if="
                  (row.status === 'VISITED' && row.direction === 'UP') ||
                  (row.status === 'ACCEPTED' && row.direction === 'DOWN')
                "
                link
                type="success"
                @click="act(row, 'close')"
              >
                闭环
              </el-button>
              <el-button
                v-if="['PENDING', 'ACCEPTED', 'VISITED'].includes(row.status)"
                link
                type="danger"
                @click="act(row, 'reject')"
              >
                拒绝
              </el-button>
            </template>
            <el-button
              v-if="['PENDING', 'ACCEPTED'].includes(row.status)"
              v-hasPermi="['followup:referral:apply']"
              link
              type="info"
              @click="act(row, 'cancel')"
            >
              撤销
            </el-button>
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination
        v-show="total > 0"
        v-model:page="query.pageNum"
        v-model:limit="query.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <el-card v-else shadow="hover">
      <template #header>
        <el-button v-hasPermi="['followup:referral:handle']" type="primary" icon="Plus" @click="openConsult()">
          登记会诊 / 下沉
        </el-button>
      </template>
      <el-table :data="consults" border>
        <el-table-column label="时间" prop="consultTime" width="160" />
        <el-table-column label="类型" width="100">
          <template #default="{ row }"><dict-tag :options="fu_consult_type" :value="row.consultType" /></template>
        </el-table-column>
        <el-table-column label="专家" width="140">
          <template #default="{ row }">
            {{ row.expertName }}
            <br />
            <span class="muted">{{ row.expertOrg }}</span>
          </template>
        </el-table-column>
        <el-table-column label="地点" prop="orgName" width="160" show-overflow-tooltip />
        <el-table-column label="患者" prop="patientName" width="90" />
        <el-table-column label="时长(h)" prop="hours" width="80" />
        <el-table-column label="意见" prop="opinion" min-width="240" show-overflow-tooltip />
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button v-hasPermi="['followup:referral:handle']" link type="danger" @click="removeConsult(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination
        v-show="cTotal > 0"
        v-model:page="cq.pageNum"
        v-model:limit="cq.pageSize"
        :total="cTotal"
        @pagination="loadConsults"
      />
    </el-card>

    <!-- 发起转诊 -->
    <el-dialog v-model="create.visible" :title="'发起' + (tab === 'UP' ? '上转' : '下转')" width="680px" append-to-body>
      <el-form :model="create.form" label-width="100px">
        <el-form-item label="患者" required>
          <el-select
            v-model="create.form.patientId"
            filterable
            remote
            :remote-method="searchPatient"
            placeholder="输入姓名搜索"
            style="width: 100%"
          >
            <el-option
              v-for="p in patientOptions"
              :key="p.id"
              :label="`${p.patientName}（${p.orgName || ''} ${p.deptName || ''}）`"
              :value="p.id"
            />
          </el-select>
        </el-form-item>
        <el-row>
          <el-col :span="12">
            <el-form-item label="转入机构" required><el-input v-model="create.form.toOrg" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="转入科室"><el-input v-model="create.form.toDept" /></el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="转诊指征" required>
          <el-select v-model="create.form.indication" filterable allow-create style="width: 100%">
            <el-option v-for="i in indications" :key="i" :label="i" :value="i" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="tab === 'UP'" label="绿色通道">
          <el-switch v-model="create.form.greenChannel" active-value="Y" inactive-value="N" />
        </el-form-item>
        <el-form-item label="转诊原因">
          <el-input v-model="create.form.reason" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="交接内容">
          <el-input
            v-model="create.form.handover"
            type="textarea"
            :rows="3"
            placeholder="留空则自动汇总最近量表得分与风险评估"
          />
        </el-form-item>
        <el-form-item v-if="tab === 'DOWN'" label="社区随访计划">
          <el-select v-model="create.form.followPlanId" clearable style="width: 100%">
            <el-option v-for="p in plans" :key="p.id" :label="p.planName" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="tab === 'DOWN'" label="随访要求">
          <el-input v-model="create.form.followAdvice" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer><el-button type="primary" @click="submitCreate">提 交</el-button></template>
    </el-dialog>

    <!-- 操作 -->
    <el-dialog v-model="action.visible" :title="actionTitle" width="560px" append-to-body>
      <el-form label-width="100px">
        <el-form-item v-if="action.type === 'accept' && action.row?.direction === 'UP'" label="预约就诊时间">
          <el-date-picker v-model="action.form.visitTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" />
        </el-form-item>
        <template v-if="action.type === 'visit'">
          <el-form-item label="就诊结果" required>
            <el-input v-model="action.form.result" type="textarea" :rows="3" placeholder="诊断、处置、用药" />
          </el-form-item>
          <el-form-item label="回转建议">
            <el-input v-model="action.form.advice" type="textarea" :rows="2" placeholder="社区接续管理要求、复诊时间" />
          </el-form-item>
          <el-form-item label="社区接续计划">
            <el-select v-model="action.form.followPlanId" clearable style="width: 100%">
              <el-option v-for="p in plans" :key="p.id" :label="p.planName" :value="p.id" />
            </el-select>
          </el-form-item>
        </template>
        <el-form-item v-if="['reject', 'cancel'].includes(action.type)" label="原因" required>
          <el-input v-model="action.form.reason" type="textarea" />
        </el-form-item>
        <el-form-item v-if="['accept', 'close'].includes(action.type)" label="备注">
          <el-input v-model="action.form.note" />
        </el-form-item>
      </el-form>
      <template #footer><el-button type="primary" @click="submitAction">确 定</el-button></template>
    </el-dialog>

    <!-- 详情 -->
    <el-drawer v-model="detail.visible" title="转诊详情" size="50%" append-to-body>
      <template v-if="detail.row">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="患者">{{ detail.row.patientName }}</el-descriptions-item>
          <el-descriptions-item label="方向">
            {{ detail.row.direction === 'UP' ? '上转' : '下转'
            }}{{ detail.row.greenChannel === 'Y' ? '（绿色通道）' : '' }}
          </el-descriptions-item>
          <el-descriptions-item label="转出">{{ detail.row.fromOrg }} {{ detail.row.fromDept }}</el-descriptions-item>
          <el-descriptions-item label="转入">{{ detail.row.toOrg }} {{ detail.row.toDept }}</el-descriptions-item>
          <el-descriptions-item label="指征" :span="2">{{ detail.row.indication }}</el-descriptions-item>
          <el-descriptions-item label="原因" :span="2">{{ detail.row.reason }}</el-descriptions-item>
          <el-descriptions-item label="交接内容" :span="2">
            <div class="pre">{{ detail.row.handover }}</div>
          </el-descriptions-item>
          <el-descriptions-item v-if="detail.row.visitResult" label="就诊结果" :span="2">
            {{ detail.row.visitResult }}
          </el-descriptions-item>
          <el-descriptions-item v-if="detail.row.followAdvice" label="随访要求" :span="2">
            {{ detail.row.followAdvice }}
          </el-descriptions-item>
          <el-descriptions-item v-if="detail.row.rejectReason" label="拒绝/撤销原因" :span="2">
            {{ detail.row.rejectReason }}
          </el-descriptions-item>
        </el-descriptions>
        <div class="section">全流程留痕</div>
        <el-timeline>
          <el-timeline-item v-for="(t, i) in timeline" :key="i" :timestamp="t.time" placement="top">
            <b>{{ t.action }}</b>
            · {{ t.user }}
            <div class="muted">{{ t.note }}</div>
          </el-timeline-item>
        </el-timeline>
        <el-button type="primary" plain icon="Document" @click="openReport(detail.row.patientId)">
          查看患者评估报告
        </el-button>
      </template>
    </el-drawer>

    <!-- 会诊 -->
    <el-dialog v-model="consult.visible" title="登记会诊 / 专家下沉" width="600px" append-to-body>
      <el-form :model="consult.form" label-width="90px">
        <el-row>
          <el-col :span="12">
            <el-form-item label="类型" required>
              <el-select v-model="consult.form.consultType">
                <el-option v-for="d in fu_consult_type" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="时间">
              <el-date-picker v-model="consult.form.consultTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="专家" required><el-input v-model="consult.form.expertName" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="专家单位"><el-input v-model="consult.form.expertOrg" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="地点/机构"><el-input v-model="consult.form.orgName" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="时长(小时)">
              <el-input-number v-model="consult.form.hours" :min="0" :step="0.5" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="患者">
          <el-select
            v-model="consult.form.patientId"
            filterable
            remote
            clearable
            :remote-method="searchPatient"
            placeholder="病例研讨 / 带教可不选"
            style="width: 100%"
          >
            <el-option v-for="p in patientOptions" :key="p.id" :label="p.patientName" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="意见/内容">
          <el-input v-model="consult.form.opinion" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer><el-button type="primary" @click="submitConsult">保 存</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="FollowupReferral" lang="ts">
import {
  addConsult,
  createReferral,
  delConsult,
  getReferral,
  listConsult,
  listPatient,
  listReferral,
  planOptions,
  referralAction,
  referralStats
} from '@/api/followup';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { checkPermi } from '@/utils/permission';

const { fu_referral_status, fu_consult_type } = toRefs<any>(useDict('fu_referral_status', 'fu_consult_type'));
const canHandle = checkPermi(['followup:referral:handle']);
const tab = ref('UP');
const loading = ref(false);
const list = ref<any[]>([]);
const total = ref(0);
const greenOnly = ref(false);
const query = ref<any>({ pageNum: 1, pageSize: 10 });
const stats = ref<any>({});
const plans = ref<any[]>([]);
const indications = [
  '腰痛红旗征（疑似严重脊柱病变）',
  '共病风险模型评估为高风险',
  '中重度 / 重度抑郁',
  '重度焦虑',
  '自伤 / 自杀风险',
  '疼痛控制不佳需专科评估',
  '病情稳定下转社区接续管理'
];

const cards = computed(() => {
  const u = stats.value.UP || {};
  const d = stats.value.DOWN || {};
  return [
    { k: 'up', t: '上转人次', v: u.total ?? 0 },
    { k: 'down', t: '下转人次', v: d.total ?? 0 },
    { k: 'pending', t: '待接收', v: (u.pending ?? 0) + (d.pending ?? 0), cls: 'warn' },
    { k: 'green', t: '绿色通道', v: u.green ?? 0, cls: 'danger' },
    { k: 'upRate', t: '上转闭环率', v: u.closeRate ?? 0, u: '%', cls: 'ok' },
    { k: 'recv', t: '上转平均接收时长', v: u.avgReceiveHours ?? 0, u: 'h' }
  ];
});

const getList = async () => {
  stats.value = (await referralStats()).data;
  if (tab.value === 'CONSULT') return loadConsults();
  loading.value = true;
  try {
    const r = (
      await listReferral({ ...query.value, direction: tab.value, greenChannel: greenOnly.value ? 'Y' : undefined })
    ).data;
    list.value = r.rows;
    total.value = r.total;
  } finally {
    loading.value = false;
  }
};

const patientOptions = ref<any[]>([]);
const searchPatient = async (q: string) => {
  patientOptions.value = (await listPatient({ pageNum: 1, pageSize: 20, patientName: q })).data.rows;
};
const create = reactive<any>({ visible: false, form: {} });
const openCreate = async () => {
  if (!plans.value.length) plans.value = (await planOptions()).data;
  searchPatient('');
  create.form =
    tab.value === 'UP'
      ? { direction: 'UP', greenChannel: 'N', toOrg: '首都医科大学附属北京朝阳医院', toDept: '骨科' }
      : { direction: 'DOWN', indication: '病情稳定下转社区接续管理' };
  create.visible = true;
};
const submitCreate = async () => {
  await createReferral(create.form);
  modal.msgSuccess('已发起');
  create.visible = false;
  getList();
};

const action = reactive<any>({ visible: false, type: '', row: null, form: {} });
const actionTitle = computed(
  () =>
    ({ accept: '接收转诊', visit: '登记就诊结果', close: '确认闭环', reject: '拒绝转诊', cancel: '撤销转诊' } as any)[
      action.type
    ]
);
const act = async (row: any, type: string) => {
  if (!plans.value.length) plans.value = (await planOptions()).data;
  Object.assign(action, { visible: true, type, row, form: {} });
};
const submitAction = async () => {
  await referralAction(action.row.id, action.type, action.form);
  modal.msgSuccess('操作成功');
  action.visible = false;
  getList();
};

const detail = reactive<any>({ visible: false, row: null });
const timeline = computed(() => {
  try {
    return JSON.parse(detail.row?.timeline || '[]');
  } catch {
    return [];
  }
});
const openDetail = async (row: any) => {
  detail.row = (await getReferral(row.id)).data;
  detail.visible = true;
};
const openReport = (patientId: string | number) =>
  window.open(`${import.meta.env.BASE_URL}fu/report/${patientId}`.replace('//', '/'), '_blank');

// 会诊
const consults = ref<any[]>([]);
const cTotal = ref(0);
const cq = ref<any>({ pageNum: 1, pageSize: 10 });
const loadConsults = async () => {
  const r = (await listConsult(cq.value)).data;
  consults.value = r.rows;
  cTotal.value = r.total;
};
const consult = reactive<any>({ visible: false, form: {} });
const openConsult = () => {
  searchPatient('');
  Object.assign(consult, {
    visible: true,
    form: { consultType: 'ONSITE', expertOrg: '首都医科大学附属北京朝阳医院', hours: 2 }
  });
};
const submitConsult = async () => {
  await addConsult(consult.form);
  modal.msgSuccess('已登记');
  consult.visible = false;
  loadConsults();
};
const removeConsult = async (row: any) => {
  await modal.confirm('确认删除该记录？');
  await delConsult(row.id);
  loadConsults();
};

onMounted(getList);
</script>

<style scoped lang="scss">
.stat {
  margin-bottom: 8px;
  .label {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }
  .value {
    font-size: 26px;
    font-weight: 600;
    small {
      font-size: 13px;
    }
    &.ok {
      color: var(--el-color-success);
    }
    &.warn {
      color: var(--el-color-warning);
    }
    &.danger {
      color: var(--el-color-danger);
    }
  }
}
:deep(.row-green) {
  --el-table-tr-bg-color: var(--el-color-danger-light-9);
}
.muted {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.section {
  font-weight: 600;
  margin: 16px 0 8px;
}
.pre {
  white-space: pre-wrap;
}
</style>
