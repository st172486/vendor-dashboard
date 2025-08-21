import { useMutation, useQuery, useQueryClient, QueryClient } from '@tanstack/react-query';
import type { Campaign, CampaignWithStats, CampaignsResponse, CampaignFilters, CampaignSearchRequest, CampaignSearchResponse, UpdateCampaignRequest, CreateCampaignApiRequest, CampaignStatsRequest, CampaignStatsResponse, ProgrammaticJobStatsRequest, ProgrammaticJobStatsResponse, CampaignRuleGroup, CampaignRule, CreateCampaignValidateRequest } from '../types';
import { campaignsApi } from '../services/campaignsApi';
import { jobStatsApi, type JobStatsRequest } from '../services/jobStatsApi';
import { campaignStatsApi } from '../services/campaignStatsApi';
import { showCampaignErrorToast, showErrorToast } from '@/lib/toast';
import { useEffect, useState } from 'react';

// Global map to track ongoing requests and prevent duplicates
const ongoingRequests = new Map<string, Promise<CampaignsResponse>>();

// Function to create a deduplicated API call
const makeDedicatedApiCall = async (searchRequest: CampaignSearchRequest): Promise<CampaignsResponse> => {
  const requestKey = JSON.stringify(searchRequest);

  // Check if this exact request is already in progress
  if (ongoingRequests.has(requestKey)) {
    return ongoingRequests.get(requestKey)!;
  }

  // Create new request
  const requestPromise = campaignsApi.searchCampaigns(searchRequest)
    .then(searchResponse => convertToLegacyFormat(searchResponse))
    .finally(() => {
      // Clean up the request from the map when it's done
      ongoingRequests.delete(requestKey);
    });

  // Store the promise to prevent duplicates
  ongoingRequests.set(requestKey, requestPromise);

  return requestPromise;
};

// Clear ongoing requests when filters change
export const clearOngoingRequests = () => {
  ongoingRequests.clear();
};

// Convert new API response to legacy format for backward compatibility
const convertToLegacyFormat = (searchResponse: CampaignSearchResponse): CampaignsResponse => {
  return {
    campaigns: searchResponse.campaigns.map(campaign => ({
      ...campaign,
      // Add legacy clientId and clientName if needed
      clientId: campaign.clientId || '',
      clientName: campaign.clientName || '',
    })),
    total: searchResponse.totalCount,
    page: searchResponse.pageNumber,
    pageSize: searchResponse.pageSize,
  };
};

// Convert campaigns to CampaignWithStats by merging with campaign stats data
const mergeCampaignStats = (campaigns: Campaign[], campaignStatsData?: CampaignStatsResponse): CampaignWithStats[] => {
  if (!campaignStatsData?.data) {
    return campaigns.map(campaign => ({
      ...campaign,
      // Set default values for stats fields
      clicks: 0,
      applies: 0,
      costPerClick: 0,
      botClicks: 0,
      invalidClicks: 0,
      latentClicks: 0,
      duplicateClicks: 0,
      conversionRate: 0,
      totalSpend: campaign.currentSpend || 0,
    }));
  }

  return campaigns.map(campaign => {
    // Find stats data for this campaign - using proper typing for campaign stats
    const campaignStats = campaignStatsData.data.find((stats: Record<string, unknown>) =>
      (stats.campaignName as string) === campaign.name || (stats.Campaign_name as string) === campaign.name
    );

    return {
      ...campaign,
      // Merge stats data if available
      clicks: Number(campaignStats?.Click_count || campaignStats?.clicks || 0),
      applies: Number(campaignStats?.Apply_count || campaignStats?.applies || 0),
      costPerClick: Number(campaignStats?.CPC || campaign.cpc || 0),
      costPerAction: Number(campaignStats?.CPA || campaign.cpa || 0),
      botClicks: Number(campaignStats?.BotClick_Count || campaignStats?.botClicks || 0),
      invalidClicks: Number(campaignStats?.InvalidClick_Count || campaignStats?.invalidClicks || 0),
      latentClicks: Number(campaignStats?.LatentClick_Count || campaignStats?.latentClicks || 0),
      duplicateClicks: Number(campaignStats?.DuplicateClick_Count || campaignStats?.duplicateClicks || 0),
      conversionRate: Number(campaignStats?.CR || campaignStats?.conversionRate || 0),
      totalSpend: Number(campaignStats?.Spent || campaignStats?.totalSpend || campaign.currentSpend || 0),
      currentSpend: Number(campaignStats?.Spent || campaignStats?.totalSpend || campaign.currentSpend || 0),
    };
  });
};

