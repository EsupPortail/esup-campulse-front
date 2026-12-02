<script lang="ts" setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'
import {useProjectStore} from '@/stores/useProjectStore'
import useProject from '@/composables/useProject'
import useUtil from '@/composables/useUtil'
import useCommissionFund from '@/composables/useCommissionFund'
import GlobalDefinition from '@/components/global/GlobalDefinition.vue'
import ProjectBudget from '@/components/project/projectDetail/ProjectBudget.vue'
import ProjectGoals from '@/components/project/projectDetail/ProjectGoals.vue'
import ProjectCategories from '@/components/project/projectDetail/ProjectCategories.vue'
import ProcessDocumentList from '@/components/documents/ProcessDocumentList.vue'
import InfoVerifyDocuments from '@/components/documents/InfoVerifyDocuments.vue'
import CommissionFundsTable from '@/components/project/CommissionFundsTable.vue'
import type {CommissionFundRow} from '#/project'

const {t} = useI18n()
const {formatDate, reverseDate} = useUtil()
const {commissionFundLabel} = useCommissionFund()
const {projectCommissionFundsDetail} = useProject()
const projectStore = useProjectStore()

const emit = defineEmits<{
  submitProject: [],
  changeStep: [step: number]
}>()

const commissionFundRows = computed<CommissionFundRow[]>(() =>
  projectCommissionFundsDetail.value.map(fund => ({
    id: fund.id,
    label: commissionFundLabel(fund.commissionFund) ?? '',
    amountAsked: fund.amountAsked ?? 0
  })))
</script>

<template>
  <QForm
    class="recap-form"
    @submit.prevent="emit('submitProject')"
  >
    <!-- GENERAL INFOS -->
    <section class="flex-column">
      <div class="section-header">
        <h3>{{ t('project.general-infos') }}</h3>
        <QBtn
          :label="t('modify')"
          color="commission"
          icon="bi-pencil"
          outline
          @click="emit('changeStep', 1)"
        />
      </div>
      <dl class="flex-column">
        <div class="grid">
          <GlobalDefinition
            v-if="projectStore.project?.association"
            :title="t('association')"
          >
            {{
              `${projectStore.project.association.name} (${projectStore.project.associationUser.user.firstName} ${projectStore.project.associationUser.user.lastName})`
            }}
          </GlobalDefinition>
          <GlobalDefinition
            v-else
            :title="t('project.applicant')"
          >
            {{ projectStore.project?.user?.firstName + ' ' + projectStore.project?.user?.lastName }}
          </GlobalDefinition>
          <GlobalDefinition
            v-if="projectStore.project?.partnerAssociation"
            :title="t('project.partner-association')"
          >
            {{ projectStore.project.partnerAssociation }}
          </GlobalDefinition>
          <GlobalDefinition :title="t('project.name')">
            {{ projectStore.project?.name }}
          </GlobalDefinition>
          <GlobalDefinition :title="t('project.category', (projectStore.project?.categories.length ?? 0) + 1)">
            <ProjectCategories/>
          </GlobalDefinition>
        </div>
        <div class="grid">
          <GlobalDefinition :title="t('project.planned-start-date')">
            {{ reverseDate(formatDate(projectStore.project?.plannedStartDate)) }}
          </GlobalDefinition>
          <GlobalDefinition :title="t('project.planned-end-date')">
            {{ reverseDate(formatDate(projectStore.project?.plannedEndDate)) }}
          </GlobalDefinition>
          <GlobalDefinition :title="t('project.planned-location')">
            {{ projectStore.project?.plannedLocation }}
          </GlobalDefinition>
        </div>
      </dl>
    </section>

    <QSeparator class="section-separator"/>

    <!-- COMMISSION CHOICE -->
    <section class="flex-column">
      <div class="section-header">
        <h3>{{ t('project.commission-choice') }}</h3>
        <QBtn
          :label="t('modify')"
          color="commission"
          icon="bi-pencil"
          outline
          @click="emit('changeStep', 2)"
        />
      </div>
      <dl>
        <div>
          <GlobalDefinition :title="t('commission')">
            {{ projectStore.project?.commission.name }}
          </GlobalDefinition>
        </div>
      </dl>
      <CommissionFundsTable
        :rows="commissionFundRows"
        max-width="60rem"
      />
    </section>

    <QSeparator class="section-separator"/>

    <!-- BUDGET -->
    <section class="flex-column">
      <div class="section-header">
        <h3>{{ t('project.budget') }}</h3>
        <QBtn
          :label="t('modify')"
          color="commission"
          icon="bi-pencil"
          outline
          @click="emit('changeStep', 4)"
        />
      </div>
      <ProjectBudget :recap="true"/>
    </section>

    <QSeparator class="section-separator"/>

    <!-- GOALS -->
    <section class="flex-column">
      <div class="section-header">
        <h3>{{ t('project.goals-title') }}</h3>
        <QBtn
          :label="t('modify')"
          color="commission"
          icon="bi-pencil"
          outline
          @click="emit('changeStep', 5)"
        />
      </div>
      <ProjectGoals/>
    </section>

    <QSeparator class="section-separator"/>

    <!-- DOCUMENTS -->
    <section class="flex-column">
      <div class="section-header">
        <h3>{{ t('document', 2) }}</h3>
        <QBtn
          :label="t('modify')"
          color="commission"
          icon="bi-pencil"
          outline
          @click="emit('changeStep', 6)"
        />
      </div>
      <InfoVerifyDocuments/>
      <ProcessDocumentList
        :association-id="null"
        process="project"
      />
    </section>

    <div class="flex-row-center padding-top">
      <QBtn
        :label="t('back')"
        class="btn-lg"
        color="commission"
        icon="bi-chevron-left"
        @click="emit('changeStep', 6)"
      />
      <QBtn
        :label="t('project.submit')"
        class="btn-lg"
        color="commission"
        icon="bi-check2"
        type="submit"
      />
    </div>
  </QForm>
</template>

<style lang="scss" scoped>
@import "@/assets/styles/forms.scss";
@import "@/assets/styles/dashboard.scss";

.recap-form {
  display: flex;
  flex-direction: column;
}

.section-separator {
  margin: 2rem 0;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr));
  grid-gap: 2rem;
}
</style>
