<script lang="ts" setup>
import {nextTick, onMounted, onUnmounted, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'
import {onBeforeRouteLeave, useRoute} from 'vue-router'
import {useQuasar} from 'quasar'
import axios from 'axios'
import useSubmitProject from '@/composables/useSubmitProject'
import useErrors from '@/composables/useError'
import router from '@/router'
import * as projectService from '@/services/ProjectService'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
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
import type {ProjectStatus} from '#/project'

const {t} = useI18n()
const {notify} = useQuasar()
const {catchHTTPError} = useErrors()
const route = useRoute()
const {
  step,
  projectId,
  projectReEdition,
  isLoaded,
  isSubmitting,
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

const deleteProjectOpen = ref<boolean>(false)
const projectDeleted = ref<boolean>(false)

async function onDeleteProject(): Promise<void> {
  if (!projectStore.project) return
  try {
    await projectService.deleteProject(projectStore.project.id)
    projectStore.project = undefined
    projectDeleted.value = true
    await router.push({name: 'ManageProjects'})
    notify({
      type: 'positive',
      message: t('notifications.positive.project-deleted')
    })
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
}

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

const leaveAlertOpen = ref(false)
let leaveConfirmation: ((confirmed: boolean) => void) | null = null

onBeforeRouteLeave(async (to) => {
  if (to.name === 'SubmitProjectSuccessful' || to.name === '404' || projectDeleted.value) {
    resetForm()
    return true
  }
  leaveAlertOpen.value = true
  const confirmed = await new Promise<boolean>(resolve => {
    leaveConfirmation = resolve
  })
  leaveAlertOpen.value = false
  leaveConfirmation = null
  if (!confirmed) return false
  resetForm()
  return true
})

function onCancelLeave(): void {
  leaveAlertOpen.value = false
  leaveConfirmation?.(false)
}

function onConfirmLeave(): void {
  leaveAlertOpen.value = false
  leaveConfirmation?.(true)
}

function preventUnload(event: BeforeUnloadEvent): void {
  event.preventDefault()
  event.returnValue = ''
}

onMounted(() => {
  window.addEventListener('beforeunload', preventUnload)
})

onUnmounted(() => {
  window.removeEventListener('beforeunload', preventUnload)
})
</script>

<template>
  <div class="dashboard-section">
    <div class="container flex-row-space-between submit-project-header">
      <h2>
        <i
          aria-hidden="true"
          class="bi bi-pencil-square"
        ></i>
        {{ t('project.submit-new-project') }}
      </h2>
      <QBtn
        v-if="(['PROJECT_DRAFT', 'PROJECT_DRAFT_PROCESSED'] as ProjectStatus[]).includes(projectStore.project?.projectStatus)"
        :label="t('project.delete')"
        class="delete-project-btn"
        color="custom-red"
        icon="bi-trash"
        outline
        @click="deleteProjectOpen = true"
      />
    </div>

    <div class="dashboard-section-container">
      <div class="container">
        <InfoProcessDocuments
          v-if="step === 1"
          :processes="['DOCUMENT_PROJECT']"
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
            <SubmitProjectCommissionDeadlines
              v-if="selectedCommission"
              :edition-date="selectedCommission.editionDate"
              :submission-date="selectedCommission.submissionDate"
            />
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
            <SubmitProjectCommissionDeadlines
              v-if="selectedCommission"
              :edition-date="selectedCommission.editionDate"
              :submission-date="selectedCommission.submissionDate"
            />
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
            <SubmitProjectCommissionDeadlines
              v-if="selectedCommission"
              :edition-date="selectedCommission.editionDate"
              :submission-date="selectedCommission.submissionDate"
            />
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
            <SubmitProjectCommissionDeadlines
              v-if="selectedCommission"
              :edition-date="selectedCommission.editionDate"
              :submission-date="selectedCommission.submissionDate"
            />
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
            <SubmitProjectCommissionDeadlines
              v-if="selectedCommission"
              :edition-date="selectedCommission.editionDate"
              :submission-date="selectedCommission.submissionDate"
            />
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
            <SubmitProjectCommissionDeadlines
              v-if="selectedCommission"
              :edition-date="selectedCommission.editionDate"
              :submission-date="selectedCommission.submissionDate"
            />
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
            <SubmitProjectCommissionDeadlines
              v-if="selectedCommission"
              :edition-date="selectedCommission.editionDate"
              :submission-date="selectedCommission.submissionDate"
            />
            <ProjectRecap
              :is-submitting="isSubmitting"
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
    <GlobalDialog
      v-model="leaveAlertOpen"
      persistent
    >
      <p>{{ t('alerts.leave-submit-project') }}</p>
      <template #actions>
        <QBtn
          :label="t('cancel')"
          class="btn-lg"
          color="commission"
          icon="bi-x-lg"
          @click="onCancelLeave"
        />
        <QBtn
          :label="t('leave')"
          class="btn-lg"
          color="custom-red"
          icon="bi-box-arrow-left"
          @click="onConfirmLeave"
        />
      </template>
    </GlobalDialog>
    <GlobalDialog
      v-model="deleteProjectOpen"
      persistent
    >
      <p>{{ t('project.confirm-project-delete') }}</p>
      <template #actions>
        <QBtn
          v-close-popup
          :label="t('cancel')"
          class="btn-lg"
          color="commission"
          icon="bi-x-lg"
        />
        <QBtn
          v-close-popup
          :label="t('project.delete')"
          class="btn-lg"
          color="custom-red"
          icon="bi-trash"
          @click="onDeleteProject"
        />
      </template>
    </GlobalDialog>
  </div>
</template>

<style scoped>
.delete-project-btn {
  flex-shrink: 0;
}

@media screen and (max-width: 1200px) {
  .submit-project-header {
    padding-right: 1rem;
  }
}

@media screen and (max-width: 910px) {
  .submit-project-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .delete-project-btn {
    margin-left: 1rem;
  }
}
</style>

