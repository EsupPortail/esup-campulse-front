<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import useUserGroups from '@/composables/useUserGroup'
import {useProfileStore} from '@/stores/useProfileStore'
import {onMounted, ref, watch} from 'vue'
import axios from 'axios'
import {useQuasar} from 'quasar'
import useErrors from '@/composables/useError'
import {useProjectStore} from '@/stores/useProjectStore'
import {usePermission} from '@/composables/usePermission'
import useProject from '@/composables/useProject.ts'


const profileStore = useProfileStore()
const {t} = useI18n()
const {hasPerm} = usePermission()
const {isStaff, isInGroup} = useUserGroups()
const {notify, loading} = useQuasar()
const {catchHTTPError} = useErrors()
const {isReviewOverdue} = useProject()
const projectStore = useProjectStore()

const associationCounter = ref<number>(0)

const initAssociationCounter = () => {
  profileStore.user?.associations.forEach(function (association) {
    const a = profileStore.userAssociations.find(obj => obj.association.id === association.id)
    if (a && a.isValidatedByAdmin) associationCounter.value++
  })
}
watch(() => profileStore.userAssociations.length, initAssociationCounter)

async function onGetUserDocuments() {
  if (!isStaff.value && hasPerm('add_project_user')) {
    try {
      await profileStore.getUserDocumentUploads(['DOCUMENT_USER'])
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        notify({
          type: 'negative',
          message: await catchHTTPError(error.response)
        })
      }
    }
  }
}

async function onGetProjects() {
  if (hasPerm('add_project_user') || hasPerm('add_project_association')) {
    try {
      await projectStore.getProjects({page: 1, pageSize: 5})
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        notify({
          type: 'negative',
          message: await catchHTTPError(error.response)
        })
      }
    }
  }
}

onMounted(async () => {
  loading.show()
  initAssociationCounter()
  await onGetUserDocuments()
  await onGetProjects()
  loading.hide()
})

</script>