// Build search request from legacy filters
const buildSearchRequest = (filters?: CampaignFilters, currentPage: number = 1, pageSize: number = 10): CampaignSearchRequest => {
  const request: CampaignSearchRequest = {
    from: (currentPage - 1) * pageSize,
    size: pageSize,
  };

  if (filters?.status) {
    request.status = filters.status;
  }

  if (filters?.client?.trim()) {
    request.searchTerm = filters.client.trim();
  }

  // Date range removed from campaign search - only used for campaign stats
  // if (filters?.dateRange) {
  //   request.fromDate = filters.dateRange.start.toISOString();
  //   request.toDate = filters.dateRange.end.toISOString();
  // }

  if (filters?.clientIds && filters.clientIds.length > 0) {
    request.clientIds = filters.clientIds;
  }

   if (filters?.clientNames && filters.clientNames.length > 0) {
    request.clientNames = filters.clientNames;
  }

  return request;
};

export const useCampaigns = (filters?: CampaignFilters, currentPage: number = 1, pageSize: number = 10) => {
  const queryClient = useQueryClient();

  const campaignsQuery = useQuery({
    queryKey: ['campaigns', filters, currentPage, pageSize],
    queryFn: async () => {
      // Get the campaigns
      const searchRequest = buildSearchRequest(filters, currentPage, pageSize);
      const searchResponse = await campaignsApi.searchCampaigns(searchRequest);
      const campaignsData = convertToLegacyFormat(searchResponse);

      // Store each individual campaign by campaignId for easy access
      campaignsData.campaigns.forEach((campaign) => {
        queryClient.setQueryData(['campaign', campaign.name], campaign);
      });

      return campaignsData;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes - reasonable balance between fresh data and performance
    refetchOnMount: false, // Don't automatically refetch on mount to prevent duplicate calls
    refetchOnWindowFocus: false, // Don't refetch on window focus to avoid excessive calls
  });

  return {
    data: campaignsQuery.data,
    isLoading: campaignsQuery.isLoading,
    error: campaignsQuery.error,
    refetch: campaignsQuery.refetch
  };
};

export const useCampaign = (campaignId: string) => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['campaign', campaignId],
    queryFn: async () => {
      // Search for specific campaign by ID
      const searchRequest: CampaignSearchRequest = {
        campaignIds: [campaignId],
        from: 0,
        size: 1,
      };
      const searchResponse = await campaignsApi.searchCampaigns(searchRequest);
      const campaign = searchResponse.campaigns.find(c => c.id === campaignId);

      if (!campaign) {
        throw new Error(`Campaign with ID ${campaignId} not found`);
      }
      queryClient.setQueryData(['campaign', campaignId], campaign);
      return campaign;
    },
    enabled: !!campaignId,
    staleTime: 0, // Always consider data stale to force fresh API calls
    gcTime: 5 * 60 * 1000, // Keep data in cache for 5 minutes for immediate access
    refetchOnMount: true, // Always refetch on mount to ensure fresh data
    refetchOnWindowFocus: false, // Don't refetch on window focus to avoid excessive calls
  });
};


// 
export const useCreateCampaign = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: CreateCampaignApiRequest) => {
      // Clean request before sending to remove empty rules
      const cleanedRequest = filterEmptyRulesForCreateRequest(request);
      return campaignsApi.createCampaign(cleanedRequest);
    },
    onSuccess: (newCampaign: Campaign) => {
      // Update campaigns list cache
      queryClient.setQueriesData(
        { queryKey: ['campaigns'] },
        (oldData: CampaignsResponse | undefined) => {
          if (!oldData) {
            return {
              campaigns: [newCampaign],
              total: 1,
              page: 1,
              pageSize: 100,
            };
          }

          return {
            ...oldData,
            campaigns: [newCampaign, ...oldData.campaigns],
            total: oldData.total + 1,
          };
        }
      );

      // Cache the new campaign individually
      queryClient.setQueryData(['campaign', newCampaign.id], newCampaign);

      // Invalidate queries to ensure fresh data on next fetch
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
    onError: () => {
      showCampaignErrorToast('createCampaign');
    },
  });
};


function filterEmptyRules(obj: CreateCampaignValidateRequest): CreateCampaignValidateRequest {
  const result = structuredClone(obj); // Deep clone

  if (result.containerRuleGroups?.containers) {
    result.containerRuleGroups.containers = result.containerRuleGroups.containers
      .map((container: CampaignRuleGroup) => {
        if (Array.isArray(container.rules)) {
          container.rules = container.rules.filter((rule: CampaignRule) => {
            return (
              (rule.field && rule.field.trim() !== "") ||
              (rule.operation && rule.operation.trim() !== "") ||
              (rule.value && rule.value.toString().trim() !== "")
            );
          });
        }
        return container;
      })
      .filter((container: CampaignRuleGroup) => Array.isArray(container.rules) && container.rules.length > 0);
  }

  return result;
}

