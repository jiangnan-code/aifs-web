<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <el-button v-hasPermi="['followup:plan:add']" type="primary" plain icon="Plus" @click="open()">
          新建随访计划
        </el-button>
        <span class="tip">
          计划 = 入组规则（诊断 / 科室）+ 随访时间轴（出院后第 N
          天用哪张表单、走哪个通道）。出院患者同步后自动入组生成任务。
        </span>
      </template>
      <el-table v-loading="loading" :data="list" border>
        <el-table-column label="计划名称" prop="planName" min-width="180" />
        <el-table-column label="入组诊断" prop="diagCodes" width="140">
          <template #default="{ row }">{{ row.diagCodes || '不限' }}</template>
        </el-table-column>
        <el-table-column label="适用科室" prop="deptNames" width="140">
          <template #default="{ row }">{{ row.deptNames || '全院' }}</template>
        </el-table-column>
        <el-table-column label="自动入组" width="85" align="center">
          <template #default="{ row }">{{ row.autoEnroll === 'Y' ? '是' : '否' }}</template>
        </el-table-column>
        <el-table-column label="随访时间轴" min-width="320">
          <template #default="{ row }">
            <el-tag v-for="n in parseNodes(row.nodes)" :key="n.timepoint" class="mr-1 mb-1" effect="plain">
              {{ n.timepoint }} · 第{{ n.offsetDays }}天 · {{ channelText(n.channel) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === '0' ? 'success' : 'info'">{{ row.status === '0' ? '启用' : '停用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button v-hasPermi="['followup:plan:edit']" link type="primary" @click="open(row)">修改</el-button>
            <el-button v-hasPermi="['followup:plan:remove']" link type="danger" @click="remove(row)">删除</el-button>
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

    <el-dialog v-model="visible" :title="form.id ? '修改随访计划' : '新建随访计划'" width="1280px" append-to-body>
      <el-form :model="form" label-width="100px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="计划名称" required><el-input v-model="form.planName" /></el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="自动入组">
              <el-switch v-model="form.autoEnroll" active-value="Y" inactive-value="N" />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="启用">
              <el-switch v-model="form.status" active-value="0" inactive-value="1" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="入组诊断">
              <el-input v-model="form.diagCodes" placeholder="ICD-10 前缀，逗号分隔，如 I21,I25；空=不限" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="适用科室">
              <el-input v-model="form.deptNames" placeholder="逗号分隔；空=全院" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-divider content-position="left">随访时间轴</el-divider>
        <el-table :data="nodes" size="small" border>
          <el-table-column label="节点名称" min-width="130">
            <template #default="{ row }"><el-input v-model="row.name" size="small" /></template>
          </el-table-column>
          <el-table-column label="时间点编码" width="110">
            <template #default="{ row }">
              <el-input v-model="row.timepoint" size="small" placeholder="D7 / M1" />
            </template>
          </el-table-column>
          <el-table-column label="时间锚点" width="210">
            <template #default="{ row }">
              <el-select v-model="row.anchor" size="small" style="width: 90px">
                <el-option label="出院后" value="DISCHARGE" />
                <el-option label="手术后" value="SURGERY" />
              </el-select>
              <el-input-number
                v-if="row.anchor === 'SURGERY'"
                v-model="row.offsetHours"
                size="small"
                controls-position="right"
                style="width: 90px"
              />
              <el-input-number
                v-else
                v-model="row.offsetDays"
                :min="0"
                size="small"
                controls-position="right"
                style="width: 90px"
              />
              {{ row.anchor === 'SURGERY' ? '时' : '天' }}
            </template>
          </el-table-column>
          <el-table-column label="时间窗(天)" width="110">
            <template #default="{ row }">
              <el-input-number
                v-model="row.windowDays"
                :min="1"
                size="small"
                controls-position="right"
                style="width: 90px"
              />
            </template>
          </el-table-column>
          <el-table-column label="表单 / 提醒内容" min-width="220">
            <template #default="{ row }">
              <el-input
                v-if="row.channel === 'REMIND'"
                v-model="row.message"
                size="small"
                placeholder="如：{name}您好，请于本周回{dept}复诊"
              />
              <el-select v-else v-model="row.formId" size="small">
                <el-option v-for="f in forms" :key="f.id" :label="f.formName" :value="f.id" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="完成后推送宣教" width="160">
            <template #default="{ row }">
              <el-select v-model="row.educationIds" size="small" multiple collapse-tags clearable placeholder="无">
                <el-option v-for="e in eduOptions" :key="e.id" :label="e.title" :value="e.id" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="首选通道" width="120">
            <template #default="{ row }">
              <el-select v-model="row.channel" size="small">
                <el-option label="AI 电话" value="AI_CALL" />
                <el-option label="短信自填" value="SMS_FORM" />
                <el-option label="人工" value="MANUAL" />
                <el-option label="仅提醒" value="REMIND" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column width="50">
            <template #default="{ $index }">
              <el-button link type="danger" icon="Delete" @click="nodes.splice($index, 1)" />
            </template>
          </el-table-column>
        </el-table>
        <el-button class="mt-2" size="small" icon="Plus" @click="addNode">添加节点</el-button>
        <div class="tip mt-2">
          时间窗：超过“出院后天数 + 时间窗”仍未完成则判定该时间点失访；AI
          电话未接通会按重拨策略重试，仍失败自动降级短信自填。
        </div>
        <el-form-item label="备注" class="mt-2"><el-input v-model="form.remark" type="textarea" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" :loading="saving" @click="save">保 存</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="FollowupPlan" lang="ts">
import type { FormVO, PlanForm, PlanNode, PlanQuery, PlanVO } from '@/api/followup/types';
import { addPlan, delPlan, educationOptions, formOptions, getPlan, listPlan, updatePlan } from '@/api/followup';
import { useLoading } from '@/hooks/async/useLoading';
import modal from '@/plugins/modal';
import { parseJsonSafe } from '../components/json';

const list = ref<PlanVO[]>([]);
const total = ref(0);
const { loading, withLoading } = useLoading(true);
const queryParams = ref<PlanQuery>({ pageNum: 1, pageSize: 10 });
const forms = ref<FormVO[]>([]);
const visible = ref(false);
const saving = ref(false);
const form = ref<PlanForm>({});
const nodes = ref<PlanNode[]>([]);

const parseNodes = (s: string): PlanNode[] => {
  try {
    return parseJsonSafe(s, []);
  } catch {
    return [];
  }
};
const channelText = (c: string) => ({ AI_CALL: 'AI电话', SMS_FORM: '短信', MANUAL: '人工', REMIND: '提醒' })[c] || c;

const getList = async () => {
  await withLoading(async () => {
    const res = await listPlan(queryParams.value);
    list.value = res.data?.rows;
    total.value = res.data?.total;
  });
};
const eduOptions = ref<any[]>([]);
const open = async (row?: Partial<PlanVO>) => {
  forms.value = (await formOptions()).data;
  eduOptions.value = (await educationOptions()).data;
  form.value = row ? { ...(await getPlan(row.id)).data } : { autoEnroll: 'Y', status: '0' };
  nodes.value = parseNodes(form.value.nodes || '').map(n => ({ ...n, anchor: (n as any).anchor || 'DISCHARGE' }));
  visible.value = true;
};
const addNode = () => {
  const last = nodes.value[nodes.value.length - 1];
  const days = last ? last.offsetDays * 2 || 7 : 7;
  nodes.value.push({
    name: `出院后${days}天`,
    timepoint: 'D' + days,
    offsetDays: days,
    windowDays: 7,
    formId: last?.formId,
    channel: 'AI_CALL'
  });
};
const save = async () => {
  if (!form.value.planName || !nodes.value.length) {
    modal.msgWarning('请填写计划名称并至少添加一个节点');
    return;
  }
  saving.value = true;
  try {
    form.value.nodes = JSON.stringify(nodes.value);
    if (form.value.id) {
      await updatePlan(form.value);
    } else {
      await addPlan(form.value);
    }
    modal.msgSuccess('保存成功');
    visible.value = false;
    getList();
  } finally {
    saving.value = false;
  }
};
const remove = async (row: Partial<PlanVO>) => {
  await modal.confirm(`确认删除计划「${row.planName}」？`);
  await delPlan(row.id);
  modal.msgSuccess('已删除');
  getList();
};
onMounted(getList);
</script>

<style scoped lang="scss">
.tip {
  margin-left: 12px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
</style>
