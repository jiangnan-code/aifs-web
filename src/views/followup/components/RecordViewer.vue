<template>
  <div class="record-viewer">
    <el-empty v-if="!record" description="暂无随访记录" />
    <template v-else>
      <el-descriptions :column="4" size="small" border>
        <el-descriptions-item label="通道">
          <dict-tag :options="fu_channel" :value="record.channel" />
        </el-descriptions-item>
        <el-descriptions-item label="风险">
          <dict-tag :options="fu_risk_level" :value="record.riskLevel" />
        </el-descriptions-item>
        <el-descriptions-item label="情绪">{{ sentimentText(record.sentiment) }}</el-descriptions-item>
        <el-descriptions-item label="总分">{{ record.totalScore ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="开始">{{ record.startTime }}</el-descriptions-item>
        <el-descriptions-item label="结束">{{ record.endTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="表单版本">v{{ record.formVersion }}</el-descriptions-item>
        <el-descriptions-item label="执行人">{{ executor }}</el-descriptions-item>
        <el-descriptions-item label="小结" :span="4">{{ record.summary || '-' }}</el-descriptions-item>
      </el-descriptions>
      <el-row :gutter="16" class="mt-3">
        <el-col :md="12" :xs="24">
          <div class="section-title">对话转写</div>
          <div class="chat">
            <div v-for="(t, i) in transcript" :key="i" class="bubble-row" :class="t.role">
              <div class="bubble">
                <div class="who">{{ roleText(t.role) }} · {{ t.time?.substring(11) }}</div>
                {{ t.text }}
              </div>
            </div>
            <el-empty v-if="!transcript.length" :image-size="60" description="无对话（问卷 / 人工录入）" />
          </div>
        </el-col>
        <el-col :md="12" :xs="24">
          <div class="section-title">结构化结果</div>
          <el-table :data="answerRows" size="small" border max-height="420">
            <el-table-column label="变量" prop="varCode" width="130" show-overflow-tooltip />
            <el-table-column label="结果" min-width="120">
              <template #default="{ row }">
                <span :class="{ abnormal: row.abnormal }">{{ row.label }}</span>
                <el-tag v-if="row.abnormal" size="small" type="danger" class="ml-1">{{ row.abnormal }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="患者原话" prop="raw" min-width="120" show-overflow-tooltip />
            <el-table-column label="来源" width="90">
              <template #default="{ row }">
                <el-tooltip :content="'置信度 ' + (row.confidence ?? '-')">
                  <span>{{ row.source }}</span>
                </el-tooltip>
              </template>
            </el-table-column>
          </el-table>
        </el-col>
      </el-row>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { Answer, RecordVO, Turn } from '@/api/followup/types';
import { useDict } from '@/utils/dict';

const props = defineProps<{ record?: RecordVO | null }>();
const { fu_channel, fu_risk_level } = toRefs<any>(useDict('fu_channel', 'fu_risk_level'));

const parse = <T>(s: string | undefined, d: T): T => {
  try {
    return s ? JSON.parse(s) : d;
  } catch {
    return d;
  }
};
const transcript = computed<Turn[]>(() => parse(props.record?.transcript, []));
const answerRows = computed<Answer[]>(() => Object.values(parse<Record<string, Answer>>(props.record?.answers, {})));
const executor = computed(() => {
  if (props.record?.operatorName) return props.record.operatorName;
  return (
    ({ SMS_FORM: '患者自填', MANUAL: '人工', SIMULATION: '调试' } as Record<string, string>)[
      props.record?.channel || ''
    ] || 'AI 助手'
  );
});
const roleText = (r: string) => ({ AI: 'AI 助手', PATIENT: '患者', STAFF: '医护', SYSTEM: '系统' })[r] || r;
const sentimentText = (s?: string) =>
  ({ POSITIVE: '积极', NEUTRAL: '平稳', NEGATIVE: '消极', ANGRY: '不满', DISTRESSED: '痛苦' })[s || ''] || '-';
</script>

<style scoped lang="scss">
.section-title {
  font-weight: 600;
  margin: 8px 0;
}
.chat {
  max-height: 420px;
  overflow-y: auto;
  padding: 8px;
  background: var(--el-fill-color-lighter);
  border-radius: 6px;
}
.bubble-row {
  display: flex;
  margin: 6px 0;
  &.PATIENT {
    justify-content: flex-end;
    .bubble {
      background: var(--el-color-primary-light-8);
    }
  }
  &.SYSTEM .bubble {
    background: var(--el-color-info-light-8);
  }
}
.bubble {
  max-width: 85%;
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--el-bg-color);
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  .who {
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }
}
.abnormal {
  color: var(--el-color-danger);
  font-weight: 600;
}
</style>
