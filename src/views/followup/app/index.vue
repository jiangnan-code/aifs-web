<template>
  <div class="app">
    <div class="head">
      <div class="hospital">{{ home?.hospital }} · 疼痛管理助手</div>
      <div class="hello">{{ home?.name }}，您好</div>
      <div class="stage">{{ home?.operationName || '' }} {{ home?.stage }}</div>
    </div>
    <el-result v-if="error" icon="info" :title="error" />
    <template v-else>
      <!-- 问答 -->
      <div v-show="tab === 'chat'" class="pane chat-pane">
        <div ref="chatRef" class="chat">
          <div class="msg bot">
            <div class="bubble">您好！我是您的疼痛管理助手，关于手术前后的疼痛、用药、活动，有什么都可以问我。</div>
          </div>
          <div v-for="(m, i) in messages" :key="i" class="msg" :class="m.role">
            <div class="bubble" :class="{ urgent: m.urgent }">
              <div class="text">{{ m.text }}</div>
              <div v-if="m.sources?.length" class="sources">
                参考：
                <span v-for="s in m.sources" :key="s.id" class="link" @click="openArticle(s.id)">
                  《{{ s.title }}》
                </span>
              </div>
              <div v-if="m.logId && m.feedback === undefined" class="fb">
                这个回答有帮助吗？
                <span class="link" @click="feedback(m, true)">有用</span>
                ·
                <span class="link" @click="feedback(m, false)">没用</span>
              </div>
              <div v-else-if="m.feedback !== undefined" class="fb">感谢您的反馈</div>
            </div>
            <div v-if="m.followups?.length" class="followups">
              <div v-for="f in m.followups" :key="f" class="chip" @click="ask(f)">{{ f }}</div>
            </div>
          </div>
          <div v-if="!messages.length && home?.suggestions?.length" class="followups">
            <div class="tip">大家常问：</div>
            <div v-for="f in home.suggestions" :key="f" class="chip" @click="ask(f)">{{ f }}</div>
          </div>
          <div v-if="asking" class="msg bot"><div class="bubble">正在思考…</div></div>
        </div>
        <div class="input">
          <el-input v-model="question" placeholder="输入您的问题" maxlength="300" @keyup.enter="ask()" />
          <el-button type="primary" :disabled="!question.trim() || asking" @click="ask()">发送</el-button>
        </div>
      </div>

      <!-- 今日学习 -->
      <div v-show="tab === 'learn'" class="pane">
        <div class="section">为您推荐</div>
        <el-empty v-if="!home?.recommend?.length" :image-size="60" description="今日内容已学完，真棒！" />
        <div v-for="r in home?.recommend" :key="r.id" class="card" @click="openArticle(r.id)">
          <div class="card-title">{{ r.title }}</div>
          <div class="card-sub">{{ r.summary }}</div>
          <div class="tags">
            <el-tag size="small" effect="plain">{{ typeText(r.contentType) }}</el-tag>
          </div>
        </div>
      </div>

      <!-- 打卡 -->
      <div v-show="tab === 'checkin'" class="pane">
        <div class="card">
          <div class="card-title">
            现在疼痛有几分？
            <span v-if="home?.todayDone?.PAIN" class="done">今日已记录</span>
          </div>
          <div class="card-sub">0 = 不痛，10 = 能想象的最痛</div>
          <div class="nrs">
            <div
              v-for="n in 11"
              :key="n"
              class="nrs-btn"
              :class="nrsClass(n - 1)"
              @click="checkin({ type: 'PAIN', score: n - 1 })"
            >
              {{ n - 1 }}
            </div>
          </div>
          <div v-if="home?.painTrend?.length" ref="trendRef" class="trend" />
        </div>
        <div class="card">
          <div class="card-title">
            今天按时用止痛药了吗？
            <span v-if="home?.todayDone?.MED" class="done">已打卡</span>
          </div>
          <div class="row-btns">
            <el-button type="success" plain @click="checkin({ type: 'MED', done: true })">按时用了</el-button>
            <el-button plain @click="checkin({ type: 'MED', done: false })">没有用</el-button>
          </div>
        </div>
        <div class="card">
          <div class="card-title">
            今天的功能锻炼完成了吗？
            <span v-if="home?.todayDone?.EXERCISE" class="done">已打卡</span>
          </div>
          <div class="row-btns">
            <el-button type="success" plain @click="checkin({ type: 'EXERCISE', done: true })">完成了</el-button>
            <el-button plain @click="checkin({ type: 'EXERCISE', done: false })">今天没做</el-button>
          </div>
        </div>
        <div v-if="feedbackText" class="feedback">{{ feedbackText }}</div>
      </div>

      <!-- 心理支持 -->
      <div v-show="tab === 'mood'" class="pane">
        <div class="card">
          <div class="card-title">
            今天心情怎么样？
            <span v-if="home?.todayDone?.MOOD" class="done">已记录</span>
          </div>
          <div class="moods">
            <div v-for="m in moods" :key="m.v" class="mood" @click="checkin({ type: 'MOOD', score: m.v })">
              <div class="emoji">{{ m.e }}</div>
              <div>{{ m.t }}</div>
            </div>
          </div>
        </div>
        <div v-if="feedbackText" class="feedback">{{ feedbackText }}</div>
        <div class="section">放松一下</div>
        <div v-for="s in support" :key="s.id" class="card" @click="openArticle(s.id)">
          <div class="card-title">{{ s.title }}</div>
          <div class="card-sub">{{ s.summary }}</div>
        </div>
      </div>

      <div class="tabbar">
        <div v-for="t in tabs" :key="t.k" class="tab" :class="{ on: tab === t.k }" @click="tab = t.k">
          <div class="ico">{{ t.i }}</div>
          <div>{{ t.t }}</div>
        </div>
      </div>
    </template>

    <el-drawer v-model="article.visible" direction="btt" size="92%" :title="article.data?.title">
      <div v-if="article.data">
        <el-tag v-if="article.data.category" size="small" effect="plain" class="mb-2">
          {{ article.data.category }}
        </el-tag>
        <video v-if="article.data.mediaUrl" :src="article.data.mediaUrl" controls class="video" />
        <div class="content" v-html="article.data.content" />
        <div class="note">本内容仅供健康教育，不能替代医生诊疗。</div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup name="FollowupPatientApp" lang="ts">
