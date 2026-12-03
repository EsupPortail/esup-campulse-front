<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import CharterStatusIndicator from '@/components/charter/CharterStatusIndicator.vue'
import useCharter from '@/composables/useCharter'
import {useProjectStore} from '@/stores/useProjectStore'

const {t} = useI18n()
const {initAssociationCharterStatus} = useCharter()
const projectStore = useProjectStore()
</script>

<template>
  <table v-if="projectStore.project?.association">
    <caption>{{ t('charter.statuses') }}</caption>
    <thead>
      <tr>
        <th>{{ t('charter', 1) }}</th>
        <th>{{ t('status') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>{{ t('charter.status.title') }}</td>
        <td>
          <CharterStatusIndicator
            :charter-status="initAssociationCharterStatus(projectStore.project?.association?.charterStatus)"
          />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style lang="scss" scoped>
@import "@/assets/styles/forms.scss";
@import "@/assets/_variables.scss";

caption {
  font-size: 1.4rem;
  color: #454545;
  text-align: left;
}

table {
  border: 1px solid #d7d7d7;
  border-collapse: collapse;
  text-align: left;
  font-size: 1.4rem;
  width: 100%;
  max-width: 80rem;

  tr {
    border: 1px solid #d7d7d7;
  }

  th {
    font-weight: $semibold-weight;
    text-transform: uppercase;
  }

  td, th {
    padding: 0.75rem;
  }
}
</style>
