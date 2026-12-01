<template>
  <div class="p-2 app-container">
    <el-card v-show="showSearch" shadow="hover" class="mb-2">
      <el-form ref="queryFormRef" :model="queryParams" :inline="true">
        <el-form-item label="患者" prop="patientName">
          <el-input v-model="queryParams.patientName" placeholder="姓名" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="科室" prop="deptName">
          <el-input v-model="queryParams.deptName" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="queryParams.status" clearable style="width: 120px">
            <el-option v-for="d in fu_task_status" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="通道" prop="channel">
          <el-select v-model="queryParams.channel" clearable style="width: 110px">
            <el-option v-for="d in fu_channel" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="风险" prop="riskLevel">
          <el-select v-model="queryParams.riskLevel" clearable style="width: 100px">
            <el-option v-for="d in fu_risk_level" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="计划时间">
          <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" style="width: 230px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
          <el-button icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="hover">
      <template #header>
        <el-row :gutter="10">
          <el-col :span="1.5">
            <el-radio-group v-model="quickFilter" size="default" @change="applyQuick">
              <el-radio-button value="">全部</el-radio-button>
              <el-radio-button value="todo">待执行</el-radio-button>
              <el-radio-button value="need">需人工</el-radio-button>
              <el-radio-button value="done">已完成</el-radio-button>
            </el-radio-group>
          </el-col>
          <el-col :span="1.5">
            <el-button
              v-hasPermi="['followup:task:edit']"
              type="primary"
              plain
              icon="Promotion"
              @click="handleDispatch"
            >
              立即派发到期任务
            </el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button
              v-hasPermi="['followup:task:edit']"
              type="warning"
              plain
              icon="CircleClose"
              :disabled="multiple"
              @click="handleCancel()"
            >
              取消
            </el-button>
          </el-col>
          <right-toolbar v-model:show-search="showSearch" @query-table="getList" />
        </el-row>
      </template>
      <el-table v-loading="loading" :data="list" border @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="45" align="center" />
        <el-table-column label="患者" prop="patientName" width="90" />
        <el-table-column label="科室" prop="deptName" width="100" show-overflow-tooltip />
        <el-table-column label="诊断" prop="diagName" min-width="140" show-overflow-tooltip />
        <el-table-column label="节点" width="130">
          <template #default="{ row }">
            {{ row.nodeName }}
            <el-tag size="small" type="info">{{ row.timepoint }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="计划时间" prop="planTime" width="155" />
        <el-table-column label="通道" width="90" align="center">
          <template #default="{ row }"><dict-tag :options="fu_channel" :value="row.channel" /></template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }"><dict-tag :options="fu_task_status" :value="row.status" /></template>
        </el-table-column>
        <el-table-column label="次数" prop="attempts" width="55" align="center" />
        <el-table-column label="风险" width="70" align="center">
          <template #default="{ row }"><dict-tag :options="fu_risk_level" :value="row.riskLevel" /></template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" min-width="120" show-overflow-tooltip />
        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <template v-if="isOpen(row) && row.channel !== 'REMIND'">
              <el-button v-hasPermi="['followup:task:edit']" link type="primary" @click="openChat(row)">
                网页对话
              </el-button>
              <el-button v-hasPermi="['followup:task:edit']" link type="primary" @click="openManual(row)">
                人工录入
              </el-button>
              <el-dropdown trigger="click" @command="(c: string) => more(c, row)">
                <el-button link type="primary">更多</el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="sms">发送自填短信</el-dropdown-item>
                    <el-dropdown-item command="link">复制自填链接</el-dropdown-item>
                    <el-dropdown-item command="reschedule">改期 / 改通道</el-dropdown-item>
                    <el-dropdown-item command="cancel">取消任务</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </template>
            <el-button
              v-if="row.status === 'LOST'"
              v-hasPermi="['followup:task:edit']"
              link
              type="primary"
              @click="openManual(row)"
            >
              补录
            </el-button>
            <el-button v-if="row.recordId" link type="primary" @click="openRecords(row)">查看记录</el-button>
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

    <!-- 网页对话 -->
    <el-dialog
      v-model="chat.visible"
      :title="'网页对话随访 · ' + (chat.task?.patientName || '')"
      width="1100px"
      append-to-body
      destroy-on-close
      @closed="getList"
    >
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="mb-2"
        title="医护可代患者在线完成随访（如患者到院、视频随访），结果计入该任务。正式外呼由语音平台通过开放接口驱动同一对话引擎。"
      />
      <chat-panel ref="chatRef" />
    </el-dialog>

    <!-- 人工录入 -->
    <el-dialog
      v-model="manual.visible"
      :title="'人工回访录入 · ' + (manual.task?.patientName || '')"
      width="720px"
      append-to-body
      destroy-on-close
    >
      <div class="manual-body">
        <form-renderer v-if="manual.items.length" ref="rendererRef" v-model="manual.values" :items="manual.items" />
      </div>
      <template #footer>
        <el-button type="primary" :loading="buttonLoading" @click="submitManualForm">提交</el-button>
        <el-button @click="manual.visible = false">取消</el-button>
      </template>
    </el-dialog>

    <!-- 改期 -->
    <el-dialog v-model="resched.visible" title="改期 / 改通道" width="460px" append-to-body>
      <el-form label-width="90px">
        <el-form-item label="计划时间">
          <el-date-picker v-model="resched.planTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" />
        </el-form-item>
        <el-form-item label="截止时间">
          <el-date-picker v-model="resched.deadline" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" />
        </el-form-item>
        <el-form-item label="通道">
          <el-select v-model="resched.channel">
            <el-option
              v-for="d in fu_channel.filter((x: any) => x.value !== 'SIMULATION')"
              :key="d.value"
              :label="d.label"
              :value="d.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="备注"><el-input v-model="resched.remark" /></el-form-item>
      </el-form>
      <template #footer><el-button type="primary" @click="submitResched">确定</el-button></template>
    </el-dialog>

    <!-- 记录 -->
    <el-drawer v-model="rec.visible" title="随访记录" size="65%" append-to-body>
      <el-tabs v-if="rec.list.length > 1" v-model="rec.active">
        <el-tab-pane v-for="r in rec.list" :key="r.id" :label="r.startTime + ' ' + r.state" :name="String(r.id)" />
      </el-tabs>
      <record-viewer :record="rec.list.find(r => String(r.id) === rec.active) || rec.list[0]" />
    </el-drawer>
  </div>
</template>

<script setup name="FollowupTask" lang="ts">
import type { FormItem, RecordVO, TaskQuery, TaskVO } from '@/api/followup/types';
import {
  cancelTask,
  dispatchNow,
  getForm,
  listTask,
  sendTaskSms,
  startDialog,
  submitManual,
  taskLink,
  taskRecords,
  updateTask
} from '@/api/followup';
import { useLoading } from '@/hooks/async/useLoading';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import ChatPanel from '../components/ChatPanel.vue';
import FormRenderer from '../components/FormRenderer.vue';
import { parseJsonSafe } from '../components/json';
import RecordViewer from '../components/RecordViewer.vue';

const { fu_task_status, fu_channel, fu_risk_level } = toRefs<any>(
  useDict('fu_task_status', 'fu_channel', 'fu_risk_level')
);
const OPEN = ['PENDING', 'CALLING', 'NO_ANSWER', 'SMS_SENT'];
const list = ref<TaskVO[]>([]);
const total = ref(0);
const dateRange = ref<string[]>([]);
const quickFilter = ref('');
const buttonLoading = ref(false);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const queryFormRef = ref<ElFormInstance>();
const queryParams = ref<TaskQuery>({ pageNum: 1, pageSize: 10, params: {} });
const { ids, multiple, handleSelectionChange } = useTableSelection<TaskVO>(item => item.id);

const isOpen = (row: Partial<TaskVO>) => OPEN.includes(row.status || '');

const getList = async () => {
  await withLoading(async () => {
    queryParams.value.params = {};
    if (dateRange.value?.length === 2) {
      queryParams.value.params.beginPlanTime = dateRange.value[0] + ' 00:00:00';
      queryParams.value.params.endPlanTime = dateRange.value[1] + ' 23:59:59';
    }
    const res = await listTask(queryParams.value);
    list.value = res.data?.rows;
    total.value = res.data?.total;
  });
};
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  resetExtras: () => {
    dateRange.value = [];
    quickFilter.value = '';
  },
  afterReset: () => handleQuery()
});
const applyQuick = () => {
  queryParams.value.status =
    { todo: 'PENDING,CALLING,NO_ANSWER,SMS_SENT', need: 'ESCALATED,LOST,NO_ANSWER', done: 'COMPLETED' }[
      quickFilter.value
    ] || undefined;
  handleQuery();
};

