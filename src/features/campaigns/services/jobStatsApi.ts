import { apiV1Client } from '@/api/clients';

export interface JobStatsRequest {
  FromDate: string;
  ToDate: string;
  OrgId: number;
  CampaignName: string; // Required field as shown in the curl example
}

export interface ProgrammaticJobStatsRequest {
  FromDate: string;
  ToDate: string;
  OrgId: number;
  CampaignNames: string[];
  Page: number;
  Size: number;
  CampaignId: string;
}

export interface TopJob {
  JobGuid: string;
  JobCode: string;
  JobTitle: string;
  Location: string;
  Company: string;
  Campaign: string;
  TotalClicks: number;
  ValidClicks: number;
  ValidApplies: number;
  TotalApplies: number;
  BotClicks: number;
  InvalidClicks: number;
  LatentClicks: number;
  DuplicateClicks: number;
  TotalClickCost: number;
}

export interface CampaignStat {
  Click_count: number;
  Apply_count: number;
  InvalidClick_Count: number;
  BotClick_Count: number;
  LatentClick_Count: number;
  DuplicateClick_Count: number;
  Spent: number;
  Activity_date: string;
  Campaign_name: string;
}

export interface JobStatsResponse {
  OrgId: number;
  OrgName: string;
  Budget: number;
  Total_jobs: number;
  Active_jobs: number;
  TopJobs: TopJob[];
  TotalJobs: unknown[]; // Changed from any[] to unknown[]
  CPC: number;
  CPA: number;
  Clicks: number;
  BotClicks: number;
  InvalidClicks: number;
  LatentClicks: number;
  DuplicateClicks: number;
  Applies: number;
  CR: number;
  ShowPublisherWiseGraph: boolean;
  Campaign_stats: CampaignStat[];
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

const API_BASE_URL = 'https://app-qa.goarya.com/api/v3';

// Store the authorization key for API calls
const AUTHORIZATION_KEY = 'AryaKey e1df5fba-62b0-11e9-a7da-0242ac110002;Ang04bKI.TWOUhprXHS0CNAUUv59oqFUcfHbj5bLIeYI;cmFnaGF2ZW5kZXIuZ291ZC5hZGVudGFsQGxlb2ZvcmNlLmNvbQ==';

export const jobStatsApi = {
  getJobStats: async (request: JobStatsRequest): Promise<JobStatsResponse> => {
    try {
      const response = await fetch(`${API_BASE_URL}/reports/programmatic/jobstats`, {
        method: 'POST',
        headers: {
          'Authorization': AUTHORIZATION_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching job stats:', error);
      throw error;
    }
  },

  // New method for the programmaticstats/jobstats endpoint using apiV1Client
  getProgrammaticJobStats: async (request: ProgrammaticJobStatsRequest): Promise<ProgrammaticJobStatsResponse> => {
    const response = await apiV1Client.post('/programmaticstats/jobstats', request);
    const data = response.data;

    // Check if API is actually implementing pagination
    const isServerSidePaginated = data.totalJobs && data.totalJobs.length <= request.Size;

    let totalRecords, totalPages, enhancedResponse;

    if (isServerSidePaginated) {
      // Server is doing pagination - use the exact counts from API
      totalRecords = data.total_jobs || 0; // This should be the total count from DB
      totalPages = Math.ceil(totalRecords / request.Size);

      enhancedResponse = {
        ...data,
        currentPage: request.Page,
        pageSize: request.Size,
        totalPages,
        totalRecords,
        hasNextPage: request.Page < totalPages,
        hasPreviousPage: request.Page > 1,
      };
    } else {
      // Server is NOT doing pagination - returning all data
      const allJobsCount = data.totalJobs?.length || 0;
      totalRecords = allJobsCount;
      totalPages = Math.ceil(totalRecords / request.Size);

      // We need to do client-side pagination
      const startIndex = (request.Page - 1) * request.Size;
      const endIndex = startIndex + request.Size;
      const paginatedJobs = data.totalJobs?.slice(startIndex, endIndex) || [];

      enhancedResponse = {
        ...data,
        totalJobs: paginatedJobs, // Override with paginated subset
        currentPage: request.Page,
        pageSize: request.Size,
        totalPages,
        totalRecords,
        hasNextPage: request.Page < totalPages,
        hasPreviousPage: request.Page > 1,
      };
    }

    return enhancedResponse;
  },

  // Additional method for campaign stats using the same authorization
  getCampaignStats: async (request: Omit<JobStatsRequest, 'CampaignName'>): Promise<JobStatsResponse> => {
    const response = await fetch(`${API_BASE_URL}/reports/programmatic/campaignstats`, {
      method: 'POST',
      headers: {
        'Authorization': AUTHORIZATION_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  },
};