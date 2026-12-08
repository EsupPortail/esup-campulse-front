<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import useUsers from '@/composables/useUser'
import type {User} from '#/user'
import {onMounted, toRefs} from 'vue'

const {t} = useI18n()
const {userToUpdate} = useUsers()

const props = defineProps<{
  user: User | undefined,
  color: 'commission' | 'dashboard',
  editedByManager: boolean
}>()

const userRef = toRefs(props).user

const initUserInfos = () => {
  userToUpdate.value.address = userRef.value?.address
  userToUpdate.value.zipcode = userRef.value?.zipcode
  userToUpdate.value.city = userRef.value?.city
  userToUpdate.value.country = userRef.value?.country
}

onMounted(initUserInfos)
</script>

<template>
  <div class="flex-column">
    <QInput
      v-model="userToUpdate.address"
      :aria-required="!editedByManager"
      :color="color"
      :label="t('address.address') + (editedByManager ? '' : ' *')"
      :rules="editedByManager ? [] : [val => val && val.length > 0 || t('forms.required-address')]"
      autocomplete="street-address"
      clearable
      filled
      lazy-rules
    />
    <div class="flex-row-center full-width">
      <QInput
        v-model="userToUpdate.zipcode"
        :aria-required="!editedByManager"
        :color="color"
        :label="t('address.zipcode') + (editedByManager ? '' : ' *')"
        :rules="editedByManager ? [] : [val => val && val.length > 0 || t('forms.required-zipcode')]"
        autocomplete="postal-code"
        clearable
        filled
        lazy-rules
      />
      <QInput
        v-model="userToUpdate.city"
        :aria-required="!editedByManager"
        :color="color"
        :label="t('address.city') + (editedByManager ? '' : ' *')"
        :rules="editedByManager ? [] : [val => val && val.length > 0 || t('forms.required-city')]"
        autocomplete="address-level2"
        clearable
        filled
        lazy-rules
      />
      <QInput
        v-model="userToUpdate.country"
        :aria-required="!editedByManager"
        :color="color"
        :label="t('address.country') + (editedByManager ? '' : ' *')"
        :rules="editedByManager ? [] : [val => val && val.length > 0 || t('forms.required-country')]"
        autocomplete="country-name"
        clearable
        filled
        lazy-rules
      />
    </div>
  </div>
</template>

<style scoped>
.full-width > * {
  width: var(--full-size);
}
</style>
