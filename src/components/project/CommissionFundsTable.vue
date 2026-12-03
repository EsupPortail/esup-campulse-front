<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import useUtil from '@/composables/useUtil'
import type {CommissionFundRow} from '#/project'

defineProps<{
  rows: CommissionFundRow[];
  showStatus?: boolean;
  showEarned?: boolean;
  maxWidth?: string;
}>()

const {t} = useI18n()
const {CURRENCY} = useUtil()
</script>

<template>
  <table :style="maxWidth ? {maxWidth} : undefined">
    <caption>{{ t('commission.funds-and-amounts') }}</caption>
    <thead>
      <tr>
        <th>{{ t('commission.funds') }}</th>
        <th v-if="showStatus">
          {{ t('status') }}
        </th>
        <th>{{ t('project.amount-asked') }}</th>
        <th v-if="showEarned">
          {{ t('project.amount-earned') }}
        </th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="row in rows"
        :key="row.id"
      >
        <td>{{ row.label }}</td>
        <td v-if="showStatus">
          <span
            v-if="row.status === 'validated'"
            class="form-state form-state-cape"
          >
            <span class="form-state-icon form-state-green">
              <i
                :aria-label="t('validated')"
                class="bi bi-check"
              ></i>
            </span>
          </span>
          <span
            v-else-if="row.status === 'rejected'"
            class="form-state form-state-cape"
          >
            <span class="form-state-icon form-state-red">
              <i
                :aria-label="t('rejected')"
                class="bi bi-x"
              ></i>
            </span>
          </span>
          <span
            v-else
            class="form-state form-state-cape"
          >
            <span class="form-state-icon form-state-grey">
              <i
                :aria-label="t('validation-pending')"
                class="bi bi-dash"
              ></i>
            </span>
          </span>
        </td>
        <td>{{ row.amountAsked + CURRENCY }}</td>
        <td v-if="showEarned">
          {{ (row.amountEarned ?? 0) + CURRENCY }}
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style lang="scss" scoped>
@import "@/assets/styles/forms.scss";
@import '@/assets/_variables.scss';

caption {
  font-size: 1.4rem;
  color: #454545;
  text-align: left;
}

table {
  border: 1px solid #d7d7d7;
  border-collapse: collapse;
  text-align: left;
  font-size: 1.5rem;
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
