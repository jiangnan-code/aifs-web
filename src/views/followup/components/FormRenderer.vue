<template>
  <div class="form-renderer" :class="{ mobile }">
    <template v-for="(item, idx) in visibleItems" :key="item.code">
      <div class="q">
        <div class="q-title">
          <span class="no">{{ idx + 1 }}.</span>
          {{ item.title }}
          <span v-if="item.required !== false" class="req">*</span>
          <span v-if="item.unit" class="unit">（{{ item.unit }}）</span>
        </div>
        <el-radio-group v-if="item.type === 'SINGLE'" v-model="model[item.code]" :class="{ vertical: mobile }">
          <el-radio v-for="o in item.options" :key="o.value" :value="o.value">{{ o.label }}</el-radio>
        </el-radio-group>
        <el-radio-group v-else-if="item.type === 'YESNO'" v-model="model[item.code]">
          <el-radio v-for="o in yesNo(item)" :key="o.value" :value="o.value">{{ o.label }}</el-radio>
        </el-radio-group>
        <el-checkbox-group v-else-if="item.type === 'MULTI'" v-model="model[item.code]" :class="{ vertical: mobile }">
          <el-checkbox v-for="o in item.options" :key="o.value" :value="o.value">{{ o.label }}</el-checkbox>
        </el-checkbox-group>
        <div v-else-if="item.type === 'SCALE'" class="scale">
          <el-slider
            v-model="model[item.code]"
            :min="0"
            :max="10"
            show-stops
            :marks="{ 0: '0 无', 5: '5', 10: '10 最重' }"
          />
        </div>
        <el-input-number
          v-else-if="item.type === 'NUMBER'"
          v-model="model[item.code]"
          :precision="1"
          :step="1"
          controls-position="right"
        />
        <el-input v-else v-model="model[item.code]" type="textarea" :rows="2" maxlength="500" />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { FormItem, FormOption } from '@/api/followup/types';

const props = defineProps<{ items: FormItem[]; mobile?: boolean }>();
const model = defineModel<Record<string, any>>({ required: true });

const yesNo = (item: FormItem): FormOption[] =>
  item.options && item.options.length >= 2
    ? item.options
    : [
        { value: '1', label: '是' },
        { value: '0', label: '否' }
      ];

/** 与后端一致的前置条件判断，未满足的题目不显示也不提交 */
const visibleItems = computed(() =>
  props.items.filter(it => {
    if (!it.dependsOn) return true;
    const v = model.value[it.dependsOn];
    if (v === undefined || v === null || v === '') return false;
    if (!it.dependsValues?.length) return true;
    return Array.isArray(v) ? v.some(x => it.dependsValues!.includes(x)) : it.dependsValues.includes(String(v));
  })
);

/** 校验必答题，返回第一道未答题的题干 */
const validate = (): string | null => {
  for (const it of visibleItems.value) {
    const v = model.value[it.code];
    const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
    if (it.required !== false && empty) return it.title;
  }
  return null;
};

/** 只提交可见题目 */
const values = () => {
  const out: Record<string, any> = {};
  visibleItems.value.forEach(it => {
    if (model.value[it.code] !== undefined) out[it.code] = model.value[it.code];
  });
  return out;
};

defineExpose({ validate, values });
</script>

<style scoped lang="scss">
.q {
  padding: 10px 0;
  border-bottom: 1px dashed var(--el-border-color-lighter);
}
.q-title {
  font-weight: 500;
  margin-bottom: 8px;
  line-height: 1.6;
  .no {
    color: var(--el-color-primary);
    margin-right: 4px;
  }
  .req {
    color: var(--el-color-danger);
  }
  .unit {
    color: var(--el-text-color-secondary);
    font-weight: normal;
  }
}
.scale {
  overflow-x: auto;
  .scale-hint {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-top: 4px;
    max-width: 420px;
  }
}
:deep(.el-radio) {
  margin-right: 20px;
}
.mobile {
  .vertical {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }
  :deep(.el-radio),
  :deep(.el-checkbox) {
    margin: 4px 0;
    height: 32px;
  }
}
</style>
