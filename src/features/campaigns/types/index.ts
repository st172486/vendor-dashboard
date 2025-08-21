export interface Campaign {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string | null;
  createdDate: string;
  modifiedDate: string | null;
  createdBy: string;
  modifiedBy: string;
  orgId: number;
  priority: number | null;
  currencyCode: string;
  budget: number;
  threshold: number;
  status: 'Active' | 'Paused' | 'InActive' | 'Completed' | 'Review' | 'Pending';
  publishers: Publisher[];
  ruleGroups: CampaignRuleGroup[];
  markUp: number;
  markDown: number | null;
  cpa: number | null;
  cpc: number;
  netCPA: number | null;
  netCPC: number | null;
  isJobExpansionEnabled: boolean;
  isJobCodeRequired: boolean;
  preThresholdNotifiedAt: string | null;
  thresholdNotifiedAt: string | null;
  bidType: 'CPC' | 'CPA';
  subGroupName: string;
  subGroupPriority: number | null;
  applyType: 'DirectTraffic' | 'ExternalApply' | null;
  budgetType: 'Daily' | 'Weekly' | 'Monthly';
  bidTypes: string[];

  containerRuleGroups: containerRuleGroups;


  // Legacy fields for backward compatibility
  clientId?: string;
  clientName?: string;
  currentSpend?: number;
  budgetUtilized?: number;
  achievedCTAs?: number;
  costPerAction?: number;
}

// Publisher interface for the new API
export interface Publisher {
  name: string;
  cpa: number;
  cpc: number;
  netCPA: number;
  netCPC: number;
  currencyCode: string;
  status: 'Active' | 'Paused';
  budget: number;
  threshold: number;
  markUp: number;
  markDown: number;
  preThresholdNotifiedAt: string | null;
  thresholdNotifiedAt: string | null;
  isParseDynamicCPAAndCPCValues: boolean;
}

// Rule interfaces updated to match API
export interface CampaignRule {
  field: string;
  operation:
  | 'Equals'
  | 'NotEquals'
  | 'GreaterThan'
  | 'GreaterThanOrEquals'
  | 'LessThan'
  | 'LessThanOrEquals'
  | 'Contains'
  | 'NotContains'
  | 'Exists'
  | 'NotExists'
  | 'IsNull'
  | 'In'
  | 'NotIn';
  value: string;
  values?: string[]; // For multi-value operations like 'In' or 'NotIn'
}

export interface CampaignRuleGroup {
  operation: 'And' | 'Or';
  rules: CampaignRule[];
}

export interface containerRuleGroups {
  containerOperation: 'And' | 'Or';
  containers: CampaignRuleGroup[];
}

// Campaign search request interface
export interface CampaignSearchRequest {
  searchTerm?: string;
  jobId?: string;
  campaignIds?: string[];
  orgIds?: number[];
  status?: 'Active' | 'Paused' | 'InActive' | 'Completed' | 'Review' | 'Pending';
  activePublisher?: boolean;
  isJobExpansionEnabled?: boolean;
  isJobCodeRequired?: boolean;
  searchActiveJobs?: boolean;
  searchAfter?: boolean;
  returnJobs?: boolean;
  publishJobs?: boolean;
  cronCall?: boolean;
  removeJobs?: boolean;
  from?: number;
  size?: number;
  fromDate?: string;
  toDate?: string;
  clientIds?: string[];
  clientNames?: string[];
}