// Filter function for CreateCampaignApiRequest
function filterEmptyRulesForCreateRequest(obj: CreateCampaignApiRequest): CreateCampaignApiRequest {
  const result = structuredClone(obj); // Deep clone

  if (result.containerRuleGroups?.containers) {
    result.containerRuleGroups.containers = result.containerRuleGroups.containers
      .map((container: CampaignRuleGroup) => {
        if (Array.isArray(container.rules)) {
          container.rules = container.rules.filter((rule: CampaignRule) => {
            return (
              (rule.field && rule.field.trim() !== "") ||
              (rule.operation && rule.operation.trim() !== "") ||
              (rule.value && rule.value.toString().trim() !== "")
            );
          });
        }
        return container;
      })
      .filter((container: CampaignRuleGroup) => Array.isArray(container.rules) && container.rules.length > 0);
  }

  return result;
}

const validateCampaignMutationFn = async (request: CreateCampaignValidateRequest) => {
  // Clean request before sending
  const cleanedRequest = filterEmptyRules(request);
  return campaignsApi.validateCampaign(cleanedRequest);
};

export const useValidateCampaign = () => {
  return useMutation({
    mutationFn: validateCampaignMutationFn,
    onSuccess: () => {
    },
    onError: (error) => {
      // Check if error is an AxiosError and has response/data/message
      const axiosError = error as { response?: { data?: { message?: string } } };
      if (
        axiosError.response &&
        axiosError.response.data &&
        typeof axiosError.response.data.message === 'string'
      ) {
        const errorMsg = axiosError.response.data.message;
        if (errorMsg.includes('A campaign with this name already exists in the organization')) {
          showErrorToast('A campaign with this name already exists in the organization');
          return;
        }
        if (errorMsg.includes('Budget must be greater than 0')) {
          showErrorToast('Budget must be greater than 0.0');
          return;
        }
        if (errorMsg.includes('Threshold must be greater than 0')) {
          showErrorToast('Threshold must be greater than 0.0');
          return;
        }
        if (errorMsg.includes('Start date is required')) {
          showErrorToast('Start date must be set');
          return;
        }
        if (errorMsg.includes('Start date cannot be before today')) {
          showErrorToast('Start date cannot be before today');
          return;
        }
        if (errorMsg.includes('End date must be later than start date')) {
          showErrorToast('End date must be later than start date');
          return;
        }
        if (errorMsg.includes('End date cannot be before start date')) {
          showErrorToast('End date cannot be before start date');
          return;
        }
        if (errorMsg.includes('End date cannot be before today')) {
          showErrorToast('End date cannot be in the past');
          return;
        }
      }
    },
  });
};

export const useDeleteCampaign = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (campaignId: string) => campaignsApi.deleteCampaign(campaignId),
    onSuccess: () => {
      // Invalidate and refetch campaigns list
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
    onError: () => {
      showCampaignErrorToast('deleteCampaign');
    },
  });
};

export const useJobStats = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: JobStatsRequest) => jobStatsApi.getJobStats(request),
    onSuccess: (data, variables) => {
      // Store the job stats data in the query cache for later use
      queryClient.setQueryData(['jobStats', variables.CampaignName], data);
    },
    onError: () => {
    },
  });
};

// New hook for programmatic job stats
export const useProgrammaticJobStats = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: ProgrammaticJobStatsRequest) => jobStatsApi.getProgrammaticJobStats(request),
    onSuccess: (data, variables) => {
      // Store the programmatic job stats data in the query cache for later use
      // Use campaign ID as the key since it's unique
      queryClient.setQueryData(['programmaticJobStats', variables.CampaignId], data);
    },
    onError: () => {
    },
  });
};

// Hook to get cached job stats data
export const useJobStatsData = (campaignName: string) => {
  return useQuery({
    queryKey: ['jobStats', campaignName],
    queryFn: () => {
      // This will return the cached data set by the mutation
      return null;
    },
    enabled: false, // Disable automatic fetching since we only want cached data
  });
};

// Hook to get cached programmatic job stats data
export const useProgrammaticJobStatsData = (campaignId: string) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ['programmaticJobStats', campaignId],
    queryFn: () => {
      // Get the cached data for this specific campaign ID
      const cachedData = queryClient.getQueryData(['programmaticJobStats', campaignId]);
      return cachedData || null;
    },
    enabled: !!campaignId, // Enable when campaignId is provided
    initialData: null,
    staleTime: Infinity, // Keep cached data fresh since it's manually updated
  });
};

