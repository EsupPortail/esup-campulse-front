<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import {useProjectStore} from '@/stores/useProjectStore'
import useUtil from '@/composables/useUtil'
import GlobalDefinition from '@/components/global/GlobalDefinition.vue'
import ProjectRecapCommissions from '@/components/project/ProjectRecapCommissions.vue'
import ProjectBudget from '@/components/project/projectDetail/ProjectBudget.vue'
import ProjectGoals from '@/components/project/projectDetail/ProjectGoals.vue'
import ProjectCategories from '@/components/project/projectDetail/ProjectCategories.vue'
import ProcessDocumentList from '@/components/documents/ProcessDocumentList.vue'
import InfoVerifyDocuments from '@/components/documents/InfoVerifyDocuments.vue'

const {t} = useI18n()
const {formatDate, reverseDate} = useUtil()
const projectStore = useProjectStore()

defineProps<{
  view: 'submitProject' | 'projectDetail'
}>()

const emit = defineEmits(['submitProject', 'changeStep', 'getFile'])

</script>

<template>
  <QForm
    class="flex-column"
    @submit.prevent="emit('submitProject')"
  >
    <!--        <h3
                v-if="view === 'submitProject'"
                class="title-2"
            >
                {{ t('recap') }}
            </h3>-->

    <div class="flex-column">
      <!-- BASIC INFOS -->
      <div
        class="flex-row-space-between"
      >
        <h3>{{ t('project.general-infos') }}</h3>
        <QBtn
          v-if="view === 'submitProject'"
          :label="t('modify')"
          class="btn-lg"
          color="commission"
          icon="bi-pencil"
          @click="emit('changeStep', 1)"
        />
      </div>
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
        <GlobalDefinition :title="t('project.category', (projectStore.project?.categories.length ?? 0) + 1)">
          <ProjectCategories/>
        </GlobalDefinition>
      </div>

      <!-- COMMISSION CHOICE -->
      <div
        class="flex-row-space-between padding-top padding-bottom"
      >
        <h3>{{ t('project.commission-choice') }}</h3>
        <QBtn
          v-if="view === 'submitProject'"
          :label="t('modify')"
          class="btn-lg"
          color="commission"
          icon="bi-pencil"
          @click="emit('changeStep', 2)"
        />
      </div>
      <ProjectRecapCommissions
        :recap="true"
        view="projectRecap"
      />

      <!-- BUDGET -->
      <div
        class="flex-row-space-between padding-top padding-bottom"
      >
        <h3>{{ t('project.budget') }}</h3>
        <QBtn
          v-if="view === 'submitProject'"
          :label="t('modify')"
          class="btn-lg"
          color="commission"
          icon="bi-pencil"
          @click="emit('changeStep', 4)"
        />
      </div>
      <ProjectBudget :recap="true"/>

      <!-- GOALS -->
      <div
        class="flex-row-space-between padding-top padding-bottom"
      >
        <h3>{{ t('project.goals-title') }}</h3>
        <QBtn
          v-if="view === 'submitProject'"
          :label="t('modify')"
          class="btn-lg"
          color="commission"
          icon="bi-pencil"
          @click="emit('changeStep', 5)"
        />
      </div>
      <ProjectGoals/>

      <!-- DOCUMENTS -->
      <div
        class="flex-row-space-between padding-top padding-bottom"
      >
        <h3>{{ t('project.documents') }}</h3>
        <QBtn
          v-if="view === 'submitProject'"
          :label="t('modify')"
          class="btn-lg"
          color="commission"
          icon="bi-pencil"
          @click="emit('changeStep', 6)"
        />
      </div>

      <InfoVerifyDocuments v-if="view === 'submitProject'"/>
      <ProcessDocumentList
        :association-id="null"
        process="project"
      />
    </div>

    <div
      v-if="view === 'submitProject'"
      class="flex-row-center"
    >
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
@import '@/assets/_variables.scss';

.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-gap: 2rem;
}
</style>
