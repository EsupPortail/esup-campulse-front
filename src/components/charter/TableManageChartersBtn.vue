<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import {onMounted, ref, toRefs, watch} from 'vue'
import {useQuasar} from 'quasar'
import router from '@/router'
import type {ManageCharter} from '#/charter'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
import useCharters from '@/composables/useCharter'
import useErrors from '@/composables/useError'
import useDocumentUploads from '@/composables/useDocumentUpload'
import useUtil from '@/composables/useUtil'
import {useAssociationStore} from '@/stores/useAssociationStore'
import axios from 'axios'

const {t} = useI18n()
const {loading, notify} = useQuasar()
const {createFileLink, getFile} = useDocumentUploads()
const {initCharters, patchCharterDocument} = useCharters()
const {catchHTTPError} = useErrors()
const {openDocument} = useUtil()
const associationStore = useAssociationStore()

const props = defineProps<{
  charter: ManageCharter,
  associationId: number
}>()

const charterRef = toRefs(props).charter
watch(() => charterRef.value, () => {
  initOptions()
})

interface Option {
  icon: 'bi-check-lg' | 'bi-eye',
  label: string,
  to?: {
    name: string,
    params?: { associationId: number }
  },
  action?: 'view' | 'validate'
}

const options = ref<Option[]>([])

const initOptions = () => {
  options.value = []
  if (props.charter.charterStatus === 'PROCESSING') {
    if (props.charter.documentProcessType === 'CHARTER_ASSOCIATION') {
      options.value.push({
        icon: 'bi-check-lg',
        label: t('charter.options.validate'),
        to: {name: 'AssociationCharterValidation', params: {associationId: props.associationId}}
      })
    } else {
      options.value.push({
        icon: 'bi-check-lg',
        label: t('charter.options.validate'),
        action: 'validate'
      })
    }
  }
  if (props.charter.charterStatus === 'RETURNED' || props.charter.charterStatus === 'VALIDATED'
      || props.charter.charterStatus === 'PROCESSING' || props.charter.charterStatus === 'REJECTED') {
    if (props.charter.documentProcessType === 'CHARTER_ASSOCIATION') {
      options.value.push({
        icon: 'bi-eye',
        label: t('charter.options.view'),
        to: {name: 'AssociationCharterDetail', params: {associationId: props.associationId}}
      })
    } else {
      options.value.push({
        icon: 'bi-eye',
        label: t('charter.options.view'),
        action: 'view'
      })
    }
  }
}

onMounted(() => {
  initOptions()
  initCharterDocument()
})

const openValidate = ref<boolean>(false)
const associationName = ref('')
const comment = ref('')
const commentIsMandatory = ref<boolean>(false)

const initCharterDocument = () => {
  associationName.value = associationStore.association?.name ?? ''
}

watch(openValidate, (open) => {
  if (!open) commentIsMandatory.value = false
})

async function onDownloadCharter() {
  const response = await getFile(props.charter.pathFile as string)
  openDocument(response)
}

async function onValidateCharter(action: 'validate' | 'reject') {
  if (action !== 'validate') commentIsMandatory.value = true
  if (commentIsMandatory.value && !comment.value) return
  else {
    loading.show()
    try {
      if (props.charter.documentUploadId && associationStore.association) {
        await patchCharterDocument(action, props.charter.documentUploadId, comment.value)
        await initCharters(props.associationId, associationStore.association.isSite, associationStore.association?.charterStatus)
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
    openValidate.value = false
    commentIsMandatory.value = false
  }
}

async function onOptionClick(option: Option) {
  if (option.to) await router.push(option.to)
  else if (option.action) {
    if (option.action === 'validate') {
      openValidate.value = true
    } else if (option.action === 'view') {
      if (props.charter.pathFile) {
        await createFileLink(props.charter.pathFile, props.charter.documentName)
      }
    }
  }
}

</script>

<template>
  <div class="q-pa-md">
    <QBtnDropdown
      v-if="options.length"
      :label="t('manage')"
      class="text-charter"
      outline
    >
      <QList>
        <QItem
          v-for="(option, index) in options"
          :key="index"
          v-close-popup
          clickable
          @click="onOptionClick(option)"
        >
          <QItemSection avatar>
            <QAvatar
              :icon="option.icon"
            />
          </QItemSection>
          <QItemSection>
            <QItemLabel>{{ option.label }}</QItemLabel>
          </QItemSection>
        </QItem>
      </QList>
    </QBtnDropdown>
  </div>
  <GlobalDialog
    v-model="openValidate"
    card-class="variant-space-2 dialog-card-wide"
    section-class="flex-column"
  >
    <h3>{{ associationName }}</h3>
    <QForm>
      <div class="flex-column">
        <div class="document-input-group">
          <div class="document-input">
            <div class="document-input-header">
              <h4 class="library-document">
                <span>
                  {{ charter.documentName }}
                </span>
              </h4>
              <button
                :aria-label="t('download') + ' ' + charter.documentName"
                @click.prevent="onDownloadCharter"
              >
                <i
                  aria-hidden="true"
                  class="bi bi-arrow-bar-down"
                ></i>
              </button>
            </div>
          </div>
        </div>
      </div>
      <QInput
        v-model="comment"
        :label="`${t('forms.comment')} ${commentIsMandatory ? '*' : ''}`"
        :rules="commentIsMandatory ? [val => val && val.length > 0 || t('forms.charter-validation-comment')] : []"
        bottom-slots
        color="charter"
        filled
        reactive-rules
        type="textarea"
      >
        <template v-slot:hint>
          <p :aria-describedby="t('forms.charter-validation-comment')">
            {{ t('forms.charter-validation-comment') }}
          </p>
        </template>
      </QInput>
      <div class="flex-row-center padding-top padding-bottom">
        <QBtn
          v-close-popup
          :label="t('back')"
          class="btn-lg"
          color="charter"
          icon="bi-box-arrow-left"
          text-color="charter"
        />
        <QBtn
          :label="t('charter.actions.validate')"
          class="btn-lg"
          color="charter"
          icon="bi-check-lg"
          text-color="charter"
          @click="onValidateCharter('validate')"
        />
        <QBtn
          :label="t('charter.actions.reject')"
          class="btn-lg"
          color="custom-red"
          icon="bi-x-octagon"
          @click="onValidateCharter('reject')"
        />
      </div>
    </QForm>
  </GlobalDialog>
</template>

