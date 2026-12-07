<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import useUtil from '@/composables/useUtil'

const {t} = useI18n()
const {reverseDate, formatDate} = useUtil()

defineProps<{
  submissionDate: string,
  editionDate: string
}>()
</script>

<template>
  <div
    class="info-panel info-panel-warning"
    role="status"
  >
    <i
      aria-hidden="true"
      class="bi bi-exclamation-lg"
    ></i>
    <p>{{ t('project.commission-submission-deadline', {date: reverseDate(submissionDate)}) }}</p>
    <p>{{ t('project.commission-modification-deadline', {date: reverseDate(formatDate(editionDate))}) }}</p>
  </div>
</template>