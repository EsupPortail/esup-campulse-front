import {defineStore} from 'pinia'
import type {
  ProjectCommissionFundFilter,
  ProjectListFilters,
  ProjectStatus,
  ProjectStore,
  UpdateProjectCommissionFund,
  UpdateProjectReview
} from '#/project'
import type {SelectLabel} from '#/global'
import * as projectService from '@/services/ProjectService'
import * as documentUploadService from '@/services/DocumentUploadService'
import type {AxiosResponse} from 'axios'


export const useProjectStore = defineStore('projectStore', {
  state: (): ProjectStore => ({
    project: undefined,
    projects: undefined,
    projectCategoryNames: [],
    projectCommissionFunds: [],
    projectDocuments: [],
    projectReview: undefined
  }),

  getters: {
    projectStatus: (state: ProjectStore): ProjectStatus => {
      return state.project?.projectStatus ?? 'PROJECT_DRAFT'
    },
    projectCategoryLabels: (state: ProjectStore): SelectLabel[] => {
      return state.projectCategoryNames.map(category => ({
        value: category.id,
        label: category.name
      }))
    },
    projectCommission: (state: ProjectStore): number | null => {
      return state.project?.commission.id
    },
    projectFunds: (state: ProjectStore): number[] => {
      return state.project?.projectCommissionFunds.map(item => item.commissionFund.fund.id) ?? []
    }
  },
  actions: {
    async getProjects(params?: Partial<ProjectListFilters>): Promise<void> {
      this.projects = await projectService.getProjects(params)
    },

    async getManagedProjects(params?: Partial<ProjectListFilters>): Promise<void> {
      this.projects = await projectService.getManagedProjects(params)
    },

    async getProjectDetail(projectId: number): Promise<void> {
      this.project = await projectService.getProjectDetail(projectId)
    },

    async getProjectCategoryNames(onlyEnabled?: boolean): Promise<void> {
      this.projectCategoryNames = await projectService.getProjectCategoryNames(onlyEnabled)
    },

    async getProjectCommissionFunds(filter: ProjectCommissionFundFilter): Promise<void> {
      this.projectCommissionFunds = await projectService.getProjectCommissionFunds(filter)
    },

    async getProjectReview(): Promise<void> {
      this.projectReview = await projectService.getProjectReview(this.project?.id)
    },

    async updateProjectReview(payload: Partial<UpdateProjectReview>) {
      this.projectReview = await projectService.updateProjectReview(this.project?.id, payload)
    },

    async getProjectPdf(): Promise<AxiosResponse<ArrayBuffer>> {
      return await projectService.getProjectPdf(this.project?.id)
    },

    async getProjectReviewPdf(): Promise<AxiosResponse<ArrayBuffer>> {
      return await projectService.getProjectReviewPdf(this.project?.id)
    },

    async updateProjectStatus(projectStatus: ProjectStatus): Promise<void> {
      this.project = await projectService.updateProjectStatus(
        this.project?.id,
        projectStatus
      )
    },

    async updateProjectCommissionFund(commissionFundId: number, payload: Partial<UpdateProjectCommissionFund>): Promise<void> {
      await projectService.updateProjectCommissionFund(
        this.project?.id,
        commissionFundId,
        payload
      )
    },

    async postponeProject(newCommissionId: number): Promise<void> {
      await projectService.postponeProject(this.project?.id, newCommissionId)
    },

    async getProjectDocumentUploads(): Promise<void> {
      this.projectDocuments = await documentUploadService.getDocumentUploads({projectId: this.project!.id})
    },

    async getProjectFileZip(): Promise<AxiosResponse<ArrayBuffer>> {
      return await documentUploadService.getProjectFileZip(this.project?.id)
    },
  }
})
