<script lang="ts" setup>
import {useUserStore} from '@/stores/useUserStore'
import {onMounted, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useQuasar} from 'quasar'
import {onBeforeRouteLeave, useRoute} from 'vue-router'
import FormUserGroups from '@/components/user/FormUserGroups.vue'
import useUserGroups from '@/composables/useUserGroup'
import useUsers from '@/composables/useUser'
import useUserAssociations from '@/composables/useUserAssociation'
import useSecurity from '@/composables/useAuthentication'
import useDocumentUploads from '@/composables/useDocumentUpload'
import router from '@/router'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
// import AlertLeaveEdition from '@/components/alert/AlertLeaveEdition.vue'
import FormUserInfosEdition from '@/components/user/FormUserInfosEdition.vue'
import FormUpdateUserAssociations from '@/components/user/FormUpdateUserAssociations.vue'
import FormRegisterUserAssociations from '@/components/user/FormRegisterUserAssociations.vue'
import {useProfileStore} from '@/stores/useProfileStore'
import useErrors from '@/composables/useError'
import axios from 'axios'
import FormDocumentUpload from '@/components/documents/FormDocumentUpload.vue'


const {t} = useI18n()
const {notify, loading} = useQuasar()
const {groupChoiceIsValid, canJoinAssociation, studentGroupIsSelected, newGroups, updateUserGroups} = useUserGroups()
const {catchHTTPError} = useErrors()
const {updateUserInfos, initInfosToPatch, infosToPatch} = useUsers()
const {updateUserAssociations} = useUserAssociations()
const {userAssociationsRegister} = useSecurity()
const {uploadDocuments, initManagedUserDocumentUploads, initProcessDocuments} = useDocumentUploads()


const userStore = useUserStore()
const profileStore = useProfileStore()
const route = useRoute()

onMounted(async () => {
  loading.show()
  await onGetUser()
  loading.hide()
})