import * as echarts from 'echarts';
import { appArticle, appAsk, appCheckin, appFeedback, appHome, appSupport } from '@/api/followup';

const route = useRoute();
const token = String(route.params.token || '');
const tab = ref('chat');
const tabs = [
  { k: 'chat', t: '问一问', i: '💬' },
  { k: 'learn', t: '今日学习', i: '📖' },
  { k: 'checkin', t: '疼痛打卡', i: '📝' },
  { k: 'mood', t: '心情', i: '🌤' }
];
const moods = [
  { v: 5, e: '😄', t: '很好' },
  { v: 4, e: '🙂', t: '不错' },
  { v: 3, e: '😐', t: '一般' },
  { v: 2, e: '😟', t: '担心' },
  { v: 1, e: '😢', t: '很差' }
];
const home = ref<any>();
const error = ref('');
const messages = ref<any[]>([]);
const question = ref('');
const asking = ref(false);
const chatRef = ref<HTMLElement>();
const trendRef = ref<HTMLElement>();
const feedbackText = ref('');
const support = ref<any[]>([]);
const article = reactive<any>({ visible: false, data: null });

const typeText = (t: string) => ({ VIDEO: '短视频', STORY: '案例故事', QA: '问答' } as any)[t] || '图文';
const nrsClass = (n: number) => (n <= 3 ? 'low' : n <= 6 ? 'mid' : 'high');

const load = async () => {
  try {
    home.value = (await appHome(token)).data;
    support.value = (await appSupport(token)).data;
    if (tab.value === 'checkin') {
      await nextTick();
      drawTrend();
    }
  } catch (e: any) {
    error.value = e?.message || '链接无效';
  }
};

const drawTrend = () => {
  const el = trendRef.value;
  const data = home.value?.painTrend || [];
  if (!el || !data.length) return;
  const c = echarts.getInstanceByDom(el) || echarts.init(el);
  c.setOption({
    grid: { left: 28, right: 10, top: 20, bottom: 24 },
    xAxis: { type: 'category', data: data.map((d: any) => d.time), axisLabel: { fontSize: 10 } },
    yAxis: { type: 'value', min: 0, max: 10, interval: 2 },
    series: [
      {
        type: 'line',
        smooth: true,
        data: data.map((d: any) => d.score),
        itemStyle: { color: '#0f6e56' },
        markLine: {
          silent: true,
          symbol: 'none',
          data: [{ yAxis: 4, lineStyle: { color: '#e6a23c', type: 'dashed' } }]
        }
      }
    ]
  });
};

const ask = async (q?: string) => {
  const text = (q ?? question.value).trim();
  if (!text || asking.value) return;
  tab.value = 'chat';
  messages.value.push({ role: 'me', text });
  question.value = '';
  asking.value = true;
  scroll();
  try {
    const r = (await appAsk(token, text)).data;
    messages.value.push({
      role: 'bot',
      text: r.answer,
      urgent: r.urgent,
      sources: r.sources,
      followups: r.followups,
      logId: r.logId
    });
  } finally {
    asking.value = false;
    scroll();
  }
};
const scroll = () => nextTick(() => chatRef.value?.scrollTo({ top: chatRef.value.scrollHeight, behavior: 'smooth' }));
const feedback = async (m: any, helpful: boolean) => {
  await appFeedback(token, m.logId, helpful);
  m.feedback = helpful;
};