// Campaign search response interface
export interface CampaignSearchResponse {
  campaigns: Campaign[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

// Legacy interfaces for backward compatibility
export interface CreateCampaignRequest {
  OrgId: number;
  Name: string;
  StartDate: string;
  EndDate: string | null;
  Budget: number;
  Threshold: number;
  MarkUp: number;
  MarkDown: number | null;
  CPA: number | null;
  CPC: number;
  Status: string | null;
  BidType: string;
  Id: string | null;
  ClientId: string | null;
  ClientName: string;
  RuleGroups: CampaignRuleGroup[];
}

export interface CampaignFilters {
  client?: string;
  status?: Campaign['status'];
  dateRange?: {
    start: Date;
    end: Date;
  };
  clientIds?: string[]; // New field for client IDs
  clientNames?: string[];
}

export interface CampaignsResponse {
  campaigns: Campaign[];
  total: number;
  page: number;
  pageSize: number;
}

// Job Stats interfaces
export interface JobStatsRequest {
  FromDate: string;
  ToDate: string;
  OrgId: number;
  CampaignName: string;
}

export interface JobStatsResponse {
  data: Record<string, unknown>[];
  totalRecords: number;
  success: boolean;
  message?: string;
}

// New interfaces for programmatic job stats
export interface ProgrammaticJobStatsRequest {
  FromDate: string;
  ToDate: string;
  OrgId: number;
  CampaignNames: string[];
  Page: number;
  Size: number;
  CampaignId: string;
}

export interface ProgrammaticJobStatsResponse {
  orgId: number;
  orgName: string;
  campaignName: string | null;
  budget: number;
  total_jobs: number;
  active_jobs: number;
  activeJobs: unknown[] | null; // Changed from any[] to unknown[]
  cpc: number;
  cpa: number;
  spent: number;
  clicks: number;
  botClicks: number;
  invalidClicks: number;
  latentClicks: number;
  duplicateClicks: number;
  applies: number;
  cta: number;
  showPublisherWiseGraph: boolean;
  // Pagination metadata
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalRecords: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  topJobs: Array<{
    jobGuid: string;
    parentJobGuid: string;
    jobId: number;
    parentJobId: number;
    jobCode: string;
    jobTitle: string;
    description: string | null;
    location: string;
    company: string;
    campaign: string;
    source: string | null;
    jobLink: string | null;
    applyLink: string | null;
    datePosted: string | null;
    totalClicks: number;
    validClicks: number;
    validApplies: number;
    totalApplies: number;
    botClicks: number;
    invalidClicks: number;
    latentClicks: number;
    duplicateClicks: number;
    totalClickCost: number;
    netCPC: number;
    grossCPA: number;
    netCPA: number;
    cta: number;
    clientRevenue: number;
  }>;
  totalJobs: Array<{
    jobGuid: string;
    parentJobGuid: string;
    jobId: number;
    parentJobId: number;
    jobCode: string;
    jobTitle: string;
    description: string | null;
    location: string;
    company: string;
    campaign: string;
    source: string | null;
    jobLink: string | null;
    applyLink: string | null;
    datePosted: string | null;
    totalClicks: number;
    validClicks: number;
    validApplies: number;
    totalApplies: number;
    botClicks: number;
    invalidClicks: number;
    latentClicks: number;
    duplicateClicks: number;
    totalClickCost: number;
    netCPC: number;
    grossCPA: number;
    netCPA: number;
    cta: number;
    clientRevenue: number;
  }>;
  stats: Array<{
    source: string | null;
    clickCount: number;
    applyCount: number;
    invalidClickCount: number;
    botClickCount: number;
    latentClickCount: number;
    duplicateClickCount: number;
    grossCPC: number;
    netCPC: number;
    grossCPA: number;
    netCPA: number;
    clientRevenue: number;
    cta: number;
    activityDate: string;
    campaignName: string;
  }>;
}

// Campaign Stats interfaces for the new API endpoint
export interface CampaignStatsRequest {
  fromDate: string;
  toDate: string;
  orgId: number;
  campaignId?: string;
  campaignNames: string[];
  campaignIds?: string[]; // New field for campaign IDs
  page: number;
  size: number;
}

export interface CampaignStatsResponse {
  data: Record<string, unknown>[];
  totalRecords: number;
  success: boolean;
  message?: string;
}

// Campaign Setup Form interfaces
export interface CampaignSetupFormData {
  client: string;
  campaignName: string;
  campaignStartDate: string;
  campaignEndDate: string;
  runIndefinitely: boolean;
  totalCampaignBudget: number;
  budgetType: 'Daily' | 'Weekly' | 'Monthly';
  currencyCode: 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD' | 'NZD';
  budgetThreshold?: number; // Made optional to allow empty initial state
  campaignGoals: string[];
  benchmarkValues: BenchmarkValues;
  containers?: {
    id: string;
    name: string;
    logicOperator?: 'and' | 'or';
    jobRules?: {
      field?: string;
      operator?: string;
      value?: string;
      values?: string[];
      logicOperator?: 'and' | 'or';
    }[];
  }[];
  bidTypes: string[];
  cpa?: number;
  cpc?: number;
}

export interface BenchmarkValues {
  cpa?: number;
  cpc?: number;
  cpl?: number;
  cpm?: number;
  ctr?: number;
  cvr?: number;
  qualifiedApplications?: number;
  conversionsToHire?: number;
}

// Extended benchmark values interface for form handling
export interface ExtendedBenchmarkValues {
  cpa?: number;
  cpc?: number;
  ctr?: number;
  qualifiedApplications?: number;
  conversionsToHire?: number;
}

// Campaign update request interface
export interface UpdateCampaignRequest {
  name: string;
  description: string;
  startDate: string;
  endDate: string | null;
  priority: number;
  currencyCode: string;
  budget: number;
  threshold: number;
  status: 'Active' | 'Paused' | 'Completed' | 'Review' | 'Pending';
  publishers: Publisher[];
  ruleGroups: CampaignRuleGroup[];
  markUp: number;
  markDown: number;
  cpa: number;
  cpc: number;
  netCPA: number;
  netCPC: number;
  isJobExpansionEnabled: boolean;
  isJobCodeRequired: boolean;
  subGroupName: string;
  subGroupPriority: number;
  applyType: 'DirectTraffic' | 'ExternalApply';
  bidType: 'CPC' | 'CPA';
  clientName: string;
}

// Campaign create request interface
export interface CreateCampaignApiRequest {
  id?: string; // Optional for editing existing campaigns
  name: string;
  description: string;
  startDate: string;
  endDate: string | null;
  currencyCode: string;
  budget: number;
  threshold: number;
  status: 'Active' | 'Paused' | 'Completed' | 'Review' | 'Pending';
  cpa?: number;
  cpc?: number;
  bidType: string[];
  containerRuleGroups: containerRuleGroups;
  clientName: string;
  clientId?: string;
  budgetType: 'Daily' | 'Weekly' | 'Monthly';
}

// Campaign validate request interface
export interface CreateCampaignValidateRequest {
  id?: string; // Optional for new campaigns, required for editing existing ones
  name: string;
  description: string;
  startDate: string;
  endDate: string | null;
  createdDate: string;
  modifiedDate: string;
  createdBy: string;
  modifiedBy: string;
  currencyCode: string;
  budget: number;
  threshold: number;
  status: 'Active' | 'Paused' | 'Completed' | 'Review' | 'Pending';
  containerRuleGroups: containerRuleGroups;
  applyType: 'DirectTraffic' | 'ExternalApply';
  bidTypes: string[];
  budgetType: 'Daily' | 'Weekly' | 'Monthly';
  clientId: string;
  cpa?: number;
  cpc?: number;
  clientName: string;
}

export interface CampaignWithStats extends Campaign {
  // Additional stats fields from campaign stats API
  clicks?: number;
  applies?: number;
  costPerClick?: number;
  botClicks?: number;
  invalidClicks?: number;
  latentClicks?: number;
  duplicateClicks?: number;
  conversionRate?: number;
  totalSpend?: number;
}



