<template>
  <div class="chat-panel">
    <el-row :gutter="12">
      <el-col :md="14" :xs="24">
        <div ref="scrollRef" class="chat">
          <div v-for="(m, i) in messages" :key="i" class="bubble-row" :class="m.role">
            <div class="bubble">
              <div class="who">{{ m.role === 'AI' ? 'AI 随访助手' : '患者' }}</div>
              {{ m.text }}
              <div v-for="a in m.alerts || []" :key="a" class="alert-line">⚠ {{ a }}</div>
            </div>
          </div>
          <div v-if="state && state !== 'ACTIVE'" class="ended">
            会话结束：{{ stateText[state] || state }}
            <span v-if="transfer">（已转人工）</span>
          </div>
        </div>
        <div class="input-bar">
          <el-input
            v-model="text"
            :disabled="!recordId || state !== 'ACTIVE'"
            placeholder="以患者身份输入回答，回车发送（模拟 ASR 识别文本）"
            @keyup.enter="send"
          />
          <el-button type="primary" :loading="sending" :disabled="!recordId || state !== 'ACTIVE'" @click="send">
            发送
          </el-button>
        </div>
        <div class="quick">
          <span>快捷回答：</span>
          <el-tag v-for="q in quick" :key="q" class="mr-1 mb-1 pointer" effect="plain" @click="sendQuick(q)">
            {{ q }}
          </el-tag>
        </div>
      </el-col>
      <el-col :md="10" :xs="24">
        <el-card shadow="never" header="实时结构化结果">
          <el-table :data="answerRows" size="small" max-height="300" empty-text="尚未采集">
            <el-table-column label="题目" prop="code" width="100" show-overflow-tooltip />
            <el-table-column label="结果" min-width="100">
              <template #default="{ row }">
                <span :class="{ abnormal: row.abnormal }">{{ row.label }}</span>
                <el-tag v-if="row.abnormal" size="small" type="danger" class="ml-1">{{ row.abnormal }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="来源" width="95">
              <template #default="{ row }">
                {{ row.source }} {{ row.confidence ? Math.round(row.confidence * 100) + '%' : '' }}
              </template>
            </el-table-column>
          </el-table>
        </el-card>
        <el-card shadow="never" header="引擎决策轨迹（可解释性）" class="mt-2">
          <div class="trace">
            <div v-for="(t, i) in trace" :key="i">{{ t }}</div>
            <div v-if="!trace.length" class="muted">发送消息后显示意图识别、槽位填充等决策过程</div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import type { Answer, TurnResult } from '@/api/followup/types';
import { replyDialog } from '@/api/followup';

interface Msg {
  role: 'AI' | 'PATIENT';
  text: string;
  alerts?: string[];
}
const emit = defineEmits<{ (e: 'ended', r: TurnResult): void }>();

const messages = ref<Msg[]>([]);
const recordId = ref<string | number>();
const state = ref<string>();
const transfer = ref(false);
const answers = ref<Record<string, Answer>>({});
const trace = ref<string[]>([]);
const text = ref('');
const sending = ref(false);
const scrollRef = ref<HTMLElement>();
const quick = [
  '是我',
  '没有',
  '还行',
  '不记得了',
  '啊？',
  '这个药能不能停',
  '我在开车，晚点再说',
  '最近胸口压着痛',
  '活着没意思'
];
const stateText: Record<string, string> = { FINISHED: '随访完成', ESCALATED: '升级人工', ABORTED: '中止' };

const answerRows = computed(() => Object.values(answers.value));

const apply = (r: TurnResult) => {
  recordId.value = r.recordId;
  state.value = r.state;
  transfer.value = r.transferToHuman;
  answers.value = r.answers || {};
  if (r.trace?.length) trace.value = [...trace.value, ...r.trace];
  if (r.reply) messages.value.push({ role: 'AI', text: r.reply, alerts: r.alerts });
  nextTick(() => scrollRef.value?.scrollTo({ top: scrollRef.value.scrollHeight, behavior: 'smooth' }));
  if (r.state !== 'ACTIVE') emit('ended', r);
};

/** 由父组件传入开场结果 */
const begin = (r: TurnResult) => {
  messages.value = [];
  trace.value = [];
  apply(r);
};

const send = async () => {
  const t = text.value.trim();
  if (!t || !recordId.value) return;
  messages.value.push({ role: 'PATIENT', text: t });
  text.value = '';
  sending.value = true;
  try {
    apply((await replyDialog(recordId.value, t)).data);
  } finally {
    sending.value = false;
  }
};
const sendQuick = (q: string) => {
  text.value = q;
  send();
};

defineExpose({ begin });
</script>

<style scoped lang="scss">
.chat {
  height: 440px;
  overflow-y: auto;
  padding: 10px;
  background: var(--el-fill-color-lighter);
  border-radius: 6px;
}
.bubble-row {
  display: flex;
  margin: 8px 0;
  &.PATIENT {
    justify-content: flex-end;
    .bubble {
      background: var(--el-color-primary-light-8);
    }
  }
}
.bubble {
  max-width: 82%;
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--el-bg-color);
  line-height: 1.7;
  font-size: 14px;
  .who {
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }
  .alert-line {
    margin-top: 4px;
    font-size: 12px;
    color: var(--el-color-danger);
  }
}
.ended {
  text-align: center;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  margin: 12px 0;
}
.input-bar {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.quick {
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.pointer {
  cursor: pointer;
}
.trace {
  font-family: monospace;
  font-size: 12px;
  max-height: 160px;
  overflow-y: auto;
  line-height: 1.6;
}
.muted {
  color: var(--el-text-color-secondary);
}
.abnormal {
  color: var(--el-color-danger);
  font-weight: 600;
}
</style>
