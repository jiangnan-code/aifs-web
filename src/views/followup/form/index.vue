<template>
  <div class="p-2 app-container">
    <el-card shadow="hover" class="mb-2">
      <el-form ref="queryFormRef" :model="queryParams" :inline="true">
        <el-form-item label="名称" prop="formName">
          <el-input v-model="queryParams.formName" clearable @keyup.enter="getList" />
        </el-form-item>
        <el-form-item label="类型" prop="formType">
          <el-select v-model="queryParams.formType" clearable style="width: 120px">
            <el-option v-for="d in fu_form_type" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" icon="Search" @click="getList">搜索</el-button></el-form-item>
      </el-form>
    </el-card>
    <el-card shadow="hover">
      <template #header>
        <el-button v-hasPermi="['followup:form:add']" type="primary" plain icon="Plus" @click="openDesigner()">
          新建表单 / 话术
        </el-button>
      </template>
      <el-table v-loading="loading" :data="list" border>
        <el-table-column label="名称" prop="formName" min-width="200" />
        <el-table-column label="类型" width="90" align="center">
          <template #default="{ row }"><dict-tag :options="fu_form_type" :value="row.formType" /></template>
        </el-table-column>
        <el-table-column label="适用诊断" prop="diagCodes" width="120" />
        <el-table-column label="题数" width="70" align="center">
          <template #default="{ row }">{{ countItems(row.items) }}</template>
        </el-table-column>
        <el-table-column label="版本" width="70" align="center">
          <template #default="{ row }">v{{ row.version }}</template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === '0' ? 'success' : 'info'">{{ row.status === '0' ? '启用' : '停用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="说明" prop="remark" min-width="200" show-overflow-tooltip />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button v-hasPermi="['followup:form:edit']" link type="primary" @click="openDesigner(row)">
              设计
            </el-button>
            <el-button v-hasPermi="['followup:form:add']" link type="primary" @click="copy(row)">复制</el-button>
            <el-button v-hasPermi="['followup:form:remove']" link type="danger" @click="remove(row)">删除</el-button>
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

    <el-dialog
      v-model="designer.visible"
      :title="form.id ? '设计表单：' + form.formName : '新建表单'"
      fullscreen
      append-to-body
      destroy-on-close
    >
      <el-form :model="form" label-width="90px" class="basic">
        <el-row :gutter="12">
          <el-col :md="8">
            <el-form-item label="名称" required><el-input v-model="form.formName" /></el-form-item>
          </el-col>
          <el-col :md="4">
            <el-form-item label="类型">
              <el-select v-model="form.formType">
                <el-option v-for="d in fu_form_type" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :md="6">
            <el-form-item label="适用诊断">
              <el-input v-model="form.diagCodes" placeholder="ICD 前缀，逗号分隔" />
            </el-form-item>
          </el-col>
          <el-col :md="6">
            <el-form-item label="状态">
              <el-switch
                v-model="form.status"
                active-value="0"
                inactive-value="1"
                active-text="启用"
                inactive-text="停用"
              />
            </el-form-item>
          </el-col>
          <el-col :md="12">
            <el-form-item label="AI 开场白">
              <el-input v-model="form.openingText" placeholder="支持 {hospital} {dept} {name} {diag} {dischargeDate}" />
            </el-form-item>
          </el-col>
          <el-col :md="12">
            <el-form-item label="AI 结束语"><el-input v-model="form.closingText" /></el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <el-tabs v-model="designer.tab">
        <el-tab-pane label="题目设计" name="design">
          <el-row :gutter="12">
            <el-col :md="7">
              <div class="item-list">
                <div
                  v-for="(it, i) in items"
                  :key="i"
                  class="item-row"
                  :class="{ active: i === current }"
                  @click="current = i"
                >
                  <span class="idx">{{ i + 1 }}</span>
                  <div class="item-main">
                    <div class="item-title">{{ it.title || '（未命名题目）' }}</div>
                    <div class="item-meta">{{ it.code }} · {{ typeText(it.type) }} · {{ it.varCode || '-' }}</div>
                  </div>
                  <div class="item-ops" @click.stop>
                    <el-button link icon="ArrowUp" :disabled="i === 0" @click="move(i, -1)" />
                    <el-button link icon="ArrowDown" :disabled="i === items.length - 1" @click="move(i, 1)" />
                    <el-button link type="danger" icon="Delete" @click="removeItem(i)" />
                  </div>
                </div>
                <el-dropdown class="mt-2" @command="addItem">
                  <el-button type="primary" plain icon="Plus">添加题目</el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item v-for="t in TYPES" :key="t.value" :command="t.value">
                        {{ t.label }}
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </el-col>
            <el-col :md="17">
              <el-empty v-if="!cur" description="请选择或添加题目" />
              <el-form v-else label-width="110px" class="item-editor">
                <el-row :gutter="12">
                  <el-col :md="8">
                    <el-form-item label="题目编码">
                      <el-input v-model="cur.code" placeholder="唯一，如 fever" />
                    </el-form-item>
                  </el-col>
                  <el-col :md="8">
                    <el-form-item label="题型">
                      <el-select v-model="cur.type">
                        <el-option v-for="t in TYPES" :key="t.value" :label="t.label" :value="t.value" />
                      </el-select>
                    </el-form-item>
                  </el-col>
                  <el-col :md="8">
                    <el-form-item label="必答"><el-switch v-model="cur.required" /></el-form-item>
                  </el-col>
                  <el-col :span="24">
                    <el-form-item label="书面题干">
                      <el-input v-model="cur.title" placeholder="问卷 / 报表展示用" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="24">
                    <el-form-item label="AI 口语问法">
                      <el-input
                        v-model="cur.ask"
                        type="textarea"
                        :rows="2"
                        placeholder="电话里怎么问，口语化、一次只问一件事；为空则用书面题干"
                      />
                    </el-form-item>
                  </el-col>
                  <el-col :md="8">
                    <el-form-item label="科研变量名">
                      <el-input v-model="cur.varCode" placeholder="snake_case，如 pain_nrs" />
                    </el-form-item>
                  </el-col>
                  <el-col :md="8">
                    <el-form-item label="术语编码">
                      <el-input v-model="cur.termCode" placeholder="LOINC / SNOMED / CDE" />
                    </el-form-item>
                  </el-col>
                  <el-col :md="8">
                    <el-form-item label="计入总分"><el-switch v-model="cur.scored" /></el-form-item>
                  </el-col>
                </el-row>

                <template v-if="cur.type === 'NUMBER' || cur.type === 'SCALE'">
                  <el-divider content-position="left">数值与异常规则</el-divider>
                  <el-row :gutter="12">
                    <el-col :md="6">
                      <el-form-item label="单位"><el-input v-model="cur.unit" /></el-form-item>
                    </el-col>
                    <el-col :md="6">
                      <el-form-item label="正常下限">
                        <el-input-number v-model="cur.min" controls-position="right" />
                      </el-form-item>
                    </el-col>
                    <el-col :md="6">
                      <el-form-item label="正常上限">
                        <el-input-number v-model="cur.max" controls-position="right" />
                      </el-form-item>
                    </el-col>
                    <el-col :md="6">
                      <el-form-item label="越界级别">
                        <el-select v-model="cur.abnormalLevel" clearable>
                          <el-option v-for="l in LEVELS" :key="l" :label="l" :value="l" />
                        </el-select>
                      </el-form-item>
                    </el-col>
                    <el-col :span="24">
                      <el-form-item label="异常提示">
                        <el-input v-model="cur.abnormalTip" placeholder="生成工单时的建议处置" />
                      </el-form-item>
                    </el-col>
                  </el-row>
                </template>

                <template v-if="hasOptions">
                  <el-divider content-position="left">选项（同义词用于 AI 理解口语，越全识别越准）</el-divider>
                  <el-table :data="cur.options" size="small" border>
                    <el-table-column label="值" width="70">
                      <template #default="{ row }"><el-input v-model="row.value" size="small" /></template>
                    </el-table-column>
                    <el-table-column label="选项文字" width="140">
                      <template #default="{ row }"><el-input v-model="row.label" size="small" /></template>
                    </el-table-column>
                    <el-table-column label="口语同义词（逗号分隔）" min-width="220">
                      <template #default="{ row }">
                        <el-input
                          :model-value="(row.keywords || []).join(',')"
                          size="small"
                          @update:model-value="(v: string) => (row.keywords = splitKw(v))"
                        />
                      </template>
                    </el-table-column>
                    <el-table-column label="分值" width="80">
                      <template #default="{ row }">
                        <el-input-number v-model="row.score" size="small" :controls="false" style="width: 60px" />
                      </template>
                    </el-table-column>
                    <el-table-column label="异常" width="100">
                      <template #default="{ row }">
                        <el-select v-model="row.abnormal" size="small" clearable>
                          <el-option v-for="l in LEVELS" :key="l" :label="l" :value="l" />
                        </el-select>
                      </template>
                    </el-table-column>
                    <el-table-column label="异常提示" min-width="160">
                      <template #default="{ row }"><el-input v-model="row.tip" size="small" /></template>
                    </el-table-column>
                    <el-table-column label="推送宣教" width="150">
                      <template #default="{ row }">
                        <el-select
                          v-model="row.educationIds"
                          size="small"
                          multiple
                          collapse-tags
                          clearable
                          placeholder="无"
                        >
                          <el-option v-for="e in eduOptions" :key="e.id" :label="e.title" :value="e.id" />
                        </el-select>
                      </template>
                    </el-table-column>
                    <el-table-column label="跳转到" width="120">
                      <template #default="{ row }">
                        <el-select v-model="row.jump" size="small" clearable>
                          <el-option v-for="c in jumpTargets" :key="c.value" :label="c.label" :value="c.value" />
                        </el-select>
                      </template>
                    </el-table-column>
                    <el-table-column width="50">
                      <template #default="{ $index }">
                        <el-button link type="danger" icon="Delete" @click="cur.options!.splice($index, 1)" />
                      </template>
                    </el-table-column>
                  </el-table>
                  <el-button class="mt-2" size="small" icon="Plus" @click="addOption">添加选项</el-button>
                </template>

                <el-divider content-position="left">流程控制</el-divider>
                <el-row :gutter="12">
                  <el-col :md="8">
                    <el-form-item label="默认下一题">
                      <el-select v-model="cur.next" clearable placeholder="顺序下一题">
                        <el-option v-for="c in jumpTargets" :key="c.value" :label="c.label" :value="c.value" />
                      </el-select>
                    </el-form-item>
                  </el-col>
                  <el-col :md="8">
                    <el-form-item label="仅当题目">
                      <el-select v-model="cur.dependsOn" clearable placeholder="无前置条件">
                        <el-option
                          v-for="c in items.filter(x => x !== cur)"
                          :key="c.code"
                          :label="c.code + ' ' + c.title"
                          :value="c.code"
                        />
                      </el-select>
                    </el-form-item>
                  </el-col>
                  <el-col :md="8">
                    <el-form-item label="取值为">
                      <el-select v-model="cur.dependsValues" multiple clearable :disabled="!cur.dependsOn">
                        <el-option v-for="o in dependOptions" :key="o.value" :label="o.label" :value="o.value" />
                      </el-select>
                    </el-form-item>
                  </el-col>
                </el-row>
              </el-form>
            </el-col>
          </el-row>
        </el-tab-pane>
        <el-tab-pane label="总分分级" name="score">
          <el-alert
            type="info"
            :closable="false"
            class="mb-2"
            title="量表总分落在某区间时给出分级名称；设置了异常级别的区间会自动生成预警工单（如 PHQ-9 ≥10）。总分 = 开启“计入总分”的题目分值之和。"
          />
          <el-table :data="scoreRules" size="small" border style="max-width: 900px">
            <el-table-column label="最小分" width="110">
              <template #default="{ row }">
                <el-input-number v-model="row.min" size="small" :controls="false" style="width: 90px" />
              </template>
            </el-table-column>
            <el-table-column label="最大分" width="110">
              <template #default="{ row }">
                <el-input-number v-model="row.max" size="small" :controls="false" style="width: 90px" />
              </template>
            </el-table-column>
            <el-table-column label="分级名称" width="160">
              <template #default="{ row }"><el-input v-model="row.label" size="small" /></template>
            </el-table-column>
            <el-table-column label="异常级别" width="120">
              <template #default="{ row }">
                <el-select v-model="row.level" size="small" clearable placeholder="正常">
                  <el-option v-for="l in LEVELS" :key="l" :label="l" :value="l" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="建议处置" min-width="220">
              <template #default="{ row }"><el-input v-model="row.tip" size="small" /></template>
            </el-table-column>
            <el-table-column width="50">
              <template #default="{ $index }">
                <el-button link type="danger" icon="Delete" @click="scoreRules.splice($index, 1)" />
              </template>
            </el-table-column>
          </el-table>
          <el-button class="mt-2" size="small" icon="Plus" @click="scoreRules.push({ label: '' })">添加分级</el-button>
        </el-tab-pane>
        <el-tab-pane label="问卷预览" name="preview">
          <div class="preview"><form-renderer v-model="previewValues" :items="items" /></div>
        </el-tab-pane>
        <el-tab-pane label="JSON" name="json">
          <el-input v-model="jsonText" type="textarea" :rows="24" class="json" />
          <el-button class="mt-2" @click="applyJson">应用 JSON</el-button>
        </el-tab-pane>
      </el-tabs>
      <template #footer>
        <span class="tip">修改题目结构会自动升级版本号，历史随访记录保留作答时的版本，科研数据可追溯。</span>
        <el-button type="primary" :loading="saving" @click="save">保 存</el-button>
        <el-button @click="designer.visible = false">取 消</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="FollowupForm" lang="ts">
