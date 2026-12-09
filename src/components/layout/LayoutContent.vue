<script lang="ts" setup>
import {ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useQuasar} from 'quasar'
import axios from 'axios'
import {RouterView, useRoute} from 'vue-router'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
import useColorVariants from '@/composables/useColorVariant'
import useSecurity from '@/composables/useAuthentication'
import useErrors from '@/composables/useError'
import NavigateTopButton from '@/components/layout/NavigateTopButton.vue'
import {useProfileStore} from '@/stores/useProfileStore'
import router from '@/router'

const {t} = useI18n()
const {colorVariant} = useColorVariants()
const route = useRoute()
const profileStore = useProfileStore()
const newUser = profileStore.newUser
const {notify, loading} = useQuasar()
const {catchHTTPError} = useErrors()
const {cancelAbortedCasRegistration} = useSecurity()

const isCas = ref<boolean>(Boolean(newUser?.isCas))

async function onCancelAbortedCasRegistration() {
  loading.show()
  try {
    await cancelAbortedCasRegistration()
    await router.push({name: 'Login'})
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
  <main
    id="main"
    :class="'variant-' + colorVariant"
    role="main"
  >
    <NavigateTopButton/>
    <Suspense>
      <RouterView/>
    </Suspense>
    <GlobalDialog
      v-if="route.name !== 'Registration'"
      v-model="isCas"
      persistent
    >
      <p class="q-ml-sm">{{ t('alerts.aborted-cas-registration.message') }}</p>
      <template #actions>
        <QBtn
          v-close-popup
          :label="t('alerts.aborted-cas-registration.cancel')"
          class="btn-lg"
          color="custom-red"
          icon="bi-x-lg"
          @click="onCancelAbortedCasRegistration"
        />
        <QBtn
          v-close-popup
          :label="t('alerts.aborted-cas-registration.finish')"
          :to="{name: 'CASRegistration'}"
          class="btn-lg"
          color="association"
          icon="bi-check-lg"
        />
      </template>
    </GlobalDialog>
  </main>
</template>
