<script lang="ts" setup>
import {useI18n} from 'vue-i18n'
import {ref} from 'vue'
import {usePermission} from '@/composables/usePermission'
import ProjectListTable from '@/components/project/projectList/ProjectListTable.vue'

const {t} = useI18n()
const {hasPerm} = usePermission()

const showOnlyMyIndividualProjects = ref<boolean>(false)
const showViewableProjects = ref<boolean>(false)

function onToggleShowOnlyMyIndividualProjects(value: boolean) {
  if (value) showViewableProjects.value = false
}

function onToggleShowViewableProjects(value: boolean) {
  if (value) showOnlyMyIndividualProjects.value = false
}
</script>

<template>
  <div class="section">
    <div class="container-lg">
      <section>
        <ProjectListTable
          :show-only-my-individual-projects="showOnlyMyIndividualProjects"
          :show-viewable-projects="showViewableProjects"
        >
          <template #filters>
            <div class="flex-column">
              <QToggle
                v-model="showOnlyMyIndividualProjects"
                :label="t('project.show-only-my-individual-projects')"
                color="commission"
                @update:model-value="onToggleShowOnlyMyIndividualProjects"
              />
              <QToggle
                v-model="showViewableProjects"
                :label="t('project.show-viewable-projects')"
                color="commission"
                @update:model-value="onToggleShowViewableProjects"
              />
            </div>
          </template>
        </ProjectListTable>
        <div
          v-if="hasPerm('add_project_user') || hasPerm('add_project_association')"
          class="flex-row-center padding-top"
        >
          <QBtn
            :label="t('project.submit-new-project')"
            :to="{name: 'SubmitProject'}"
            class="btn-lg"
            color="commission"
            icon="bi-plus-circle"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.section {
  background-color: #f5f5f5;
}

.container-lg {
  padding: 1rem;
}
</style>
