<template>
  <div class="p-2 app-container">
    <div class="toolbar">
      <h3>满意度分析</h3>
      <el-radio-group v-model="days" size="small" @change="load">
        <el-radio-button :value="30">近 30 天</el-radio-button>
        <el-radio-button :value="90">近 90 天</el-radio-button>
        <el-radio-button :value="365">近一年</el-radio-button>
      </el-radio-group>
    </div>
    <el-empty v-if="data && !data.total" description="统计期内暂无满意度调查数据（表单类型为“满意度”的随访）" />
    <template v-else-if="data">
      <el-row :gutter="12">
        <el-col :lg="8" :xs="24">
          <el-card shadow="hover" class="stat">
            <div class="label">总体满意率</div>
            <div class="value ok">
              {{ data.satisfiedRate }}
              <small>%</small>
            </div>
            <div class="hint">评分 ≥4 分（满意 / 非常满意）占比</div>
          </el-card>
        </el-col>
        <el-col :lg="8" :xs="12">
          <el-card shadow="hover" class="stat">
            <div class="label">平均得分（5 分制）</div>
            <div class="value">{{ data.avgScore }}</div>
          </el-card>
        </el-col>
        <el-col :lg="8" :xs="12">
          <el-card shadow="hover" class="stat">
            <div class="label">参评患者</div>
            <div class="value">{{ data.total }}</div>
            <div class="hint">评分条目 {{ data.answers }}</div>
          </el-card>
        </el-col>
      </el-row>
      <el-row :gutter="12" class="mt-2">
        <el-col :lg="12" :xs="24">
          <el-card shadow="hover" header="科室满意度（由低到高）">
            <el-table :data="data.depts" size="small" border>
              <el-table-column label="科室" prop="deptName" />
              <el-table-column label="参评" prop="patients" width="70" />
              <el-table-column label="平均分" prop="avgScore" width="80" />
              <el-table-column label="满意率" width="180">
                <template #default="{ row }">
                  <el-progress
                    :percentage="row.satisfiedRate"
                    :status="row.satisfiedRate >= 90 ? 'success' : 'warning'"
                  />
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>
        <el-col :lg="12" :xs="24">
          <el-card shadow="hover" header="分项满意度">
            <el-table :data="data.items" size="small" border>
              <el-table-column label="评价项" prop="variable" />
              <el-table-column label="样本" prop="n" width="70" />
              <el-table-column label="平均分" prop="avgScore" width="80" />
              <el-table-column label="满意率" width="180">
                <template #default="{ row }"><el-progress :percentage="row.satisfiedRate" /></template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>
      </el-row>
      <el-card shadow="hover" class="mt-2" header="不满意反馈（评分 ≤ 2，建议医患关系办回访）">
        <el-table :data="data.complaints" size="small" border>
          <el-table-column label="科室" prop="dept" width="140" />
          <el-table-column label="评价项" prop="variable" width="160" />
          <el-table-column label="评价" prop="label" width="120" />
          <el-table-column label="患者原话" prop="raw" />
        </el-table>
      </el-card>
    </template>
  </div>
</template>

<script setup name="FollowupSatisfaction" lang="ts">
import { satisfactionStats } from '@/api/followup';

const days = ref(30);
const data = ref<any>();
const load = async () => {
  data.value = (await satisfactionStats(days.value)).data;
};
onMounted(load);
</script>

<style scoped lang="scss">
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  h3 {
    margin: 0;
  }
}
.stat {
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
  }
  .hint {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}
</style>
