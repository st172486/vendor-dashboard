import React, { useState, useEffect, useRef } from 'react';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { CampaignChart } from './CampaignChart';
import { CampaignHeader } from './CampaignHeader';
import { CampaignMetrics } from './CampaignMetrics';
import { CampaignActions } from './CampaignActions';
import { BudgetGoals } from './BudgetGoals';
import { CampaignDetails } from './CampaignDetails';
import { CampaignOverviewSkeleton } from './CampaignSkeletons';
import { CampaignPerformanceReport } from './CampaignPerformanceReport';
import { PauseCampaignConfirmation } from './PauseCampaignConfirmation';
import { useCampaign, useProgrammaticJobStatsWithJobStats, useProgrammaticJobStatsData, useCampaignStats, getCampaignStatsForOverview, usePauseCampaign, useDateRangeUrlState } from '../hooks/useCampaigns';
import type { ProgrammaticJobStatsResponse } from '../types';
import { showCampaignErrorToast } from '@/lib/toast';
import { SmartApiError } from '@/components/common/error';
import { useQueryClient } from '@tanstack/react-query';

interface CampaignOverviewProps {
  campaignId?: string;
}

type SupportedCampaignStatus = 'Active' | 'Paused' | 'Completed' | 'Draft' | 'Review' | 'InActive';

