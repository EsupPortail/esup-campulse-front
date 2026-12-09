<script lang="ts" setup>
import {onMounted, ref, watch} from 'vue'
import type {QTableProps} from 'quasar'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'
import {useAssociationStore} from '@/stores/useAssociationStore'
import useErrors from '@/composables/useError'
import axios from 'axios'
import FormAssociationSearch from '@/components/association/FormAssociationSearch.vue'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
import {useAssociation} from '@/composables/useAssociation'
import {useRoute} from 'vue-router'
import {useInstitutionStore} from '@/stores/useInstitutionStore'
import {usePermission} from '@/composables/usePermission'
import useUtil from '@/composables/useUtil'
import * as associationService from '@/services/AssociationService'

const associationStore = useAssociationStore()
const institutionStore = useInstitutionStore()
const {loading, notify} = useQuasar()
const {t} = useI18n()
const {hasPerm} = usePermission()
const {catchHTTPError} = useErrors()
const {associations} = useAssociation()
const route = useRoute()

const initValues = () => {
  associations.value = associationStore.associations?.results
}
watch(() => associationStore.associations, initValues)

onMounted(async () => {
  initActionOptions()
  loading.show()
  await onGetData()
  initValues()
  loading.hide()
})

async function onGetData() {
  try {
    await associationStore.getAssociations()
    await institutionStore.getInstitutions()
    await associationStore.getAssociationActivityFields()
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  }
}

const selected = ref<QTableProps['selected']>([])
const changes = ref<boolean>(false)
const deletionWord = ref<string>('')
const actionsOptions = ref([
  {id: 'email', label: t('association.all-selected-mail')},
  {id: 'csv-export', label: t('association.export-csv')},
  {id: 'xlsx-export', label: t('association.export-xlsx')}
])
const switches = ref<string>()
const {openDocument} = useUtil()

const initActionOptions = () => {
  if (hasPerm('delete_association')) {
    actionsOptions.value.push({
      id: 'delete',
      label: t('association.all-selected-delete')
    })
  }
  if (hasPerm('change_association_all_fields')) {
    actionsOptions.value.push({id: 'enable', label: t('association.all-selected-enable')})
    actionsOptions.value.push({id: 'disable', label: t('association.all-selected-disable')})
  }
}