const handleDispatch = async () => {
  const res: any = await dispatchNow();
  modal.msgSuccess(res.msg);
  getList();
};
const handleCancel = async (row?: Partial<TaskVO>) => {
  const { value } = await ElMessageBox.prompt('请输入取消原因', '取消随访任务', { inputPlaceholder: '如：患者已转院' });
  await cancelTask(row?.id || ids.value, value);
  modal.msgSuccess('已取消');
  getList();
};

// 网页对话
const chatRef = ref<InstanceType<typeof ChatPanel>>();
const chat = reactive<{ visible: boolean; task?: Partial<TaskVO> }>({ visible: false });
const openChat = async (row: Partial<TaskVO>) => {
  chat.task = row;
  const r = await startDialog(row.id);
  chat.visible = true;
  await nextTick();
  chatRef.value?.begin(r.data);
};

// 人工录入
const rendererRef = ref<InstanceType<typeof FormRenderer>>();
const manual = reactive<{ visible: boolean; task?: Partial<TaskVO>; items: FormItem[]; values: Record<string, any> }>({
  visible: false,
  items: [],
  values: {}
});
const openManual = async (row: Partial<TaskVO>) => {
  const form = (await getForm(row.formId)).data;
  manual.task = row;
  manual.items = parseJsonSafe(form.items, []);
  manual.values = {};
  manual.visible = true;
};
const submitManualForm = async () => {
  const missing = rendererRef.value?.validate();
  if (missing) {
    modal.msgWarning('请填写：' + missing);
    return;
  }
  buttonLoading.value = true;
  try {
    const r = await submitManual(manual.task!.id, rendererRef.value!.values());
    modal.msgSuccess(r.data.alerts?.length ? `已提交，生成 ${r.data.alerts.length} 条异常工单` : '已提交');
    manual.visible = false;
    getList();
  } finally {
    buttonLoading.value = false;
  }
};

