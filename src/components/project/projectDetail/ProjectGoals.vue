<script lang="ts" setup>
import DOMPurify from 'dompurify'
import useProject from '@/composables/useProject'
import {useI18n} from 'vue-i18n'
import GlobalDefinition from '@/components/global/GlobalDefinition.vue'

const {projectGoals} = useProject()
const {t} = useI18n()

defineProps<{
  richText?: boolean
}>()
</script>

<template>
  <div class="flex-column">
    <GlobalDefinition
      :rich-text="richText"
      :title="t('project.goals')"
    >
      <div v-html="DOMPurify.sanitize(projectGoals.goals)"/>
    </GlobalDefinition>

    <GlobalDefinition
      :rich-text="richText"
      :title="t('project.summary')"
    >
      <div v-html="DOMPurify.sanitize(projectGoals.summary)"/>
    </GlobalDefinition>

    <GlobalDefinition
      :rich-text="richText"
      :title="t('project.planned-activities')"
    >
      <div v-html="DOMPurify.sanitize(projectGoals.plannedActivities)"/>
    </GlobalDefinition>

    <GlobalDefinition
      :rich-text="richText"
      :title="t('project.prevention-safety')"
    >
      <div v-html="DOMPurify.sanitize(projectGoals.preventionSafety)"/>
    </GlobalDefinition>

    <GlobalDefinition
      :rich-text="richText"
      :title="t('project.marketing-campaign')"
    >
      <div v-html="DOMPurify.sanitize(projectGoals.marketingCampaign)"/>
    </GlobalDefinition>

    <GlobalDefinition
      :rich-text="richText"
      :title="t('project.sustainable-development')"
    >
      <div v-html="DOMPurify.sanitize(projectGoals.sustainableDevelopment)"/>
    </GlobalDefinition>
  </div>
</template>

<style lang="scss" scoped>
@import "@/assets/styles/forms";
</style>