export const useUpdateCampaign = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ campaignId, request }: { campaignId: string; request: UpdateCampaignRequest }) =>
      campaignsApi.updateCampaign(campaignId, request),
    onSuccess: (updatedCampaign: Campaign, variables: { campaignId: string; request: UpdateCampaignRequest }) => {
      // Update individual campaign cache
      queryClient.setQueryData(['campaign', variables.campaignId], updatedCampaign);

      // Update campaigns list cache
      queryClient.setQueriesData(
        { queryKey: ['campaigns'] },
        (oldData: CampaignsResponse | undefined) => {
          if (!oldData) return oldData;

          const existingCampaignIndex = oldData.campaigns.findIndex(c => c.id === variables.campaignId);

          if (existingCampaignIndex >= 0) {
            // Update existing campaign in the list
            const updatedCampaigns = [...oldData.campaigns];
            updatedCampaigns[existingCampaignIndex] = updatedCampaign;

            return {
              ...oldData,
              campaigns: updatedCampaigns,
            };
          }

          return oldData;
        }
      );

      // Invalidate queries to ensure fresh data on next fetch
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['campaign', variables.campaignId] });
    },
    onError: () => {
      showCampaignErrorToast('updateCampaign');
    },
  });
};

// Hook for pausing a campaign
export const usePauseCampaign = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (campaign: Campaign) => campaignsApi.pauseCampaign(campaign),
    onSuccess: (pausedCampaign: Campaign) => {
      // Update individual campaign cache
      queryClient.setQueryData(['campaign', pausedCampaign.id], pausedCampaign);

      // Update campaigns list cache
      queryClient.setQueriesData(
        { queryKey: ['campaigns'] },
        (oldData: CampaignsResponse | undefined) => {
          if (!oldData) return oldData;

          const existingCampaignIndex = oldData.campaigns.findIndex(c => c.id === pausedCampaign.id);

          if (existingCampaignIndex >= 0) {
            // Update existing campaign in the list
            const updatedCampaigns = [...oldData.campaigns];
            updatedCampaigns[existingCampaignIndex] = pausedCampaign;

            return {
              ...oldData,
              campaigns: updatedCampaigns,
            };
          }

          return oldData;
        }
      );

      // Invalidate queries to ensure fresh data on next fetch
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['campaign', pausedCampaign.id] });
    },
    onError: () => {
      showCampaignErrorToast('updateCampaign');
    },
  });
};

// Hook for campaign stats API call
export const useCampaignStats = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (request: CampaignStatsRequest) => {
      return campaignStatsApi.getCampaignStats(request);
    },
    onSuccess: (data, variables) => {
      // Store the campaign stats data in the query cache for later use (by campaign names)
      queryClient.setQueryData(['campaignStats', variables.campaignNames.join(',')], data);

      // For single campaign requests, also store by individual campaign name for easier access
      if (variables.campaignNames.length === 1) {
        const singleCampaignName = variables.campaignNames[0];
        queryClient.setQueryData(['campaignStats', singleCampaignName], data);
      }

      // Also store individual campaign stats by campaignId for easier access
      if (data.data && Array.isArray(data.data)) {
        data.data.forEach((campaignStat: Record<string, unknown>) => {
          const campaignName = campaignStat.campaignName || campaignStat.Campaign_name;
          if (campaignName) {
            // Store by campaignName as identifier since we don't have campaignId in stats response
            queryClient.setQueryData(['campaignStatsById', campaignName], campaignStat);
          }
        });
      }
    },
    onError: () => {
      // Handle error
    },
  });
};

// Hook to get cached campaign stats data
export const useCampaignStatsData = (campaignIds: string[]) => {
  // Create sorted campaign IDs array for cache key
  const sortedCampaignIds = [...campaignIds].sort((a, b) => a.localeCompare(b));
  const cacheKey = sortedCampaignIds.join(',');

  return useQuery({
    queryKey: ['campaignStats', cacheKey],
    queryFn: async () => {
      const today = new Date();
      const campaignStatsRequest: CampaignStatsRequest = {
        fromDate: today.toISOString(),
        toDate: today.toISOString(),
        orgId: 0, // You may want to pass this as a parameter
        campaignIds: campaignIds,
        campaignNames: [], // Keep empty for backward compatibility
        page: 0,
        size: 10
      };
      return campaignStatsApi.getCampaignStats(campaignStatsRequest);
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
    enabled: campaignIds.length > 0, // Only enabled when we have campaign IDs
  });
};

// Hook to get individual campaign stats by campaign name
export const useCampaignStatsById = (campaignName: string) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ['campaignStatsById', campaignName],
    queryFn: () => {
      // Get the cached campaign stats for this specific campaign
      const cachedData = queryClient.getQueryData(['campaignStatsById', campaignName]);
      return cachedData || null;
    },
    enabled: !!campaignName, // Enable when campaignName is provided
    initialData: null,
    staleTime: Infinity, // Keep cached data fresh since it's manually updated
  });
};