// 更多
const resched = reactive<any>({ visible: false });
const more = async (cmd: string, row: Partial<TaskVO>) => {
  if (cmd === 'sms') {
    await sendTaskSms(row.id);
    modal.msgSuccess('已发送自填问卷短信');
    getList();
  } else if (cmd === 'link') {
    const link = (await taskLink(row.id)).data;
    await navigator.clipboard?.writeText(link).catch(() => undefined);
    ElMessageBox.alert(link, '患者自填链接（已复制）');
  } else if (cmd === 'reschedule') {
    Object.assign(resched, {
      visible: true,
      id: row.id,
      planTime: row.planTime,
      deadline: row.deadline,
      channel: row.channel,
      remark: row.remark
    });
  } else if (cmd === 'cancel') {
    handleCancel(row);
  }
};
const submitResched = async () => {
  await updateTask({
    id: resched.id,
    planTime: resched.planTime,
    deadline: resched.deadline,
    channel: resched.channel,
    remark: resched.remark
  });
  resched.visible = false;
  modal.msgSuccess('已改期');
  getList();
};

// 记录
const rec = reactive<{ visible: boolean; list: RecordVO[]; active: string }>({ visible: false, list: [], active: '' });
const openRecords = async (row: Partial<TaskVO>) => {
  rec.list = (await taskRecords(row.id)).data;
  rec.active = String(row.recordId);
  rec.visible = true;
};

onMounted(getList);
</script>

<style scoped lang="scss">
.manual-body {
  max-height: 60vh;
  overflow-y: auto;
  padding-right: 8px;
}
</style>
