<template>
  <div class="report-page">
    <div class="toolbar no-print">
      <el-button type="primary" icon="Printer" @click="print">打印 / 另存为 PDF</el-button>
    </div>
    <div v-loading="loading" class="paper">
      <template v-if="r">
        <h1>{{ r.hospital }} · 身心健康评估报告</h1>
        <div class="meta">报告生成时间：{{ r.generatedAt }}</div>
        <table class="info">
          <tbody>
            <tr>
              <th>姓名</th>
              <td>{{ r.patient.name }}</td>
              <th>性别</th>
              <td>{{ r.patient.gender }}</td>
              <th>年龄</th>
              <td>{{ r.patient.age ?? '-' }}</td>
            </tr>
            <tr>
              <th>编号</th>
              <td>{{ r.patient.patientNo || '-' }}</td>
              <th>机构</th>
              <td>{{ r.patient.org || '-' }}</td>
              <th>科室</th>
              <td>{{ r.patient.dept || '-' }}</td>
            </tr>
            <tr>
              <th>诊断</th>
              <td colspan="5">{{ r.patient.diagnosis }}</td>
            </tr>
          </tbody>
        </table>

        <h2>一、量表评估结果</h2>
        <table class="grid">
          <tbody>
            <tr>
              <th>量表</th>
              <th>日期</th>
              <th>总分</th>
              <th>分级</th>
              <th>异常条目</th>
            </tr>
            <tr v-for="s in r.scales" :key="s.formName">
              <td>{{ s.formName }}</td>
              <td>{{ s.date }}</td>
              <td class="c">{{ s.totalScore ?? '-' }}</td>
              <td class="c" :class="s.gradeLevel">{{ s.grade || '-' }}</td>
              <td>{{ s.abnormalItems.length ? s.abnormalItems.join('；') : '无' }}</td>
            </tr>
            <tr v-if="!r.scales.length"><td colspan="5" class="c">暂无已完成的量表</td></tr>
          </tbody>
        </table>

        <h2>二、共病风险评估</h2>
        <template v-if="r.risk">
          <p>
            模型：{{ r.risk.model }}（{{ r.risk.time }}）
            <br />
            预测概率：
            <b>{{ (r.risk.probability * 100).toFixed(1) }}%</b>
            ，风险分层：
            <b :class="r.risk.level">{{ levelText(r.risk.level) }}</b>
          </p>
          <table class="grid">
            <tbody>
              <tr>
                <th>变量</th>
                <th>取值</th>
                <th>系数</th>
                <th>贡献</th>
              </tr>
              <tr v-for="d in r.risk.detail" :key="d.label">
                <td>{{ d.label }}</td>
                <td class="c">{{ d.raw ?? '缺失' }}</td>
                <td class="c">{{ d.coef }}</td>
                <td class="c">{{ d.contribution }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="r.risk.missing" class="muted">缺失变量（按 0 计算）：{{ r.risk.missing }}</p>
        </template>
        <p v-else class="muted">尚未进行风险评估。</p>

        <h2>三、处置建议</h2>
        <ol>
          <li v-for="a in r.advice" :key="a">{{ a }}</li>
        </ol>

        <template v-if="r.referrals.length">
          <h2>四、转诊记录</h2>
          <table class="grid">
            <tbody>
              <tr>
                <th>方向</th>
                <th>申请时间</th>
                <th>转入</th>
                <th>指征</th>
                <th>状态</th>
                <th>就诊结果</th>
              </tr>
              <tr v-for="f in r.referrals" :key="f.id">
                <td class="c">
                  {{ f.direction === 'UP' ? '上转' : '下转' }}{{ f.greenChannel === 'Y' ? '（绿色）' : '' }}
                </td>
                <td>{{ f.applyTime }}</td>
                <td>{{ f.toOrg }} {{ f.toDept }}</td>
                <td>{{ f.indication }}</td>
                <td class="c">{{ statusText(f.status) }}</td>
                <td>{{ f.visitResult || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </template>
        <template v-if="r.consults.length">
          <h2>五、会诊意见</h2>
          <ul>
            <li v-for="c in r.consults" :key="c.id">
              {{ c.consultTime }} {{ c.expertName }}（{{ c.expertOrg }}）：{{ c.opinion }}
            </li>
          </ul>
        </template>
        <div class="sign">评估医生：__________　　　日期：__________</div>
      </template>
    </div>
  </div>
</template>

<script setup name="FollowupReport" lang="ts">
import { patientReport } from '@/api/followup';

const route = useRoute();
const r = ref<any>();
const loading = ref(true);
const levelText = (l: string) => ({ LOW: '低风险', MEDIUM: '中风险', HIGH: '高风险' })[l] || l;
const statusText = (s: string) =>
  ({
    PENDING: '待接收',
    ACCEPTED: '已接收',
    VISITED: '已就诊',
    CLOSED: '已闭环',
    REJECTED: '已拒绝',
    CANCELLED: '已撤销'
  })[s] || s;
const print = () => window.print();
onMounted(async () => {
  try {
    r.value = (await patientReport(String(route.params.patientId))).data;
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped lang="scss">
.report-page {
  background: #f0f2f5;
  min-height: 100vh;
  padding: 16px;
}
.toolbar {
  max-width: 820px;
  margin: 0 auto 12px;
  text-align: right;
}
.paper {
  max-width: 820px;
  margin: 0 auto;
  background: #fff;
  padding: 36px 44px;
  color: #222;
  font-size: 14px;
  line-height: 1.7;
  min-height: 400px;
}
h1 {
  text-align: center;
  font-size: 21px;
  margin: 0 0 4px;
}
h2 {
  font-size: 16px;
  margin: 20px 0 8px;
  border-left: 4px solid #0f6e56;
  padding-left: 8px;
}
.meta {
  text-align: center;
  color: #888;
  font-size: 12px;
  margin-bottom: 14px;
}
table {
  width: 100%;
  border-collapse: collapse;
  th,
  td {
    border: 1px solid #ccc;
    padding: 5px 8px;
  }
  th {
    background: #f5f7fa;
    font-weight: 600;
    white-space: nowrap;
  }
}
.grid,
.info {
  width: 100%;
}
.c {
  text-align: center;
}
.HIGH {
  color: #c45656;
  font-weight: 600;
}
.MEDIUM {
  color: #b88230;
  font-weight: 600;
}
.LOW {
  color: #0f6e56;
}
.muted {
  color: #888;
}
.sign {
  margin-top: 36px;
  text-align: right;
}
@media print {
  .no-print {
    display: none;
  }
  .report-page {
    background: #fff;
    padding: 0;
  }
  .paper {
    padding: 0;
    max-width: none;
  }
}
</style>