// Hook to get campaign with its stats by campaignId
export const useCampaignWithStats = (campaignId: string) => {
  const queryClient = useQueryClient();
  const { data: campaign, isLoading: isCampaignLoading, error: campaignError } = useCampaign(campaignId);
  const { data: campaignStats, isLoading: isStatsLoading } = useCampaignStatsById(campaign?.name || '');

  // Auto-fetch campaign stats when campaign is loaded and stats are not cached
  useEffect(() => {
    if (campaign && !campaignStats) {
      const today = new Date();
      const campaignStatsRequest: CampaignStatsRequest = {
        fromDate: today.toISOString(),
        toDate: today.toISOString(),
        orgId: campaign.orgId || 0,
        campaignIds: [campaign.id],
        campaignNames: [], // Keep empty for backward compatibility
        page: 0,
        size: 10
      };

      // Check if stats are already being fetched
      const isAlreadyCached = queryClient.getQueryData(['campaignStatsById', campaign.name]);
      if (!isAlreadyCached) {
        // Trigger campaign stats fetch
        campaignStatsApi.getCampaignStats(campaignStatsRequest)
          .then((statsData) => {
            // Store the full response
            queryClient.setQueryData(['campaignStats', campaign.name], statsData);

            // Store individual campaign stats
            if (statsData.data && Array.isArray(statsData.data)) {
              const campaignStatData = statsData.data.find((stat: Record<string, unknown>) =>
                (stat.campaignName || stat.Campaign_name) === campaign.name
              );
              if (campaignStatData) {
                queryClient.setQueryData(['campaignStatsById', campaign.name], campaignStatData);
              }
            }
          })
          .catch((error) => {
            console.error('Error auto-fetching campaign stats:', error);
          });
      }
    }
  }, [campaign, campaignStats, queryClient]);

  return {
    data: campaign ? {
      ...campaign,
      stats: campaignStats || null
    } : null,
    isLoading: isCampaignLoading || isStatsLoading,
    error: campaignError,
    campaign,
    campaignStats
  };
};

// Hook to get campaigns with merged stats data (for components that need it)
export const useCampaignsWithStats = (filters?: CampaignFilters, currentPage: number = 1, pageSize: number = 10) => {
  const queryClient = useQueryClient();

  // Create a unique query key for deduplication
  const queryKey = [
    'campaignsWithStats',
    filters,
    currentPage,
    pageSize,
    filters?.dateRange?.start?.toISOString(),
    filters?.dateRange?.end?.toISOString()
  ];

  // Single query that fetches campaigns and stats in one go
  const combinedQuery = useQuery({
    queryKey,
    queryFn: async () => {
      // Step 1: Fetch campaigns using the search API with deduplication
      const searchRequest = buildSearchRequest(filters, currentPage, pageSize);
      const campaignsData = await makeDedicatedApiCall(searchRequest);
      // Cache individual campaigns for easy access
      campaignsData.campaigns.forEach((campaign) => {
        queryClient.setQueryData(['campaign', campaign.name], campaign);
      });

      // Step 2: If we have campaigns, fetch their stats
      if (campaignsData.campaigns.length > 0) {
        const campaignIds = campaignsData.campaigns.map(campaign => campaign.id);
        const orgId = campaignsData.campaigns[0]?.orgId || 0;

        // Fetch campaign stats using the same date range as the campaign search
        const campaignStatsData = await fetchAndCacheCampaignStats(
          queryClient,
          campaignIds,
          orgId,
          filters?.dateRange
        );

        // Merge campaigns with stats data
        const campaignsWithStats = mergeCampaignStats(campaignsData.campaigns, campaignStatsData);

        return {
          campaigns: campaignsWithStats,
          total: campaignsData.total,
          page: campaignsData.page,
          pageSize: campaignsData.pageSize,
        };
      }

      // Return campaigns without stats if no campaigns found
      return {
        campaigns: campaignsData.campaigns,
        total: campaignsData.total,
        page: campaignsData.page,
        pageSize: campaignsData.pageSize,
      };
    },
    staleTime: 0, // Always consider data stale to ensure fresh data on navigation
    refetchOnMount: true, // Always refetch on mount to ensure fresh data
    refetchOnWindowFocus: false, // Don't refetch on window focus to avoid excessive calls
    // Prevent duplicate requests in development (React StrictMode)
    notifyOnChangeProps: ['data', 'isLoading', 'error'],
  });

  return {
    data: combinedQuery.data,
    isLoading: combinedQuery.isLoading,
    error: combinedQuery.error,
    refetch: combinedQuery.refetch
  };
};

