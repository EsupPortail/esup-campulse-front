<script lang="ts" setup>
import {type QTableProps, useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'
import useErrors from '@/composables/useError'
import ProjectStatusIndicator from '@/components/project/ProjectStatusIndicator.vue'
import {useProjectStore} from '@/stores/useProjectStore'
import {computed, onMounted, ref, watch} from 'vue'
import axios from 'axios'
import useUtil from '@/composables/useUtil'
import useProject from '@/composables/useProject'
import router from '@/router'
import {usePagination} from '@/composables/usePagination'
import useUserGroup from '@/composables/useUserGroup.ts'
import {useProfileStore} from '@/stores/useProfileStore'
import type {TargetPage} from '#/global'
import type {ProjectListFilters, ProjectStatus} from '#/project'
import ProjectSearchForm from '@/components/project/projectList/ProjectSearchForm.vue'
import ProjectFundValidationIndicator from '@/components/project/ProjectFundValidationIndicator.vue'
import CommissionProjectExport from '@/components/commission/CommissionProjectExport.vue'
import OverdueReviewWarning from '@/components/project/projectList/OverdueReviewWarning.vue'

const {t} = useI18n()
const {notify, loading} = useQuasar()
const {catchHTTPError} = useErrors()
const {formatDate, reverseDate} = useUtil()
const {listRange, changePage, pagination, updateRowsPerPage} = usePagination()
const {projectStatuses, searchProjectFilters, clearProjectSearch, isReviewOverdue} = useProject()
const {isStaff} = useUserGroup()
const profileStore = useProfileStore()
const projectStore = useProjectStore()

const props = defineProps<{
  commissionId?: number,
  archived?: boolean,
  managed?: boolean,
  showOverdueReviewsFilter?: boolean,
  showOnlyMyIndividualProjects?: boolean,
  showViewableProjects?: boolean,
}>()

const selected = ref<QTableProps['selected']>([])

const showOnlyOverdueReviews = ref<boolean>(false)

const isLoading = ref<boolean>(false)

onMounted(async () => {
  loading.show()
  isLoading.value = true
  await onGetProjects()
  isLoading.value = false
  loading.hide()
})

async function onGetProjects() {
  loading.show()
  isLoading.value = true
  try {
    const page = pagination.value.page
    const pageSize = pagination.value.rowsPerPage
    const search = searchProjectFilters.value
    const cleanDate = (date: string | null): string | null => {
      if (!date) return null
      return date.replace(/\//g, '-')
    }
    const filters: Partial<ProjectListFilters> = {
      commissionId: props.commissionId,
      association: search.associationName,
      associationId: search.associationId,
      user: search.userName,
      userId: props.showOnlyMyIndividualProjects ? profileStore.user?.id : undefined,
      withOtherMembersProjects: props.showViewableProjects,
      editionDateAfter: cleanDate(search.editionDate.from),
      editionDateBefore: cleanDate(search.editionDate.to),
      commissionDateAfter: cleanDate(search.commissionDate.from),
      commissionDateBefore: cleanDate(search.commissionDate.to),
      manualIdentifier: search.manualIdentifier,
      projectStatuses: search.projectStatuses,
      funds: search.funds,
      name: search.name,
      page,
      pageSize,
      category: search.category,
      withOnlyOverdueReviews: showOnlyOverdueReviews.value,
    }
    if (props.managed) {
      await projectStore.getManagedProjects(filters)
    } else {
      await projectStore.getProjects(filters)
    }
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      notify({
        type: 'negative',
        message: await catchHTTPError(error.response)
      })
    }
  } finally {
    isLoading.value = false
    loading.hide()
  }
}

const totalPages = computed<number>(() => {
  return projectStore.projects?.totalPages ?? 0
})

async function onChangePage(page: TargetPage) {
  await changePage(page, totalPages.value, onGetProjects)
}

watch([() => props.showOnlyMyIndividualProjects, () => props.showViewableProjects], () => {
  onChangePage('first')
})

// Object not typed by Quasar
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function onRequest(props: any) {
  await updateRowsPerPage(props, totalPages.value, onGetProjects)
}

const columns: QTableProps['columns'] = [
  {
    name: 'id',
    align: 'left',
    label: t('project.id'),
    field: row => row.manualIdentifier,
    sortable: false,
    format: val => `${val}`
  },
  {name: 'name', align: 'left', label: t('project.name'), field: 'name', sortable: false},
  {
    name: 'applicant',
    align: 'left',
    label: t('project.applicant'),
    field: row => row.association?.acronym || row.user?.lastName,
    sortable: false,
    format: val => `${val}`
  },
  {
    name: 'lastModifiedDate',
    align: 'left',
    label: t('project.last-modified-date'),
    field: row => row.editionDate,
    sortable: false,
    format: val => `${val}`
  },
  {
    name: 'commissionDate',
    align: 'left',
    label: t('commission'),
    field: row => row.commission?.commissionDate,
    sortable: false,
    format: val => `${val}`
  },
  {
    name: 'projectCommissionFunds',
    align: 'left',
    label: t('commission.funds'),
    field: 'projectCommissionFunds',
    sortable: false
  },
  {
    name: 'status',
    align: 'right',
    label: t('status'),
    field: row => row.projectStatus,
    sortable: false,
    sort: (a, b) => (projectStatuses.indexOf(a) - projectStatuses.indexOf(b)),
    format: val => `${val}`
  }
]

async function onRowClick(projectId: number, projectStatus: ProjectStatus) {
  if ((['PROJECT_DRAFT', 'PROJECT_DRAFT_PROCESSED'] as ProjectStatus[]).includes(projectStatus)
      && !isStaff.value) {
    await router.push({name: 'SubmitProject', params: {projectId}})
  } else {
    await router.push(props.commissionId ? {
      name: `${props.archived ? 'Archived' : ''}CommissionProject`,
      params: {projectId, commissionId: props.commissionId}
    } : {name: 'Project', params: {projectId}})
  }
}
</script>

<template>
  <div class="flex-column">
    <ProjectSearchForm
      :show-commission-field="!commissionId"
      @clear="clearProjectSearch"
      @search="onChangePage('first')"
    />
    <slot name="filters"/>
    <div v-if="showOverdueReviewsFilter">
      <QToggle
        v-model="showOnlyOverdueReviews"
        :label="t('project.show-only-overdue-reviews')"
        color="commission"
        @update:model-value="onChangePage('first')"
      />
    </div>
    <QTable
      v-model:pagination="pagination"
      v-model:selected="selected"
      :columns="columns"
      :loading="isLoading"
      :no-data-label="t('project.no-project-to-show')"
      :rows="projectStore.projects?.results || []"
      :rows-per-page-options="[10, 20, 50]"
      :selection="commissionId ? 'multiple' : undefined"
      row-key="id"
      wrap-cells
      @request="onRequest"
    >
      <template v-slot:header="props">
        <QTr :props="props">
          <QTh
            v-if="commissionId"
            auto-width
          >
            <QCheckbox
              v-model="props.selected"
              :aria-label="t('table.select-all')"
              color="commission"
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
        <QTr
          :props="props"
          @click="onRowClick(props.row.id, props.row.projectStatus)"
        >
          <QTd
            v-if="commissionId"
            auto-width
          >
            <QCheckbox
              v-model="props.selected"
              :aria-label="props.row.name"
              color="commission"
            />
          </QTd>
          <QTd
            key="id"
            :props="props"
            headers="id"
          >
            {{ props.row.manualIdentifier ?? '00000000' }}
          </QTd>
          <QTd
            key="name"
            :props="props"
            headers="name"
          >
            {{ props.row.name }}
          </QTd>
          <QTd
            key="applicant"
            :props="props"
            headers="applicant"
          >
            {{ props.row.association?.acronym || (props.row.user?.firstName + ' ' + props.row.user?.lastName) }}
          </QTd>
          <QTd
            key="lastModifiedDate"
            :props="props"
            headers="lastModifiedDate"
          >
            {{ reverseDate(formatDate(props.row.editionDate)) }}
          </QTd>
          <QTd
            key="commissionDate"
            :props="props"
            headers="commissionDate"
          >
            {{ reverseDate(formatDate(props.row.commission?.commissionDate)) }}
          </QTd>
          <QTd
            key="projectCommissionFunds"
            :props="props"
          >
            <ProjectFundValidationIndicator
              :project-commission-funds="props.row.projectCommissionFunds"
            />
          </QTd>
          <QTd
            key="status"
            :props="props"
          >
            <div class="row justify-end items-center no-wrap">
              <ProjectStatusIndicator
                :project-status="props.row.projectStatus"
              />
              <OverdueReviewWarning v-if="isReviewOverdue(props.row)"/>
            </div>
          </QTd>
        </QTr>
      </template>
      <template v-slot:pagination>
        <div class="flex-row flex-align-center">
          <span>{{ listRange(projectStore.projects) }}</span>
          <div>
            <QBtn
              :aria-label="t('accessibility.pagination.first-page')"
              :disable="!projectStore.projects?.previous"
              color="grey-8"
              dense
              flat
              icon="bi-chevron-double-left"
              round
              size="1.25rem"
              @click="onChangePage('first')"
            />
            <QBtn
              :aria-label="t('accessibility.pagination.previous-page')"
              :disable="!projectStore.projects?.previous"
              color="grey-8"
              dense
              flat
              icon="bi-chevron-left"
              round
              size="1.25rem"
              @click="onChangePage('previous')"
            />
            <QBtn
              :aria-label="t('accessibility.pagination.next-page')"
              :disable="!projectStore.projects?.next"
              color="grey-8"
              dense
              flat
              icon="bi-chevron-right"
              round
              size="1.25rem"
              @click="onChangePage('next')"
            />
            <QBtn
              :aria-label="t('accessibility.pagination.last-page')"
              :disable="!projectStore.projects?.next"
              color="grey-8"
              dense
              flat
              icon="bi-chevron-double-right"
              round
              size="1.25rem"
              @click="onChangePage('last')"
            />
          </div>
        </div>
      </template>
    </QTable>
    <CommissionProjectExport
      v-if="commissionId"
      :commission-id="commissionId"
      :selected="selected"
      class="padding-bottom"
    />
  </div>
</template>

<style scoped>
.q-tr {
  cursor: pointer;
}
</style>
