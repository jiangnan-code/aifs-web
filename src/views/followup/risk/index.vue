<template>
  <div class="p-2 app-container">
    <el-tabs v-model="tab">
      <el-tab-pane label="模型配置" name="model" />
      <el-tab-pane label="评估结果" name="result" />
    </el-tabs>

    <template v-if="tab === 'model'">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="mb-2"
        title="建模（如 LASSO-Logistic）在 SPSS / R 中完成，这里录入截距、各变量系数与分层截断值。触发表单完成后系统自动计算概率、分层，并按分层自动入组随访计划；高风险可自动生成绿色通道上转申请。"
      />
      <el-card shadow="hover">
        <template #header>
          <el-button v-hasPermi="['followup:risk:edit']" type="primary" plain icon="Plus" @click="openEdit()">
            新建模型
          </el-button>
        </template>
        <el-table :data="models" border>
          <el-table-column label="模型" prop="modelName" min-width="220" />
          <el-table-column label="变量数" width="80" align="center">
            <template #default="{ row }">{{ parse(row.variables).length }}</template>
          </el-table-column>
          <el-table-column label="分层截断" width="170">
            <template #default="{ row }">中 ≥ {{ row.cutMedium }}，高 ≥ {{ row.cutHigh }}</template>
          </el-table-column>
          <el-table-column label="高风险自动上转" width="120" align="center">
            <template #default="{ row }">{{ row.autoReferHigh === 'Y' ? '是' : '否' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === '0' ? 'success' : 'info'">
                {{ row.status === '0' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="说明" prop="description" min-width="260" show-overflow-tooltip />
          <el-table-column label="操作" width="180" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openTry(row)">试算</el-button>
              <el-button v-hasPermi="['followup:risk:edit']" link type="primary" @click="openEdit(row)">修改</el-button>
              <el-button v-hasPermi="['followup:risk:edit']" link type="danger" @click="remove(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>

    <template v-else>
      <el-row :gutter="12" class="mb-2">
        <el-col v-for="l in ['LOW', 'MEDIUM', 'HIGH']" :key="l" :span="8">
          <el-card shadow="hover" class="stat">
            <div class="label">{{ levelText(l) }}（最近一次评估）</div>
            <div class="value" :class="l">{{ stats.distribution?.[l] ?? 0 }}</div>
          </el-card>
        </el-col>
      </el-row>
      <el-card shadow="hover">
        <template #header>
          <el-form :inline="true">
            <el-form-item label="患者">
              <el-input v-model="aq.patientName" clearable @keyup.enter="loadAssess" />
            </el-form-item>
            <el-form-item label="分层">
              <el-select v-model="aq.riskLevel" clearable style="width: 110px" @change="loadAssess">
                <el-option v-for="l in ['LOW', 'MEDIUM', 'HIGH']" :key="l" :label="levelText(l)" :value="l" />
              </el-select>
            </el-form-item>
          </el-form>
        </template>
        <el-table :data="assessments" border>
          <el-table-column label="患者" prop="patientName" width="100" />
          <el-table-column label="机构" prop="orgName" width="160" show-overflow-tooltip />
          <el-table-column label="模型" prop="modelName" min-width="200" show-overflow-tooltip />
          <el-table-column label="概率" width="90">
            <template #default="{ row }">{{ (row.probability * 100).toFixed(1) }}%</template>
          </el-table-column>
          <el-table-column label="分层" width="90">
            <template #default="{ row }">
              <el-tag :type="levelType(row.riskLevel)">{{ levelText(row.riskLevel) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="自动处置" prop="actionTaken" min-width="200" show-overflow-tooltip />
          <el-table-column label="缺失变量" prop="missingVars" width="140" show-overflow-tooltip />
          <el-table-column label="时间" prop="createTime" width="160" />
          <el-table-column label="操作" width="140" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="showDetail(row)">变量贡献</el-button>
              <el-button link type="primary" @click="openReport(row.patientId)">报告</el-button>
            </template>
          </el-table-column>
        </el-table>
        <pagination
          v-show="aTotal > 0"
          v-model:page="aq.pageNum"
          v-model:limit="aq.pageSize"
          :total="aTotal"
          @pagination="loadAssess"
        />
      </el-card>
    </template>

    <!-- 编辑 -->
    <el-dialog v-model="edit.visible" :title="form.id ? '修改模型' : '新建模型'" width="1200px" append-to-body>
      <el-form :model="form" label-width="110px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="模型名称" required><el-input v-model="form.modelName" /></el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="截距 β0">
              <el-input-number
                v-model="form.intercept"
                :precision="6"
                :step="0.1"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="启用">
              <el-switch v-model="form.status" active-value="0" inactive-value="1" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="模型说明">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="2"
                placeholder="建模人群、样本量、AUC、内部验证方法等"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="触发表单">
              <el-select v-model="triggerIds" multiple style="width: 100%" placeholder="任一表单完成即重新计算">
                <el-option v-for="f in forms" :key="f.id" :label="f.formName" :value="String(f.id)" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="中风险 ≥">
              <el-input-number
                v-model="form.cutMedium"
                :min="0"
                :max="1"
                :step="0.05"
                :precision="4"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="高风险 ≥">
              <el-input-number
                v-model="form.cutHigh"
                :min="0"
                :max="1"
                :step="0.05"
                :precision="4"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-divider content-position="left">变量与回归系数</el-divider>
        <el-table :data="vars" size="small" border>
          <el-table-column label="变量名称" min-width="140">
            <template #default="{ row }"><el-input v-model="row.label" size="small" /></template>
          </el-table-column>
          <el-table-column label="取值来源" width="140">
            <template #default="{ row }">
              <el-select v-model="row.source" size="small">
                <el-option label="随访答案" value="ANSWER" />
                <el-option label="表单总分" value="FORM_SCORE" />
                <el-option label="年龄" value="AGE" />
                <el-option label="女性=1" value="GENDER_FEMALE" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="科研变量名 / 表单" min-width="200">
            <template #default="{ row }">
              <el-input
                v-if="row.source === 'ANSWER'"
                v-model="row.varCode"
                size="small"
                placeholder="如 sleep_quality"
              />
              <el-select v-else-if="row.source === 'FORM_SCORE'" v-model="row.formId" size="small">
                <el-option v-for="f in forms" :key="f.id" :label="f.formName" :value="f.id" />
              </el-select>
              <span v-else class="muted">—</span>
            </template>
          </el-table-column>
          <el-table-column label="变换" width="130">
            <template #default="{ row }">
              <el-select v-model="row.transform" size="small">
                <el-option label="原值" value="VALUE" />
                <el-option label="等于→1" value="EQUALS" />
                <el-option label="≥→1" value="GTE" />
                <el-option label="≤→1" value="LTE" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="参数" width="90">
            <template #default="{ row }">
              <el-input v-model="row.param" size="small" :disabled="row.transform === 'VALUE'" />
            </template>
          </el-table-column>
          <el-table-column label="系数 β" width="130">
            <template #default="{ row }">
              <el-input-number
                v-model="row.coef"
                :precision="6"
                :step="0.01"
                size="small"
                :controls="false"
                style="width: 110px"
              />
            </template>
          </el-table-column>
          <el-table-column width="50">
            <template #default="{ $index }">
              <el-button link type="danger" icon="Delete" @click="vars.splice($index, 1)" />
            </template>
          </el-table-column>
        </el-table>
        <el-button
          class="mt-2"
          size="small"
          icon="Plus"
          @click="vars.push({ label: '', source: 'ANSWER', transform: 'VALUE', coef: 0 })"
        >
          添加变量
        </el-button>
        <el-divider content-position="left">分层自动处置</el-divider>
        <el-row :gutter="12">
          <el-col v-for="k in ['planLow', 'planMedium', 'planHigh']" :key="k" :span="8">
            <el-form-item :label="{ planLow: '低风险入组', planMedium: '中风险入组', planHigh: '高风险入组' }[k]">
              <el-select v-model="form[k]" clearable style="width: 100%">
                <el-option v-for="p in plans" :key="p.id" :label="p.planName" :value="p.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="高风险自动上转">
              <el-switch v-model="form.autoReferHigh" active-value="Y" inactive-value="N" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="上转机构"><el-input v-model="form.referToOrg" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="上转科室"><el-input v-model="form.referToDept" /></el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="save">保 存</el-button>
        <el-button @click="edit.visible = false">取 消</el-button>
      </template>
    </el-dialog>

    <!-- 试算 -->
    <el-dialog
      v-model="trial.visible"
      :title="'模型试算 · ' + (trial.model?.modelName || '')"
      width="640px"
      append-to-body
    >
      <el-alert
        type="info"
        :closable="false"
        class="mb-2"
        title="输入建模数据集中的一个样本，核对结果是否与 SPSS / R 计算的预测概率一致。"
      />
      <el-form label-width="150px">
        <el-form-item v-for="k in trialKeys" :key="k.key" :label="k.label">
          <el-input-number v-model="trial.values[k.key]" :controls="false" style="width: 160px" />
        </el-form-item>
      </el-form>
      <div v-if="trial.result" class="trial-result">
        线性预测值 {{ trial.result.linearPredictor }}，预测概率
        <b>{{ (trial.result.probability * 100).toFixed(2) }}%</b>
        ，分层
        <el-tag :type="levelType(trial.result.level)">{{ levelText(trial.result.level) }}</el-tag>
      </div>
      <template #footer><el-button type="primary" @click="doTry">计 算</el-button></template>
    </el-dialog>

    <el-dialog v-model="detail.visible" title="变量贡献" width="600px" append-to-body>
      <el-table :data="detail.rows" size="small" border>
        <el-table-column label="变量" prop="label" />
        <el-table-column label="原始值" prop="raw" width="90" />
        <el-table-column label="入模值" prop="x" width="80" />
        <el-table-column label="系数" prop="coef" width="90" />
        <el-table-column label="贡献" width="140">
          <template #default="{ row }">
            <span :class="row.contribution > 0 ? 'pos' : 'neg'">
              {{ row.contribution > 0 ? '+' : '' }}{{ row.contribution }}
            </span>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup name="FollowupRisk" lang="ts">
import {
  delRiskModel,
  formOptions,
  getRiskModel,
  planOptions,
  riskAssessments,
  riskModels,
  riskStats,
  saveRiskModel,
  tryRiskModel
} from '@/api/followup';
import modal from '@/plugins/modal';
import { parseJsonSafe } from '../components/json';

const tab = ref('model');
const models = ref<any[]>([]);
const forms = ref<any[]>([]);
const plans = ref<any[]>([]);
const parse = (s: string) => {
  try {
    return parseJsonSafe(s, []);
  } catch {
    return [];
  }
};
const levelText = (l: string) => ({ LOW: '低风险', MEDIUM: '中风险', HIGH: '高风险' })[l] || l;
const levelType = (l: string) => ({ LOW: 'success', MEDIUM: 'warning', HIGH: 'danger' } as any)[l] || 'info';

const load = async () => {
  models.value = (await riskModels()).data;
};

const edit = reactive({ visible: false });
const form = ref<any>({});
const vars = ref<any[]>([]);
const triggerIds = ref<string[]>([]);
const openEdit = async (row?: any) => {
  if (!forms.value.length) forms.value = (await formOptions()).data;
  if (!plans.value.length) plans.value = (await planOptions()).data;
  form.value = row
    ? { ...(await getRiskModel(row.id)).data }
    : { status: '0', autoReferHigh: 'N', intercept: 0, cutMedium: 0.3, cutHigh: 0.6 };
  vars.value = parse(form.value.variables);
  triggerIds.value = (form.value.triggerFormIds || '').split(',').filter(Boolean);
  edit.visible = true;
};
const save = async () => {
  form.value.variables = JSON.stringify(vars.value);
  form.value.triggerFormIds = triggerIds.value.join(',');
  await saveRiskModel(form.value);
  modal.msgSuccess('保存成功');
  edit.visible = false;
  load();
};
const remove = async (row: any) => {
  await modal.confirm(`确认删除模型「${row.modelName}」？`);
  await delRiskModel(row.id);
  load();
};

// 试算
const trial = reactive<any>({ visible: false, model: null, values: {}, result: null });
const keyOf = (v: any) =>
  v.source === 'AGE'
    ? 'AGE'
    : v.source === 'GENDER_FEMALE'
      ? 'GENDER_FEMALE'
      : v.source === 'FORM_SCORE'
        ? 'FORM:' + v.formId
        : 'VAR:' + v.varCode;
const trialKeys = computed(() => {
  const seen = new Map<string, string>();
  parse(trial.model?.variables).forEach((v: any) => {
    const k = keyOf(v);
    if (!seen.has(k))
      seen.set(
        k,
        v.source === 'FORM_SCORE' ? v.label : v.source === 'ANSWER' ? `${v.label}（${v.varCode} 原值）` : v.label
      );
  });
  return [...seen.entries()].map(([key, label]) => ({ key, label }));
});
const openTry = (row: any) => Object.assign(trial, { visible: true, model: row, values: {}, result: null });
const doTry = async () => {
  trial.result = (await tryRiskModel(trial.model.id, trial.values)).data;
};

// 评估结果
const assessments = ref<any[]>([]);
const aTotal = ref(0);
const aq = ref<any>({ pageNum: 1, pageSize: 10 });
const stats = ref<any>({});
const loadAssess = async () => {
  const r = (await riskAssessments(aq.value)).data;
  assessments.value = r.rows;
  aTotal.value = r.total;
  stats.value = (await riskStats()).data;
};
watch(tab, t => t === 'result' && loadAssess());
const detail = reactive<any>({ visible: false, rows: [] });
const showDetail = (row: any) => Object.assign(detail, { visible: true, rows: parse(row.detail) });
const openReport = (patientId: string | number) =>
  window.open(`${import.meta.env.BASE_URL}fu/report/${patientId}`.replace('//', '/'), '_blank');

onMounted(load);
</script>

<style scoped lang="scss">
.stat {
  .label {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }
  .value {
    font-size: 28px;
    font-weight: 600;
    &.HIGH {
      color: var(--el-color-danger);
    }
    &.MEDIUM {
      color: var(--el-color-warning);
    }
    &.LOW {
      color: var(--el-color-success);
    }
  }
}
.muted {
  color: var(--el-text-color-secondary);
}
.trial-result {
  margin-top: 8px;
  font-size: 15px;
}
.pos {
  color: var(--el-color-danger);
}
.neg {
  color: var(--el-color-success);
}
</style>