import type { FormForm, FormItem, FormOption, FormQuery, FormVO } from '@/api/followup/types';
import { addForm, delForm, educationOptions, getForm, listForm, updateForm } from '@/api/followup';
import { useLoading } from '@/hooks/async/useLoading';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import FormRenderer from '../components/FormRenderer.vue';
import { parseJsonSafe } from '../components/json';

const { fu_form_type } = toRefs<any>(useDict('fu_form_type'));
const TYPES = [
  { value: 'YESNO', label: '是否题' },
  { value: 'SINGLE', label: '单选题' },
  { value: 'MULTI', label: '多选题' },
  { value: 'NUMBER', label: '数值题' },
  { value: 'SCALE', label: '0-10 评分' },
  { value: 'TEXT', label: '文本题' }
];
const LEVELS = ['LOW', 'MEDIUM', 'HIGH'];
const typeText = (t: string) => TYPES.find(x => x.value === t)?.label || t;

const list = ref<FormVO[]>([]);
const total = ref(0);
const { loading, withLoading } = useLoading(true);
const queryFormRef = ref<ElFormInstance>();
const queryParams = ref<FormQuery>({ pageNum: 1, pageSize: 10 });
const countItems = (s: string) => {
  try {
    return JSON.parse(s || '[]').length;
  } catch {
    return '-';
  }
};
const getList = async () => {
  await withLoading(async () => {
    const res = await listForm(queryParams.value);
    list.value = res.data?.rows;
    total.value = res.data?.total;
  });
};

