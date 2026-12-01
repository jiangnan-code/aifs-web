<template>
  <div class="edu">
    <div v-loading="loading" class="card">
      <el-result v-if="error" icon="warning" :title="error" />
      <template v-else-if="data">
        <div class="hospital">{{ data.hospital }} · 健康宣教</div>
        <h1>{{ data.title }}</h1>
        <el-tag v-if="data.category" size="small" effect="plain">{{ data.category }}</el-tag>
        <div class="content" v-html="data.content" />
        <div class="note">本内容仅供健康教育参考，不能替代医生诊疗。如有不适请及时就医，紧急情况请拨打 120。</div>
      </template>
    </div>
  </div>
</template>

<script setup name="FollowupEdu" lang="ts">
import { publicEducation } from '@/api/followup';

const route = useRoute();
const loading = ref(true);
const data = ref<any>();
const error = ref('');
onMounted(async () => {
  try {
    data.value = (await publicEducation(String(route.params.token || ''))).data;
  } catch {
    error.value = '链接无效或内容已下线';
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped lang="scss">
.edu {
  min-height: 100vh;
  background: #f4f6f8;
  padding: 12px;
}
.card {
  max-width: 680px;
  margin: 0 auto;
  background: #fff;
  border-radius: 10px;
  padding: 20px 18px;
  min-height: 200px;
}
.hospital {
  font-size: 13px;
  color: #0f6e56;
}
h1 {
  font-size: 21px;
  margin: 8px 0;
  line-height: 1.5;
}
.content {
  margin-top: 12px;
  font-size: 16px;
  line-height: 1.9;
  color: #303133;
  :deep(img) {
    max-width: 100%;
  }
}
.note {
  margin-top: 20px;
  font-size: 12px;
  color: #909399;
}
</style>