<template>
  <!-- Welcome message + username -->
  <section class="dashboard-section">
    <div class="dashboard-section-container">
      <p class="text-center">
        {{ t('dashboard.welcome-message', {name: profileStore.user?.firstName + ' ' + profileStore.user?.lastName}) }}
      </p>
    </div>
  </section>

  <!-- Account management -->
  <section class="dashboard-section">
    <h2>
      <i
        aria-hidden="true"
        class="bi bi-person"
      ></i>
      {{ t('dashboard.manage-my-account') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="dashboard-btn-group">
        <QBtn
          :label="t('dashboard.account-infos')"
          :to="{ name: 'ManageAccount' }"
          class="btn-lg"
          color="dashboard"
          disable
        />
      </div>
    </div>
  </section>

  <!-- User management, for staff only -->
  <section
    v-if="isStaff && (hasPerm('change_user') ||
      hasPerm('add_user'))"
    class="dashboard-section"
  >
    <h2>
      <QIcon name="bi-people"/>
      {{ t('dashboard.manage-users') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <div class="dashboard-btn-group">
          <QBtn
            v-if="hasPerm('change_user')"
            :label="t('dashboard.user-validation')"
            :to="{ name: 'ValidateUsers' }"
            class="btn-lg"
            color="dashboard"
            disable
          />
          <QBtn
            v-if="hasPerm('change_associationuser')"
            :label="t('user-manager.association-validation')"
            :to="{ name: 'ValidateAssociationUsers' }"
            class="btn-lg"
            color="dashboard"
            disable
          />
          <QBtn
            v-if="hasPerm('change_user')"
            :label="t('dashboard.user-management')"
            :to="{ name: 'ManageUsers' }"
            class="btn-lg"
            color="dashboard"
            disable
          />
          <QBtn
            v-if="hasPerm('add_user')"
            :label="t('dashboard.create-user')"
            :to="{ name: 'AddUser' }"
            class="btn-lg"
            color="dashboard"
            disable
          />
        </div>
      </div>
    </div>
  </section>

  <!-- Association management, for staff only -->
  <section
    v-if="isStaff &&
      (hasPerm('change_association') ||
        hasPerm('add_association'))"
    class="dashboard-section"
  >
    <h2>
      <QIcon name="bi-card-list"/>
      {{ t('dashboard.association-directory') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <div class="dashboard-btn-group">
          <QBtn
            v-if="hasPerm('change_association')"
            :label="t('dashboard.edit-or-delete-association')"
            :to="{ name: 'ManageAssociations' }"
            class="btn-lg"
            color="dashboard"
            disable
          />
          <QBtn
            v-if="hasPerm('add_association')"
            :label="t('dashboard.create-association')"
            :to="{ name: 'CreateAssociation' }"
            class="btn-lg"
            color="dashboard"
            disable
          />
        </div>
      </div>
    </div>
  </section>

  <!-- Charter management, for staff only -->
  <section
    v-if="isStaff && hasPerm('add_association_all_fields')"
    class="dashboard-section"
  >
    <h2>
      <QIcon name="bi-pen"/>
      {{ t('charter', 2) }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <div class="dashboard-btn-group">
          <QBtn
            :label="t('dashboard.manage-charters')"
            :to="{ name: 'ManageCharters' }"
            class="btn-lg"
            color="dashboard"
            disable
          />
        </div>
      </div>
    </div>
  </section>

  <!-- Commission management, for staff only -->
  <section
    v-if="(isStaff || isInGroup('MANAGER_MISC')) && (hasPerm('view_project'))"
    class="dashboard-section"
  >
    <h2>
      <QIcon name="bi-journal-text"/>
      {{ t('commission.commission', 2) }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <div class="dashboard-btn-group">
          <QBtn
            :label="isStaff ? t('dashboard.manage-projects') : t('dashboard.view-projects')"
            :to="{ name: 'ManageProjects' }"
            class="btn-lg"
            color="dashboard"
          />
          <QBtn
            v-if="hasPerm('add_commission') || hasPerm('change_commission')"
            :label="t('dashboard.manage-commissions')"
            :to="{ name: 'ManageCommissions' }"
            class="btn-lg"
            color="dashboard"
          />
        </div>
      </div>
    </div>
  </section>

  <!-- Template document library management, for staff only -->
  <section
    v-if="isStaff && (hasPerm('add_document'))"
    class="dashboard-section"
  >
    <h2>
      <QIcon name="bi-files"/>
      {{ t('dashboard.template-document-library') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <div class="dashboard-btn-group">
          <QBtn
            v-if="hasPerm('add_document')"
            :label="t('dashboard.manage-template-documents')"
            :to="{ name: 'ManageDocumentsLibrary' }"
            class="btn-lg"
            color="dashboard"
            disable
          />
        </div>
      </div>
    </div>
  </section>

  <!-- Website contents management, for staff only -->
  <section
    v-if="isStaff && (hasPerm('change_content'))"
    class="dashboard-section"
  >
    <h2>
      <QIcon name="bi-file-code"/>
      {{ t('dashboard.contents') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <div class="dashboard-btn-group">
          <QBtn
            v-if="hasPerm('change_content')"
            :label="t('dashboard.manage-contents')"
            :to="{ name: 'ManageContents' }"
            class="btn-lg"
            color="dashboard"
            disable
          />
        </div>
      </div>
    </div>
  </section>

  <!-- Template document library -->
  <section
    v-if="hasPerm('add_project_association') || hasPerm('add_project_user')"
    class="dashboard-section"
  >
    <h2>
      <QIcon name="bi-files"/>
      {{ t('dashboard.template-document-library') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <div class="dashboard-btn-group">
          <QBtn
            :label="t('dashboard.template-document-library')"
            :to="{ name: 'DocumentsLibrary' }"
            class="btn-lg"
            color="dashboard"
            disable
          />
        </div>
      </div>
    </div>
  </section>

  <!-- My associations, for association members only -->
  <section
    v-if="associationCounter > 0"
    class="dashboard-section"
  >
    <h2>
      <QIcon name="bi-people"/>
      {{ t('dashboard.association-user.my-associations') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="dashboard-btn-group">
        <div
          v-for="association in profileStore.userAssociations"
          :key="association.association.id"
        >
          <QBtn
            v-if="association.isValidatedByAdmin"
            :label="t('manage') + ' ' + association.association.name"
            :to="{ name: 'AssociationDashboard', params: { id: association.association.id } }"
            class="btn-lg"
            color="dashboard"
            disable
          />
        </div>
      </div>
    </div>
  </section>

  <!-- My projects -->
  <section
    v-if="hasPerm('add_project_user') || hasPerm('add_project_association')"
    class="dashboard-section"
  >
    <h2>
      <QIcon name="bi-pen"/>
      {{ t('project.my-projects') }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <div class="dashboard-btn-group">
          <QBtn
            :label="t('project.manage')"
            :to="{ name: 'ManageProjects' }"
            class="btn-lg"
            color="dashboard"
          />
        </div>
      </div>
    </div>
  </section>
</template>