// ---------------- 设计器
const designer = reactive({ visible: false, tab: 'design' });
const form = ref<FormForm>({});
const items = ref<FormItem[]>([]);
const current = ref(0);
const saving = ref(false);
const previewValues = ref<Record<string, any>>({});
const jsonText = ref('');
const cur = computed(() => items.value[current.value]);
const hasOptions = computed(() => ['SINGLE', 'MULTI', 'YESNO'].includes(cur.value?.type));
const jumpTargets = computed(() => [
  ...items.value.filter(x => x !== cur.value).map(x => ({ value: x.code, label: x.code })),
  { value: 'END', label: '结束随访' }
]);
const dependOptions = computed(() => {
  const dep = items.value.find(x => x.code === cur.value?.dependsOn);
  if (!dep) return [];
  if (dep.type === 'YESNO' && !dep.options?.length)
    return [
      { value: '1', label: '是' },
      { value: '0', label: '否' }
    ];
  return dep.options || [];
});
watch(
  () => designer.tab,
  t => {
    if (t === 'json') jsonText.value = JSON.stringify(items.value, null, 2);
  }
);

const splitKw = (v: string) =>
  v
    .split(/[,，、]/)
    .map(s => s.trim())
    .filter(Boolean);

const eduOptions = ref<any[]>([]);
const scoreRules = ref<any[]>([]);
const openDesigner = async (row?: Partial<FormVO>) => {
  if (!eduOptions.value.length) eduOptions.value = (await educationOptions()).data;
  if (row) {
    form.value = { ...(await getForm(row.id)).data };
  } else {
    form.value = { formType: 'FOLLOWUP', status: '0' };
  }
  // 后端缺省 required=true，这里显式补齐以便开关正确显示
  items.value = (parseJsonSafe(form.value.items, []) as FormItem[]).map(it => ({
    ...it,
    required: it.required !== false
  }));
  scoreRules.value = parseJsonSafe(form.value.scoreRules, []);
  current.value = 0;
  designer.tab = 'design';
  designer.visible = true;
};
const copy = async (row: Partial<FormVO>) => {
  await openDesigner(row);
  form.value = { ...form.value, id: undefined, formName: form.value.formName + '（副本）', version: undefined };
};
const remove = async (row: Partial<FormVO>) => {
  await modal.confirm(`确认删除表单「${row.formName}」？`);
  await delForm(row.id);
  modal.msgSuccess('已删除');
  getList();
};