// Separate function to fetch and cache campaign stats
const fetchAndCacheCampaignStats = async (
  queryClient: QueryClient,
  campaignIds: string[],
  orgId: number,
  dateRange?: { start: Date; end: Date }
): Promise<CampaignStatsResponse | undefined> => {
  if (campaignIds.length === 0) {
    return undefined;
  }

  try {
    // Use the provided date range, or default to Jan 1, 2025 to current date
    const startDate = dateRange?.start || new Date('2025-01-01');
    const endDate = dateRange?.end || new Date(); // Current date

    const campaignStatsRequest: CampaignStatsRequest = {
      fromDate: startDate.toISOString(),
      toDate: endDate.toISOString(),
      orgId: orgId,
      campaignIds: campaignIds,
      campaignNames: [], // Keep empty for backward compatibility
      page: 0,
      size: 100
    };

    // Always fetch fresh data - skip cache check for fresh data every time
    // Fetch new data
    const campaignStatsData = await campaignStatsApi.getCampaignStats(campaignStatsRequest);

    // Cache the full response by campaign IDs and date range key (optional, but can help for immediate subsequent calls)
    const sortedIds = [...campaignIds].sort((a, b) => a.localeCompare(b));
    const cacheKey = `${sortedIds.join(',')}-${startDate.toISOString()}-${endDate.toISOString()}`;
    queryClient.setQueryData(['campaignStats', cacheKey], campaignStatsData);

    // Store individual campaign stats by campaignName for easier access
    if (Array.isArray(campaignStatsData)) {
      campaignStatsData.forEach((campaignStat: Record<string, unknown>) => {
        const campaignName = campaignStat.campaignName || campaignStat.Campaign_name;
        if (campaignName) {
          queryClient.setQueryData(['campaignStats', campaignName], campaignStat);
        }
      });
    }

    return campaignStatsData;
  } catch (error) {
    console.error('Error fetching campaign stats:', error);
    return undefined;
  }
};

// Hook for programmatic job stats
export const useProgrammaticJobStatsWithTimezone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (request: ProgrammaticJobStatsRequest) => {
      return jobStatsApi.getProgrammaticJobStats(request);
    },
    onSuccess: (data, variables) => {
      // Store the programmatic job stats data in the query cache for later use
      queryClient.setQueryData(['programmaticJobStats', variables.CampaignId], data);
    },
    onError: () => {
    },
  });
};

// Hook for storing and retrieving jobstats data as key-value pairs
export const useJobStatsQuery = () => {
  return useQuery({
    queryKey: ['jobstats'],
    queryFn: () => {
      // This will return the cached jobstats map
      return {};
    },
    enabled: false, // Disable automatic fetching since we only want cached data
  });
};

// Function to get campaign stats by campaign name from cache
export const getCampaignStatsByName = (queryClient: QueryClient, campaignName: string) => {
  if (!campaignName) {
    return null;
  }

  // Get the cached campaign stats for this specific campaign name
  const cachedData = queryClient.getQueryData(['campaignStats', campaignName]);
  return cachedData || null;
};

// Function to get campaign details by campaign ID from cache
export const getCampaignById = (queryClient: QueryClient, campaignId: string) => {
  if (!campaignId) {
    return null;
  }

  // Get the cached campaign data for this specific campaign ID
  const cachedData = queryClient.getQueryData(['campaign', campaignId]);
  return cachedData || null;
};

// Function to get campaign stats data for CampaignOverview (by campaign name)
export const getCampaignStatsForOverview = (queryClient: QueryClient, campaignName: string) => {
  if (!campaignName) {
    return null;
  }

  // First try to get the individual campaign stats by campaign name
  const individualStats = queryClient.getQueryData(['campaignStatsById', campaignName]);
  if (individualStats) {
    return individualStats;
  }

  // If not found, try to get from the full campaign stats response (single campaign name)
  const fullStats = queryClient.getQueryData(['campaignStats', campaignName]);
  if (fullStats) {
    return fullStats;
  }

  return null;
};

// Hook version to get campaign stats by campaign name
export const useCampaignStatsByName = (campaignName: string) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ['campaignStats', campaignName],
    queryFn: () => {
      // Get the cached campaign stats for this specific campaign name
      const cachedData = queryClient.getQueryData(['campaignStats', campaignName]);
      return cachedData || null;
    },
    enabled: !!campaignName, // Enable when campaignName is provided
    initialData: null,
    staleTime: Infinity, // Keep cached data fresh since it's manually updated
  });
};

// Hook to get jobstats data for a specific campaign
export const useJobStatsForCampaign = (campaignId: string) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ['jobstats', campaignId],
    queryFn: () => {
      // Get the jobstats map from cache
      const jobStatsMap = queryClient.getQueryData(['jobstats']) as Record<string, ProgrammaticJobStatsResponse> || {};
      return jobStatsMap[campaignId] || null;
    },
    enabled: false, // Disable automatic fetching since we only want cached data
  });
};

