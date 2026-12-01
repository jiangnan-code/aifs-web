<template>
  <div class="p-2 app-container">
    <el-card shadow="hover" class="mb-2">
      <el-form :inline="true">
        <el-form-item label="研究队列">
          <el-select v-model="planId" style="width: 300px" @change="load()">
            <el-option v-for="p in plans" :key="p.id" :label="p.planName" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button
            v-hasPermi="['followup:research:export']"
            type="primary"
            icon="Download"
            :disabled="!planId"
            @click="exportData('long')"
          >
            导出长格式
          </el-button>
          <el-button
            v-hasPermi="['followup:research:export']"
            type="primary"
            plain
            icon="Download"
            :disabled="!planId"
            @click="exportData('wide')"
          >
            导出宽格式
          </el-button>
          <el-button
            v-hasPermi="['followup:research:export']"
            icon="Document"
            :disabled="!planId"
            @click="exportCodebook"
          >
            导出变量字典
          </el-button>
          <el-dropdown v-hasPermi="['followup:research:export']" class="ml-2 mr-2" @command="exportAgent">
            <el-button icon="Download">智能体干预数据</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="checkin">疼痛 / 用药 / 锻炼 / 情绪打卡</el-dropdown-item>
                <el-dropdown-item command="chat">智能问答记录</el-dropdown-item>
                <el-dropdown-item command="reading">宣教阅读记录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button v-hasPermi="['followup:research:export']" icon="Share" :disabled="!planId" @click="exportFhir">
            FHIR Bundle
          </el-button>
        </el-form-item>
        <el-form-item>
          <el-checkbox v-model="includeAll">包含未签署科研知情同意的患者</el-checkbox>
        </el-form-item>
      </el-form>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="数据集已去标识化：患者以 HMAC 假名 ID 表示，不含姓名 / 电话 / 住院号，日期转换为“出院后天数”。缺失值编码：UNK=不知道，REFUSED=拒答，NA=未获取，空=按跳题规则未询问。"
      />
    </el-card>

    <el-row v-if="overview" :gutter="12">
      <el-col :lg="6" :xs="12">
        <el-card shadow="hover" class="stat">
          <div class="label">入组患者</div>
          <div class="value">{{ overview.patients }}</div>
        </el-card>
      </el-col>
      <el-col :lg="6" :xs="12">
        <el-card shadow="hover" class="stat">
          <div class="label">签署科研同意</div>
          <div class="value">{{ overview.consented }}</div>
        </el-card>
      </el-col>
      <el-col :lg="6" :xs="12">
        <el-card shadow="hover" class="stat">
          <div class="label">死亡（结局事件）</div>
          <div class="value">{{ overview.deceased }}</div>
        </el-card>
      </el-col>
      <el-col :lg="6" :xs="12">
        <el-card shadow="hover" class="stat">
          <div class="label">时间点</div>
          <div class="value">{{ overview.timepoints.length }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card v-if="overview" shadow="hover" class="mt-2" header="队列保留率（各随访时间点）">
      <el-table :data="overview.timepoints" size="small" border>
        <el-table-column label="时间点" prop="timepoint" width="90" />
        <el-table-column label="名称" prop="name" />
        <el-table-column label="出院后天数" prop="offsetDays" width="100" />
        <el-table-column label="入组" prop="total" width="80" />
        <el-table-column label="已完成" prop="completed" width="80" />
        <el-table-column label="进行中" prop="inProgress" width="80" />
        <el-table-column label="失访" prop="lost" width="80" />
        <el-table-column label="保留率" width="200">
          <template #default="{ row }">
            <el-progress
              v-if="row.retentionRate !== null"
              :percentage="row.retentionRate"
              :status="row.retentionRate >= 80 ? 'success' : 'warning'"
            />
            <span v-else class="muted">时间窗未到</span>
          </template>
        </el-table-column>
        <el-table-column label="变量统计" width="100">
          <template #default="{ row }">
            <el-button link type="primary" @click="load(row.timepoint)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card v-if="overview" shadow="hover" class="mt-2">
      <template #header>变量描述性统计 · {{ overview.timepoint }}（n = {{ overview.n }}）</template>
      <el-table :data="overview.variables" size="small" border>
        <el-table-column label="变量" prop="variable" width="160" />
        <el-table-column label="标签" prop="label" min-width="200" show-overflow-tooltip />
        <el-table-column label="类型" prop="type" width="80" />
        <el-table-column label="有效" prop="answered" width="60" />
        <el-table-column label="缺失" prop="missing" width="60" />
        <el-table-column label="异常" prop="abnormal" width="60" />
        <el-table-column label="分布 / 统计量" min-width="320">
          <template #default="{ row }">
            <span v-if="row.mean !== undefined">
              均值 {{ row.mean }} ± {{ row.sd }}，中位数 {{ row.median }}，范围 {{ row.min }}–{{ row.max }}
            </span>
            <span v-else-if="row.distribution">
              <el-tag
                v-for="(v, k) in row.distribution"
                :key="k"
                class="mr-1 mb-1"
                :type="v ? 'primary' : 'info'"
                effect="plain"
              >
                {{ k }}：{{ v }}
              </el-tag>
            </span>
            <span v-else class="muted">文本变量</span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card v-if="planId" shadow="hover" class="mt-2">
      <template #header>
        <div class="head">
          <span>数据集预览（前 20 行）</span>
          <el-radio-group v-model="previewFormat" size="small" @change="loadPreview">
            <el-radio-button value="long">长格式</el-radio-button>
            <el-radio-button value="wide">宽格式</el-radio-button>
          </el-radio-group>
        </div>
      </template>
      <el-table :data="previewRows" size="small" border max-height="360">
        <el-table-column v-for="(h, i) in previewHeader" :key="h" :label="h" :min-width="Math.max(90, h.length * 9)">
          <template #default="{ row }">{{ row[i] }}</template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card v-if="planId" shadow="hover" class="mt-2" header="变量字典（Codebook）">
      <el-table :data="codebook" size="small" border max-height="400">
        <el-table-column label="变量" prop="variable" width="170" />
        <el-table-column label="标签" prop="label" min-width="200" />
        <el-table-column label="类型" prop="type" width="80" />
        <el-table-column label="单位" prop="unit" width="80" />
        <el-table-column label="取值编码" prop="values" min-width="260" show-overflow-tooltip />
        <el-table-column label="术语编码" prop="termCode" width="110" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup name="FollowupResearch" lang="ts">
import type { PlanVO } from '@/api/followup/types';
import { fhirBundle, planOptions, researchCodebook, researchOverview, researchPreview } from '@/api/followup';
import { download } from '@/utils/request';

const plans = ref<PlanVO[]>([]);
const planId = ref<string | number>();
const includeAll = ref(false);
const overview = ref<any>();
const codebook = ref<any[]>([]);
const previewFormat = ref('long');
const preview = ref<string[][]>([]);
const previewHeader = computed(() => preview.value[0] || []);
const previewRows = computed(() => preview.value.slice(1));

const load = async (timepoint?: string) => {
  if (!planId.value) return;
  overview.value = (await researchOverview(planId.value, timepoint)).data;
  if (!timepoint) {
    codebook.value = (await researchCodebook(planId.value)).data;
    await loadPreview();
  }
};
const loadPreview = async () => {
  preview.value = (await researchPreview(planId.value!, previewFormat.value, includeAll.value)).data;
};
watch(includeAll, loadPreview);

const exportData = (format: string) =>
  download(
    '/followup/research/export',
    { planId: planId.value, format, includeAll: includeAll.value },
    `followup_${format}_${Date.now()}.csv`
  );
const exportFhir = async () => {
  const b = (await fhirBundle(planId.value!, includeAll.value)) as any;
  const blob = new Blob([JSON.stringify(b.data ?? b, null, 2)], { type: 'application/fhir+json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `followup_fhir_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
};
const exportAgent = (kind: string) =>
  download(
    '/followup/research/agent/export',
    { kind, includeAll: includeAll.value },
    `agent_${kind}_${Date.now()}.csv`
  );
const exportCodebook = () =>
  download('/followup/research/codebook/export', { planId: planId.value }, `codebook_${Date.now()}.csv`);

onMounted(async () => {
  plans.value = (await planOptions()).data;
  planId.value = plans.value.find(p => p.planName.includes('队列'))?.id || plans.value[0]?.id;
  load();
});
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
  }
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.muted {
  color: var(--el-text-color-secondary);
}
</style>
