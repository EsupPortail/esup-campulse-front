<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import {onMounted, ref, toRefs, watch} from 'vue'
import {useQuasar} from 'quasar'
import router from '@/router'
import type {AssociationCharterStatus, ManageCharter} from '#/charter'
import GlobalDialog from '@/components/global/GlobalDialog.vue'
import useCharters from '@/composables/useCharter'
import useErrors from '@/composables/useError'
import useDocumentUploads from '@/composables/useDocumentUpload'
import useDocuments from '@/composables/useDocument'
import axios from 'axios'

const {t} = useI18n()
const {loading, notify} = useQuasar()
const {createUploadedFileLink, maxFileSize} = useDocumentUploads()
const {acceptedFormats, createFileLink} = useDocuments()
const {uploadCharter, initCharters} = useCharters()
const {catchHTTPError} = useErrors()

const props = defineProps<{
  charter: ManageCharter,
  associationId: number,
  associationCharterStatus?: AssociationCharterStatus,
  isSite?: boolean
}>()

const charterRef = toRefs(props).charter
watch(() => charterRef.value, () => {
  initOptions()
})

interface Option {
  icon: 'bi-download' | 'bi-pen' | 'bi-eye',
  label?: string,
  to?: {
    name: string,
    params: { associationId: number }
  },
  action?: 'download' | 'view' | 'sign',
  id?: number
}

const options = ref<Option[]>([])

const initOptions = () => {
  options.value = []
  // Download docs
  props.charter.pathTemplate.forEach(template => {
    options.value.push({
      icon: 'bi-download',
      label: t('charter.options.download', {documentName: template.name}),
      action: 'download',
      id: template.documentId
    })
  })
  // Sign or resign charter
  if (props.charter.charterStatus !== 'PROCESSING') {
    const option: Option = {
      icon: 'bi-pen',
      label: ['DRAFT', 'NOT_SITE', 'NO_CHARTER', 'EXPIRED'].includes(props.charter.charterStatus) ?
        t('charter.options.sign') : t('charter.options.re-sign')

    }
    if (props.charter.documentProcessType === 'CHARTER_ASSOCIATION') {
      option.to = {
        name: 'SignCharter',
        params: {associationId: props.associationId}
      }
    } else {
      option.action = 'sign'
    }
    options.value.push(option)
  }
  // View charter
  if (props.charter.charterStatus === 'PROCESSING' || props.charter.charterStatus === 'VALIDATED' || props.charter.charterStatus === 'RETURNED' ||
      props.charter.charterStatus === 'REJECTED') {
    const option: Option = {
      icon: 'bi-eye',
      label: t('charter.options.view')
    }
    if (props.charter.documentProcessType === 'CHARTER_ASSOCIATION') {
      option.to = {name: 'AssociationCharterDetail', params: {associationId: props.associationId}}
    } else {
      option.action = 'view'
    }
    options.value.push(option)
  }
}

onMounted(initOptions)

const openSign = ref<boolean>(false)
const signedCharter = ref<File>()

async function onSignCharter() {
  loading.show()
  try {
    if (signedCharter.value) {
      await uploadCharter(props.charter.documentUploadId, props.associationId, props.charter.documentId, signedCharter.value)
      openSign.value = false
      await initCharters(props.associationId, props.isSite, props.associationCharterStatus)
      notify({
        type: 'positive',
        message: t('notifications.positive.charter-signed')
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
  loading.hide()
}

async function onDocumentRejected(rejectedEntries: { failedPropValidation: string, file: File }[]) {
  rejectedEntries.forEach(entry => {
    if (entry.failedPropValidation === 'accept') {
      notify({
        type: 'negative',
        message: t('notifications.negative.error-mimetype')
      })
    }
    if (entry.failedPropValidation === 'max-file-size') {
      notify({
        type: 'negative',
        message: t('notifications.negative.error-413')
      })
    }
  })
}

async function onOptionClick(option: Option) {
  if (option.to) await router.push(option.to)
  else if (option.action) {
    if (option.action === 'download') {
      if (props.charter.pathTemplate.length) {
        const pathTemplate = props.charter.pathTemplate.find(pathTemplate => pathTemplate.documentId === option.id)
        if (pathTemplate) createFileLink(pathTemplate.path, props.charter.documentName)
      }
    } else if (option.action === 'view') {
      if (props.charter.pathFile) {
        await createUploadedFileLink(props.charter.pathFile, props.charter.documentName)
      }
    } else if (option.action === 'sign') {
      openSign.value = true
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
  <GlobalDialog v-model="openSign">
    <h3>{{ charter.documentName }}</h3>
    <p>{{ t('charter.sign-hint') }}</p>
    <QForm @submit="onSignCharter">
      <QFile
        v-model="signedCharter"
        :accept="charter.mimeTypes?.join(', ')"
        :label="t('charter.signed-charter') + ' *'"
        :max-file-size="maxFileSize"
        aria-required="true"
        bottom-slots
        clearable
        color="charter"
        counter
        filled
        for="pathFile"
        use-chips
        @rejected="onDocumentRejected"
      >
        <template v-slot:hint>
          <p aria-describedby="pathFile">
            {{
              t('forms.accepted-formats') + acceptedFormats(charter.mimeTypes) + '.'
            }}
          </p>
        </template>
        <template v-slot:prepend>
          <QIcon name="bi-paperclip"/>
        </template>
      </QFile>
      <div class="flex-row padding-top">
        <QBtn
          v-close-popup
          :label="t('cancel')"
          class="btn-lg"
          color="charter"
          icon="bi-chevron-left"
          text-color="charter"
        />
        <QBtn
          :label="t('charter.sign')"
          class="btn-lg"
          color="charter"
          icon="bi-check-lg"
          text-color="charter"
          type="submit"
        />
      </div>
    </QForm>
  </GlobalDialog>
</template>

