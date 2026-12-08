<script lang="ts" setup>
import {nextTick, onMounted, watch} from 'vue'
import {useI18n} from 'vue-i18n'
import {onBeforeRouteLeave, useRoute} from 'vue-router'
import useSubmitProject from '@/composables/useSubmitProject'
import InfoProcessDocuments from '@/components/documents/InfoProcessDocuments.vue'
import ProjectComments from '@/components/project/projectDetail/ProjectComments.vue'
import ProjectRecap from '@/components/project/ProjectRecap.vue'
import SubmitProjectApplicantStep from '@/components/project/submitProject/SubmitProjectApplicantStep.vue'
import SubmitProjectInfosStep from '@/components/project/submitProject/SubmitProjectInfosStep.vue'
import SubmitProjectCommissionStep from '@/components/project/submitProject/SubmitProjectCommissionStep.vue'
import SubmitProjectCommissionDeadlines from '@/components/project/submitProject/SubmitProjectCommissionDeadlines.vue'
import SubmitProjectBudgetStep from '@/components/project/submitProject/SubmitProjectBudgetStep.vue'
import SubmitProjectGoalsStep from '@/components/project/submitProject/SubmitProjectGoalsStep.vue'
import SubmitProjectDocumentsStep from '@/components/project/submitProject/SubmitProjectDocumentsStep.vue'

const {t} = useI18n()
const route = useRoute()
const {
  step,
  projectId,
  projectReEdition,
  isLoaded,
  applicant,
  associationId,
  projectInfos,
  projectCategory,
  projectBudget,
  projectCommission,
  projectCommissionFunds,
  projectCommissionFundsDetail,
  projectGoals,
  commissionOptions,
  selectedCommission,
  commissionFunds,
  funds,
  fundOptions,
  associationUserLabels,
  associationOptions,
  canChooseApplicant,
  canSubmitForAssociation,
  datesAreLegal,
  correctAudienceAmount,
  CURRENCY,
  profileStore,
  projectStore,
  init,
  loadCommissionData,
  loadProjectBudget,
  loadProjectGoals,
  onCommissionChange,
  submitApplicant,
  submitBasicInfos,
  submitCommission,
  submitBudget,
  submitGoals,
  submitDocuments,
  submitProjectForValidation,
  goToStep,
  resetForm
} = useSubmitProject()

async function loadStepData(nextStep: number): Promise<void> {
  await nextTick()
  document.getElementById('stepper')?.scrollIntoView(true)
  if (nextStep === 2 || nextStep === 7) await loadCommissionData()
  if (nextStep === 4 || nextStep === 7) await loadProjectBudget()
  if (nextStep === 5 || nextStep === 7) loadProjectGoals()
}

onMounted(async () => {
  await init(Number.parseInt(route.params.projectId as string))
  if (step.value !== 1 && projectStore.project?.id) await loadStepData(step.value)
})

watch(step, loadStepData)

onBeforeRouteLeave(resetForm)
</script>

<template>
  <div class="dashboard-section">
    <h2>
      <i
        aria-hidden="true"
        class="bi bi-pencil-square"
      ></i>
      {{ t('project.submit-new-project') }}
    </h2>

    <div class="dashboard-section-container">
      <div class="container">
        <InfoProcessDocuments
          v-if="step === 1"
          :processes="['DOCUMENT_PROJECT']"
        />
        <SubmitProjectCommissionDeadlines
          v-if="selectedCommission"
          :edition-date="selectedCommission.editionDate"
          :submission-date="selectedCommission.submissionDate"
        />
        <QStepper
          id="stepper"
          ref="stepper"
          v-model="step"
          active-color="commission-bold"
          animated
        >
          <QStep
            :name="1"
            :title="t('project.applicant')"
            icon="bi-person-check"
          >
            <SubmitProjectApplicantStep
              v-model:applicant="applicant"
              v-model:association-id="associationId"
              v-model:project-infos="projectInfos"
              :association-options="associationOptions"
              :association-user-labels="associationUserLabels"
              :can-choose-applicant="canChooseApplicant"
              :can-submit-for-association="canSubmitForAssociation"
              @submit="submitApplicant(2)"
            />
          </QStep>

          <QStep
            :name="2"
            :title="t('project.commission-choice')"
            icon="bi-calendar"
          >
            <SubmitProjectCommissionStep
              v-model:project-commission="projectCommission"
              v-model:project-commission-funds="projectCommissionFunds"
              :commission-options="commissionOptions"
              :fund-options="fundOptions"
              @back="goToStep(1)"
              @submit="submitCommission(3)"
              @commission-change="onCommissionChange"
            />
          </QStep>

          <QStep
            :name="3"
            :title="t('project.general-infos')"
            icon="bi-card-text"
          >
            <SubmitProjectInfosStep
              v-model:project-category="projectCategory"
              v-model:project-infos="projectInfos"
              :applicant="applicant"
              :dates-are-legal="datesAreLegal"
              :project-category-labels="projectStore.projectCategoryLabels"
              :user="profileStore.user"
              @back="goToStep(2)"
              @submit="submitBasicInfos(4)"
            />
          </QStep>

          <QStep
            :name="4"
            :title="t('project.budget')"
            icon="bi-piggy-bank"
          >
            <SubmitProjectBudgetStep
              v-model:project-budget="projectBudget"
              v-model:project-commission-funds-detail="projectCommissionFundsDetail"
              v-model:project-re-edition="projectReEdition"
              :commission-funds="commissionFunds"
              :correct-audience-amount="correctAudienceAmount"
              :currency="CURRENCY"
              :funds="funds"
              @back="submitBudget(3)"
              @submit="submitBudget(5)"
            />
          </QStep>

          <QStep
            :name="5"
            :title="t('project.goals-title')"
            icon="bi-flag"
          >
            <SubmitProjectGoalsStep
              v-model:project-goals="projectGoals"
              @back="submitGoals(4)"
              @submit="submitGoals(6)"
            />
          </QStep>

          <QStep
            :name="6"
            :title="t('document', 2)"
            icon="bi-file-earmark"
          >
            <SubmitProjectDocumentsStep
              :association-id="associationId"
              @back="submitDocuments(5)"
              @submit="submitDocuments(7)"
            />
          </QStep>

          <QStep
            :name="7"
            :title="t('recap')"
            icon="bi-check-lg"
          >
            <ProjectRecap
              @submit-project="submitProjectForValidation"
              @change-step="goToStep($event)"
            />
          </QStep>
        </QStepper>
      </div>
    </div>

    <div class="dashboard-section">
      <h2>
        <i
          aria-hidden="true"
          class="bi bi-chat"
        ></i>
        {{ t('project.comments.title') }}
      </h2>
      <div class="dashboard-section-container">
        <div class="container">
          <ProjectComments
            v-if="isLoaded"
            :project="projectId"
          />
        </div>
      </div>
    </div>
  </div>
</template>

