<template>
  <div class="p-2 app-container">
    <el-card v-show="showSearch" shadow="hover" class="mb-2">
      <el-form ref="queryFormRef" :model="queryParams" :inline="true">
        <el-form-item label="姓名" prop="patientName">
          <el-input v-model="queryParams.patientName" placeholder="姓名" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="住院号" prop="patientNo">
          <el-input v-model="queryParams.patientNo" placeholder="住院号" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="机构" prop="orgName">
          <el-input
            v-model="queryParams.orgName"
            placeholder="医共体成员院/院区"
            clearable
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="科室" prop="deptName">
          <el-input v-model="queryParams.deptName" placeholder="出院科室" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="诊断编码" prop="diagCode">
          <el-input
            v-model="queryParams.diagCode"
            placeholder="ICD-10 前缀，如 I21"
            clearable
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="风险" prop="riskLevel">
          <el-select v-model="queryParams.riskLevel" clearable style="width: 110px">
            <el-option v-for="d in fu_risk_level" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="queryParams.status" clearable style="width: 110px">
            <el-option v-for="d in fu_patient_status" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="出院日期">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="-"
            start-placeholder="开始"
            end-placeholder="结束"
            style="width: 240px"
          />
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
            <el-button v-hasPermi="['followup:patient:add']" type="primary" plain icon="Plus" @click="handleAdd">
              新增患者
            </el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button
              v-hasPermi="['followup:patient:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              删除
            </el-button>
          </el-col>
          <el-col :span="1.5">
            <el-upload
              v-hasPermi="['followup:patient:add']"
              :show-file-list="false"
              accept=".xlsx,.xls"
              :http-request="doImport"
            >
              <el-button type="info" plain icon="Upload">Excel 导入</el-button>
            </el-upload>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['followup:patient:add']" link type="primary" @click="downloadTemplate">
              下载导入模板
            </el-button>
          </el-col>
          <right-toolbar v-model:show-search="showSearch" @query-table="getList" />
        </el-row>
      </template>
      <el-table v-loading="loading" :data="list" border @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="45" align="center" />
        <el-table-column label="姓名" width="100">
          <template #default="{ row }">
            <el-link type="primary" @click="openDetail(row)">{{ row.patientName }}</el-link>
          </template>
        </el-table-column>
        <el-table-column label="性别/年龄" width="90" align="center">
          <template #default="{ row }">{{ genderText(row.gender) }} / {{ row.age ?? '-' }}</template>
        </el-table-column>
        <el-table-column label="住院号" prop="patientNo" width="120" />
        <el-table-column label="机构/科室" width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ row.orgName ? row.orgName + ' · ' : '' }}{{ row.deptName }}</template>
        </el-table-column>
        <el-table-column label="电话" width="120">
          <template #default="{ row }">{{ maskPhone(row.phone) }}</template>
        </el-table-column>
        <el-table-column label="诊断" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ row.diagCode }} {{ row.diagName }}</template>
        </el-table-column>
        <el-table-column label="出院日期" prop="dischargeDate" width="105" align="center" />
        <el-table-column label="风险" width="80" align="center">
          <template #default="{ row }"><dict-tag :options="fu_risk_level" :value="row.riskLevel" /></template>
        </el-table-column>
        <el-table-column label="状态" width="85" align="center">
          <template #default="{ row }">
            <dict-tag :options="fu_patient_status" :value="row.status" />
            <el-tag v-if="row.optOut === '1'" type="info" size="small">拒访</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="科研同意" width="80" align="center">
          <template #default="{ row }">
            <el-icon v-if="row.researchConsent === '1'" color="#67c23a"><CircleCheck /></el-icon>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="170" align="center" fixed="right">
          <template #default="{ row }">
            <el-button v-hasPermi="['followup:patient:edit']" link type="primary" @click="handleUpdate(row)">
              修改
            </el-button>
            <el-button v-hasPermi="['followup:patient:edit']" link type="primary" @click="openEnroll(row)">
              入组
            </el-button>
            <el-button v-hasPermi="['followup:patient:query']" link type="primary" @click="showAppLink(row)">
              患者端
            </el-button>
            <el-button v-hasPermi="['followup:patient:query']" link type="primary" @click="openReport(row)">
              报告
            </el-button>
            <el-button v-hasPermi="['followup:patient:remove']" link type="danger" @click="handleDelete(row)">
              删除
            </el-button>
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

    <!-- 新增 / 修改 -->
    <el-dialog v-model="dialog.visible" :title="dialog.title" width="760px" append-to-body>
      <el-form ref="patientFormRef" :model="form" :rules="rules" label-width="100px">
        <el-row>
          <el-col :span="12">
            <el-form-item label="姓名" prop="patientName"><el-input v-model="form.patientName" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="住院号" prop="patientNo"><el-input v-model="form.patientNo" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="性别" prop="gender">
              <el-radio-group v-model="form.gender">
                <el-radio value="0">男</el-radio>
                <el-radio value="1">女</el-radio>
                <el-radio value="2">未知</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="出生日期" prop="birthDate">
              <el-date-picker v-model="form.birthDate" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话" prop="phone"><el-input v-model="form.phone" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="家属电话" prop="contactPhone"><el-input v-model="form.contactPhone" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="机构/院区" prop="orgName">
              <el-input v-model="form.orgName" placeholder="医共体成员院，单院可不填" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="出院科室" prop="deptName"><el-input v-model="form.deptName" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="主管医生" prop="doctorName"><el-input v-model="form.doctorName" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="诊断编码" prop="diagCode">
              <el-input v-model="form.diagCode" placeholder="ICD-10，如 I21.0" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="诊断名称" prop="diagName"><el-input v-model="form.diagName" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手术/操作" prop="operationName">
              <el-input v-model="form.operationName" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手术类型" prop="surgeryType">
              <el-select v-model="form.surgeryType" filterable allow-create clearable placeholder="用于个性化宣教">
                <el-option
                  v-for="t in ['骨科', '普外', '胸外', '妇科', '泌尿', '神经外科', '心外']"
                  :key="t"
                  :label="t"
                  :value="t"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手术时间" prop="surgeryTime">
              <el-date-picker
                v-model="form.surgeryTime"
                type="datetime"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="研究分组" prop="studyGroup">
              <el-select v-model="form.studyGroup" clearable placeholder="非研究对象不选">
                <el-option v-for="d in fu_study_group" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="入院日期" prop="admissionDate">
              <el-date-picker v-model="form.admissionDate" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="出院日期" prop="dischargeDate">
              <el-date-picker v-model="form.dischargeDate" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="知情同意书">
              <file-upload
                v-model="form.consentFile"
                :limit="3"
                :file-size="10"
                :file-type="['pdf', 'jpg', 'jpeg', 'png']"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="科研知情同意">
              <el-switch v-model="form.researchConsent" active-value="1" inactive-value="0" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="拒绝随访">
              <el-switch v-model="form.optOut" active-value="1" inactive-value="0" />
            </el-form-item>
          </el-col>
          <el-col v-if="form.id" :span="12">
            <el-form-item label="随访状态">
              <el-select v-model="form.status">
                <el-option v-for="d in fu_patient_status" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="form.id ? 12 : 24">
            <el-form-item label="队列标签" prop="cohortTags">
              <el-input v-model="form.cohortTags" placeholder="逗号分隔" />
            </el-form-item>
          </el-col>
          <el-col v-if="!form.id" :span="24">
            <el-form-item label="自动入组">
              <el-switch v-model="autoEnroll" />
              <span class="tip">按诊断编码 / 科室自动匹配随访计划并生成任务</span>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注" prop="remark"><el-input v-model="form.remark" type="textarea" /></el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button :loading="buttonLoading" type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="closeDialog">取 消</el-button>
      </template>
    </el-dialog>

    <!-- 入组 -->
    <el-dialog v-model="enroll.visible" title="入组随访计划" width="420px" append-to-body>
      <el-select v-model="enroll.planId" placeholder="选择随访计划" style="width: 100%">
        <el-option v-for="p in plans" :key="p.id" :label="p.planName" :value="p.id" />
      </el-select>
      <template #footer>
        <el-button type="primary" :disabled="!enroll.planId" @click="doEnroll">确 定</el-button>
      </template>
    </el-dialog>

    <!-- 详情 -->
    <el-drawer v-model="detail.visible" :title="detail.patient?.patientName + ' · 随访档案'" size="70%" append-to-body>
      <template v-if="detail.patient">
        <el-descriptions :column="4" border size="small">
          <el-descriptions-item label="住院号">{{ detail.patient.patientNo }}</el-descriptions-item>
          <el-descriptions-item label="性别/年龄">
            {{ genderText(detail.patient.gender) }} / {{ detail.patient.age ?? '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="电话">{{ detail.patient.phone }}</el-descriptions-item>
          <el-descriptions-item label="科室">{{ detail.patient.deptName }}</el-descriptions-item>
          <el-descriptions-item label="诊断" :span="2">
            {{ detail.patient.diagCode }} {{ detail.patient.diagName }}
          </el-descriptions-item>
          <el-descriptions-item label="手术">{{ detail.patient.operationName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="出院">{{ detail.patient.dischargeDate }}</el-descriptions-item>
        </el-descriptions>
        <div class="section-title">随访时间轴</div>
        <el-table :data="detail.tasks" size="small" border highlight-current-row @current-change="selectTask">
          <el-table-column label="节点" prop="nodeName" width="130" />
          <el-table-column label="时间点" prop="timepoint" width="70" />
          <el-table-column label="计划时间" prop="planTime" width="155" />
          <el-table-column label="通道" width="95">
            <template #default="{ row }"><dict-tag :options="fu_channel" :value="row.channel" /></template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }"><dict-tag :options="fu_task_status" :value="row.status" /></template>
          </el-table-column>
          <el-table-column label="风险" width="70">
            <template #default="{ row }"><dict-tag :options="fu_risk_level" :value="row.riskLevel" /></template>
          </el-table-column>
          <el-table-column label="备注" prop="remark" show-overflow-tooltip />
        </el-table>
        <div class="section-title">
          随访记录
          <span class="tip">（点击上方任务查看对应记录）</span>
        </div>
        <record-viewer :record="detail.record" />
      </template>
    </el-drawer>
  </div>
</template>

<script setup name="FollowupPatient" lang="ts">
import type { PatientForm, PatientQuery, PatientVO, PlanVO, RecordVO, TaskVO } from '@/api/followup/types';
import {
  addPatient,
  delPatient,
  enrollPatient,
  getPatient,
  getRecord,
  listPatient,
  listTask,
  planOptions,
  updatePatient,
  importPatients,
  patientAppLink
} from '@/api/followup';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { download } from '@/utils/request';
import RecordViewer from '../components/RecordViewer.vue';

const { fu_risk_level, fu_patient_status, fu_task_status, fu_channel, fu_study_group } = toRefs<any>(
  useDict('fu_risk_level', 'fu_patient_status', 'fu_task_status', 'fu_channel', 'fu_study_group')
);
const list = ref<PatientVO[]>([]);
const total = ref(0);
const buttonLoading = ref(false);
const autoEnroll = ref(true);
const dateRange = ref<string[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const queryFormRef = ref<ElFormInstance>();
const patientFormRef = ref<ElFormInstance>();

const initFormData: PatientForm = { gender: '2', researchConsent: '0', optOut: '0' };
const data = reactive<PageData<PatientForm, PatientQuery>>({
  form: { ...initFormData },
  queryParams: { pageNum: 1, pageSize: 10, params: {} },
  rules: {
    patientName: [{ required: true, message: '姓名不能为空', trigger: 'blur' }],
    phone: [{ required: true, message: '联系电话不能为空', trigger: 'blur' }],
    dischargeDate: [{ required: true, message: '出院日期不能为空', trigger: 'change' }]
  }
});
const { queryParams, form, rules } = toRefs(data);
const { ids, multiple, handleSelectionChange } = useTableSelection<PatientVO>(item => item.id);
const {
  dialog,
  resetForm: reset,
  openDialog,
  showDialog,
  closeDialog
} = useFormDialog({
  form,
  formRef: patientFormRef,
  initialFormData: initFormData
});

// 导入错误含 Excel 原始内容，渲染为 HTML 前必须转义
const escapeHtml = (s: string) =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const maskPhone = (p?: string) => (p && p.length >= 7 ? p.slice(0, 3) + '****' + p.slice(-4) : p || '-');
const downloadTemplate = () => download('/followup/patient/importTemplate', {}, '出院患者导入模板.xlsx');
const doImport = async (opt: any) => {
  const r = (await importPatients(opt.file)).data;
  const msg =
    `新增 ${r.created} 人，更新 ${r.updated} 人，自动生成随访任务 ${r.tasks} 个` +
    (r.errors?.length ? `<br/>失败 ${r.errors.length} 行：<br/>` + r.errors.map(escapeHtml).join('<br/>') : '');
  ElMessageBox.alert(msg, '导入结果', { dangerouslyUseHTMLString: true });
  getList();
};
const showAppLink = async (row: Partial<PatientVO>) => {
  const link = (await patientAppLink(row.id!)).data;
  await navigator.clipboard?.writeText(link).catch(() => undefined);
  ElMessageBox.alert(
    '<p>链接已复制，可配置到公众号菜单 / 模板消息，或生成二维码贴在床旁：</p><p style="word-break:break-all"><a href="' +
      link +
      '" target="_blank">' +
      link +
      '</a></p>',
    row.patientName + ' · 患者端智能体',
    { dangerouslyUseHTMLString: true }
  );
};
const openReport = (row: Partial<PatientVO>) =>
  window.open(`${import.meta.env.BASE_URL}fu/report/${row.id}`.replace('//', '/'), '_blank');
const genderText = (g?: string) => ({ '0': '男', '1': '女' })[g || ''] || '-';

const getList = async () => {
  await withLoading(async () => {
    queryParams.value.params = {};
    if (dateRange.value?.length === 2) {
      queryParams.value.params.beginDischargeDate = dateRange.value[0];
      queryParams.value.params.endDischargeDate = dateRange.value[1];
    }
    const res = await listPatient(queryParams.value);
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
  resetExtras: () => (dateRange.value = []),
  afterReset: () => handleQuery()
});

const handleAdd = () => {
  autoEnroll.value = true;
  openDialog('新增随访患者');
};
const handleUpdate = async (row: Partial<PatientVO>) => {
  reset();
  const res = await getPatient(row.id);
  Object.assign(form.value, res.data);
  showDialog('修改随访患者');
};
const submitForm = () => {
  patientFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    buttonLoading.value = true;
    try {
      if (form.value.id) {
        await updatePatient(form.value);
      } else {
        await addPatient(form.value, autoEnroll.value);
      }
      modal.msgSuccess('保存成功');
      closeDialog();
      await getList();
    } finally {
      buttonLoading.value = false;
    }
  });
};
const handleDelete = async (row?: Partial<PatientVO>) => {
  const target = row?.id || ids.value;
  await modal.confirm('删除患者将同时删除其未执行的随访任务，是否继续？');
  await delPatient(target);
  modal.msgSuccess('删除成功');
  await getList();
};

// 入组
const plans = ref<PlanVO[]>([]);
const enroll = reactive<{ visible: boolean; patientId?: string | number; planId?: string | number }>({
  visible: false
});
const openEnroll = async (row: Partial<PatientVO>) => {
  plans.value = (await planOptions()).data;
  enroll.patientId = row.id;
  enroll.planId = undefined;
  enroll.visible = true;
};
const doEnroll = async () => {
  const res: any = await enrollPatient(enroll.patientId!, enroll.planId!);
  modal.msgSuccess(res.msg);
  enroll.visible = false;
};

// 详情
const detail = reactive<{ visible: boolean; patient?: Partial<PatientVO>; tasks: TaskVO[]; record?: RecordVO | null }>({
  visible: false,
  tasks: []
});
const openDetail = async (row: Partial<PatientVO>) => {
  detail.patient = row;
  detail.record = null;
  detail.visible = true;
  detail.tasks = (await listTask({ pageNum: 1, pageSize: 100, patientId: row.id })).data.rows;
  const done = detail.tasks.find(t => t.recordId);
  if (done) selectTask(done);
};
const selectTask = async (t?: TaskVO) => {
  detail.record = t?.recordId ? (await getRecord(t.recordId)).data : null;
};

onMounted(getList);
</script>

<style scoped lang="scss">
.tip {
  margin-left: 8px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  font-weight: normal;
}
.section-title {
  font-weight: 600;
  margin: 16px 0 8px;
}
</style>
