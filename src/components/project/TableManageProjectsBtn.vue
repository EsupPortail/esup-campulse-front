<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import {onMounted, ref, watch} from 'vue'
import type {ProjectCommissionFund, ProjectStatus} from '#/project'
import router from '@/router'
import axios from 'axios'
import {useQuasar} from 'quasar'
import {useProjectStore} from '@/stores/useProjectStore'
import useErrors from '@/composables/useError'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
import InfoFormRequiredFields from '@/components/global/InfoFormRequiredFields.vue'
import useDocumentUploads from '@/composables/useDocumentUpload'
import {useProfileStore} from '@/stores/useProfileStore'
import useProject from '@/composables/useProject'
import useProjectComment from '@/composables/useProjectComment'
import useCommissionFund from '@/composables/useCommissionFund'
import useUtil from '@/composables/useUtil'
import {useCommissionStore} from '@/stores/useCommissionStore'
import {useFundStore} from '@/stores/useFundStore'
import {usePermission} from '@/composables/usePermission'

const {t} = useI18n()
const {hasPerm} = usePermission()
const {notify, loading} = useQuasar()
const {catchHTTPError} = useErrors()

const {getFile} = useDocumentUploads()
const {openDocument, fromDateIsAnterior, CURRENCY} = useUtil()
const {
  projectBasicInfos,
  initProjectBasicInfos,
  reInitSubmitProjectForm,
  patchProjectBasicInfos,
  projectCommission,
  projectCommissionFunds: changeCommissionFunds,
  canManageProjectCommissionFund,
  patchAmountAsked
} = useProject()
const {createProjectComment} = useProjectComment()
const {commissionFundLabels, commissionFundLabel} = useCommissionFund()

const profileStore = useProfileStore()
const projectStore = useProjectStore()
const commissionStore = useCommissionStore()
const fundStore = useFundStore()

const props = defineProps<{
  projectId: number,
  projectName: string,
  projectStatus: ProjectStatus,
  isSite: boolean,
  projectCommissionFunds: ProjectCommissionFund[],
  budgetFile: string | null,
}>()

const emit = defineEmits(['refreshProjects'])

const updateProjectDates = ref<boolean>(false)
const editCommissionFundsAmounts = ref<boolean>(false)
const changeCommission = ref<boolean>(false)