// Load user
async function onGetUser() {
  try {
    await userStore.getUserDetail(Number.parseInt(route.params.id as string))
    newGroups.value = [...userStore.userGroups]
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
}

// Open alert if user leaves
const openAlert = ref<boolean>(false)
const leaveEdition = ref<boolean>(true)
const hasValidated = ref<boolean>(false)
const confirmation = ref<boolean>(false)
const confirmDelete = ref<boolean>(false)

/*function onLeaveEdition() {
    leaveEdition.value = true
    router.push({name: 'ManageUsers'})
}*/

const onSubmit = () => {
  openAlert.value = true
  confirmation.value = true
}

async function onValidateChanges() {
  loading.show()
  try {
    initInfosToPatch(userStore.user)
    if (Object.entries(infosToPatch).length) {
      await updateUserInfos(userStore.user, true)
    }
    updateUserAssociations(true)
    await userAssociationsRegister(userStore.user?.id)
    await updateUserGroups()
    await uploadDocuments(null, userStore.user?.id)
    initProcessDocuments()
    await userStore.getUserDocuments()
    initManagedUserDocumentUploads()

    hasValidated.value = true
    notify({
      type: 'positive',
      message: t('notifications.positive.update-user-infos')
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

async function onDeleteUser() {
  try {
    await userStore.deleteUser()
    hasValidated.value = true
    await router.push({name: 'ManageUsers'})
    notify({
      type: 'positive',
      message: t('notifications.positive.validate-delete-user')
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

// Check is there are any changes before leaving the page
onBeforeRouteLeave((to, from, next) => {
  // We open pop-up if manager has nos validated changes and manager is auth (to prevent pop-up to open on logout)
  if (!hasValidated.value && profileStore.isAuth) {
    openAlert.value = true
    if (leaveEdition.value) {
      next(true)
    } else {
      next(false)
    }
  } else {
    next(true)
  }
})
</script>

<template>
  <QForm
    v-if="userStore.user"
    class="dashboard-section"
    @submit="onSubmit"
  >
    <section>
      <h2>
        <i
          aria-hidden="true"
          class="bi bi-pencil-square"
        ></i>
        {{ t('user-manager.user-infos') }}
      </h2>

      <div class="dashboard-section-container">
        <div class="container">
          <FormUserInfosEdition
            :edited-by-manager="true"
            :user="userStore.user"
          />
        </div>
      </div>
    </section>

    <section
      v-if="canJoinAssociation"
      class="association-cards dashboard-section"
    >
      <h2>
        <i
          aria-hidden="true"
          class="bi bi-pencil-square"
        ></i>
        {{ t('user-manager.user-associations') }}
      </h2>

      <div class="dashboard-section-container">
        <div class="container flex-column">
          <FormUpdateUserAssociations/>
          <FormRegisterUserAssociations/>
        </div>
      </div>
    </section>

    <section class="dashboard-section">
      <h2>
        <QIcon name="bi-person-lines-fill"/>
        {{ t('user-manager.user-status') }}
      </h2>
      <div class="dashboard-section-container">
        <div class="container">
          <FormUserGroups/>
          <div v-if="!userStore.user?.isCas && studentGroupIsSelected">
            <hgroup>
              <h3>{{ t('forms.student-status-document') }}</h3>
              <p>{{ t('forms.student-status-document-hint') }}</p>
            </hgroup>
            <FormDocumentUpload
              :association-id="null"
              process="user-management"
            />
          </div>
          <ul>
            <li>
              <strong>{{ t('user.is-cas') }}</strong>{{
                t('colon')
              }}{{ userStore.user?.isCas ? t('yes') : t('no') }}
            </li>
            <li>
              <strong>{{ t('user.is-validated-by-admin') }}</strong>
              {{ userStore.user?.isValidatedByAdmin ? t('yes') : t('no') }}
            </li>
          </ul>
        </div>
      </div>

      <div class="flex-row-center padding-top padding-bottom">
        <!-- Add @click="openAlert = true" and remove to -->
        <QBtn
          :label="t('back')"
          :to="{ name: 'ManageUsers' }"
          class="btn-lg"
          color="dashboard"
          icon="bi-box-arrow-left"
        />
        <!--                <AlertLeaveEdition
                    :open-alert="openAlert"
                    :text="t('alerts.leave-user-edition')"
                    @closeAlert="openAlert = !openAlert"
                    @leaveEdition="onLeaveEdition"
                />-->
        <template v-if="groupChoiceIsValid">
          <QBtn
            :label="t('dashboard.validate-changes')"
            class="btn-lg"
            color="dashboard"
            icon="bi-check-lg"
            type="submit"
          />
          <GlobalDialog
            v-model="confirmation"
            persistent
          >
            <p>{{ t('user-manager.alert-confirm-update') }}</p>
            <template #actions>
              <QBtn
                v-close-popup
                :label="t('cancel')"
                class="btn-lg"
                color="dashboard"
                icon="bi-x-lg"
              />
              <QBtn
                v-close-popup
                :label="t('dashboard.validate-changes')"
                class="btn-lg"
                color="dashboard"
                icon="bi-check-lg"
                @click="onValidateChanges"
              />
            </template>
          </GlobalDialog>
        </template>
        <QBtn
          :label="t('user-manager.delete-user')"
          class="btn-lg"
          color="custom-red"
          icon="bi-trash"
          @click="confirmDelete = true"
        />
        <GlobalDialog
          v-model="confirmDelete"
          persistent
        >
          <p>{{ t('user-manager.confirm-delete') }}</p>
          <template #actions>
            <QBtn
              v-close-popup
              :label="t('cancel')"
              class="btn-lg"
              color="dashboard"
              icon="bi-x-lg"
            />
            <QBtn
              v-close-popup
              :label="t('user-manager.delete-user')"
              class="btn-lg"
              color="custom-red"
              icon="bi-trash"
              @click="onDeleteUser"
            />
          </template>
        </GlobalDialog>
      </div>
    </section>
  </QForm>
</template>

