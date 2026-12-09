<script lang="ts" setup>
import {computed, onMounted, reactive, ref, watch} from 'vue'
import type {QTableProps} from 'quasar'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'
import {useRoute} from 'vue-router'
import type {AssociationMember} from '#/user'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
import useUserAssociations from '@/composables/useUserAssociation'
import axios from 'axios'
import useErrors from '@/composables/useError'
import {useProfileStore} from '@/stores/useProfileStore'
import router from '@/router'
import InfoPresidencyDelegation from '@/components/association/InfoPresidencyDelegation.vue'
import useUtil from '@/composables/useUtil'


const {t} = useI18n()
const {notify, loading} = useQuasar()
const route = useRoute()
const {initAssociationMembers, associationMembers, patchUserAssociations} = useUserAssociations()
const {catchHTTPError} = useErrors()
const {kebabize, reverseDate, fromDateIsAnterior} = useUtil()
const profileStore = useProfileStore()

const delegationOpen = ref<boolean>(false)
const delegationMember = ref<AssociationMember | null>(null)
const delegation = reactive({
  from: '',
  to: ''
})
const dateIsLegal = ref<boolean>(false)

const initDateIsLegal = () => {
  dateIsLegal.value = fromDateIsAnterior(delegation.from, delegation.to, false)
}
watch(() => delegation.from, initDateIsLegal)
watch(() => delegation.to, initDateIsLegal)

function openDelegation(member: AssociationMember) {
  delegationMember.value = member
  delegation.from = member.canBePresidentFrom ?? new Date().toJSON().slice(0, 10)
  delegation.to = member.canBePresidentTo ?? ''
  delegationOpen.value = true
}

