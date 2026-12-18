<script lang="ts" setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useQuasar} from 'quasar'
import axios from 'axios'
import type {ManagedCommission, UpdateCommission} from '#/commission'
import useCommissionDate, {editionDateIsValid} from '@/composables/useCommissionDate'
import useUtil from '@/composables/useUtil'
import useErrors from '@/composables/useError'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
import {useFundStore} from '@/stores/useFundStore'
import {useProjectStore} from '@/stores/useProjectStore'

const {t} = useI18n()
const {notify, loading} = useQuasar()
const {fromDateIsAnterior} = useUtil()
const {catchHTTPError} = useErrors()
const fundStore = useFundStore()
const projectStore = useProjectStore()
const {
  canUpdateCommission,
  checkCommissionDates,
  hasCommissionInfos,
  onUpdateCommission,
  onDeleteCommission,
} = useCommissionDate()

const props = defineProps<{
  originalCommission?: ManagedCommission
}>()

const commission = defineModel<UpdateCommission>({required: true})

const confirmUpdate = ref<boolean>(false)
const confirmDelete = ref<boolean>(false)

const canUpdate = computed<boolean>(() => props.originalCommission
  ? canUpdateCommission(commission.value, props.originalCommission)
  : false)
const openInfos = ref<boolean>(hasCommissionInfos(commission.value))

async function onOpenDeleteAlert() {
  loading.show()
  try {
    await projectStore.getManagedProjects({commissionId: commission.value.id})
    confirmDelete.value = true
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
  <div class="document-input-group">
    <div class="document-input variant-space-1">
      <div class="document-input-header">
        <h4>
          {{ originalCommission?.name }}
        </h4>

        <p class="form-state form-state-cape">
          <span
            v-if="commission.isOpenToProjects"
            :aria-label="t('commission.is-open-to-projects')"
            class="form-state-icon form-state-green"
          ><i class="bi bi-check"></i></span>
          <span
            v-else
            :aria-label="t('commission.is-closed-to-projects')"
            class="form-state-icon form-state-red"
          ><i class="bi bi-x"></i></span>
        </p>

        <button
          :aria-label="t('modify')"
          type="button"
          @click.prevent="commission.open = !commission.open"
        >
          <i
            :class="`bi bi-${commission.open ? 'x' : 'pencil'}`"
            aria-hidden="true"
          ></i>
        </button>
      </div>
    </div>

    <div v-if="commission.open">
      <QForm>
        <QInput
          v-model="commission.name"
          :label="t('commission.name')"
          :rules="[val => val && val.length > 0 || t('forms.required-commission-name')]"
          clearable
          color="commission"
          filled
          lazy-rules
        />
        <QInput
          v-model="commission.commissionDate"
          :label="t('commission.date')"
          :rules="[
            val => val && val.length > 0 || t('forms.required-commission-date'),
            val => val && fromDateIsAnterior(commission.submissionDate, commission.commissionDate, true)
              || t('forms.commission-date-must-be-posterior-to-submission-date')
          ]"
          clearable
          color="commission"
          filled
          max="2120-01-01"
          min="1970-01-01"
          reactive-rules
          type="date"
          @update:model-value="checkCommissionDates(commission)"
        />
        <QInput
          v-model="commission.submissionDate"
          :label="t('commission.submission')"
          :rules="[
            val => val && val.length > 0 || t('forms.required-commission-submission-date'),
            val => val && fromDateIsAnterior(commission.submissionDate, commission.commissionDate, true)
              || t('forms.commission-date-must-be-posterior-to-submission-date')
          ]"
          clearable
          color="commission"
          filled
          max="2120-01-01"
          min="1970-01-01"
          reactive-rules
          type="date"
          @update:model-value="checkCommissionDates(commission)"
        />
        <QInput
          v-model="commission.editionDate"
          :label="t('commission.edition-date')"
          :rules="[
            val => val && val.length > 0 || t('forms.required-commission-edition-date'),
            () => editionDateIsValid(commission.submissionDate, commission.editionDate, commission.commissionDate)
              || t('forms.commission-edition-date-must-be-between-submission-and-commission-dates')
          ]"
          clearable
          color="commission"
          filled
          max="2120-01-01"
          min="1970-01-01"
          reactive-rules
          type="date"
          @update:model-value="checkCommissionDates(commission)"
        />
        <QSelect
          v-model="commission.funds"
          :label="t('commission.funds')"
          :options="fundStore.fundLabels"
          :rules="[val => val && val.length > 0 || t('forms.required-commission-funds')]"
          clearable
          color="commission"
          emit-value
          filled
          map-options
          multiple
          use-chips
        />
        <div>
          <QToggle
            v-model="commission.isOpenToProjects"
            :label="t('commission.is-open-to-projects')"
            color="commission"
          />
        </div>
        <div>
          <QToggle
            v-model="openInfos"
            :disable="hasCommissionInfos(commission)"
            :label="t('commission.informations')"
            color="commission"
          />
        </div>
        <div
          v-if="openInfos"
          class="flex-column gap-m padding-top"
        >
          <QInput
            v-model="commission.scheduledTime"
            :label="t('commission.scheduled-time')"
            clearable
            color="commission"
            filled
            type="time"
          />
          <QInput
            v-model="commission.building"
            :label="t('commission.building')"
            clearable
            color="commission"
            filled
          />
          <QInput
            v-model="commission.room"
            :label="t('commission.room')"
            clearable
            color="commission"
            filled
          />
          <QInput
            v-model="commission.address"
            :label="t('commission.address')"
            clearable
            color="commission"
            filled
          />
          <QInput
            v-model="commission.additionalInformation"
            :label="t('commission.additional-information')"
            clearable
            color="commission"
            filled
            type="textarea"
          />
        </div>
        <QBtn
          :disable="!canUpdate"
          :label="t('update')"
          class="btn-lg"
          color="commission"
          icon="bi-arrow-repeat"
          @click="confirmUpdate = true"
        />
        <GlobalDialog
          v-model="confirmUpdate"
          persistent
          card-class="variant-space-3 dialog-card-padded"
        >
          <p>{{ t('commission.alerts.confirm-update') }}</p>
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
              :label="t('update')"
              class="btn-lg"
              color="commission"
              icon="bi-arrow-repeat"
              @click="onUpdateCommission(commission)"
            />
          </template>
        </GlobalDialog>
        <QBtn
          :label="t('delete')"
          class="btn-lg"
          color="custom-red"
          icon="bi-trash"
          @click="onOpenDeleteAlert"
        />
        <GlobalDialog
          v-model="confirmDelete"
          persistent
          card-class="variant-space-3 dialog-card-padded"
        >
          <p v-if="!projectStore.projects?.results.length">
            {{ t('commission.alerts.confirm-delete') }}
          </p>
          <div
            v-else
            class="info-panel info-panel-error"
          >
            <i
              aria-hidden="true"
              class="bi bi-exclamation-lg"
            ></i>
            <p>{{ t('commission.alerts.delete-warning-projects-submitted') }}</p>
          </div>
          <template #actions>
            <QBtn
              v-close-popup
              :label="t('cancel')"
              class="btn-lg"
              color="commission"
              icon="bi-x-lg"
            />
            <QBtn
              v-if="!projectStore.projects?.results.length"
              v-close-popup
              :label="t('delete')"
              class="btn-lg"
              color="custom-red"
              icon="bi-trash"
              @click="onDeleteCommission(commission.id)"
            />
          </template>
        </GlobalDialog>
      </QForm>
    </div>
  </div>
</template>

