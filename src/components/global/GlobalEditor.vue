<script lang="ts" setup>
import {useId} from 'vue'

type EditorRule = (value: string) => boolean | string

withDefaults(defineProps<{
  label: string,
  rules?: EditorRule[],
  required?: boolean,
  disable?: boolean,
  color?: string,
}>(), {
  rules: () => [],
  required: false,
  disable: false,
  color: 'dashboard',
})

const model = defineModel<string>({required: true})
const editorId = useId()

function onPaste(event: ClipboardEvent): void {
  const clipboardData = event.clipboardData
  if (clipboardData === null) return
  event.preventDefault()
  const text = clipboardData.getData('text/plain')
  if (text !== '') document.execCommand('insertText', false, text)
}
</script>

<template>
  <QField
    :disable="disable"
    :for="editorId"
    :label="label + (required ? ' *' : '')"
    :model-value="model"
    :rules="rules"
    borderless
    color="grey-10"
    lazy-rules
    stack-label
  >
    <QEditor
      :id="editorId"
      v-model="model"
      :aria-required="required || undefined"
      :disable="disable"
      :toolbar="[['bold', 'italic'], ['unordered', 'ordered'], ['link'], ['undo', 'redo'], ['fullscreen']]"
      :toolbar-toggle-color="color"
      min-height="5rem"
      @paste="onPaste"
    />
  </QField>
</template>

<style scoped>
.q-editor {
  margin-top: 0.5rem;
  width: 100%;
}
</style>
