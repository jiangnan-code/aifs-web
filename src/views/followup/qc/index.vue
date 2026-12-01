<template>
  <div class="p-2 app-container">
    <el-row :gutter="12" class="mb-2">
      <el-col :lg="6" :xs="12">
        <el-card shadow="hover" class="stat">
          <div class="label">AI 识别准确率</div>
          <div class="value" :class="accClass">
            {{ stats.accuracy ?? '-' }}
            <small v-if="stats.accuracy != null">%</small>
          </div>
          <div class="hint">验收目标 ≥ 90%</div>
        </el-card>
      </el-col>
      <el-col :lg="6" :xs="12">
        <el-card shadow="hover" class="stat">
          <div class="label">已复核</div>
          <div class="value">{{ stats.reviewed ?? 0 }}</div>
          <div class="hint">待复核 {{ stats.pending ?? 0 }}</div>
        </el-card>
      </el-col>
      <el-col :lg="6" :xs="12">
        <el-card shadow="hover" class="stat">
          <div class="label">漏报异常</div>
          <div class="value" :class="{ danger: stats.missedAbnormal > 0 }">{{ stats.missedAbnormal ?? 0 }}</div>
          <div class="hint">已自动补发工单</div>
        </el-card>
      </el-col>
      <el-col :lg="6" :xs="12">
        <el-card shadow="hover" class="stat">
          <div class="label">随机抽样</div>
          <div class="sample">
            <el-input-number v-model="sampleSize" :min="1" :max="200" size="small" />
            条 / 近
            <el-input-number v-model="sampleDays" :min="1" :max="365" size="small" />
            天
          </div>
          <el-button v-hasPermi="['followup:qc:review']" type="primary" size="small" class="mt-1" @click="doSample">
            抽取 AI 随访记录
          </el-button>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12">
      <el-col :lg="16" :xs="24">
        <el-card shadow="hover">
          <template #header>
            <el-radio-group v-model="status" size="small" @change="getList">
              <el-radio-button value="PENDING">待复核</el-radio-button>
              <el-radio-button value="DONE">已复核</el-radio-button>
              <el-radio-button value="">全部</el-radio-button>
            </el-radio-group>
          </template>
          <el-table :data="list" border>
            <el-table-column label="批次" prop="batchNo" width="130" />
            <el-table-column label="患者" prop="patientName" width="100" />
            <el-table-column label="题数" prop="itemTotal" width="70" />
            <el-table-column label="准确率" width="90">
              <template #default="{ row }">{{ row.accuracy != null ? row.accuracy + '%' : '-' }}</template>
            </el-table-column>
            <el-table-column label="漏报" width="70">
              <template #default="{ row }">
                <el-tag v-if="row.missedAbnormal === '1'" type="danger" size="small">是</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="质检人" prop="reviewerName" width="90" />
            <el-table-column label="意见" prop="comment" min-width="160" show-overflow-tooltip />
            <el-table-column label="操作" width="90" fixed="right">
              <template #default="{ row }">
                <el-button v-hasPermi="['followup:qc:review']" link type="primary" @click="openReview(row)">
                  {{ row.status === 'DONE' ? '查看' : '复核' }}
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <pagination
            v-show="total > 0"
            v-model:page="query.pageNum"
            v-model:limit="query.pageSize"
            :total="total"
            @pagination="getList"
          />
        </el-card>
      </el-col>
      <el-col :lg="8" :xs="24">
        <el-card shadow="hover" header="易错题目（用于补充话术同义词）">
          <el-empty v-if="!stats.weakItems?.length" :image-size="60" description="暂无" />
          <div v-for="w in stats.weakItems" :key="w.itemCode" class="weak">
            <div>
              <b>{{ w.itemCode }}</b>
              <el-tag size="small" type="danger" class="ml-1">错 {{ w.errors }} 次</el-tag>
            </div>
            <div v-for="s in w.samples" :key="s" class="sample-raw">“{{ s }}”</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="review.visible" title="质控复核" width="1100px" append-to-body destroy-on-close>
      <el-row v-if="review.record" :gutter="12">
        <el-col :span="10">
          <div class="section">对话转写</div>
          <div class="chat">
            <div v-for="(t, i) in transcript" :key="i" class="turn" :class="t.role">
              <b>{{ t.role === 'AI' ? 'AI' : '患者' }}：</b>
              {{ t.text }}
            </div>
          </div>
        </el-col>
        <el-col :span="14">
          <div class="section">逐题复核（AI 识别是否正确）</div>
          <el-table :data="rows" size="small" border max-height="460">
            <el-table-column label="题目" prop="title" min-width="140" show-overflow-tooltip />
            <el-table-column label="患者原话" prop="raw" min-width="130" show-overflow-tooltip />
            <el-table-column label="AI 结果" prop="label" width="110" show-overflow-tooltip />
            <el-table-column label="正确" width="70" align="center">
              <template #default="{ row }"><el-switch v-model="row.correct" :disabled="readonly" /></template>
            </el-table-column>
            <el-table-column label="更正为" width="150">
              <template #default="{ row }">
                <template v-if="!row.correct">
                  <el-select v-if="row.options.length" v-model="row.correctedValue" size="small" :disabled="readonly">
                    <el-option v-for="o in row.options" :key="o.value" :label="o.label" :value="o.value" />
                  </el-select>
                  <el-input v-else v-model="row.correctedValue" size="small" :disabled="readonly" />
                </template>
              </template>
            </el-table-column>
          </el-table>
          <el-form label-width="90px" class="mt-2">
            <el-form-item label="漏报异常">
              <el-switch v-model="review.missedAbnormal" :disabled="readonly" />
            </el-form-item>
            <el-form-item label="质检意见">
              <el-input v-model="review.comment" type="textarea" :disabled="readonly" />
            </el-form-item>
          </el-form>
        </el-col>
      </el-row>
      <template #footer>
        <span class="tip">更正后的答案会同步到随访记录与答案明细；更正后新出现的异常会自动补发工单。</span>
        <el-button v-if="!readonly" type="primary" @click="submitReview">提交复核</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="FollowupQc" lang="ts">
