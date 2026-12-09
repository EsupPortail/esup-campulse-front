<script lang="ts" setup>
import {onMounted, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {QInput, useQuasar} from 'quasar'
import {useProfileStore} from '@/stores/useProfileStore'
import router from '@/router'
import LayoutGDPRConsent from '@/components/FormGDPRConsent.vue'
import useAuthentication from '@/composables/useAuthentication'
import axios from 'axios'
import FormUserGroups from '@/components/user/FormUserGroups.vue'
import FormRegisterUserAssociations from '@/components/user/FormRegisterUserAssociations.vue'
import useUserGroups from '@/composables/useUserGroup'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
import useErrors from '@/composables/useError'
import InfoFormRequiredFields from '@/components/global/InfoFormRequiredFields.vue'
import useDocumentUploads from '@/composables/useDocumentUpload'
import FormDocumentUpload from '@/components/documents/FormDocumentUpload.vue'
import {useRoute} from 'vue-router'
import useUser from '@/composables/useUser'
import useUtil from '@/composables/useUtil'

const {t} = useI18n()
const {notify, loading} = useQuasar()
const profileStore = useProfileStore()
const {
  register,
  newUser,
  initNewUserData,
  emailVerification,
  CAS_INSTITUTION_DOMAIN,
} = useAuthentication()
const {groupChoiceIsValid, isStaff, studentGroupIsSelected, canJoinAssociation} = useUserGroups()
const {phoneRegex} = useUtil()
const {catchHTTPError} = useErrors()
const {processDocuments, uploadRegistrationDocuments} = useDocumentUploads()
const route = useRoute()
const {createUser, getUsersFromLDAP, LDAPUsers, LDAPUserOptions} = useUser()

const props = defineProps<{
  isCas?: boolean,
}>()

const isLDAPEnabled: boolean = import.meta.env.VITE_APP_OPEN_LDAP === 'true'
const hasConsent = ref<boolean>(false)

const ldapOpen = ref<boolean>(false)
const lastName = ref<string>('')
const displayResetButton = ref<boolean>(false)
const selectedUser = ref<string>('')
const matches = ref<boolean>(true)

async function onGetUsersFromCAS() {
  if (lastName.value) {
    try {
      loading.show()
      await getUsersFromLDAP(lastName.value)
      matches.value = !!LDAPUsers.value.length
      loading.hide()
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

function onImportUser() {
  const extendedCASUser = LDAPUsers.value.find(obj => obj.username === selectedUser.value)
  if (selectedUser.value && extendedCASUser) {
    loading.show()
    newUser.isCas = true
    newUser.username = extendedCASUser.username
    newUser.firstName = extendedCASUser.firstName
    newUser.lastName = extendedCASUser.lastName
    newUser.email = extendedCASUser.mail
    emailVerification.value = extendedCASUser.mail
    ldapOpen.value = false
    LDAPUsers.value = []
    displayResetButton.value = true
    lastName.value = ''
    loading.hide()
    notify({
      type: 'positive',
      message: t('notifications.positive.get-ldap-user-success')
    })
  }
}

function onReset() {
  loading.show()
  ldapOpen.value = false
  selectedUser.value = ''
  newUser.isCas = false
  newUser.username = ''
  newUser.firstName = ''
  newUser.lastName = ''
  newUser.email = ''
  emailVerification.value = ''
  LDAPUsers.value = []
  displayResetButton.value = false
  lastName.value = ''
  matches.value = true
  loading.hide()
}

onMounted(async () => {
  loading.show()
  initNewUserData(props.isCas)
  if (props.isCas) {
    await onLoadCASProfile()
  }
  loading.hide()
})

async function onLoadCASProfile() {
  try {
    await profileStore.loadCASProfile(route.query.ticket as string)
  } catch (error) {
    await router.push({name: 'Login'})
    if ((error as Error).message === 'USER_ACCOUNT_ALREADY_EXISTS') {
      notify({
        type: 'negative',
        message: t('notifications.negative.cas-user-already-exists')
      })
    } else if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
}

// Register newUser
async function onRegister() {
  if (!groupChoiceIsValid.value) return
  loading.show()
  if (isStaff.value || hasConsent.value) {
    try {
      if (isStaff.value) {
        await createUser()
        await uploadRegistrationDocuments(newUser.username)
        processDocuments.value = []
        notify({
          type: 'positive',
          message: t('notifications.positive.account-created')
        })
        await router.push({name: 'Dashboard'})
        newUser.isCas = false
        newUser.firstName = ''
        newUser.lastName = ''
        newUser.username = ''
        newUser.email = ''
        newUser.phone = ''
      } else {
        await register()
        await uploadRegistrationDocuments(newUser.username)
        await router.push({name: 'RegistrationSuccessful'})
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        if (error.response.data.email) {
          notify({
            type: 'negative',
            message: t('notifications.negative.email-used')
          })
        } else {
          notify({
            type: 'negative',
            message: await catchHTTPError(error.response)
          })
        }
      }
    }
  } else {
    notify({
      type: 'negative',
      message: t('notifications.negative.need-gdpr-consent')
    })
  }
  loading.hide()
}
</script>

<template>
  <QForm
    class="dashboard-section"
    @submit.prevent="onRegister"
  >
    <div class="dashboard-section">
      <h2>
        <i
          aria-hidden="true"
          class="bi bi-pencil-square"
        ></i>
        {{ t('user.infos') }}
      </h2>
      <div class="dashboard-section-container">
        <div class="container">
          <template v-if="isStaff && isLDAPEnabled">
            <div class="flex-row-center">
              <QBtn
                :label="t('dashboard.search-user-via-ldap')"
                class="btn-lg"
                color="dashboard"
                icon="bi-person-plus"
                @click="ldapOpen = true"
              />
              <QBtn
                v-if="displayResetButton"
                :label="t('cancel')"
                class="btn-lg"
                color="dashboard"
                icon="bi-x-lg"
                @click="onReset"
              />
            </div>
            <GlobalDialog
              v-model="ldapOpen"
              class="variant-space-4"
            >
              <QForm
                v-if="!LDAPUsers.length"
                class="q-gutter-md"
                @submit.prevent="onGetUsersFromCAS"
              >
                <h3>{{ t('dashboard.search-user-via-ldap') }}</h3>
                <QInput
                  v-model="lastName"
                  :label="t('forms.last-name')"
                  :rules="[val => val && val.length > 0 || t('forms.required-last-name')]"
                  color="dashboard"
                  filled
                  lazy-rules
                />
                <p v-if="!matches">{{ t('user-manager.no-users-found') }}</p>
                <div class="flex-row">
                  <QBtn
                    :label="t('cancel')"
                    class="btn-lg"
                    color="dashboard"
                    icon="bi-x-lg"
                    @click="onReset"
                  />
                  <QBtn
                    :label="t('search')"
                    class="btn-lg"
                    color="dashboard"
                    icon="bi-search"
                    type="submit"
                  />
                </div>
              </QForm>
              <QForm
                v-else
                class="q-gutter-md"
                @submit.prevent="onImportUser"
              >
                <h3>{{ t('user-manager.users-found') }}</h3>
                <p>{{ t('user-manager.choose-user-to-add') }}</p>
                <QOptionGroup
                  v-model="selectedUser"
                  :aria-label="t('forms.user-to-add')"
                  :options="LDAPUserOptions"
                  color="dashboard"
                  emit-value
                  map-options
                />
                <div class="flex-row padding-top">
                  <QBtn
                    :label="t('cancel')"
                    class="btn-lg"
                    color="dashboard"
                    icon="bi-x-lg"
                    @click="onReset"
                  />
                  <QBtn
                    :disable="!selectedUser"
                    :label="t('add')"
                    class="btn-lg"
                    color="dashboard"
                    icon="bi-person-plus"
                    type="submit"
                  />
                </div>
              </QForm>
            </GlobalDialog>
          </template>
          <InfoFormRequiredFields/>
          <QInput
            v-model="newUser.firstName"
            :disable="newUser.isCas"
            :label="t('forms.first-name') + ' *'"
            :rules="[val => val && val.length > 0 || t('forms.required-first-name')]"
            aria-required="true"
            autocomplete="given-name"
            clearable
            color="dashboard"
            filled
            lazy-rules
          />
          <QInput
            v-model="newUser.lastName"
            :disable="newUser.isCas"
            :label="t('forms.last-name') + ' *'"
            :rules="[val => val && val.length > 0 || t('forms.required-last-name')]"
            aria-required="true"
            autocomplete="family-name"
            clearable
            color="dashboard"
            filled
            lazy-rules
          />
          <QInput
            v-model="newUser.email"
            :disable="newUser.isCas"
            :label="t('forms.email') + ' *'"
            :rules="[(val, rules) => rules.email(val) || t('forms.required-email'),
                     val => !val.endsWith(CAS_INSTITUTION_DOMAIN) &&
                       !profileStore.isCas || t('forms.error-university-mail-domain')]"
            aria-required="true"
            autocomplete="email"
            clearable
            color="dashboard"
            filled
            lazy-rules
            type="email"
          />
          <QInput
            v-model="emailVerification"
            :disable="newUser.isCas"
            :label="t('forms.repeat-email') + ' *'"
            :rules="[(val, rules) => rules.email(val) && val === newUser.email || t('forms.required-repeat-email')]"
            aria-required="true"
            autocomplete="email"
            clearable
            color="dashboard"
            filled
            lazy-rules
            type="email"
          />
          <QInput
            v-model="newUser.phone"
            :label="t('forms.phone')"
            :rules="newUser.phone?.length ? [val => phoneRegex.test(val) || t('forms.required-phone')] : []"
            autocomplete="tel"
            bottom-slots
            clearable
            color="dashboard"
            filled
            for="phone"
            lazy-rules
            type="tel"
          >
            <template v-slot:hint>
              <p aria-describedby="phone">{{ t('forms.hint-phone') }}</p>
            </template>
          </QInput>
        </div>
      </div>
    </div>
    <div>
      <h2>
        <i
          aria-hidden="true"
          class="bi bi-pencil-square"
        ></i>
        {{ t('user.groups') }}
      </h2>
      <div class="dashboard-section-container">
        <div class="container">
          <FormUserGroups/>
          <div v-if="!newUser.isCas && studentGroupIsSelected">
            <hgroup>
              <h3>{{ t('forms.student-status-document') }}</h3>
              <p>{{ t('forms.student-status-document-hint') }}</p>
            </hgroup>
            <FormDocumentUpload
              :association-id="null"
              process="registration"
            />
          </div>
        </div>
      </div>
    </div>
    <div v-if="canJoinAssociation">
      <h2>
        <i
          aria-hidden="true"
          class="bi bi-pencil-square"
        ></i>
        {{ t('user.associations') }}
      </h2>
      <div class="dashboard-section-container">
        <div class="container">
          <FormRegisterUserAssociations/>
        </div>
      </div>
    </div>
    <div v-if="!isStaff">
      <h2>
        <i
          aria-hidden="true"
          class="bi bi-pencil-square"
        ></i>
        {{ t('forms.gdpr-title') }}
      </h2>
      <div :class="['dashboard-section-container', 'consent-section']">
        <div class="container">
          <LayoutGDPRConsent
            :has-consent="hasConsent"
            @update-consent="hasConsent = !hasConsent"
          />
        </div>
      </div>
    </div>
    <div class="flex-row-center padding-top padding-bottom">
      <QBtn
        :label="t('forms.send')"
        class="btn-lg"
        color="dashboard"
        icon="bi-check-lg"
        type="submit"
      />
    </div>
  </QForm>
</template>

