<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="head">
          <div>
            <b>AI 话术调试台</b>
            <span class="tip">
              上线前模拟患者对话，验证跳题、口语理解、异常预警是否符合预期；调试数据不计入统计、不生成工单。
            </span>
          </div>
          <el-tag :type="llm ? 'success' : 'info'">
            {{ llm ? '大模型理解：已启用' : '大模型理解：未启用（纯规则引擎）' }}
          </el-tag>
        </div>
      </template>
      <el-form :inline="true">
        <el-form-item label="随访表单">
          <el-select v-model="formId" placeholder="选择表单" style="width: 280px">
            <el-option v-for="f in forms" :key="f.id" :label="f.formName" :value="f.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="模拟患者"><el-input v-model="patientName" style="width: 120px" /></el-form-item>
        <el-form-item label="科室"><el-input v-model="deptName" style="width: 120px" /></el-form-item>
        <el-form-item>
          <el-button type="primary" icon="VideoPlay" :disabled="!formId" @click="start">开始模拟</el-button>
        </el-form-item>
      </el-form>
      <chat-panel ref="chatRef" />
    </el-card>
  </div>
</template>

<script setup name="FollowupDialog" lang="ts">
import type { FormVO } from '@/api/followup/types';
import { dialogStatus, formOptions, simulateDialog } from '@/api/followup';
import ChatPanel from '../components/ChatPanel.vue';

const forms = ref<FormVO[]>([]);
const formId = ref<string | number>();
const patientName = ref('张三');
const deptName = ref('心内科');
const llm = ref(false);
const chatRef = ref<InstanceType<typeof ChatPanel>>();

const start = async () => {
  const r = await simulateDialog({ formId: formId.value!, patientName: patientName.value, deptName: deptName.value });
  chatRef.value?.begin(r.data);
};

onMounted(async () => {
  forms.value = (await formOptions()).data;
  formId.value = (forms.value.find(f => f.formType === 'FOLLOWUP') || forms.value[0])?.id;
  llm.value = (await dialogStatus()).data.llm;
});
</script>

<style scoped lang="scss">
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.tip {
  margin-left: 8px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
</style>