const checkin = async (data: any) => {
  const r = (await appCheckin(token, data)).data;
  feedbackText.value = r.feedback;
  if (r.support?.length) support.value = r.support;
  ElMessage.success('已记录');
  await load();
};

const openArticle = async (id: string) => {
  article.data = (await appArticle(token, id)).data;
  article.visible = true;
};

// 图表所在页签隐藏时尺寸为 0，切换到打卡页后再绘制
watch(tab, t => {
  if (t === 'checkin')
    nextTick(() => {
      drawTrend();
      if (trendRef.value) echarts.getInstanceByDom(trendRef.value)?.resize();
    });
});

onMounted(load);
</script>

<style scoped lang="scss">
.app {
  max-width: 640px;
  margin: 0 auto;
  min-height: 100vh;
  background: #f4f6f8;
  padding-bottom: 64px;
}
.head {
  background: linear-gradient(135deg, #0f6e56, #18a07a);
  color: #fff;
  padding: 16px;
  .hospital {
    font-size: 12px;
    opacity: 0.85;
  }
  .hello {
    font-size: 19px;
    font-weight: 600;
    margin-top: 4px;
  }
  .stage {
    font-size: 13px;
    opacity: 0.9;
  }
}
.pane {
  padding: 12px;
}
.chat-pane {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 150px);
}
.chat {
  flex: 1;
  overflow-y: auto;
}
.msg {
  margin: 10px 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  &.me {
    align-items: flex-end;
    .bubble {
      background: #0f6e56;
      color: #fff;
    }
  }
}
.bubble {
  max-width: 86%;
  background: #fff;
  border-radius: 12px;
  padding: 10px 12px;
  line-height: 1.75;
  font-size: 15px;
  white-space: pre-wrap;
  &.urgent {
    background: #fef0f0;
    color: #c45656;
    font-weight: 600;
  }
  .sources,
  .fb {
    font-size: 12px;
    color: #909399;
    margin-top: 6px;
  }
}
.link {
  color: #0f6e56;
  cursor: pointer;
}
.followups {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
  .tip {
    width: 100%;
    font-size: 12px;
    color: #909399;
  }
}
.chip {
  background: #e1f5ee;
  color: #085041;
  border-radius: 14px;
  padding: 5px 12px;
  font-size: 13px;
  cursor: pointer;
}
.input {
  display: flex;
  gap: 8px;
  padding-top: 8px;
}
.section {
  font-weight: 600;
  margin: 8px 0;
}
.card {
  background: #fff;
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 10px;
  .card-title {
    font-size: 16px;
    font-weight: 500;
  }
  .card-sub {
    font-size: 13px;
    color: #909399;
    margin-top: 4px;
  }
  .tags {
    margin-top: 6px;
  }
  .done {
    font-size: 12px;
    color: #67c23a;
    font-weight: normal;
    margin-left: 6px;
  }
}
.nrs {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
  margin-top: 10px;
}
.nrs-btn {
  text-align: center;
  padding: 10px 0;
  border-radius: 8px;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
  &.low {
    background: #e1f5ee;
    color: #0f6e56;
  }
  &.mid {
    background: #fdf6ec;
    color: #b88230;
  }
  &.high {
    background: #fef0f0;
    color: #c45656;
  }
}
.trend {
  height: 160px;
  margin-top: 10px;
}
.row-btns {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}
.feedback {
  background: #e1f5ee;
  color: #085041;
  border-radius: 10px;
  padding: 10px 12px;
  line-height: 1.7;
  margin-bottom: 10px;
}
.moods {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
}
.mood {
  text-align: center;
  font-size: 12px;
  cursor: pointer;
  .emoji {
    font-size: 30px;
  }
}
.tabbar {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 640px;
  display: flex;
  background: #fff;
  border-top: 1px solid #ebeef5;
  .tab {
    flex: 1;
    text-align: center;
    padding: 6px 0;
    font-size: 12px;
    color: #909399;
    cursor: pointer;
    .ico {
      font-size: 20px;
    }
    &.on {
      color: #0f6e56;
      font-weight: 600;
    }
  }
}
.content {
  font-size: 16px;
  line-height: 1.9;
  :deep(img) {
    max-width: 100%;
  }
}
.video {
  width: 100%;
  border-radius: 8px;
  margin-bottom: 10px;
}
.note {
  margin-top: 16px;
  font-size: 12px;
  color: #909399;
}
</style>
