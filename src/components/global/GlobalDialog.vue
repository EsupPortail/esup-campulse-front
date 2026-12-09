<script lang="ts" setup>
defineProps<{
  modelValue: boolean,
  persistent?: boolean,
  cardClass?: string,
  sectionClass?: string
}>()

const emit = defineEmits<{
  (_e: 'update:modelValue', _value: boolean): void
}>()
</script>

<template>
  <QDialog
    :model-value="modelValue"
    :persistent="persistent"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <QCard :class="cardClass">
      <QCardSection :class="sectionClass">
        <slot/>
      </QCardSection>
      <QCardSection
        v-if="$slots.actions"
        class="dialog-card-actions"
      >
        <slot name="actions"/>
      </QCardSection>
    </QCard>
  </QDialog>
</template>