async function onConfirmChanges(emailType: string) {
  const associationsSuccess: string[] = []
  const associationsError: string[] = []
  const promisesToExecute: Promise<void>[] = []
  let mailto = 'mailto:?bcc='
  let positiveMessage = ''
  let negativeMessage = ''
  switch (switches.value) {
  case 'email':
    selected.value?.forEach((selectedAssociation) => {
      if (selectedAssociation.email) {
        mailto += `${selectedAssociation.email},`
        associationsSuccess.push(selectedAssociation.name)
      } else {
        associationsError.push(selectedAssociation.name)
      }
    })
    window.open(mailto, (emailType as string === 'web') ? '_blank' : '_self')
    break
  case 'enable':
    positiveMessage = t('notifications.positive.enable-associations')
    negativeMessage = t('notifications.negative.enable-associations-error')
    selected.value?.forEach((selectedAssociation) => {
      promisesToExecute.push(associationService.updateAssociation(selectedAssociation.id, {isEnabled: true}).then(() => {
        associationsSuccess.push(selectedAssociation.name)
      }))
    })
    break
  case 'disable':
    positiveMessage = t('notifications.positive.disable-associations')
    negativeMessage = t('notifications.negative.disable-associations-error')
    selected.value?.forEach((selectedAssociation) => {
      promisesToExecute.push(associationService.updateAssociation(selectedAssociation.id, {isEnabled: false}).then(() => {
        associationsSuccess.push(selectedAssociation.name)
      }))
    })
    break
  case 'delete':
    positiveMessage = t('notifications.positive.delete-associations')
    negativeMessage = t('notifications.negative.delete-associations-error')
    if (deletionWord.value === t('association.before-deletion-word')) {
      selected.value?.forEach((selectedAssociation) => {
        promisesToExecute.push(associationService.deleteAssociation(selectedAssociation.id).then(() => {
          associationsSuccess.push(selectedAssociation.name)
          selected.value = []
        }).catch(() => {
          associationsError.push(selectedAssociation.name)
        }))
      })
      deletionWord.value = ''
    } else {
      notify({
        type: 'negative',
        message: t('notifications.negative.association-before-deletion-word-error')
      })
    }
    break
  case 'csv-export':
  case 'xlsx-export':
    if (selected.value?.length) {
      try {
        const associationIds = selected.value.map(x => x.id)
        const response = await associationService.exportAssociations(associationIds, (switches.value === 'csv-export') ? 'csv' : 'xlsx')
        openDocument(response)
        const message = (switches.value === 'csv-export') ? t('notifications.positive.csv-export-associations') : t('notifications.positive.xlsx-export-associations')
        notify({
          type: 'positive',
          message,
          html: true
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
    break
  }

  Promise.all(promisesToExecute).then(() => {
    let message = ''
    if (associationsSuccess.length > 0) {
      associationStore.getAssociations()
      message = positiveMessage
      notify({
        type: 'positive',
        message: `<p>${message}${associationsSuccess.join(', ')}</p>`,
        html: true
      })
    }
    if (associationsError.length > 0) {
      associationStore.getAssociations()
      message = negativeMessage
      notify({
        type: 'negative',
        message: `<p>${message}${associationsError.join(', ')}</p>`,
        html: true
      })
    }
  })
}

const columns: QTableProps['columns'] = [
  {
    name: 'name',
    required: true,
    label: t('directory.labels.association-name'),
    align: 'left',
    field: row => row.name,
    format: val => `${val}`,
    sortable: true
  },
  {
    name: 'acronym',
    align: 'left',
    label: t('directory.labels.association-acronym'),
    field: 'acronym',
    sortable: true
  },
  {
    name: 'institution',
    align: 'left',
    label: t('directory.labels.association-institution'),
    field: 'institution',
    sortable: true,
    sort: (a, b) => (institutionStore.institutions.find(obj => obj.id === a)?.name as string)
      .localeCompare(institutionStore.institutions.find(obj => obj.id === b)?.name as string)
  },
  {
    name: 'activityField',
    align: 'left',
    label: t('directory.labels.association-activity-field'),
    field: 'activityField',
    sortable: true,
    sort: (a, b) => (associationStore.activityFields.find(obj => obj.id === a)?.name as string)
      .localeCompare(associationStore.activityFields.find(obj => obj.id === b)?.name as string)
  },
  {
    name: 'status',
    align: 'right',
    label: t('directory.labels.association-status'),
    field: 'isEnabled',
    sortable: true
  },
  {
    name: 'site',
    align: 'right',
    label: t('directory.labels.association-site'),
    field: 'isSite',
    sortable: true
  },
  {
    name: 'public',
    align: 'right',
    label: t('directory.labels.association-public'),
    field: 'isPublic',
    sortable: true
  },
  {
    name: 'edition',
    align: 'center',
    label: t('directory.labels.association-edition'),
    field: 'edition',
    sortable: false
  },
]
</script>

<template>
  <section class="dashboard-section">
    <div class="container-lg flex-row-space-between">
      <h2>
        <QIcon name="bi-pencil-square"/>
        {{ t('dashboard.association-list') }}
      </h2>
      <QBtn
        v-if="hasPerm('add_association')"
        :label="t('dashboard.create-association')"
        :to="{ name: 'CreateAssociation' }"
        color="association"
        icon="bi-plus-circle"
        outline
      />
    </div>
    <div class="dashboard-section-container">
      <div class="container-lg">
        <FormAssociationSearch
          v-if="route.name"
          :route="route.name"
        />
        <QTable
          v-model:selected="selected"
          :columns="columns"
          :loading="!associations"
          :rows="associations"
          :rows-per-page-options="[10, 20, 50, 0]"
          :title="t('directory.title')"
          role="presentation"
          row-key="name"
          selection="multiple"
          wrap-cells
        >
          <template v-slot:header="props">
            <QTr :props="props">
              <QTh>
                <QCheckbox
                  v-model="props.selected"
                  :aria-label="t('table.select-all')"
                  color="association"
                />
              </QTh>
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
              <QTd>
                <QCheckbox
                  v-model="props.selected"
                  :aria-label="props.row.name"
                  color="association"
                />
              </QTd>
              <QTd
                key="name"
                :props="props"
                headers="name"
              >
                {{ props.row.name }}
              </QTd>
              <QTd
                key="acronym"
                :props="props"
                headers="acronym"
              >
                {{ props.row.acronym }}
              </QTd>
              <QTd
                key="institution"
                :props="props"
                headers="institution"
              >
                {{ props.row.institution?.name }}
              </QTd>
              <QTd
                key="activityField"
                :props="props"
                headers="activityField"
              >
                {{ props.row.activityField?.name }}
              </QTd>
              <QTd
                key="status"
                :props="props"
                class="state-cell"
                headers="status"
              >
                <span
                  v-if="!props.row.isEnabled"
                  class="form-state"
                >
                  {{ t('association.disabled') }}
                  <span
                    aria-hidden="true"
                    class="form-state-icon form-state-red"
                  ><i
                    class="bi bi-x-lg"
                  ></i></span>
                </span>
                <span
                  v-else
                  class="form-state"
                >
                  {{ t('association.enabled') }}
                  <span
                    aria-hidden="true"
                    class="form-state-icon form-state-green"
                  ><i
                    class="bi bi-check-lg"
                  ></i></span>
                </span>
              </QTd>
              <QTd
                key="site"
                :props="props"
                class="state-cell"
                headers="site"
              >
                <span
                  v-if="!props.row.isSite"
                  class="form-state"
                >
                  {{ t('association.not-site') }}
                  <span
                    aria-hidden="true"
                    class="form-state-icon form-state-red"
                  ><i
                    class="bi bi-x-lg"
                  ></i></span>
                </span>
                <span
                  v-else
                  class="form-state"
                >
                  {{ t('association.site') }}
                  <span
                    aria-hidden="true"
                    class="form-state-icon form-state-green"
                  ><i
                    class="bi bi-check-lg"
                  ></i></span>
                  <span v-if="props.row.charterDate">
                    <br>{{ ` (${new Date(props.row.charterDate).toLocaleDateString()})` }}
                  </span>
                </span>
              </QTd>
              <QTd
                key="public"
                :props="props"
                class="state-cell"
                headers="public"
              >
                <span
                  v-if="!props.row.isPublic"
                  class="form-state"
                >
                  {{ t('association.not-public') }}
                  <span
                    aria-hidden="true"
                    class="form-state-icon form-state-red"
                  ><i
                    class="bi bi-x-lg"
                  ></i></span>
                </span>
                <span
                  v-else
                  class="form-state"
                >
                  {{ t('association.public') }}
                  <span
                    aria-hidden="true"
                    class="form-state-icon form-state-green"
                  ><i
                    class="bi bi-check-lg"
                  ></i></span>
                </span>
              </QTd>
              <QTd
                key="edition"
                :props="props"
                class="actions-cell-compact"
                headers="edition"
              >
                <div class="button-container">
                  <QBtn
                    :aria-label="t('edit') + ' ' + props.row.name"
                    :to="{ name: 'EditAssociation', params: { id: props.row.id } }"
                    color="association"
                    icon="bi-pencil"
                    outline
                  />
                  <QBtn
                    :aria-label="t('charter.association-charters') + ' ' + props.row.name"
                    :to="{ name: 'AssociationCharterList', params: { associationId: props.row.id } }"
                    color="association"
                    icon="bi-file-earmark-text"
                    outline
                  />
                </div>
              </QTd>
            </QTr>
          </template>
        </QTable>
        <div class="table-actions-select padding-top">
          <QSelect
            v-model="switches"
            :label="t('association.all-selected')"
            :options="actionsOptions"
            color="association"
            emit-value
            filled
            map-options
            option-label="label"
            option-value="id"
          />
          <QBtn
            :label="t('association.confirm-all-changes')"
            class="btn-lg"
            color="association"
            icon="bi-check-lg"
            @click="(switches !== undefined && selected && selected.length > 0) ? changes = true : changes = false"
          />
        </div>
        <GlobalDialog
          v-model="changes"
          persistent
          section-class="flex-column items-center dialog-message"
        >
          <p
            v-if="switches === 'email'"
            class="q-ml-sm"
          >
            {{ t('association.confirm-all-email') }}
          </p>
          <p
            v-if="switches === 'csv-export'"
            class="q-ml-sm"
          >
            {{ t('association.confirm-all-csv-export') }}
          </p>
          <p
            v-if="switches === 'xlsx-export'"
            class="q-ml-sm"
          >
            {{ t('association.confirm-all-xlsx-export') }}
          </p>
          <p
            v-if="switches === 'enable'"
            class="q-ml-sm"
          >
            {{ t('association.confirm-all-enable') }}
          </p>
          <p
            v-if="switches === 'disable'"
            class="q-ml-sm"
          >
            {{ t('association.confirm-all-disable') }}
          </p>
          <p
            v-if="switches === 'delete'"
            class="q-ml-sm"
          >
            {{ t('association.confirm-all-delete') }}
          </p>
          <template v-if="switches === 'email'">
            <ul
              v-for="association in selected"
              :key="association.id"
            >
              <li v-if="association.email !== ''">{{ association.name }}</li>
            </ul>
          </template>
          <template v-else>
            <ul
              v-for="association in selected"
              :key="association.id"
            >
              <li>{{ association.name }}</li>
            </ul>
          </template>
          <QInput
            v-if="switches === 'delete'"
            v-model="deletionWord"
            :label="t('association.before-deletion-word-instruction')"
            class="q-mt-sm"
            @paste.prevent
          />
          <template #actions>
            <QBtn
              v-close-popup
              :label="t('cancel')"
              class="btn-lg"
              color="association"
              icon="bi-x-lg"
            />
            <QBtn
              v-if="switches === 'email'"
              v-close-popup
              :label="t('association.email-software')"
              class="btn-lg"
              color="association"
              icon="bi-envelope"
              @click="onConfirmChanges('software')"
            />
            <QBtn
              v-if="switches === 'email'"
              v-close-popup
              :label="t('association.email-web')"
              class="btn-lg"
              color="association"
              icon="bi-envelope"
              @click="onConfirmChanges('web')"
            />
            <QBtn
              v-if="switches === 'csv-export'"
              v-close-popup
              :label="t('association.export-csv')"
              class="btn-lg"
              color="association"
              icon="bi-filetype-csv"
              @click="onConfirmChanges('')"
            />
            <QBtn
              v-if="switches === 'xlsx-export'"
              v-close-popup
              :label="t('association.export-xlsx')"
              class="btn-lg"
              color="association"
              icon="bi-filetype-xlsx"
              @click="onConfirmChanges('')"
            />
            <QBtn
              v-if="switches === 'enable'"
              v-close-popup
              :label="t('association.enable')"
              class="btn-lg"
              color="association"
              icon="bi-unlock"
              @click="onConfirmChanges('')"
            />
            <QBtn
              v-if="switches === 'disable'"
              v-close-popup
              :label="t('association.disable')"
              class="btn-lg"
              color="custom-red"
              icon="bi-lock"
              @click="onConfirmChanges('')"
            />
            <QBtn
              v-if="switches === 'delete'"
              v-close-popup
              :label="t('association.delete')"
              class="btn-lg"
              color="custom-red"
              icon="bi-trash"
              @click="onConfirmChanges('')"
            />
          </template>
        </GlobalDialog>
      </div>
    </div>
  </section>
</template>

<style scoped>
.q-table tr th:first-child {
  text-align: left;
}

p {
  font-size: 1.8rem;
}

li {
  font-size: 1.5rem;
}

.button-container {
  display: flex;
  gap: 1rem;
}

@media screen and (max-width: 910px) {
  .flex-row-space-between {
    flex-direction: column;

    h2 {
      padding-bottom: 0;
    }

    .q-btn {
      margin: 1rem;
    }
  }
}
</style>