const addItem = (type: string) => {
  const n = items.value.length + 1;
  const it: FormItem = { code: 'q' + n, title: '', type: type as any, required: true, options: [] };
  if (type === 'YESNO') {
    it.options = [
      { value: '1', label: '是/有', keywords: [] },
      { value: '0', label: '否/没有', keywords: [] }
    ];
  }
  items.value.push(it);
  current.value = items.value.length - 1;
};
const addOption = () => {
  const opts = (cur.value.options ||= []);
  opts.push({ value: String(opts.length + 1), label: '', keywords: [] } as FormOption);
};
const removeItem = (i: number) => {
  items.value.splice(i, 1);
  current.value = Math.max(0, Math.min(current.value, items.value.length - 1));
};
const move = (i: number, d: number) => {
  const arr = items.value;
  [arr[i], arr[i + d]] = [arr[i + d], arr[i]];
  current.value = i + d;
};
const applyJson = () => {
  try {
    const parsed = parseJsonSafe<FormItem[] | null>(jsonText.value, null);
    if (!Array.isArray(parsed)) throw new Error('应为题目数组');
    items.value = parsed;
    current.value = 0;
    modal.msgSuccess('已应用');
  } catch (e: any) {
    modal.msgError('JSON 格式错误：' + e.message);
  }
};
const save = async () => {
  if (!form.value.formName) {
    modal.msgWarning('请填写表单名称');
    return;
  }
  saving.value = true;
  try {
    // 清理空值，保持 JSON 精简
    const clean = items.value.map(it =>
      JSON.parse(JSON.stringify(it, (_k, v) => (v === '' || v === null ? undefined : v)))
    );
    form.value.items = JSON.stringify(clean);
    form.value.scoreRules = scoreRules.value.length ? JSON.stringify(scoreRules.value) : '';
    if (form.value.id) {
      await updateForm(form.value);
    } else {
      await addForm(form.value);
    }
    modal.msgSuccess('保存成功');
    designer.visible = false;
    getList();
  } finally {
    saving.value = false;
  }
};

onMounted(getList);
</script>

<style scoped lang="scss">
.item-list {
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
  padding: 8px;
  max-height: calc(100vh - 330px);
  overflow-y: auto;
}
.item-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 4px;
  cursor: pointer;
  &:hover {
    background: var(--el-fill-color-light);
  }
  &.active {
    background: var(--el-color-primary-light-9);
    outline: 1px solid var(--el-color-primary-light-5);
  }
  .idx {
    width: 22px;
    color: var(--el-text-color-secondary);
  }
  .item-main {
    flex: 1;
    min-width: 0;
  }
  .item-title {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .item-meta {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}
.item-editor {
  max-height: calc(100vh - 330px);
  overflow-y: auto;
  padding-right: 8px;
}
.preview {
  max-width: 720px;
}
.json :deep(textarea) {
  font-family: monospace;
  font-size: 12px;
}
.tip {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  margin-right: 12px;
}
</style>