export const CampaignOverview: React.FC<CampaignOverviewProps> = ({
  campaignId
}) => {
  const [currentView, setCurrentView] = useState<'overview' | 'report'>('overview');

  // Initialize date range with current month dates
  const getFirstDayOfCurrentMonth = () => {
    // Use local date components to avoid timezone issues
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth(); // 0-based (0 = January, 11 = December)

    // Format as YYYY-MM-DD using local timezone values
    const formattedDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;

    return formattedDate;
  };

  const getCurrentDate = () => {
    // Use local date components to avoid timezone issues
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = today.getDate();

    // Format as YYYY-MM-DD using local timezone values
    const formattedDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    return formattedDate;
  };

  // Fixed date range for campaign stats - always Jan 1, 2025 to current date
  const getCampaignStatsDateRange = () => {
    const fromDate = '2025-01-01';
    const toDate = getCurrentDate();
    return { fromDate, toDate };
  };

  // Use URL-based date range state for persistence across refreshes
  const {
    dateRangeStart: urlDateRangeStart,
    dateRangeEnd: urlDateRangeEnd,
    updateDateRange: updateUrlDateRange,
  } = useDateRangeUrlState(getFirstDayOfCurrentMonth(), getCurrentDate());

  // Fetch campaign data if campaignId is provided
  const { data: campaign, isLoading: campaignLoading, error } = useCampaign(campaignId || '');
  const programmaticJobStatsMutation = useProgrammaticJobStatsWithJobStats();
  const campaignStatsMutation = useCampaignStats();
  const pauseCampaignMutation = usePauseCampaign();

  // Get cached programmatic job stats data
  const { data: programmaticJobStatsData } = useProgrammaticJobStatsData(campaignId || '');
  const queryClient = useQueryClient();
  let currentSpend = 0;

  const currentCampaignStats = getCampaignStatsForOverview(queryClient, campaign?.name || '');
  if (!currentCampaignStats) {
    const currentCampaignStats1 = queryClient.getQueryData(['campaignStats', '']) as { data?: Record<string, unknown>[] } | Record<string, unknown>[] | null;
    if (Array.isArray(currentCampaignStats1)) {
      currentSpend = Number(currentCampaignStats1[0]?.spent || 0);
    } else if (currentCampaignStats1?.data && Array.isArray(currentCampaignStats1.data)) {
      currentSpend = Number(currentCampaignStats1.data[0]?.spent || 0);
    }
  } else {
    currentSpend = Number((currentCampaignStats as Record<string, unknown>)?.spent || 0);
  }

  // Track loading states for all API calls
  const [isLoadingJobStats, setIsLoadingJobStats] = useState(false);
  const [isLoadingCampaignStats, setIsLoadingCampaignStats] = useState(false);

  // Pause campaign confirmation modal state
  const [showPauseConfirmation, setShowPauseConfirmation] = useState(false);
  const [isPausingCampaign, setIsPausingCampaign] = useState(false);

  // Track if we've already fetched data for this campaign/date combination
  const hasFetchedDataRef = useRef<string>('');

  // Force fresh data fetch on component mount - only invalidate cache, don't manually refetch
  useEffect(() => {
    // Only invalidate the specific campaign cache to ensure fresh data
    // This will trigger a single fresh API call when the data is accessed
    if (campaignId) {
      queryClient.invalidateQueries({ queryKey: ['campaign', campaignId] });

      // Reset the fetch tracking
      hasFetchedDataRef.current = '';
    }
  }, [campaignId, queryClient]); // Removed refetch functions from dependencies

  // Determine if we should show full loading screen - only for initial campaign load
  const shouldShowFullLoading = campaignId && campaignLoading;

  // Determine if we should show stats loading - for date range changes
  const shouldShowStatsLoading = Boolean(campaignId && campaign && (
    (campaign && !programmaticJobStatsData && !isLoadingJobStats) || // Need job stats but haven't started loading
    isLoadingJobStats || // Currently loading job stats
    isLoadingCampaignStats // Currently loading campaign stats
  ));

  // Automatically fetch programmatic job stats and campaign stats when campaign data is available
  useEffect(() => {
    if (!campaign || !campaignId) {
      return;
    }

    // Create a unique key for this campaign/date combination
    const fetchKey = `${campaign.id}-${urlDateRangeStart}-${urlDateRangeEnd}`;

    // Skip if we've already fetched for this combination
    if (hasFetchedDataRef.current === fetchKey) {
      return;
    }

    const fetchStats = async () => {
      try {
        // Mark that we're fetching for this combination
        hasFetchedDataRef.current = fetchKey;

        // Always fetch fresh programmatic job stats (don't check cache)
        setIsLoadingJobStats(true);

        await programmaticJobStatsMutation.mutateAsync({
          FromDate: urlDateRangeStart,
          ToDate: urlDateRangeEnd,
          OrgId: campaign.orgId,
          CampaignNames: [campaign.name],
          Page: 1,
          Size: 10,
          CampaignId: campaign.id
        });

        setIsLoadingJobStats(false);

        // Always fetch fresh campaign stats with FIXED date range (Jan 1, 2025 to current date)
        const campaignStatsDateRange = getCampaignStatsDateRange();
        setIsLoadingCampaignStats(true);

        await campaignStatsMutation.mutateAsync({
          fromDate: campaignStatsDateRange.fromDate,
          toDate: campaignStatsDateRange.toDate,
          orgId: campaign.orgId,
          campaignIds: [campaign.id],
          campaignNames: [], // Keep empty for backward compatibility
          page: 0,
          size: 10
        });

        setIsLoadingCampaignStats(false);
      } catch {
        // Reset loading states on error but keep the fetch key to prevent retries
        setIsLoadingJobStats(false);
        setIsLoadingCampaignStats(false);
      }
    };

    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign?.id, campaign?.name, campaign?.orgId, campaignId, urlDateRangeStart, urlDateRangeEnd]); // Disable exhaustive deps to prevent infinite loop with mutation functions

  // Show toast when there's an error
  useEffect(() => {
    if (campaignId && error) {
      showCampaignErrorToast('loadCampaignDetails');
    }
  }, [campaignId, error]);

  // Helper function to format date
  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-';

    // Handle timezone-aware date formatting
    // If the dateString includes timezone info, use it as-is
    // Otherwise, treat it as a local date to avoid timezone shifts
    const date = dateString.includes('T') || dateString.includes('Z') || dateString.includes('+') || dateString.includes('-', 10)
      ? new Date(dateString) // ISO string with timezone info
      : new Date(dateString + 'T00:00:00'); // Add time component to treat as local date

    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC' // Force UTC to prevent timezone shifts for date-only values
    });
  };

  // Use fetched campaign data
  const campaignName = campaign?.name || 'Campaign';
  const clientName = campaign?.clientName || 'Client';
  const createdBy = campaign?.createdBy || 'Unknown';
  const createdDateForHeader = campaign ? formatDate(campaign.createdDate) : '-';

  // Fix status type mismatch by filtering out unsupported statuses
  const campaignStatus = campaign?.status || 'Draft';
  const supportedStatuses: SupportedCampaignStatus[] = ['Active', 'Paused', 'Completed', 'Draft', 'Review', 'InActive'];
  const status = supportedStatuses.includes(campaignStatus as SupportedCampaignStatus)
    ? campaignStatus as SupportedCampaignStatus
    : 'Draft';

  // Use programmatic job stats data to override metrics where available
  const typedProgrammaticData = programmaticJobStatsData as ProgrammaticJobStatsResponse | undefined;
  const achievedCTAs = typedProgrammaticData?.applies ?? (campaign?.achievedCTAs ?? 0);

  // Budget & Goals - use programmatic stats data where available
  const totalBudget = campaign?.budget ?? 0;

  const remainingBudget = totalBudget - currentSpend;
  const budgetProgress = totalBudget > 0 && currentSpend != null && !isNaN(currentSpend)
    ? Number(((currentSpend / totalBudget) * 100).toFixed(2))
    : 0;
  const targetApplications = 2000; // This could` be made configurable
  const currentApplications = achievedCTAs;
  const applicationsNeeded = Math.max(0, targetApplications - currentApplications);
  const goalProgress = targetApplications > 0 && currentApplications != null && !isNaN(currentApplications)
    ? (currentApplications / targetApplications) * 100
    : 0;

  // Campaign Details - use campaign data where available
  const startDate = campaign ? formatDate(campaign.startDate) : '-';
  const endDate = campaign ? formatDate(campaign.endDate) : '-';
  const duration = '-'; // Calculate duration from start/end dates if needed
  const totalJobs = typedProgrammaticData?.total_jobs ?? 0;
  const createdDate = campaign ? formatDate(campaign.createdDate) : '-';
  const modifiedBy = campaign?.modifiedBy || 'Unknown';
  const modifiedDate = campaign ? formatDate(campaign.modifiedDate) : '-';

  if (campaignId && (shouldShowFullLoading || error)) {
    if (error) {
      return (
        <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
          <div className="max-w-md w-full">
            <SmartApiError
              error={error}
              onRetry={() => window.location.reload()}
              customMessage="Failed to load campaign details. Please try again."
              showGoHome={true}
              homePath="/campaign"
            />
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <CampaignOverviewSkeleton />
        </div>
      </div>
    );
  }

  const handleDateRangeChange = (newStartDate: string, newEndDate: string) => {
    // Reset the fetch tracking to allow new fetch with new date range
    hasFetchedDataRef.current = '';

    // Update URL state - this will trigger the useEffect to fetch fresh data
    updateUrlDateRange(newStartDate, newEndDate);
  };

  const handlePauseCampaign = () => {
    setShowPauseConfirmation(true);
  };

  const handleConfirmPause = async () => {
    if (!campaign) {
      return;
    }

    try {
      setIsPausingCampaign(true);

      // Call the pause campaign API with the current campaign data
      await pauseCampaignMutation.mutateAsync(campaign);

      setShowPauseConfirmation(false);
    } catch {
      // Handle error silently or add proper error handling
    } finally {
      setIsPausingCampaign(false);
    }
  };

  const handleCancelPause = () => {
    setShowPauseConfirmation(false);
  };

  const handleResumeCampaign = () => {
    // Implement resume campaign logic
  };

  const handleEditCampaign = () => {
    // Implement edit campaign logic
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 page-transition">
      <div className="max-w-7xl mx-auto">
        <CampaignHeader
          campaignName={campaignName}
          clientName={clientName}
          createdBy={createdBy}
          createdDate={createdDateForHeader}
        />

        {/* Navigation tabs */}
        <div className="mb-8 flex items-center gap-8 border-b border-gray-200">
          <button
            onClick={() => setCurrentView('overview')}
            className={`pb-4 text-base font-medium border-b-2 transition-all duration-200 cursor-pointer select-none ${currentView === 'overview'
              ? 'text-blue-600 border-blue-600'
              : 'text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            Overview
          </button>
          <button
            onClick={() => setCurrentView('report')}
            className={`pb-4 text-base font-medium border-b-2 transition-all duration-200 cursor-pointer select-none ${currentView === 'report'
              ? 'text-blue-600 border-blue-600'
              : 'text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            Reports
          </button>
        </div>

        {/* Date Range Picker - Only show in Overview tab */}
        {currentView === 'overview' && (
          <div className="mb-6  flex">
            <DateRangePicker
              startDate={urlDateRangeStart}
              endDate={urlDateRangeEnd}
              onDateChange={handleDateRangeChange}
            />
          </div>
        )}

        {/* Conditional rendering based on current view */}
        {currentView === 'overview' ? (
          <>
            {/* Campaign Overview Section */}
            <div className="mb-8">
              <CampaignActions
                status={status}
                onPauseCampaign={handlePauseCampaign}
                onResumeCampaign={handleResumeCampaign}
                onEditCampaign={handleEditCampaign}
              />

              {/* Metrics Grid */}
              <CampaignMetrics
                campaignId={campaignId}
                isLoading={shouldShowStatsLoading}
              />
            </div>

            {/* Chart Section */}
            <div className="mb-8">
              <CampaignChart
                campaignId={campaignId}
                title="Daily Applies, Clicks & Spend Trend"
                height={320}
                isLoading={shouldShowStatsLoading}
              />
            </div>

            {/* Budget & Goals and Campaign Details Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <BudgetGoals
                totalBudget={totalBudget}
                currentSpend={currentSpend}
                remainingBudget={remainingBudget}
                budgetProgress={budgetProgress}
                targetApplications={targetApplications}
                currentApplications={currentApplications}
                applicationsNeeded={applicationsNeeded}
                goalProgress={goalProgress}
                currencyCode={campaign?.currencyCode}
              />

              <CampaignDetails
                startDate={startDate}
                endDate={endDate}
                duration={duration}
                totalJobs={totalJobs}
                createdBy={createdBy}
                createdDate={createdDate}
                modifiedBy={modifiedBy}
                modifiedDate={modifiedDate}
              />
            </div>
          </>
        ) : (
          /* Report View */
          <CampaignPerformanceReport
            campaignId={campaignId}
            dateRangeStart={urlDateRangeStart}
            dateRangeEnd={urlDateRangeEnd}
            onDateRangeChange={handleDateRangeChange}
            isLoading={shouldShowStatsLoading}
          />
        )}
      </div>

      {/* Pause Campaign Confirmation Modal */}
      <PauseCampaignConfirmation
        isOpen={showPauseConfirmation}
        onClose={handleCancelPause}
        onConfirm={handleConfirmPause}
        isLoading={isPausingCampaign}
      />
    </div>
  );
};