<template>
  <div class="p-2 app-container">
    <el-card shadow="hover" class="mb-2">
      <el-form ref="queryFormRef" :model="queryParams" :inline="true">
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="queryParams.status" @change="handleQuery">
            <el-radio-button value="OPEN,PROCESSING">待处置</el-radio-button>
            <el-radio-button value="CLOSED">已关闭</el-radio-button>
            <el-radio-button value="">全部</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="级别" prop="alertLevel">
          <el-select v-model="queryParams.alertLevel" clearable style="width: 100px" @change="handleQuery">
            <el-option
              v-for="d in fu_risk_level.filter((x: any) => x.value !== 'NONE')"
              :key="d.value"
              :label="d.label"
              :value="d.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="类型" prop="alertType">
          <el-select v-model="queryParams.alertType" clearable style="width: 110px" @change="handleQuery">
            <el-option v-for="d in fu_alert_type" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="患者" prop="patientName">
          <el-input v-model="queryParams.patientName" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="科室" prop="deptName">
          <el-input v-model="queryParams.deptName" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="hover">
      <el-table v-loading="loading" :data="list" border :row-class-name="rowClass">
        <el-table-column label="级别" width="70" align="center">
          <template #default="{ row }"><dict-tag :options="fu_risk_level" :value="row.alertLevel" /></template>
        </el-table-column>
        <el-table-column label="类型" width="85" align="center">
          <template #default="{ row }"><dict-tag :options="fu_alert_type" :value="row.alertType" /></template>
        </el-table-column>
        <el-table-column label="患者" prop="patientName" width="90" />
        <el-table-column label="科室" prop="deptName" width="100" show-overflow-tooltip />
        <el-table-column label="异常描述" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <el-tag v-if="row.mergedCount > 1" size="small" type="warning" class="mr-1">
              合并 {{ row.mergedCount }} 条
            </el-tag>
            {{ row.content }}
          </template>
        </el-table-column>
        <el-table-column label="患者原话" prop="evidence" min-width="160" show-overflow-tooltip />
        <el-table-column label="建议处置" prop="suggestion" min-width="160" show-overflow-tooltip />
        <el-table-column label="处置时限" width="150">
          <template #default="{ row }">
            <span :class="{ overdue: isOverdue(row) }">{{ row.dueTime }}</span>
            <el-tag v-if="isOverdue(row)" type="danger" size="small">超时</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="85" align="center">
          <template #default="{ row }"><dict-tag :options="fu_alert_status" :value="row.status" /></template>
        </el-table-column>
        <el-table-column label="处置人" prop="handlerName" width="80" />
        <el-table-column label="操作" width="190" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.recordId" link type="primary" @click="openRecord(row)">对话</el-button>
            <template v-if="row.status !== 'CLOSED'">
              <el-button
                v-if="row.status === 'OPEN'"
                v-hasPermi="['followup:alert:handle']"
                link
                type="primary"
                @click="doClaim(row)"
              >
                认领
              </el-button>
              <el-button v-hasPermi="['followup:alert:handle']" link type="primary" @click="openHandle(row)">
                处置
              </el-button>
            </template>
            <el-tooltip v-else :content="row.handleResult">
              <el-button link type="info">结果</el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <el-dialog v-model="handle.visible" title="异常处置" width="560px" append-to-body>
      <el-descriptions v-if="handle.row" :column="1" border size="small" class="mb-3">
        <el-descriptions-item label="患者">
          {{ handle.row.patientName }}（{{ handle.row.deptName }}）
        </el-descriptions-item>
        <el-descriptions-item label="异常">{{ handle.row.content }}</el-descriptions-item>
        <el-descriptions-item label="原话">{{ handle.row.evidence }}</el-descriptions-item>
        <el-descriptions-item label="建议">{{ handle.row.suggestion }}</el-descriptions-item>
      </el-descriptions>
      <div class="quick">
        <el-tag v-for="q in quickResults" :key="q" class="mr-1 mb-1 pointer" effect="plain" @click="handle.result = q">
          {{ q }}
        </el-tag>
      </div>
      <el-input
        v-model="handle.result"
        type="textarea"
        :rows="4"
        placeholder="填写处置结果（电话评估结论、给予的指导、是否安排复诊等）"
      />
      <template #footer>
        <el-button type="primary" :disabled="!handle.result" @click="submitHandle">完成处置</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="recordDrawer.visible" title="随访记录" size="65%" append-to-body>
      <record-viewer :record="recordDrawer.record" />
    </el-drawer>
  </div>
</template>

<script setup name="FollowupAlert" lang="ts">
import type { AlertQuery, AlertVO, RecordVO } from '@/api/followup/types';
import { claimAlert, getRecord, handleAlert, listAlert } from '@/api/followup';
import { useLoading } from '@/hooks/async/useLoading';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import RecordViewer from '../components/RecordViewer.vue';

const { fu_risk_level, fu_alert_type, fu_alert_status } = toRefs<any>(
  useDict('fu_risk_level', 'fu_alert_type', 'fu_alert_status')
);
const list = ref<AlertVO[]>([]);
const total = ref(0);
const { loading, withLoading } = useLoading(true);
const queryFormRef = ref<ElFormInstance>();
const queryParams = ref<AlertQuery>({ pageNum: 1, pageSize: 20, status: 'OPEN,PROCESSING' });
const quickResults = [
  '已电话联系，症状缓解，继续观察',
  '已电话联系，指导门诊/急诊就诊',
  '已通知主管医生，安排复诊',
  '已核实为误报',
  '已更新联系方式'
];

const isOverdue = (row: Partial<AlertVO>) =>
  row.status !== 'CLOSED' && row.dueTime && new Date(row.dueTime.replace(/-/g, '/')) < new Date();
const rowClass = ({ row }: { row: Partial<AlertVO> }) =>
  row.alertLevel === 'HIGH' && row.status !== 'CLOSED' ? 'row-high' : '';

const getList = async () => {
  await withLoading(async () => {
    const res = await listAlert(queryParams.value);
    list.value = res.data?.rows;
    total.value = res.data?.total;
  });
};
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
const doClaim = async (row: Partial<AlertVO>) => {
  await claimAlert(row.id);
  modal.msgSuccess('已认领');
  getList();
};
const handle = reactive<{ visible: boolean; row?: AlertVO; result: string }>({ visible: false, result: '' });
const openHandle = (row: Partial<AlertVO>) => Object.assign(handle, { visible: true, row, result: '' });
const submitHandle = async () => {
  await handleAlert(handle.row!.id, handle.result);
  handle.visible = false;
  modal.msgSuccess('已处置');
  getList();
};
const recordDrawer = reactive<{ visible: boolean; record?: RecordVO }>({ visible: false });
const openRecord = async (row: Partial<AlertVO>) => {
  recordDrawer.record = (await getRecord(row.recordId!)).data;
  recordDrawer.visible = true;
};

onMounted(getList);
</script>

<style scoped lang="scss">
:deep(.row-high) {
  --el-table-tr-bg-color: var(--el-color-danger-light-9);
}
.overdue {
  color: var(--el-color-danger);
}
.pointer {
  cursor: pointer;
}
</style>