async function onDelegatePresidency(activate: boolean) {
  try {
    if (delegationMember.value?.id) {
      const dataToPatch: { canBePresidentFrom: string | null, canBePresidentTo: string | null } = {
        canBePresidentFrom: activate ? delegation.from : null,
        canBePresidentTo: activate && delegation.to !== '' ? delegation.to : null
      }
      const associationId = Number.parseInt(route.params.id as string)
      await patchUserAssociations(delegationMember.value.id, associationId, dataToPatch)

      await initAssociationMembers(associationId, false)

      notify({
        type: 'positive',
        message: t('notifications.positive.delegation-success')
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
}


const associationName = computed<string>(() => {
  const association = profileStore.user!.associations.find(obj => obj.id === Number.parseInt(route.params.id as string))
  return association.name ?? ''
})

const isAuthorized = computed<boolean>(() => {
  return profileStore.userAssociations.find(obj => obj.association.id === Number.parseInt(route.params.id as string))?.isPresident
})

async function onGetAssociationUsers() {
  try {
    const associationId = Number.parseInt(route.params.id as string)
    await initAssociationMembers(associationId, false)
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
}

onMounted(async () => {
  if (!isAuthorized.value) {
    await router.push({name: '404'})
  } else {
    loading.show()
    await onGetAssociationUsers()
    loading.hide()
  }
})

const columns: QTableProps['columns'] = [
  {
    name: 'firstName',
    required: true,
    label: t('user.first-name'),
    align: 'left',
    field: 'firstName',
    sortable: true
  },
  {
    name: 'lastName',
    required: true,
    label: t('user.last-name'),
    align: 'left',
    field: 'lastName',
    sortable: true
  },
  {
    name: 'role',
    align: 'left',
    label: t('dashboard.association-user.role'),
    field: 'role',
    sortable: true
  },
  {
    name: 'isValidatedByAdmin',
    align: 'right',
    label: t('account-validated'),
    field: 'isValidatedByAdmin',
    sortable: true
  },
  {
    name: 'delegationFrom',
    align: 'left',
    label: t('dashboard.association-user.delegate-from'),
    field: 'delegationFrom',
    sortable: true
  },
  {
    name: 'delegationTo',
    align: 'left',
    label: t('dashboard.association-user.delegate-to'),
    field: 'delegationTo',
    sortable: true
  },
  {
    name: 'delegation',
    align: 'center',
    label: t('delegate'),
    field: 'delegation',
    sortable: false
  }
]

</script>

<template>
  <section class="dashboard-section">
    <h2>
      <i
        aria-hidden="true"
        class="bi bi-award"
      ></i>
      {{ t('dashboard.association-user.delegate') + ' ' + associationName }}
    </h2>
    <div class="dashboard-section-container">
      <div class="container">
        <InfoPresidencyDelegation/>
        <QTable
          :columns="columns"
          :loading="!associationMembers"
          :no-data-label="t('dashboard.association-user.no-member')"
          :rows="associationMembers"
          :rows-per-page-options="[10, 20, 50, 0]"
          role="presentation"
          row-key="id"
          wrap-cells
        >
          <template v-slot:header="props">
            <QTr :props="props">
              <QTh
                v-for="col in props.cols"
                :id="col.name"
                :key="col.name"
                :props="props"
                scope="col"
              >
                {{ col.label }}
              </QTh>
            </QTr>
          </template>
          <template v-slot:body="props">
            <QTr :props="props">
              <QTd
                key="firstName"
                :props="props"
                headers="firstName"
              >
                {{ props.row.firstName }}
              </QTd>
              <QTd
                key="lastName"
                :props="props"
                headers="lastName"
              >
                {{ props.row.lastName }}
              </QTd>
              <QTd
                key="role"
                :props="props"
                headers="role"
              >
                {{ t(`dashboard.association-user.${kebabize(props.row.role ?? '')}`) }}
              </QTd>
              <QTd
                key="isValidatedByAdmin"
                :props="props"
                headers="isValidatedByAdmin"
              >
                <span class="form-state">
                  {{ props.row.isValidatedByAdmin ? t('yes') : t('no') }}
                  <span
                    :class="props.row.isValidatedByAdmin ? 'form-state-icon form-state-green' : 'form-state-icon form-state-red'"
                    aria-hidden="true"
                  >
                    <i :class="props.row.isValidatedByAdmin ? 'bi bi-check' : 'bi bi-x'"></i>
                  </span>
                </span>
              </QTd>
              <QTd
                key="delegationFrom"
                :props="props"
                headers="delegationFrom"
              >
                {{ reverseDate(props.row.canBePresidentFrom) }}
              </QTd>
              <QTd
                key="delegationTo"
                :props="props"
                headers="delegationTo"
              >
                {{ reverseDate(props.row.canBePresidentTo) }}
              </QTd>
              <QTd
                key="delegation"
                :props="props"
                class="actions-cell-compact"
                headers="delegation"
              >
                <div
                  v-if="props.row.isValidatedByAdmin"
                  class="button-container"
                >
                  <QBtn
                    :label="t('delegate')"
                    color="dashboard"
                    icon="bi-pencil"
                    outline
                    @click="openDelegation(props.row)"
                  />
                </div>
              </QTd>
            </QTr>
          </template>
        </QTable>
        <div class="flex-row-center padding-top">
          <QBtn
            :label="t('back')"
            :to="{ name: 'AssociationDashboard', params: { id: route.params.id } }"
            class="btn-lg"
            color="dashboard"
            icon="bi-chevron-compact-left"
          />
        </div>
      </div>
    </div>
    <GlobalDialog
      v-model="delegationOpen"
      persistent
    >
      <QForm
        class="q-gutter-md"
        @submit.prevent="onDelegatePresidency(true)"
      >
        <h3>
          {{ t('dashboard.association-user.delegate-presidency') }}
        </h3>

        <p>
          {{ t('dashboard.association-user.i-delegate-presidency') }} <strong>{{
            (delegationMember?.firstName ?? '') + ' ' + (delegationMember?.lastName ?? '')
          }}</strong>
        </p>

        <QInput
          v-model="delegation.from"
          :label="t('from')"
          color="dashboard"
          filled
          max="2120-01-01"
          min="1970-01-01"
          type="date"
        />
        <QInput
          v-model="delegation.to"
          :label="t('to')"
          bottom-slots
          color="dashboard"
          filled
          for="delegation"
          max="2120-01-01"
          min="1970-01-01"
          type="date"
        >
          <template v-slot:hint>
            <p aria-describedby="delegation">{{ t('forms.hint-delegation-to') }}</p>
          </template>
        </QInput>
        <QBtn
          v-close-popup
          :label="t('cancel')"
          class="btn-lg"
          color="dashboard"
          icon="bi-chevron-left"
        />
        <QBtn
          v-close-popup
          :disable="!dateIsLegal"
          :label="t('activate')"
          class="btn-lg"
          color="dashboard"
          icon="bi-check-lg"
          type="submit"
        />
        <QBtn
          v-if="delegationMember?.canBePresidentFrom || delegationMember?.canBePresidentTo"
          v-close-popup
          :label="t('deactivate')"
          class="btn-lg"
          color="custom-red"
          icon="bi-x-lg"
          @click="onDelegatePresidency(false)"
        />
      </QForm>
    </GlobalDialog>
  </section>
</template>

