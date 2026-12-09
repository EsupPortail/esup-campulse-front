<script lang="ts" setup>
import ProjectComments from '@/components/project/projectDetail/ProjectComments.vue'
import axios from 'axios'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'
import useErrors from '@/composables/useError'
import router from '@/router'
import {onMounted, ref, watch} from 'vue'
import {useProjectStore} from '@/stores/useProjectStore'
import {useRoute} from 'vue-router'
import ProcessDocumentList from '@/components/documents/ProcessDocumentList.vue'
import ProjectStatusIndicator from '@/components/project/ProjectStatusIndicator.vue'
import useSubmitReview from '@/composables/useProjectReview'
import ProjectReviewRecapBasicInfos from '@/components/project/ProjectReviewRecapBasicInfos.vue'
import ProjectReviewRecapReview from '@/components/project/ProjectReviewRecapReview.vue'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
import useProjectComment from '@/composables/useProjectComment'
import {usePermission} from '@/composables/usePermission'
import type {ProjectStatus} from '#/project'

const {notify, loading} = useQuasar()
const {t} = useI18n()
const {catchHTTPError} = useErrors()
const {hasPerm} = usePermission()
const projectStore = useProjectStore()
const {initProjectReview} = useSubmitReview()
const {createProjectComment, getProjectComments, newComment} = useProjectComment()
const route = useRoute()

const isLoaded = ref<boolean>(false)

type Action = 'validate' | 'return' | 'new-comment' | ''
type Icon = 'bi-check-lg' | 'bi-exclamation-triangle' | 'bi-chat' | ''

const open = ref<boolean>(false)

const selectedAction = ref<Action>('')
const selectedIcon = ref<Icon>('')

const onOpenDialog = (action: Action, icon: Icon) => {
  selectedAction.value = action
  selectedIcon.value = icon
  open.value = true
}

watch(open, () => {
  newComment.value.text = ''
  newComment.value.isVisible = true
})

async function onUpdateProjectStatus() {
  loading.show()
  try {
    if (projectStore.project) {
      let projectStatus: ProjectStatus | '' = ''
      if (selectedAction.value === 'validate') projectStatus = 'PROJECT_REVIEW_VALIDATED'
      else if (selectedAction.value === 'return') projectStatus = 'PROJECT_REVIEW_DRAFT'
      await createProjectComment(projectStore.project.id, newComment.value)
      if (projectStatus) await projectStore.patchProjectStatus(projectStatus)
      await getProjectComments(projectStore.project.id)
      open.value = false
      let message = ''
      switch (selectedAction.value) {
      case 'validate':
        message = t('notifications.positive.validate-project-review')
        break
      case 'return':
        message = t('notifications.positive.return-project-review')
        break
      default:
        break
      }
      notify({
        type: 'positive',
        message: message
      })
    }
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

onMounted(async () => {
  loading.show()
  await onGetProjectReviewDetail()
  loading.hide()
})

async function onGetProjectReviewDetail() {
  try {
    const projectId = Number.parseInt(route.params.projectId as string)
    await projectStore.getProjectDetail(projectId)
    await projectStore.getProjectReview(projectId)
    initProjectReview()
    isLoaded.value = true
  } catch (error) {
    await router.push({name: '404'})
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
}
</script>

<template>
  <!-- General Section -->
  <div class="dashboard-section">
    <h2>
      <i
        aria-hidden="true"
        class="bi bi-info-circle"
      ></i>
      {{ t('project.general-infos') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <ProjectReviewRecapBasicInfos v-if="isLoaded"/>
      </div>
    </div>
  </div>

  <!-- Review section -->
  <div class="dashboard-section">
    <h2>
      <i
        aria-hidden="true"
        class="bi bi-pencil-square"
      ></i>
      {{ t('project.review') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <ProjectReviewRecapReview v-if="isLoaded"/>
      </div>
    </div>
  </div>

  <!-- Documents Section -->
  <div class="dashboard-section">
    <h2>
      <i
        aria-hidden="true"
        class="bi bi-file-earmark"
      ></i>
      {{ t('project.documents') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <ProcessDocumentList
          v-if="isLoaded"
          :association-id="null"
          process="review"
        />
      </div>
    </div>
  </div>

  <!-- Status Section -->
  <div class="dashboard-section">
    <h2>
      <i
        aria-hidden="true"
        class="bi bi-check-lg"
      ></i>
      {{ t('project.status.title') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <div class="display-row">
          <p class="row-title">{{ t('status') }}</p>
          <ProjectStatusIndicator
            v-if="isLoaded"
            :project-status="projectStore.project?.projectStatus"
          />
        </div>
      </div>
    </div>
  </div>

  <!-- Comment Section -->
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
          :project="projectStore.project?.id"
        />
      </div>
    </div>
    <template
      v-if="route.name === 'ManageProjectReview' && projectStore.project?.projectStatus === 'PROJECT_REVIEW_PROCESSING'
        && hasPerm('change_project_as_validator')"
    >
      <section class="flex-row-center padding-top padding-bottom">
        <QBtn
          :label="t('project.review-validate')"
          class="btn-lg"
          color="commission"
          icon="bi-check-lg"
          @click="onOpenDialog('validate', 'bi-check-lg')"
        />
        <QBtn
          :label="t('project.review-return')"
          class="btn-lg"
          color="custom-red"
          icon="bi-exclamation-triangle"
          @click="onOpenDialog('return', 'bi-exclamation-triangle')"
        />
      </section>
      <GlobalDialog
        v-model="open"
        card-class="variant-space-3 dialog-card-padded"
        section-class="q-pt-none"
      >
        <QForm
          class="flex-column"
          @submit="onUpdateProjectStatus"
        >
          <QInput
            v-model="newComment.text"
            :aria-required="selectedAction !== 'validate'"
            :hint="selectedAction !== 'validate' ? t('forms.project-comment-hint') : ''"
            :label="t('forms.comment') + (selectedAction !== 'validate' ? ` (${t('required')})` : ` (${t('optional')})`)"
            :rules="selectedAction !== 'validate' ? [val => val && val.length > 0 || t('forms.required-comment')] : []"
            color="commission"
            filled
            lazy-rules
            type="textarea"
          />
          <QToggle
            v-model="newComment.isVisible"
            :label="t('forms.comment-visibility')"
            color="commission"
            disable
          />
          <div class="flex-row-center padding-top">
            <QBtn
              :label="t('back')"
              class="btn-lg"
              color="commission"
              icon="bi-box-arrow-left"
              @click="open = false"
            />
            <QBtn
              v-if="selectedAction === 'validate'"
              :icon="selectedIcon"
              :label="t('project.review-validate')"
              class="btn-lg"
              color="commission"
              type="submit"
            />
            <QBtn
              v-if="selectedAction === 'return'"
              :icon="selectedIcon"
              :label="t('project.review-return')"
              class="btn-lg"
              color="custom-red"
              type="submit"
            />
          </div>
        </QForm>
      </GlobalDialog>
    </template>
  </div>
</template>

<style scoped>
.q-form.flex-column {
  gap: 2rem;
}
</style>

