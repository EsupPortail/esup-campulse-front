import type {DocumentUpload} from '#/document'
import type {Commission, Fund} from '#/commission'
import type {UserBase} from '#/user'
import type {DateRange, PaginatedList} from '#/global'
import type {AssociationUser} from '#/association'
import {UserAssociation} from './user'

type ProjectStatus =
  'PROJECT_DRAFT'
  | 'PROJECT_DRAFT_PROCESSED'
  | 'PROJECT_REJECTED'
  | 'PROJECT_PROCESSING'
  | 'PROJECT_VALIDATED'
  | 'PROJECT_REVIEW_DRAFT'
  | 'PROJECT_REVIEW_PROCESSING'
  | 'PROJECT_REVIEW_DRAFT_PROCESSED'
  | 'PROJECT_REVIEW_VALIDATED'
  | 'PROJECT_CANCELED'

export interface ProjectCategoryName {
  id: number;
  name: string;
}

export interface CreateProjectCategory {
  project: number;
  category: number;
}

export interface ProjectBase {
  id: number;
  name: string;
  manualIdentifier: string;
  association: UserAssociation | null;
  user: UserBase | null;
  associationUser: AssociationUser | null;
  plannedStartDate: string;
  plannedEndDate: string;
  editionDate: string;
  projectStatus: ProjectStatus;
  budgetFile: string;
  reviewOverdueDays: number;
  bearerOverdueReviewCount: number;
}

export interface ProjectListItem extends ProjectBase {
  commission: Commission | null;
}

export interface Project extends ProjectBase {
  plannedLocation: string;
  partnerAssociation: string;
  categories: ProjectCategoryName[];
  commission: Commission;
  budgetPreviousEdition: number;
  targetAudience: string;
  amountStudentsAudience: number;
  amountAllAudience: number;
  ticketPrice: number;
  studentTicketPrice: number;
  individualCost: number;
  goals: string;
  summary: string;
  plannedActivities: string;
  preventionSafety: string;
  marketingCampaign: string;
  sustainableDevelopment: string;
  creationDate: string;
  processingDate: string;
  projectCommissionFunds: ProjectCommissionFund[];
}

export type UpdateProject = Pick<Project,
  'name' | 'manualIdentifier' | 'plannedStartDate' | 'plannedEndDate' | 'plannedLocation' | 'partnerAssociation' |
  'budgetPreviousEdition' | 'targetAudience' | 'amountStudentsAudience' | 'amountAllAudience' | 'ticketPrice' |
  'studentTicketPrice' | 'individualCost' | 'goals' | 'summary' | 'plannedActivities' | 'preventionSafety' |
  'marketingCampaign' | 'sustainableDevelopment' | 'projectStatus'> & {
  associationUser: Project['associationUser']['id'];
};

export type ProjectInfos = Pick<Project, 'name' | 'plannedStartDate' | 'plannedEndDate' | 'plannedLocation' |
  'partnerAssociation'> & {
  user: Project['user']['id'] | null;
  association: Project['association']['id'] | null;
  associationUser: Project['associationUser']['id'] | null;
}

export type ProjectBudget = Pick<Project, 'budgetPreviousEdition' | 'targetAudience' | 'amountStudentsAudience' |
  'amountAllAudience' | 'ticketPrice' | 'studentTicketPrice' | 'individualCost'>

export type ProjectGoals = Pick<Project, 'goals' | 'summary' | 'plannedActivities' | 'preventionSafety' |
  'marketingCampaign' | 'sustainableDevelopment'>

export interface ProjectCommissionFundBase {
  id: number;
  project: number;
  commissionFund: number;
  isFirstEdition: boolean;
  amountAskedPreviousEdition: number;
  amountEarnedPreviousEdition: number;
  amountAsked: number;
  amountEarned: number;
  isValidatedByAdmin: boolean;
}

export type UpdateProjectCommissionFund = Pick<ProjectCommissionFundBase, 'isFirstEdition' | 'amountAskedPreviousEdition' |
  'amountEarnedPreviousEdition' | 'amountAsked' | 'amountEarned' | 'isValidatedByAdmin'>

export type ProjectCommissionFund =
  Pick<ProjectCommissionFundBase, 'isValidatedByAdmin' | 'amountAsked' | 'amountEarned'>
  & {
  pk: number;
  projectId: number;
  commissionFund: {
    id: number;
    commission: Commission;
    fund: Fund;
  };
  isFirstEdition: boolean;
}

export interface CommissionFundRow {
  id: number;
  label: string;
  amountAsked: number;
  amountEarned?: number;
  status?: 'validated' | 'rejected' | 'pending';
}

export interface ProjectReviewBase {
  associationUser: number | null;
  outcome: number | null;
  income: number | null;
  realStartDate: string;
  realEndDate: string;
  realLocation: string;
  review: string;
  impactStudents: string;
  description: string;
  difficulties: string;
  improvements: string;
}

export interface ProjectReview extends ProjectReviewBase {
  id: number;
  name: string;
  user: number | null;
  association: number | null;
  plannedStartDate: string;
  plannedEndDate: string;
  plannedLocation: string;
  commissions: Commission[];
  creationDate: string;
  editionDate: string;
  processingDate: string;
}

export type UpdateProjectReview = ProjectReviewBase;

export interface ProjectComment {
  id: number;
  project: number;
  user: UserBase;
  text: string;
  creationDate: string;
  editionDate: string;
  isVisible: boolean;
}

export type UpdateProjectComment = Pick<ProjectComment, 'id' | 'text' | 'isVisible'>

export type CreateProjectComment = Omit<UpdateProjectComment, 'id'>

export interface ProjectStore {
  project: Project | undefined;
  projects: PaginatedList<ProjectListItem> | undefined;
  projectCommissionFunds: ProjectCommissionFundBase[];
  projectDocuments: DocumentUpload[];
  projectCategoryNames: ProjectCategoryName[];
  projectReview: ProjectReview | undefined;
}

interface ProjectCommissionFundFilterAll {
  filter: 'all';
}

interface ProjectCommissionFundFilterCommission {
  filter: 'commission';
  commissionId: number;
}

interface ProjectCommissionFundFilterProject {
  filter: 'project';
  projectId: number;
}

export type ProjectCommissionFundFilter =
  ProjectCommissionFundFilterAll
  | ProjectCommissionFundFilterCommission
  | ProjectCommissionFundFilterProject

export interface CreateProjectCommissionFund {
  project: number;
  commissionFund: number;
}

export interface SearchProjectFilters {
  manualIdentifier: string | null;
  name: string | null;
  associationName: string | null;
  associationId: number | null;
  userName: string | null;
  editionDate: DateRange;
  commissionDate: DateRange;
  funds: number[];
  projectStatuses: ProjectStatus[];
  category: number | null;
}

export interface ProjectListFilters {
  activeProjects: boolean;
  association: string;
  user: string;
  userId: number;
  associationId: number;
  commissionId: number;
  editionDateAfter: string;
  editionDateBefore: string;
  commissionDateAfter: string;
  commissionDateBefore: string;
  funds: number[];
  manualIdentifier: string;
  name: string;
  page: number;
  pageSize: number;
  projectStatuses: ProjectStatus[];
  category: number;
  withOnlyOverdueReviews: boolean;
  withOtherMembersProjects: boolean;
}