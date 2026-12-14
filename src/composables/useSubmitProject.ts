import {computed, ref, watch} from 'vue'
import axios from 'axios'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'
import type {ProjectStatus} from '#/project'
import type {Commission, CommissionFund, Fund} from '#/commission'
import type {SelectableLabel, SelectLabel} from '#/global'
import type {UpdateUser} from '#/user'
import router from '@/router'
import useProject from '@/composables/useProject'
import useUtil from '@/composables/useUtil'
import useErrors from '@/composables/useError'
import useDocumentUploads from '@/composables/useDocumentUpload'
import useUsers from '@/composables/useUser'
import {useProjectStore} from '@/stores/useProjectStore'
import {useProfileStore} from '@/stores/useProfileStore'
import {useCommissionStore} from '@/stores/useCommissionStore'
import {useFundStore} from '@/stores/useFundStore'
import {useAssociationStore} from '@/stores/useAssociationStore'
import * as profileService from '@/services/ProfileService'

const acceptedProjectStatuses: ProjectStatus[] = ['PROJECT_DRAFT', 'PROJECT_DRAFT_PROCESSED']

export default function useSubmitProject() {
  const projectStore = useProjectStore()
  const profileStore = useProfileStore()
  const commissionStore = useCommissionStore()
  const fundStore = useFundStore()
  const associationStore = useAssociationStore()
  const {t} = useI18n()
  const {loading, notify} = useQuasar()
  const {catchHTTPError} = useErrors()
  const {fromDateIsAnterior, reverseDate, CURRENCY} = useUtil()
  const {uploadDocuments} = useDocumentUploads()
  const {
    projectInfos,
    projectBudget,
    projectCommission,
    projectCategory,
    projectCommissionFunds,
    projectCommissionFundsDetail,
    projectGoals,
    createProject,
    updateProjectCommission,
    updateProjectInfos,
    updateProjectBudget,
    updateProjectCommissionFunds,
    updateProjectGoals,
    updateProjectCategory,
    submitProject,
    initProjectBasicInfos,
    initProjectBudget,
    initProjectGoals,
    reInitProjectCommissionFunds,
    resetSubmitProject
  } = useProject()

  const step = ref<number>(1)
  const projectId = ref<number>()
  const newProject = ref<boolean>(true)
  const newProjectPosted = ref<boolean>(false)
  const projectReEdition = ref<boolean>(false)
  const isLoaded = ref<boolean>(false)
  const isSubmitting = ref<boolean>(false)
  const applicant = ref<'association' | 'user' | null>(null)
  const associationId = ref<number | null>(null)

  const associationUser = computed(() => profileStore.userAssociations
    .find(obj => obj.association.id === associationId.value))

  const hasPresidentStatus = computed<boolean>(() => associationId.value !== null
    && profileStore.hasPresidentStatus(associationId.value))

  const isProjectReferent = computed<boolean>(() => associationUser.value !== undefined
    && projectInfos.value.associationUser === associationUser.value.id)

  const canSubmitForAssociation = computed<boolean>(() => applicant.value !== 'association'
    || associationId.value === null
    || associationUser.value?.isPresident
    || hasPresidentStatus.value
    || isProjectReferent.value)

  const isSite = computed<boolean>(() => !!(
    applicant.value === 'association' && associationUser.value?.association.isSite
  ))

  const datesAreLegal = computed<boolean>(() => fromDateIsAnterior(
    projectInfos.value.plannedStartDate,
    projectInfos.value.plannedEndDate,
    true
  ))

  const correctAudienceAmount = computed<boolean>(() =>
    projectBudget.value.amountStudentsAudience <= projectBudget.value.amountAllAudience)

  const commissions = ref<Commission[]>([])

  const commissionFunds = ref<CommissionFund[]>([])

  const funds = ref<Fund[]>([])

  const selectedCommission = computed<Commission | undefined>(() => commissions.value
    .find(commission => commission.id === projectCommission.value))

  const commissionOptions = computed<SelectableLabel[]>(() => commissions.value.map(commission => ({
    value: commission.id,
    label: `${commission.name} (${reverseDate(commission.commissionDate)})`
  })))

  const fundOptions = computed<SelectableLabel[]>(() => commissionFunds.value
    .filter(commissionFund => commissionFund.commission === projectCommission.value)
    .map(commissionFund => ({
      value: commissionFund.id,
      label: funds.value.find(fund => fund.id === commissionFund.fund)?.acronym ?? '',
      disable: !isSite.value && !!funds.value.find(fund => fund.id === commissionFund.fund)?.isSite
    })))

  const associationUserLabels = computed(() => associationStore.associationUserLabels)

  const canChooseApplicant = computed<boolean>(() => newProject.value && !newProjectPosted.value)

  const associationOptions = computed<SelectLabel[]>(() => profileStore.userAssociations
    .filter(obj => obj.association.canSubmitProjects)
    .map(obj => ({label: obj.association.name, value: obj.association.id}))
    .sort((a, b) => a.label.localeCompare(b.label, 'fr')))

  async function notifyError(error: unknown): Promise<void> {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    } else {
      notify({
        type: 'negative',
        message: t('notifications.negative.error-500')
      })
    }
  }

  async function withErrorNotification(action: () => Promise<void> | void): Promise<void> {
    try {
      await action()
    } catch (error) {
      await notifyError(error)
    }
  }

  async function loadProjectDetail(): Promise<void> {
    if (newProject.value && !newProjectPosted.value) return
    try {
      await projectStore.getProjectDetail(projectId.value as number)
      initProjectBasicInfos()
      applicant.value = projectStore.project?.association ? 'association' : 'user'
      associationId.value = projectStore.project?.association?.id ?? null
    } catch (error) {
      await router.push({name: '404'})
      await notifyError(error)
    }
  }

  async function loadAssociationUsers(): Promise<void> {
    if (applicant.value !== 'association'
      || associationId.value === null
      || !canSubmitForAssociation.value) return
    const currentAssociationId = associationId.value
    await withErrorNotification(() => associationStore.getAssociationUsers(currentAssociationId))
  }

  watch([applicant, associationId], async ([currentApplicant, currentAssociationId]) => {
    if (!canChooseApplicant.value) return

    projectCommission.value = null
    projectCommissionFunds.value = []

    if (currentApplicant !== 'association' && currentAssociationId !== null) {
      associationId.value = null
      return
    }

    if (currentApplicant === 'association' && currentAssociationId !== null) {
      projectInfos.value.association = currentAssociationId
      projectInfos.value.user = null
      projectInfos.value.associationUser = null
      await loadAssociationUsers()
      return
    }

    projectInfos.value.association = null
    projectInfos.value.associationUser = null
    projectInfos.value.user = currentApplicant === 'user' ? profileStore.user?.id ?? null : null
  })

  async function loadCommissionData(): Promise<void> {
    await withErrorNotification(async () => {
      await commissionStore.getCommissions({isOpenToProjects: true})
      commissions.value = [...(commissionStore.commissions?.results ?? [])]
      await fundStore.getFunds()
      funds.value = [...fundStore.funds]
      await commissionStore.getCommissionFunds()
      commissionFunds.value = [...commissionStore.commissionFunds]
      if (!newProject.value) {
        await projectStore.getProjectCommissionFunds({
          filter: 'project',
          projectId: projectStore.project?.id as number
        })
        const firstCommissionFund = projectStore.projectCommissionFunds[0]
        projectCommission.value = firstCommissionFund
          ? commissionFunds.value.find(obj => obj.id === firstCommissionFund.commissionFund)?.commission ?? null
          : null
        if (projectCommission.value !== null) {
          projectCommissionFunds.value = projectStore.projectCommissionFunds.map(x => x.commissionFund)
        }
      }
    })
  }

  async function loadProjectBudget(): Promise<void> {
    await withErrorNotification(async () => {
      await projectStore.getProjectCommissionFunds({
        filter: 'project',
        projectId: projectStore.project?.id as number
      })
      initProjectBudget()
    })
  }

  function loadProjectGoals(): void {
    initProjectGoals()
  }

  function onCommissionChange(): void {
    reInitProjectCommissionFunds(isSite.value)
  }

  function submitApplicant(nextStep: number): void {
    if (!projectInfos.value.name) return
    if (!applicant.value) return
    if (applicant.value === 'association'
      && (associationId.value === null
        || projectInfos.value.associationUser === null
        || !canSubmitForAssociation.value)) return
    step.value = nextStep
  }

  async function updateUserAddress(): Promise<void> {
    if (applicant.value !== 'user') return
    const {userToUpdate} = useUsers()
    const dataToPatch: Partial<UpdateUser> = {}
    if (userToUpdate.value.address !== profileStore.user?.address) {
      dataToPatch.address = userToUpdate.value.address
    }
    if (userToUpdate.value.zipcode !== profileStore.user?.zipcode) {
      dataToPatch.zipcode = userToUpdate.value.zipcode
    }
    if (userToUpdate.value.city !== profileStore.user?.city) {
      dataToPatch.city = userToUpdate.value.city
    }
    if (userToUpdate.value.country !== profileStore.user?.country) {
      dataToPatch.country = userToUpdate.value.country
    }
    if (!Object.entries(dataToPatch).length) return
    profileStore.user = await profileService.updateProfile(dataToPatch)
  }

  async function submitBasicInfos(nextStep: number): Promise<void> {
    if (!projectStore.project) return
    loading.show()
    try {
      await withErrorNotification(async () => {
        await updateProjectInfos()
        await updateProjectCategory()
        await updateUserAddress()
        await loadProjectDetail()
        await loadAssociationUsers()
        step.value = nextStep
      })
    } finally {
      loading.hide()
    }
  }

  async function submitCommission(nextStep: number): Promise<void> {
    if (projectCommission.value === null || !projectCommissionFunds.value.length) return
    loading.show()
    try {
      await withErrorNotification(async () => {
        if (newProject.value && !newProjectPosted.value) {
          await createProject(associationId.value ?? undefined)
          newProject.value = false
          newProjectPosted.value = true
          projectId.value = projectStore.project?.id
          await router.replace({name: 'SubmitProject', params: {projectId: projectId.value}})
          await loadProjectDetail()
        }
        await updateProjectCommission()
        step.value = nextStep
      })
    } finally {
      loading.hide()
    }
  }

  async function submitBudget(nextStep: number): Promise<void> {
    if (!projectStore.project) return
    loading.show()
    try {
      await withErrorNotification(async () => {
        await updateProjectBudget(!projectReEdition.value)
        await updateProjectCommissionFunds(!projectReEdition.value)
        step.value = nextStep
      })
    } finally {
      loading.hide()
    }
  }

  async function submitGoals(nextStep: number): Promise<void> {
    if (!projectStore.project) return
    loading.show()
    try {
      await withErrorNotification(async () => {
        await updateProjectGoals()
        step.value = nextStep
      })
    } finally {
      loading.hide()
    }
  }

  async function submitDocuments(nextStep: number): Promise<void> {
    if (!projectStore.project) return
    loading.show()
    try {
      await withErrorNotification(async () => {
        await uploadDocuments(
          applicant.value === 'association' ? associationId.value : null,
          applicant.value === 'user' ? profileStore.user?.id ?? null : null
        )
        step.value = nextStep
      })
    } finally {
      loading.hide()
    }
  }

  async function submitProjectForValidation(): Promise<void> {
    if (!projectStore.project) return
    isSubmitting.value = true
    loading.show()
    try {
      await withErrorNotification(async () => {
        await submitProject()
        await router.push({
          name: 'SubmitProjectSuccessful',
          params: {projectId: projectStore.project?.id}
        })
      })
    } finally {
      loading.hide()
      isSubmitting.value = false
    }
  }

  async function ensureCanUpdateProject(): Promise<void> {
    if (applicant.value !== 'association') return
    const associationCanSubmitProjects = associationUser.value?.association?.canSubmitProjects
    if (associationCanSubmitProjects) {
      const isReferent = projectStore.project?.associationUser?.id === associationUser.value?.id
      if (hasPresidentStatus.value || isReferent) return
    }
    await router.push({name: '404'})
  }

  async function init(routeProjectId?: number): Promise<void> {
    loading.show()
    try {
      projectId.value = routeProjectId
      newProject.value = !projectId.value
      if (newProject.value) resetSubmitProject()
      await loadProjectDetail()
      const loadedProject = projectStore.project
      if (loadedProject && loadedProject.id === projectId.value
        && !acceptedProjectStatuses.includes(loadedProject.projectStatus)) {
        await router.push({name: '404'})
      }
      if (profileStore.user?.associations.length && !profileStore.userAssociations.length) {
        await withErrorNotification(() => profileStore.getUserAssociations())
      }
      await projectStore.getProjectCategoryNames(true)
      await loadAssociationUsers()
      projectStore.projectCommissionFunds = []
      isLoaded.value = true
      await ensureCanUpdateProject()
    } finally {
      loading.hide()
    }
  }

  function goToStep(nextStep: number): void {
    step.value = nextStep
  }

  function resetForm(): void {
    resetSubmitProject()
  }

  return {
    step,
    projectId,
    newProject,
    newProjectPosted,
    projectReEdition,
    isLoaded,
    isSubmitting,
    applicant,
    associationId,
    associationUser,
    hasPresidentStatus,
    canSubmitForAssociation,
    isSite,
    datesAreLegal,
    correctAudienceAmount,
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
  }
}
