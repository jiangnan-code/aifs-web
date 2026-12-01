<template>
  <div class="h5">
    <div class="header">
      <div class="hospital">{{ data?.hospital || '' }}</div>
      <div class="title">{{ data?.formName || '出院随访' }}</div>
      <div v-if="data" class="sub">
        {{ data.patientName }}，您好！{{ data.nodeName ? '这是您' + data.nodeName + '的随访问卷，' : '' }}大约需要 2
        分钟。
      </div>
    </div>
    <div v-loading="loading" class="body">
      <el-result v-if="error" icon="warning" :title="error" />
      <el-result v-else-if="done" icon="success" title="提交成功" :sub-title="doneMessage" />
      <el-result
        v-else-if="data?.expired"
        icon="info"
        title="该随访已结束"
        sub-title="如有不适请及时就医或联系主管医生。"
      />
      <template v-else-if="data">
        <form-renderer ref="rendererRef" v-model="values" :items="data.items" mobile />
        <el-button type="primary" size="large" class="submit" :loading="submitting" @click="submit">提 交</el-button>
        <div class="note">
          您的信息仅用于本院随访与医疗质量改进。如出现胸痛、呼吸困难、大出血等紧急情况，请立即拨打 120。
        </div>
      </template>
    </div>
  </div>
</template>

<script setup name="FollowupH5" lang="ts">
import { publicForm, publicSubmit } from '@/api/followup';
import FormRenderer from '../components/FormRenderer.vue';

const route = useRoute();
const token = String(route.params.token || '');
const loading = ref(true);
const submitting = ref(false);
const data = ref<any>();
const values = ref<Record<string, any>>({});
const error = ref('');
const done = ref(false);
const doneMessage = ref('');
const rendererRef = ref<InstanceType<typeof FormRenderer>>();

onMounted(async () => {
  try {
    data.value = (await publicForm(token)).data;
    done.value = !!data.value?.done;
    doneMessage.value = done.value ? '您已完成本次问卷，感谢配合！' : '';
  } catch (e: any) {
    error.value = '链接无效或已过期';
  } finally {
    loading.value = false;
  }
});

const submit = async () => {
  const missing = rendererRef.value?.validate();
  if (missing) {
    ElMessage.warning('请回答：' + missing);
    return;
  }
  submitting.value = true;
  try {
    const r = await publicSubmit(token, rendererRef.value!.values());
    doneMessage.value = r.data?.message;
    done.value = true;
  } finally {
    submitting.value = false;
  }
};
</script>

<style scoped lang="scss">
.h5 {
  min-height: 100vh;
  background: #f4f6f8;
  max-width: 640px;
  margin: 0 auto;
}
.header {
  background: linear-gradient(135deg, #0f6e56, #18a07a);
  color: #fff;
  padding: 24px 16px 20px;
  .hospital {
    font-size: 13px;
    opacity: 0.85;
  }
  .title {
    font-size: 20px;
    font-weight: 600;
    margin: 4px 0;
  }
  .sub {
    font-size: 13px;
    opacity: 0.9;
    line-height: 1.6;
  }
}
.body {
  background: #fff;
  margin: 12px;
  padding: 4px 16px 16px;
  border-radius: 10px;
  min-height: 200px;
}
.submit {
  width: 100%;
  margin-top: 16px;
}
.note {
  font-size: 12px;
  color: #909399;
  margin-top: 12px;
  line-height: 1.6;
}
</style>
