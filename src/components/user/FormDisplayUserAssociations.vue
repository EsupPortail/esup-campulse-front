<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import {useQuasar} from 'quasar'
import {computed, onMounted, ref} from 'vue'
import {useProfileStore} from '@/stores/useProfileStore'
import {useAssociationStore} from '@/stores/useAssociationStore'
import useUserAssociations from '@/composables/useUserAssociation'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
import useErrors from '@/composables/useError'
import axios from 'axios'

const {t} = useI18n()
const {notify, loading} = useQuasar()
const profileStore = useProfileStore()
const associationStore = useAssociationStore()
const today = new Date()
today.setHours(0, 0, 0, 0)
const {
  userAssociations,
  associationRoleOptions,
  initUserAssociations,
  deleteUserAssociation
} = useUserAssociations()
const {catchHTTPError} = useErrors()

const quitAssociationId = ref<number | null>(null)
const quitAlertOpen = computed<boolean>({
  get: () => quitAssociationId.value !== null,
  set: (open) => {
    if (!open) quitAssociationId.value = null
  }
})

async function onDeleteUserAssociation(associationId: number | null) {
  loading.show()
  try {
    await deleteUserAssociation(profileStore.user?.id ?? null, associationId)
    await onGetUserAssociations()
    const filters = {
      allowNewUsers: true,
    }
    await associationStore.getAssociationNames(filters)
    notify({
      type: 'positive',
      message: t('notifications.positive.validate-delete-user-association')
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

onMounted(async () => {
  loading.show()
  await onGetUserAssociations()
  loading.hide()
})

async function onGetUserAssociations() {
  try {
    await profileStore.getUserAssociations()
    initUserAssociations(false)
  } catch (error) {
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
  <p v-if="userAssociations.length === 0">
    {{
      t('dashboard.association-user.you-are-not-an-association-member')
    }}
  </p>
  <QCard
    v-for="association in userAssociations"
    :key="association.id ? association.id : 0"
    class="association-card"
  >
    <QCardSection>
      <div id="association-card">
        <h3>{{ association.name }}</h3>
        <ul>
          <li>
            {{ t('dashboard.association-user.my-role') }}{{ t('colon') }}<span>{{
              associationRoleOptions.find(obj => obj.value === association.role)?.label ??
                t('dashboard.association-user.is-member')
            }}</span>
          </li>
          <li>
            {{ t('dashboard.association-user.presidency-status') }}{{ t('colon') }}<span>{{
              (association.role === 'isPresident'
                || (association?.canBePresidentFrom && association?.canBePresidentFrom !== null
                  && (new Date(association?.canBePresidentFrom)) >= today) || (association?.canBePresidentTo
                  && association?.canBePresidentTo !== null && (new Date(association?.canBePresidentTo)) <=
                    today)) ? t('yes') : t('no')
            }}</span>
          </li>
          <li>
            {{ t('dashboard.association-user.is-validated-by-admin') }}{{ t('colon') }}<span>{{
              association.isValidatedByAdmin ? t('yes') : t('no')
            }}</span>
          </li>
        </ul>
        <div class="flex-row padding-top padding-bottom">
          <QBtn
            :aria-label="t('dashboard.association-user.delete-association-self')"
            class="btn-lg"
            color="custom-red"
            icon="bi-trash"
            outline
            @click="quitAssociationId = association.id ?? null"
          />
          <QBtn
            v-if="!!association.id && association.isValidatedByAdmin && profileStore.hasPresidentStatus(association.id)"
            :label="t('dashboard.association-user.manage-association')"
            :to="{ name: 'AssociationDashboard', params: { id: association.id } }"
            class="btn-lg"
            color="dashboard"
            icon="bi-pencil"
            outline
          />
        </div>
      </div>
    </QCardSection>
  </QCard>

  <GlobalDialog
    v-model="quitAlertOpen"
    persistent
  >
    <p class="q-ml-sm">
      {{ t('dashboard.association-user.confirm-delete-self') }}
    </p>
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
        :label="t('dashboard.association-user.delete-association-self')"
        class="btn-lg"
        color="custom-red"
        icon="bi-trash"
        @click="onDeleteUserAssociation(quitAssociationId)"
      />
    </template>
  </GlobalDialog>
</template>

<style scoped>
ul {
  margin-left: 1.5rem;
}
</style>
