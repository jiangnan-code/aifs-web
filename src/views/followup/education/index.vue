<template>
  <div class="p-2 app-container">
    <el-tabs v-model="tab" class="mb-2">
      <el-tab-pane label="宣教内容库" name="lib" />
      <el-tab-pane label="推送记录" name="records" />
      <el-tab-pane label="阅读效果" name="stats" />
    </el-tabs>

    <template v-if="tab === 'lib'">
      <el-card shadow="hover" class="mb-2">
        <el-form :inline="true" :model="queryParams">
          <el-form-item label="标题">
            <el-input v-model="queryParams.title" clearable @keyup.enter="getList" />
          </el-form-item>
          <el-form-item label="分类">
            <el-select v-model="queryParams.category" clearable style="width: 130px">
              <el-option v-for="d in fu_edu_category" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </el-form-item>
          <el-form-item><el-button type="primary" icon="Search" @click="getList">搜索</el-button></el-form-item>
        </el-form>
      </el-card>
      <el-card shadow="hover">
        <template #header>
          <el-button v-hasPermi="['followup:education:edit']" type="primary" plain icon="Plus" @click="openEdit()">
            新增宣教
          </el-button>
          <el-button
            v-hasPermi="['followup:education:push']"
            type="success"
            plain
            icon="Promotion"
            @click="pushDialog.visible = true"
          >
            手工推送
          </el-button>
          <span class="tip">
            宣教可在“随访表单”的选项上配置（患者回答某答案后自动推送），也可在“随访计划”节点上配置（节点完成后推送）。
          </span>
        </template>
        <el-table v-loading="loading" :data="list" border>
          <el-table-column label="标题" prop="title" min-width="220" />
          <el-table-column label="分类" prop="category" width="100" />
          <el-table-column label="PMT 维度" width="100">
            <template #default="{ row }"><dict-tag :options="fu_pmt_dimension" :value="row.pmtDimension" /></template>
          </el-table-column>
          <el-table-column label="适用诊断" prop="diagCodes" width="130" />
          <el-table-column label="摘要" prop="summary" min-width="240" show-overflow-tooltip />
          <el-table-column label="状态" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === '0' ? 'success' : 'info'">
                {{ row.status === '0' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="160" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="preview(row)">预览</el-button>
              <el-button v-hasPermi="['followup:education:edit']" link type="primary" @click="openEdit(row)">
                修改
              </el-button>
              <el-button v-hasPermi="['followup:education:edit']" link type="danger" @click="remove(row)">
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
    </template>

    <el-card v-else-if="tab === 'records'" shadow="hover">
      <el-table :data="records" border>
        <el-table-column label="患者" prop="patientName" width="100" />
        <el-table-column label="宣教" prop="title" min-width="200" />
        <el-table-column label="触发" width="90">
          <template #default="{ row }">
            {{ ({ OPTION: '答案触发', PLAN: '计划节点', MANUAL: '手工' } as any)[row.source] || row.source }}
          </template>
        </el-table-column>
        <el-table-column label="触发原因" prop="reason" min-width="220" show-overflow-tooltip />
        <el-table-column label="发送时间" prop="sendTime" width="160" />
        <el-table-column label="阅读" width="170">
          <template #default="{ row }">
            <span v-if="row.readTime">{{ row.readTime }}（{{ row.readCount }} 次）</span>
            <el-tag v-else type="info" size="small">未读</el-tag>
          </template>
        </el-table-column>
      </el-table>
      <pagination
        v-show="recordTotal > 0"
        v-model:page="recordQuery.pageNum"
        v-model:limit="recordQuery.pageSize"
        :total="recordTotal"
        @pagination="loadRecords"
      />
    </el-card>

    <el-card v-else shadow="hover" header="宣教阅读效果">
      <el-table :data="stats" border>
        <el-table-column label="宣教" prop="title" min-width="220" />
        <el-table-column label="推送" prop="sent" width="90" />
        <el-table-column label="已读" prop="read" width="90" />
        <el-table-column label="阅读率" width="220">
          <template #default="{ row }"><el-progress :percentage="row.readRate" /></template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="edit.visible" :title="form.id ? '修改宣教' : '新增宣教'" width="900px" append-to-body>
      <el-form :model="form" label-width="90px">
        <el-row :gutter="12">
          <el-col :span="14">
            <el-form-item label="标题" required><el-input v-model="form.title" /></el-form-item>
          </el-col>
          <el-col :span="10">
            <el-form-item label="分类">
              <el-select v-model="form.category">
                <el-option v-for="d in fu_edu_category" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="14">
            <el-form-item label="适用诊断">
              <el-input v-model="form.diagCodes" placeholder="ICD-10 前缀，逗号分隔" />
            </el-form-item>
          </el-col>
          <el-col :span="10">
            <el-form-item label="启用">
              <el-switch v-model="form.status" active-value="0" inactive-value="1" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="PMT 维度">
              <el-select v-model="form.pmtDimension" clearable placeholder="非 PMT 内容可不选">
                <el-option v-for="d in fu_pmt_dimension" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="内容形式">
              <el-select v-model="form.contentType">
                <el-option label="图文" value="ARTICLE" />
                <el-option label="短视频" value="VIDEO" />
                <el-option label="案例故事" value="STORY" />
                <el-option label="问答" value="QA" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="围术期阶段">
              <el-select v-model="form.phase" clearable>
                <el-option label="术前" value="PRE" />
                <el-option label="术后" value="POST" />
                <el-option label="全程" value="ALL" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="适用手术">
              <el-input v-model="form.surgeryTypes" placeholder="如 骨科，空=通用" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="推送窗口">
              <el-input-number v-model="form.dayFrom" size="small" controls-position="right" style="width: 80px" />
              ~
              <el-input-number v-model="form.dayTo" size="small" controls-position="right" style="width: 80px" />
              天
            </el-form-item>
          </el-col>
          <el-col v-if="form.contentType === 'VIDEO'" :span="8">
            <el-form-item label="视频地址"><el-input v-model="form.mediaUrl" /></el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="摘要">
              <el-input v-model="form.summary" maxlength="200" show-word-limit />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="正文" required><editor v-model="form.content" :min-height="260" /></el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="save">保 存</el-button>
        <el-button @click="edit.visible = false">取 消</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="pushDialog.visible" title="手工推送宣教" width="560px" append-to-body>
      <el-form label-width="80px">
        <el-form-item label="患者">
          <el-select
            v-model="pushDialog.patientIds"
            multiple
            filterable
            remote
            :remote-method="searchPatient"
            placeholder="输入姓名搜索"
            style="width: 100%"
          >
            <el-option
              v-for="p in patientOptions"
              :key="p.id"
              :label="p.patientName + ' ' + (p.deptName || '')"
              :value="p.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="宣教">
          <el-select v-model="pushDialog.educationIds" multiple style="width: 100%">
            <el-option v-for="e in eduOptions" :key="e.id" :label="e.title" :value="e.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button
          type="primary"
          :disabled="!pushDialog.patientIds.length || !pushDialog.educationIds.length"
          @click="doPush"
        >
          推 送
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="pv.visible" :title="pv.title" width="420px" append-to-body>
      <div class="phone"><div v-html="pv.content" /></div>
    </el-dialog>
  </div>
</template>

<script setup name="FollowupEducation" lang="ts">
import {
  addEducation,
  delEducation,
  educationOptions,
  educationRecords,
  educationStats,
  getEducation,
  listEducation,
  listPatient,
  pushEducation,
  updateEducation
} from '@/api/followup';
import { useLoading } from '@/hooks/async/useLoading';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';

const { fu_edu_category, fu_pmt_dimension } = toRefs<any>(useDict('fu_edu_category', 'fu_pmt_dimension'));
const tab = ref('lib');
const list = ref<any[]>([]);
const total = ref(0);
const { loading, withLoading } = useLoading(true);
const queryParams = ref<any>({ pageNum: 1, pageSize: 10 });
const getList = () =>
  withLoading(async () => {
    const res = await listEducation(queryParams.value);
    list.value = res.data.rows;
    total.value = res.data.total;
  });

const records = ref<any[]>([]);
const recordTotal = ref(0);
const recordQuery = ref<any>({ pageNum: 1, pageSize: 10 });
const loadRecords = async () => {
  const res = await educationRecords(recordQuery.value);
  records.value = res.data.rows;
  recordTotal.value = res.data.total;
};
const stats = ref<any[]>([]);
watch(tab, async t => {
  if (t === 'records') loadRecords();
  if (t === 'stats') stats.value = (await educationStats()).data;
});

const edit = reactive({ visible: false });
const form = ref<any>({});
const openEdit = async (row?: any) => {
  form.value = row
    ? { ...(await getEducation(row.id)).data }
    : { status: '0', category: '疾病知识', contentType: 'ARTICLE' };
  edit.visible = true;
};
const save = async () => {
  if (!form.value.title || !form.value.content) {
    modal.msgWarning('请填写标题和正文');
    return;
  }
  await (form.value.id ? updateEducation(form.value) : addEducation(form.value));
  modal.msgSuccess('保存成功');
  edit.visible = false;
  getList();
};
const remove = async (row: any) => {
  await modal.confirm(`确认删除「${row.title}」？`);
  await delEducation(row.id);
  getList();
};

const pushDialog = reactive<{ visible: boolean; patientIds: any[]; educationIds: any[] }>({
  visible: false,
  patientIds: [],
  educationIds: []
});
const patientOptions = ref<any[]>([]);
const eduOptions = ref<any[]>([]);
const searchPatient = async (q: string) => {
  patientOptions.value = (await listPatient({ pageNum: 1, pageSize: 20, patientName: q })).data.rows;
};
watch(
  () => pushDialog.visible,
  async v => {
    if (v) {
      eduOptions.value = (await educationOptions()).data;
      searchPatient('');
    }
  }
);
const doPush = async () => {
  const res: any = await pushEducation(pushDialog.patientIds, pushDialog.educationIds);
  modal.msgSuccess(res.msg);
  pushDialog.visible = false;
};

const pv = reactive({ visible: false, title: '', content: '' });
const preview = async (row: any) => {
  const d = (await getEducation(row.id)).data;
  Object.assign(pv, { visible: true, title: d.title, content: d.content });
};

onMounted(getList);
</script>

<style scoped lang="scss">
.tip {
  margin-left: 12px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.phone {
  max-height: 60vh;
  overflow-y: auto;
  line-height: 1.8;
  font-size: 15px;
}
</style>