import { getForm, getRecord, listQc, qcStats, reviewQc, sampleQc } from '@/api/followup';
import modal from '@/plugins/modal';
import { parseJsonSafe } from '../components/json';

const stats = ref<any>({});
const list = ref<any[]>([]);
const total = ref(0);
const status = ref('PENDING');
const query = ref({ pageNum: 1, pageSize: 10 });
const sampleSize = ref(20);
const sampleDays = ref(30);
const accClass = computed(() => (stats.value.accuracy == null ? '' : stats.value.accuracy >= 90 ? 'ok' : 'danger'));

const getList = async () => {
  const res = await listQc({ ...query.value, status: status.value || undefined });
  list.value = res.data.rows;
  total.value = res.data.total;
  stats.value = (await qcStats()).data;
};
const doSample = async () => {
  const res: any = await sampleQc(sampleSize.value, sampleDays.value);
  modal.msgSuccess(res.msg);
  getList();
};

const review = reactive<any>({ visible: false, row: null, record: null, missedAbnormal: false, comment: '' });
const rows = ref<any[]>([]);
const transcript = computed(() => {
  try {
    return JSON.parse(review.record?.transcript || '[]');
  } catch {
    return [];
  }
});
const readonly = computed(() => review.row?.status === 'DONE');
const openReview = async (row: any) => {
  const record = (await getRecord(row.recordId)).data;
  const form = (await getForm(record.formId)).data;
  const items = parseJsonSafe(form.items, []);
  const answers = JSON.parse(record.answers || '{}');
  const prev: any[] = row.detail ? JSON.parse(row.detail) : [];
  rows.value = items
    .filter((it: any) => answers[it.code])
    .map((it: any) => {
      const p = prev.find(x => x.code === it.code);
      const opts = it.options?.length
        ? it.options
        : it.type === 'YESNO'
          ? [
              { value: '1', label: '是' },
              { value: '0', label: '否' }
            ]
          : [];
      return {
        code: it.code,
        title: it.title,
        raw: answers[it.code].raw,
        label: answers[it.code].label,
        correct: p ? p.correct : true,
        correctedValue: p?.correctedValue,
        options: opts
      };
    });
  Object.assign(review, {
    visible: true,
    row,
    record,
    missedAbnormal: row.missedAbnormal === '1',
    comment: row.comment || ''
  });
};
const submitReview = async () => {
  await reviewQc(review.row.id, {
    items: rows.value.map(r => ({
      code: r.code,
      correct: r.correct,
      correctedValue: r.correct ? undefined : r.correctedValue
    })),
    missedAbnormal: review.missedAbnormal,
    comment: review.comment
  });
  modal.msgSuccess('复核完成');
  review.visible = false;
  getList();
};

onMounted(getList);
</script>

<style scoped lang="scss">
.stat {
  margin-bottom: 8px;
  min-height: 120px;
  .label {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }
  .value {
    font-size: 28px;
    font-weight: 600;
    small {
      font-size: 14px;
    }
    &.ok {
      color: var(--el-color-success);
    }
    &.danger {
      color: var(--el-color-danger);
    }
  }
  .hint {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
  .sample {
    font-size: 12px;
    margin-top: 6px;
  }
}
.weak {
  padding: 6px 0;
  border-bottom: 1px dashed var(--el-border-color-lighter);
  .sample-raw {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-top: 2px;
  }
}
.section {
  font-weight: 600;
  margin-bottom: 8px;
}
.chat {
  max-height: 520px;
  overflow-y: auto;
  background: var(--el-fill-color-lighter);
  border-radius: 6px;
  padding: 8px;
  font-size: 13px;
  line-height: 1.7;
  .turn.PATIENT {
    color: var(--el-color-primary);
  }
}
.tip {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  margin-right: 12px;
}
</style>