// Modified hook for programmatic job stats to store in key-value structure
export const useProgrammaticJobStatsWithJobStats = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (request: ProgrammaticJobStatsRequest) => {
      const result = await jobStatsApi.getProgrammaticJobStats(request);

      // Store the programmatic job stats data in the existing query cache
      queryClient.setQueryData(['programmaticJobStats', request.CampaignId], result);

      // Get existing jobstats map or create new one
      const existingJobStatsMap = queryClient.getQueryData(['jobstats']) as Record<string, ProgrammaticJobStatsResponse> || {};

      // Update the jobstats map with campaignId as key and API result as value
      const updatedJobStatsMap = {
        ...existingJobStatsMap,
        [request.CampaignId]: result
      };

      // Store the updated map back to cache
      queryClient.setQueryData(['jobstats'], updatedJobStatsMap);
    },
    onError: () => {
      // Handle error
    },
  });
};

// Hook for paginated programmatic job stats with URL state persistence
export const usePaginatedProgrammaticJobStats = (
  campaignId: string,
  initialPage = 1,
  initialPageSize = 10,
  dateRangeStart?: string,
  dateRangeEnd?: string
) => {
  // Get URL search parameters for state persistence
  const getUrlParams = () => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search);
  };

  const updateUrl = (params: Record<string, string | number>) => {
    if (typeof window === 'undefined') return;
    const searchParams = new URLSearchParams(window.location.search);

    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        searchParams.set(key, String(value));
      } else {
        searchParams.delete(key);
      }
    });

    const newUrl = `${window.location.pathname}?${searchParams.toString()}`;
    window.history.replaceState(null, '', newUrl);
  };

  // Initialize state from URL or defaults
  const initializeState = () => {
    const urlParams = getUrlParams();
    if (!urlParams) return { page: initialPage, pageSize: initialPageSize };

    const urlPage = urlParams.get('page');
    const urlPageSize = urlParams.get('pageSize');

    return {
      page: urlPage ? parseInt(urlPage, 10) : initialPage,
      pageSize: urlPageSize ? parseInt(urlPageSize, 10) : initialPageSize,
    };
  };

  const initialState = initializeState();
  const [page, setPage] = useState(initialState.page);
  const [pageSize, setPageSize] = useState(initialState.pageSize);
  const queryClient = useQueryClient();

  // Get date range from URL or use provided/default values
  const getDateRange = () => {
    const urlParams = getUrlParams();
    if (!urlParams) {
      const today = new Date();
      const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      return {
        fromDate: dateRangeStart || firstDayOfMonth.toISOString().split('T')[0],
        toDate: dateRangeEnd || today.toISOString().split('T')[0]
      };
    }

    const urlFromDate = urlParams.get('fromDate');
    const urlToDate = urlParams.get('toDate');

    if (urlFromDate && urlToDate) {
      return { fromDate: urlFromDate, toDate: urlToDate };
    }

    // Fallback to provided or default values
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    return {
      fromDate: dateRangeStart || firstDayOfMonth.toISOString().split('T')[0],
      toDate: dateRangeEnd || today.toISOString().split('T')[0]
    };
  };

  const { fromDate, toDate } = getDateRange();

  const {
    data,
    isLoading,
    error,
    refetch,
    isRefetching
  } = useQuery({
    queryKey: ['paginatedProgrammaticJobStats', campaignId, page, pageSize, fromDate, toDate],
    queryFn: async (): Promise<ProgrammaticJobStatsResponse | null> => {
      if (!campaignId) return null;

      // Get campaign info to make the API request
      const campaign = queryClient.getQueryData(['campaign', campaignId]) as Campaign;
      if (!campaign) {
        // Campaign data not available yet, return null instead of throwing error
        console.warn('Campaign data not available yet for pagination hook, skipping API call');
        return null;
      }

      const request: ProgrammaticJobStatsRequest = {
        FromDate: fromDate,
        ToDate: toDate,
        OrgId: campaign.orgId,
        CampaignNames: [campaign.name],
        Page: page,
        Size: pageSize,
        CampaignId: campaignId
      };
      const result = await jobStatsApi.getProgrammaticJobStats(request);

      // Also cache in the old format for backward compatibility with other components
      // For page 1, cache the full result for other components to use
      if (page === 1) {
        queryClient.setQueryData(['programmaticJobStats', campaignId], result);
      }

      return result;
    },
    enabled: !!campaignId && !!queryClient.getQueryData(['campaign', campaignId]),
    staleTime: 5 * 60 * 1000, // 5 minutes
    placeholderData: (previousData) => previousData, // Keep previous data while loading new page
  });

  const goToPage = (newPage: number) => {
    if (newPage >= 1 && data?.totalPages && newPage <= data.totalPages) {
      setPage(newPage);
      updateUrl({ page: newPage });
    }
  };

  const goToNextPage = () => {
    if (data?.hasNextPage) {
      const newPage = page + 1;
      setPage(newPage);
      updateUrl({ page: newPage });
    }
  };

  const goToPreviousPage = () => {
    if (data?.hasPreviousPage) {
      const newPage = page - 1;
      setPage(newPage);
      updateUrl({ page: newPage });
    }
  };

  const changePageSize = (newPageSize: number) => {
    setPageSize(newPageSize);
    setPage(1); // Reset to first page when changing page size
    updateUrl({ pageSize: newPageSize, page: 1 });
  };

  // Function to update date range in URL
  const updateDateRange = (newFromDate: string, newToDate: string) => {
    updateUrl({ fromDate: newFromDate, toDate: newToDate, page: 1 });
    setPage(1); // Reset to first page when date range changes
  };

  return {
    data,
    isLoading,
    error,
    refetch,
    isRefetching,
    // Current state
    currentPage: page,
    pageSize,
    fromDate,
    toDate,
    totalPages: data?.totalPages || 0,
    totalRecords: data?.totalRecords || 0,
    hasNextPage: data?.hasNextPage || false,
    hasPreviousPage: data?.hasPreviousPage || false,
    // Pagination controls
    goToPage,
    goToNextPage,
    goToPreviousPage,
    changePageSize,
    updateDateRange,
  };
};