watch(updateProjectDates, async (open) => {
  if (!open) return
  loading.show()
  try {
    await projectStore.getProjectDetail(props.projectId)
    initProjectBasicInfos()
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
  loading.hide()
})

async function onUpdateProjectDates() {
  loading.show()
  try {
    await patchProjectBasicInfos()
    reInitSubmitProjectForm()
    updateProjectDates.value = false
    emit('refreshProjects')
    notify({
      type: 'positive',
      message: t('notifications.positive.project-dates-updated')
    })
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
  loading.hide()
}

const isLoaded = ref<boolean>(false)

watch(changeCommission, async (isOpen) => {
  if (isOpen) {
    loading.show()
    await onGetCommissionDates()
    isLoaded.value = true
    loading.hide()
  }
})

const initFundLabels = () => {
  const originalCommissionFunds = new Set<number>(projectStore.projectCommissionFunds.map(projectCommissionFund => projectCommissionFund.commissionFund))
  const originalFunds = new Set<number>(commissionStore.commissionFunds
    .filter(commissionFund => originalCommissionFunds.has(commissionFund.id))
    .map(commissionFund => commissionFund.fund))

  changeCommissionFunds.value = commissionStore.commissionFunds
    .filter(commissionFund => commissionFund.commission === projectCommission.value && originalFunds.has(commissionFund.fund))
    .map(commissionFund => commissionFund.id)
}

async function onGetCommissionDates() {
  try {
    await Promise.all([
      await projectStore.getProjectDetail(props.projectId),
      await commissionStore.getCommissionsToPostponeProject(props.projectId),
      await projectStore.getProjectCommissionFunds({filter: 'project', projectId: props.projectId}),
      await fundStore.getFunds(),
      await commissionStore.getCommissionFunds()
    ])
    initFundLabels()
  } catch (error) {
    await handleError(error)
  }
}

async function onChangeCommission() {
  loading.show()
  try {
    await projectStore.postponeProject(props.projectId, projectCommission.value)
    projectCommission.value = null
    emit('refreshProjects')
    notify({
      type: 'positive',
      message: t('notifications.positive.project-commission-updated')
    })
  } catch (error) {
    await handleError(error)
  } finally {
    loading.hide()
  }
}

async function handleError(error: unknown) {
  if (axios.isAxiosError(error) && error.response) {
    notify({
      type: 'negative',
      message: await catchHTTPError(error.response)
    })
  }
}

interface EditProjectCommissionFund {
  commissionFundId: number,
  fundLabel: string,
  amountAsked: number | string,
  amountAskedPreviousEdition: number | string,
  amountEarned: number | string | null,
  amountEarnedPreviousEdition: number | string,
  isFirstEdition: boolean,
  comment: {
    text: string,
    isVisible: boolean
  },
  needComment: boolean,
  amountEarnedIsValidatedByAdmin: boolean
}

const editProjectCommissionFunds = ref<EditProjectCommissionFund[]>([])

watch(editCommissionFundsAmounts, (open) => {
  if (open) {
    loading.show()
    initValues()
    loading.hide()
  } else {
    editProjectCommissionFunds.value = []
  }
})

const initValues = () => {
  editProjectCommissionFunds.value = []
  props.projectCommissionFunds.forEach(projectCommissionFund => {
    if (projectCommissionFund.isValidatedByAdmin
        && canManageProjectCommissionFund(projectCommissionFund.commissionFund)) {
      editProjectCommissionFunds.value.push({
        commissionFundId: projectCommissionFund.commissionFund,
        fundLabel: commissionFundLabel(projectCommissionFund.commissionFund) ?? '',
        amountAsked: projectCommissionFund.amountAsked?.toString() ?? '0',
        amountAskedPreviousEdition: projectCommissionFund.amountAskedPreviousEdition?.toString() ?? '0',
        amountEarned: projectCommissionFund.amountEarned === null ? null : (projectCommissionFund.amountEarned as number).toString(),
        amountEarnedPreviousEdition: projectCommissionFund.amountEarnedPreviousEdition?.toString() ?? '0',
        isFirstEdition: projectCommissionFund.isFirstEdition as boolean,
        comment: {
          text: '',
          isVisible: false
        },
        needComment: false,
        amountEarnedIsValidatedByAdmin: projectCommissionFund.amountEarned !== null
      })
    }
  })
}

async function onPatchProjectCommissionFunds(projectCommissionFund: EditProjectCommissionFund) {
  loading.show()
  try {
    if (!projectCommissionFund.amountEarnedIsValidatedByAdmin) {
      await createProjectComment(props.projectId, projectCommissionFund.comment)
      await patchAmountAsked(props.projectId, projectCommissionFund.commissionFundId,
        Number.parseInt(projectCommissionFund.amountEarned as string))
    }
    editCommissionFundsAmounts.value = false
    emit('refreshProjects')
    notify({
      type: 'positive',
      message: t('notifications.positive.project-amount-asked-updated')
    })
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
  loading.hide()
}

function updateAmountEarned(projectCommissionFund: EditProjectCommissionFund) {
  const amountIsZero = projectCommissionFund.amountEarned === '0'
  projectCommissionFund.needComment = amountIsZero
  projectCommissionFund.comment.isVisible = amountIsZero
}


interface Option {
  icon: 'bi-eye' | 'bi-cash-stack' | 'bi-check-lg' | 'bi-calendar' | 'bi-filetype-pdf' | 'bi-file-earmark-zip' | 'bi-signpost' | 'bi-piggy-bank',
  label: string,
  to?: {
    name: 'ViewProject' | 'ManageProject' | 'ViewProjectReview' | 'ManageProjectReview',
    params: { projectId: number }
  }
  action?: 'updateProjectDates' | 'download-pdf' | 'download-review-pdf' | 'download-budget' | 'download-files' | 'changeCommission' | 'editCommissionFundsAmounts'
}

const myProjectCommissionFunds = (projectCommissionFunds: ProjectCommissionFund[]): ProjectCommissionFund[] => {
  const myInstitutions = profileStore.userInstitutions
  const myFunds = new Set<number>(fundStore.funds.filter(fund => myInstitutions.includes(fund.institution)).map(fund => fund.id))
  const myCommissionFunds = new Set<number>(commissionStore.commissionFunds
    .filter(commissionFund => myFunds.has(commissionFund.fund))
    .map(commissionFund => commissionFund.id))
  return projectCommissionFunds.filter(projectCommissionFund => myCommissionFunds.has(projectCommissionFund.commissionFund))
}

const canChangeProject = (): boolean => {
  let perm = false
  const institutions: number[] = []
  props.projectCommissionFunds.forEach(projectCommissionFund => {
    const commissionFund = commissionStore.commissionFunds.find(obj => obj.id === projectCommissionFund.commissionFund)
    const fund = fundStore.funds.find(obj => obj.id === commissionFund?.fund)
    if (fund) institutions.push(fund.institution)
  })
  profileStore.user?.groups.forEach(group => {
    if (group && group.institutionId && institutions.includes(group.institutionId)) {
      perm = true
    }
  })
  return perm
}

const canChangeReview = (): boolean => {
  if (!canChangeProject()) return false
  const myProjectCommissionFundCount = myProjectCommissionFunds(props.projectCommissionFunds).length
  const myProjectCommissionFundAtZeroCount = myProjectCommissionFunds(props.projectCommissionFunds)
    .filter(projectCommissionFund => projectCommissionFund.amountEarned === 0).length
  return myProjectCommissionFundCount > myProjectCommissionFundAtZeroCount
}

const options = ref<Option[]>([])

const initOptions = () => {
  options.value = []

  // Manage project
  if (props.projectStatus === 'PROJECT_PROCESSING' &&
      hasPerm('change_project_as_validator') && canChangeProject()) {
    options.value.push({
      icon: 'bi-check-lg',
      label: t('project.process'),
      to: {name: 'ManageProject', params: {projectId: props.projectId}}
    })
  }

  if ((props.projectStatus !== 'PROJECT_DRAFT')) {
    // View project
    options.value.push({
      icon: 'bi-eye',
      label: t('project.view'),
      to: {name: 'ViewProject', params: {projectId: props.projectId}}
    })

    // Download project budget file
    if (props.budgetFile) {
      options.value.push({
        icon: 'bi-cash-stack',
        label: t('project.download-budget'),
        action: 'download-budget'
      })
    }

    // Download project files and project PDF
    options.value.push(
      {
        icon: 'bi-file-earmark-zip',
        label: t('project.download-files'),
        action: 'download-files'
      },
      {
        icon: 'bi-filetype-pdf',
        label: t('project.download-recap'),
        action: 'download-pdf'
      }
    )
  }

  // Give money $$$
  if (props.projectStatus === 'PROJECT_VALIDATED' &&
      hasPerm('change_projectcommissionfund_as_validator')) {
    options.value.push({
      icon: 'bi-piggy-bank',
      label: t('project.edit-commission-funds-amounts'),
      action: 'editCommissionFundsAmounts'
    })
  }

  // Update project dates
  if (['PROJECT_DRAFT_PROCESSED', 'PROJECT_PROCESSING', 'PROJECT_VALIDATED',
    'PROJECT_REVIEW_DRAFT', 'PROJECT_REVIEW_PROCESSING'].includes(props.projectStatus) &&
      hasPerm('change_project_as_validator')) {
    options.value.push({
      icon: 'bi-calendar',
      label: t('project.edit-dates'),
      action: 'updateProjectDates'
    })
  }

  // Change commission
  if ((props.projectStatus === 'PROJECT_PROCESSING' ||
          props.projectStatus === 'PROJECT_VALIDATED') &&
      hasPerm('change_projectcommissionfund_as_validator')) {
    options.value.push({
      icon: 'bi-signpost',
      label: t('project.change-commission'),
      action: 'changeCommission'
    })
  }

  // Manage review
  if (props.projectStatus === 'PROJECT_REVIEW_PROCESSING' &&
      hasPerm('change_project_as_validator') && canChangeReview()) {
    options.value.push({
      icon: 'bi-check-lg',
      label: t('project.process-review'),
      to: {name: 'ManageProjectReview', params: {projectId: props.projectId}}
    })
  }

  if (props.projectStatus === 'PROJECT_REVIEW_PROCESSING' || props.projectStatus === 'PROJECT_REVIEW_VALIDATED'
      || props.projectStatus === 'PROJECT_CANCELED') {
    // View review and download PDF
    options.value.push(
      {
        icon: 'bi-eye',
        label: t('project.view-review'),
        to: {name: 'ViewProjectReview', params: {projectId: props.projectId}}
      },
      {
        icon: 'bi-filetype-pdf',
        label: t('project.download-review-recap'),
        action: 'download-review-pdf'
      }
    )
  }
}

onMounted(initOptions)
watch(() => props.projectId, initOptions)

async function onOptionClick(option: Option) {
  if (option.to) await router.push(option.to)
  else if (option.action) {
    if (option.action === 'updateProjectDates') {
      updateProjectDates.value = true
    } else if (option.action === 'changeCommission') {
      changeCommission.value = true
    } else if (option.action === 'download-pdf') {
      await onGetProjectPdf(props.projectId, false)
    } else if (option.action === 'download-review-pdf') {
      await onGetProjectPdf(props.projectId, true)
    } else if (option.action === 'download-budget') {
      await onGetProjectBudget(props.budgetFile)
    } else if (option.action === 'download-files') {
      await onGetProjectFiles(props.projectId)
    } else {
      editCommissionFundsAmounts.value = true
    }
  }
}

async function onGetProjectPdf(projectId: number, isReview: boolean) {
  loading.show()
  try {
    const response = isReview ? await projectStore.getProjectReviewPdf(projectId) : await projectStore.getProjectPdf(projectId)
    openDocument(response)
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
  loading.hide()
}

async function onGetProjectBudget(budgetFile: string | null) {
  loading.show()
  if (budgetFile) {
    try {
      const response = await getFile(budgetFile)
      openDocument(response)
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        notify({
          type: 'negative',
          message: await catchHTTPError(error.response)
        })
      }
    }
  }
  loading.hide()
}

async function onGetProjectFiles(projectId: number) {
  loading.show()
  try {
    const response = await projectStore.getProjectFiles(projectId)
    openDocument(response)
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
  loading.hide()
}

</script>

<template>
  <div class="q-pa-md">
    <QBtnDropdown
      v-if="options.length"
      :label="t('manage')"
      color="commission"
      outline
    >
      <QList>
        <QItem
          v-for="(option, index) in options"
          :key="index"
          v-close-popup
          clickable
          @click="onOptionClick(option)"
        >
          <QItemSection avatar>
            <QAvatar :icon="option.icon"/>
          </QItemSection>
          <QItemSection>
            <QItemLabel>{{ option.label }}</QItemLabel>
          </QItemSection>
        </QItem>
      </QList>
    </QBtnDropdown>
  </div>
  <GlobalDialog
    v-model="updateProjectDates"
    card-class="variant-space-3 dialog-card-padded"
  >
    <h3>{{ t('project.edit-dates') }}</h3>
    <QForm @submit="onUpdateProjectDates">
      <p>{{ t('project.update-dates') }}</p>
      <QInput
        v-model="projectBasicInfos.plannedStartDate"
        :label="t('project.planned-start-date') + ' *'"
        :rules="[val => val && val.length > 0 || t('forms.required-project-startdate'),
                 val => val
                   && fromDateIsAnterior(projectBasicInfos.plannedStartDate, projectBasicInfos.plannedEndDate, true)
                   || t('forms.legal-dates')]"
        aria-required="true"
        clearable
        color="commission"
        filled
        max="2120-01-01"
        min="1970-01-01"
        reactive-rules
        type="date"
      />
      <QInput
        v-model="projectBasicInfos.plannedEndDate"
        :label="t('project.planned-end-date') + ' *'"
        :rules="[val => val && val.length > 0 || t('forms.required-project-enddate'),
                 val => val
                   && fromDateIsAnterior(projectBasicInfos.plannedStartDate, projectBasicInfos.plannedEndDate, true)
                   || t('forms.legal-dates')]"
        aria-required="true"
        clearable
        color="commission"
        filled
        max="2120-01-01"
        min="1970-01-01"
        reactive-rules
        type="date"
      />
      <div class="flex-row-center">
        <QBtn
          v-close-popup
          :label="t('cancel')"
          class="btn-lg"
          color="commission"
          icon="bi-x-lg"
        />
        <QBtn
          v-close-popup
          :label="t('validate')"
          class="btn-lg"
          color="commission"
          icon="bi-check-lg"
          type="submit"
        />
      </div>
    </QForm>
  </GlobalDialog>
  <GlobalDialog
    v-model="changeCommission"
    card-class="variant-space-3 dialog-card-padded"
    section-class="change-commission-section"
  >
    <h3>{{ t('project.change-commission') }}</h3>

    <div
      v-if="isLoaded && commissionStore.commissionLabels.length < 2"
      class="info-panel info-panel-warning"
    >
      <i
        aria-hidden="true"
        class="bi bi-exclamation-lg"
      ></i>
      <p>{{ t('project.change-commission-info') }}</p>
    </div>

    <QForm @submit="onChangeCommission()">
      <QSelect
        v-model="projectCommission"
        :hint="t('project.commission-choice-hint')"
        :label="t('project.commission-choice') + ' *'"
        :options="commissionStore.commissionLabels"
        :rules="[val => !!val || t('forms.required-commission')]"
        clearable
        color="commission"
        emit-value
        filled
        lazy-rules
        map-options
        @update:model-value="initFundLabels()"
      />

      <QSelect
        v-model="changeCommissionFunds"
        :hint="t('project.commission-funds-choice-hint')"
        :label="t('project.commission-funds-choice') + ' *'"
        :options="commissionFundLabels"
        :rules="[val => !!val || t('forms.required-project-commission-fund')]"
        clearable
        color="commission"
        emit-value
        filled
        lazy-rules
        map-options
        multiple
        readonly
        stack-label
        use-chips
      />

      <div class="flex-row-center">
        <QBtn
          v-close-popup
          :label="t('cancel')"
          class="btn-lg"
          color="commission"
          icon="bi-x-lg"
        />
        <QBtn
          v-close-popup
          :disable="!projectCommission"
          :label="t('validate')"
          class="btn-lg"
          color="commission"
          icon="bi-check-lg"
          type="submit"
        />
      </div>
    </QForm>
  </GlobalDialog>
  <GlobalDialog
    v-model="editCommissionFundsAmounts"
    card-class="variant-space-3 dialog-card-padded"
  >
    <h2>{{ projectName }}</h2>
    <QList
      bordered
      class="rounded-borders"
    >
      <QExpansionItem
        v-for="(projectCommissionFund, index) in editProjectCommissionFunds"
        :key="index"
        :caption="projectCommissionFund.amountEarnedIsValidatedByAdmin ?
          t('project.amount-earned-validated') : t('project.amount-earned-pending')"
        :disable="projectCommissionFund.amountEarnedIsValidatedByAdmin"
        :header-class="`text-custom-${projectCommissionFund.amountEarnedIsValidatedByAdmin ?
          'green' : 'red'}`"
        :label="projectCommissionFund.fundLabel"
        expand-separator
        icon="bi-bank"
      >
        <QForm
          class="flex-column"
          @submit="onPatchProjectCommissionFunds(projectCommissionFund)"
        >
          <QCard flat>
            <QCardSection class="flex-column">
              <InfoFormRequiredFields/>
              <h4>{{ t('project.amount-asked') }}</h4>
              <QInput
                v-if="!projectCommissionFund.isFirstEdition"
                v-model="projectCommissionFund.amountAskedPreviousEdition"
                :label="`${t('project.previous-asked')} (${projectCommissionFund.fundLabel})`"
                color="commission"
                filled
                readonly
                type="number"
              />
              <QInput
                v-model="projectCommissionFund.amountAsked"
                :label="`${t('project.amount-asked')} (${projectCommissionFund.fundLabel})`"
                color="commission"
                filled
                readonly
                type="number"
              />
              <h4>{{ t('project.amount-earned') }}</h4>
              <QInput
                v-if="!projectCommissionFund.isFirstEdition"
                v-model="projectCommissionFund.amountEarnedPreviousEdition"
                :label="`${t('project.previous-earned')} (${projectCommissionFund.fundLabel})`"
                color="commission"
                filled
                readonly
                type="number"
              />
              <QInput
                v-model="projectCommissionFund.amountEarned"
                :aria-required="!projectCommissionFund.amountEarnedIsValidatedByAdmin"
                :label="`${t('project.amount-earned')} (${projectCommissionFund.fundLabel})` +
                  (!projectCommissionFund.amountEarnedIsValidatedByAdmin ? ' *' : '')"
                :readonly="projectCommissionFund.amountEarnedIsValidatedByAdmin"
                :rules="[val => val && val.length > 0
                  || t('forms.required-field', {
                    label: `${t('project.amount-earned')} (${projectCommissionFund.fundLabel
                    })`
                  })]"
                :shadow-text="` ${CURRENCY}`"
                clearable
                color="commission"
                filled
                lazy-rules
                min="0"
                type="number"
                @update:model-value="updateAmountEarned(projectCommissionFund)"
              />
              <QInput
                v-model="projectCommissionFund.comment.text"
                :aria-required="projectCommissionFund.needComment"
                :hint="!projectCommissionFund.amountEarnedIsValidatedByAdmin
                  && projectCommissionFund.needComment ?
                    t('project.no-amount-earned-comment-hint') : ''"
                :label="`${t('project.new-comment')} (${projectCommissionFund.fundLabel})
                                            ${projectCommissionFund.needComment ? ' *' : ''}`"
                :readonly="projectCommissionFund.amountEarnedIsValidatedByAdmin"
                :rules="[val => (!projectCommissionFund.needComment || val && val.length > 0) || t('forms.required-field', {
                  label: `${t('project.new-comment')} (${projectCommissionFund.fundLabel})`
                })]"
                clearable
                color="commission"
                filled
                reactive-rules
                type="textarea"
              />
              <QToggle
                v-model="projectCommissionFund.comment.isVisible"
                :disable="!projectCommissionFund.comment.text || projectCommissionFund.amountEarned === '0'"
                :label="t('forms.comment-visibility')"
                color="commission"
              />
            </QCardSection>
          </QCard>
          <div class="flex-row-center padding-bottom">
            <QBtn
              v-close-popup
              :label="t('cancel')"
              class="btn-lg"
              color="commission"
              icon="bi-box-arrow-left"
            />
            <QBtn
              :disable="!projectCommissionFund.amountEarned"
              :label="t('validate')"
              class="btn-lg"
              color="commission"
              icon="bi-check-lg"
              type="submit"
            />
          </div>
        </QForm>
      </QExpansionItem>
    </QList>
  </GlobalDialog>
</template>

<style scoped>
.q-card {
  padding: 1rem;
}

.change-commission-section h3 {
  padding-bottom: 1rem;
}

.change-commission-section .q-select + .q-select {
  margin-top: 2rem;
}

.change-commission-section .flex-row-center {
  margin-top: 3.5rem;
}
</style>
