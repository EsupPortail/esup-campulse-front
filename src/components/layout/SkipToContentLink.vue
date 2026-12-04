<script lang="ts" setup>
import {ref, watch} from 'vue'
import {useRoute} from 'vue-router'
import {useI18n} from 'vue-i18n'

const route = useRoute()
const skipLink = ref()
const {t} = useI18n()

watch(
  () => route.path,
  () => {
    skipLink.value.focus()
  }
)
</script>

<template>
  <div
    ref="skipLink"
    tabindex="-1"
  ></div>
  <a
    class="skip-link"
    href="#main"
  >{{ t('skip-to-content') }}</a>
</template>

<style scoped>
.skip-link {
  white-space: nowrap;
  top: 0;
  position: absolute;
  color: var(--text-color-1);
  left: -99rem;
  background-color: #fff;
  text-decoration: none;
  display: inline-block;
  padding: 0.5em;
  margin: 1em;
  z-index: 99999;
}

.skip-link:focus {
  left: 0;
}
</style>