// Hook for URL-based date range state persistence
export const useDateRangeUrlState = (
  defaultFromDate?: string,
  defaultToDate?: string
) => {
  // Get URL search parameters for state persistence
  const getUrlParams = () => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search);
  };

  const updateUrl = (fromDate: string, toDate: string) => {
    if (typeof window === 'undefined') return;
    const searchParams = new URLSearchParams(window.location.search);

    searchParams.set('fromDate', fromDate);
    searchParams.set('toDate', toDate);

    const newUrl = `${window.location.pathname}?${searchParams.toString()}`;
    window.history.replaceState(null, '', newUrl);
  };

  // Initialize date range from URL or defaults
  const initializeDateRange = () => {
    const urlParams = getUrlParams();
    if (!urlParams) {
      const today = new Date();
      const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      return {
        fromDate: defaultFromDate || firstDayOfMonth.toISOString().split('T')[0],
        toDate: defaultToDate || today.toISOString().split('T')[0]
      };
    }

    const urlFromDate = urlParams.get('fromDate');
    const urlToDate = urlParams.get('toDate');

    if (urlFromDate && urlToDate) {
      return { fromDate: urlFromDate, toDate: urlToDate };
    }

    // Fallback to defaults
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    return {
      fromDate: defaultFromDate || firstDayOfMonth.toISOString().split('T')[0],
      toDate: defaultToDate || today.toISOString().split('T')[0]
    };
  };

  const initialDateRange = initializeDateRange();
  const [dateRangeStart, setDateRangeStart] = useState(initialDateRange.fromDate);
  const [dateRangeEnd, setDateRangeEnd] = useState(initialDateRange.toDate);

  const updateDateRange = (fromDate: string, toDate: string) => {
    setDateRangeStart(fromDate);
    setDateRangeEnd(toDate);
    updateUrl(fromDate, toDate);
  };

  return {
    dateRangeStart,
    dateRangeEnd,
    updateDateRange,
    setDateRangeStart,
    setDateRangeEnd,
  };
};

// Hook for URL-based search term state persistence
export const useSearchTermUrlState = (defaultSearchTerm = '') => {
  // Get URL search parameters for state persistence
  const getUrlParams = () => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search);
  };

  const updateUrl = (searchTerm: string) => {
    if (typeof window === 'undefined') return;
    const searchParams = new URLSearchParams(window.location.search);

    if (searchTerm) {
      searchParams.set('search', searchTerm);
    } else {
      searchParams.delete('search');
    }

    const newUrl = `${window.location.pathname}?${searchParams.toString()}`;
    window.history.replaceState(null, '', newUrl);
  };

  // Initialize search term from URL or default
  const initializeSearchTerm = () => {
    const urlParams = getUrlParams();
    if (!urlParams) return defaultSearchTerm;

    return urlParams.get('search') || defaultSearchTerm;
  };

  const [searchTerm, setSearchTerm] = useState(initializeSearchTerm());

  const updateSearchTerm = (newSearchTerm: string) => {
    setSearchTerm(newSearchTerm);
    updateUrl(newSearchTerm);
  };

  return {
    searchTerm,
    updateSearchTerm,
    setSearchTerm, // For direct setting without URL update
  };
};