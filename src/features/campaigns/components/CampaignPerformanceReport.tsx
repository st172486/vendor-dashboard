import React, { useState } from 'react';
import { Search, ChevronDown, ChevronUp } from 'lucide-react';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { DataTablePagination } from '@/components/ui/data-table-pagination';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { usePaginatedProgrammaticJobStats, useSearchTermUrlState, useCampaign } from '../hooks/useCampaigns';
import type { ProgrammaticJobStatsResponse } from '../types';

interface JobPerformanceData {
  jobTitle: string;
  jobCode: string;
  location: string;
  currentSpent: number;
  clicks: number;
  applies: number;
  achievedCTAs: number;
  ctaPercentage: string;
}

interface TopJobData {
  jobGuid: string;
  jobCode: string;
  jobTitle: string;
  location: string;
  company: string;
  campaign: string;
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
}

interface CampaignPerformanceReportProps {
  campaignId?: string;
  dateRangeStart: string;
  dateRangeEnd: string;
  onDateRangeChange?: (startDate: string, endDate: string) => void;
  isLoading?: boolean; // Add loading prop from parent
}

export const CampaignPerformanceReport: React.FC<CampaignPerformanceReportProps> = ({
  campaignId,
  dateRangeStart,
  dateRangeEnd,
  onDateRangeChange,
  isLoading: parentIsLoading = false
}) => {
  // Load campaign data first to ensure it's available for timezone conversion
  const { data: campaign, isLoading: campaignLoading } = useCampaign(campaignId || '');

  // Use URL-based search term state for persistence
  const { searchTerm, updateSearchTerm } = useSearchTermUrlState('');

  // State for collapsible Top Jobs section
  const [isTopJobsExpanded, setIsTopJobsExpanded] = useState(true);

  // Use the new paginated hook with URL state persistence
  // Only call this hook when campaign data is available
  const {
    data: jobStatsData,
    isLoading: isLoadingJobStats,
    currentPage,
    pageSize,
    totalPages,
    totalRecords,
    fromDate,
    toDate,
    goToPage,
    changePageSize,
    updateDateRange,
  } = usePaginatedProgrammaticJobStats(
    campaignId || '',
    1, // initial page
    10, // initial page size 
    dateRangeStart,
    dateRangeEnd
  );

  const typedJobStatsData = jobStatsData as ProgrammaticJobStatsResponse | undefined;

  // Combine loading states - show loading if campaign is loading, job stats are loading, or parent indicates loading
  const isTableLoading = campaignLoading || isLoadingJobStats || parentIsLoading;

  // Transform real API data only - now this is already paginated by the server
  const getPerformanceData = (): JobPerformanceData[] => {
    if (typedJobStatsData?.totalJobs?.length) {
      return typedJobStatsData.totalJobs.map((job, index) => ({
        jobTitle: job.jobTitle || `Job ${index + 1}`,
        jobCode: job.jobCode?.toString() || `job-${index + 1}`,
        location: job.location || 'N/A',
        currentSpent: (job.totalClickCost || 0),
        clicks: job.totalClicks || 0,
        applies: job.totalApplies || 0,
        achievedCTAs: job.validApplies || 0,
        ctaPercentage: job.totalClicks > 0 ? `${((job.validApplies / job.totalClicks) * 100).toFixed(2)}%` : '0%'
      }));
    }
    return []; // Return empty array when no real data is available
  };

  // Transform top jobs data for display
  const getTopJobsData = (): TopJobData[] => {
    if (typedJobStatsData?.topJobs?.length) {
      return typedJobStatsData.topJobs.slice(0, 10); // Limit to top 10 jobs
    }
    return []; // Return empty array when no top jobs data is available
  };

  const performanceData = getPerformanceData();
  const topJobsData = getTopJobsData();

  // For server-side pagination, we use the data as-is since it's already paginated
  // Client-side filtering is still possible on the current page data
  const filteredData = performanceData.filter(item =>
    item.jobTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.jobCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: campaign?.currencyCode || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  const handleDateRangeChange = (startDate: string, endDate: string) => {
    // Update URL state with new date range
    updateDateRange(startDate, endDate);

    // Call the parent component's date range change handler if provided
    if (onDateRangeChange) {
      onDateRangeChange(startDate, endDate);
    }
  };

  // Reset to first page when search changes
  const handleSearchChange = (value: string) => {
    updateSearchTerm(value);
    if (currentPage !== 1) {
      goToPage(1);
    }
  };

  // Reset to first page when page size changes
  const handlePageSizeChange = (newPageSize: number) => {
    changePageSize(newPageSize);
  };

  // Extract message logic to avoid nested ternary
  const getEmptyStateMessage = () => {
    if (searchTerm) {
      return 'Try adjusting your search terms or filters.';
    }
    if (!campaignId) {
      return 'Please select a campaign to view performance data.';
    }
    return 'Performance data will appear here once the campaign generates job statistics.';
  };

  // Render table rows based on loading and data state
  const renderTableRows = () => {
    if (isTableLoading) {
      // Loading skeleton rows
      return Array.from({ length: pageSize }, (_, index) => (
        <TableRow key={`loading-${index}`} className="border-b border-gray-100">
          <TableCell className="px-6 py-5 w-[280px] text-left">
            <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
          </TableCell>
          <TableCell className="px-6 py-5 w-[140px] text-center">
            <div className="h-4 bg-gray-200 rounded animate-pulse mx-auto w-24"></div>
          </TableCell>
          <TableCell className="px-6 py-5 w-[150px] text-center">
            <div className="h-4 bg-gray-200 rounded animate-pulse mx-auto w-20"></div>
          </TableCell>
          <TableCell className="px-6 py-5 text-center w-[120px]">
            <div className="h-4 bg-gray-200 rounded animate-pulse mx-auto w-16"></div>
          </TableCell>
          <TableCell className="px-6 py-5 text-center w-[100px]">
            <div className="h-4 bg-gray-200 rounded animate-pulse mx-auto w-12"></div>
          </TableCell>
          <TableCell className="px-6 py-5 text-center w-[100px]">
            <div className="h-4 bg-gray-200 rounded animate-pulse mx-auto w-12"></div>
          </TableCell>
          <TableCell className="px-6 py-5 text-center w-[120px]">
            <div className="h-4 bg-gray-200 rounded animate-pulse mx-auto w-16"></div>
          </TableCell>
        </TableRow>
      ));
    }

    if (filteredData.length > 0) {
      return filteredData.map((item: JobPerformanceData, index: number) => (
        <TableRow key={`${item.jobCode}-${index}`} className="hover:bg-blue-50/50 transition-colors duration-150 border-b border-gray-100">
          <TableCell className="px-6 py-5 w-[280px] text-left">
            <div
              className="text-sm font-semibold text-gray-900 truncate cursor-help text-left leading-relaxed"
              title={item.jobTitle}
            >
              {item.jobTitle}
            </div>
          </TableCell>
          <TableCell className="px-6 py-5 w-[140px] text-center">
            <div
              className="text-sm text-gray-700 truncate font-mono cursor-help text-center bg-gray-50 px-3 py-1 rounded-md border"
              title={item.jobCode}
            >
              {item.jobCode}
            </div>
          </TableCell>
          <TableCell className="px-6 py-5 w-[150px] text-center">
            <div
              className="text-sm text-gray-700 truncate cursor-help text-center font-medium"
              title={item.location}
            >
              {item.location}
            </div>
          </TableCell>
          <TableCell className="px-6 py-5 text-center w-[120px]">
            <span className="text-sm font-bold text-green-700 bg-green-50 px-3 py-1 rounded-md">
              {formatCurrency(item.currentSpent)}
            </span>
          </TableCell>
          <TableCell className="px-6 py-5 text-center w-[100px]">
            <span className="text-sm font-semibold text-gray-900">
              {item.clicks.toLocaleString()}
            </span>
          </TableCell>
          <TableCell className="px-6 py-5 text-center w-[100px]">
            <span className="text-sm font-semibold text-blue-700 bg-blue-50 px-3 py-1 rounded-md">
              {item.applies}
            </span>
          </TableCell>
          <TableCell className="px-6 py-5 text-center w-[120px]">
            <span className="text-sm font-semibold text-purple-700 bg-purple-50 px-3 py-1 rounded-md">
              {item.achievedCTAs}
            </span>
          </TableCell>
        </TableRow>
      ));
    }

    // Empty state
    return (
      <TableRow>
        <TableCell colSpan={7} className="px-8 py-16 text-center">
          <div className="text-gray-500">
            <div className="text-lg font-semibold mb-2">
              {searchTerm ? 'No results found' : 'No performance data available'}
            </div>
            <div className="text-sm font-medium">
              {getEmptyStateMessage()}
            </div>
          </div>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="bg-gradient-to-br from-gray-50 via-white to-blue-50 min-h-screen">
      {/* Header */}
      <div className="px-8 py-8 bg-gradient-to-r from-white via-blue-50 to-white border-b border-gray-200">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 tracking-tight bg-gradient-to-r from-gray-900 to-blue-800 bg-clip-text text-transparent">
              Campaign Performance Reports
            </h1>
            <p className="text-lg text-gray-600 mt-3 font-medium">Detailed analytics and insights for your campaign performance</p>
          </div>
        </div>

        {/* Date Range Picker */}
        <div className="mb-8 flex">
          <DateRangePicker
            startDate={fromDate}
            endDate={toDate}
            onDateChange={handleDateRangeChange}
          />
        </div>

        {/* Top Jobs Section */}
        {topJobsData.length > 0 && (
          <div className="mb-8 bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="px-8 py-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 tracking-tight">Top Performing Jobs</h2>
                  <p className="text-sm text-gray-600 mt-1 font-medium">Top {topJobsData.length} jobs by performance metrics</p>
                </div>
                <button
                  onClick={() => setIsTopJobsExpanded(!isTopJobsExpanded)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors duration-200 cursor-pointer"
                >
                  {isTopJobsExpanded ? (
                    <>
                      <ChevronUp className="h-4 w-4" />
                      Collapse
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4" />
                      Expand
                    </>
                  )}
                </button>
              </div>
            </div>
            {isTopJobsExpanded && (
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {topJobsData.map((job, index) => (
                    <div key={job.jobGuid} className="bg-gradient-to-br from-blue-50 to-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow duration-200">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-700 rounded-full text-sm font-bold">
                            {index + 1}
                          </span>
                          <div className="text-xs text-gray-500 font-mono bg-gray-100 px-2 py-1 rounded">
                            {job.jobCode}
                          </div>
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <h3 className="text-sm font-semibold text-gray-900 mb-2 line-clamp-2" title={job.jobTitle}>
                          {job.jobTitle}
                        </h3>
                        <p className="text-xs text-gray-600 mb-3" title={job.location}>
                          📍 {job.location}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="bg-green-50 p-3 rounded-lg">
                          <div className="text-green-600 font-medium">Spent</div>
                          <div className="text-green-800 font-bold text-sm">
                            {formatCurrency(job.totalClickCost)}
                          </div>
                        </div>
                        <div className="bg-blue-50 p-3 rounded-lg">
                          <div className="text-blue-600 font-medium">Clicks</div>
                          <div className="text-blue-800 font-bold text-sm">
                            {job.totalClicks.toLocaleString()}
                          </div>
                        </div>
                        <div className="bg-purple-50 p-3 rounded-lg">
                          <div className="text-purple-600 font-medium">Applies</div>
                          <div className="text-purple-800 font-bold text-sm">
                            {job.totalApplies.toLocaleString()}
                          </div>
                        </div>
                        <div className="bg-orange-50 p-3 rounded-lg">
                          <div className="text-orange-600 font-medium">CTA %</div>
                          <div className="text-orange-800 font-bold text-sm">
                            {job.totalClicks > 0 ? `${((job.validApplies / job.totalClicks) * 100).toFixed(1)}%` : '0%'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Section Title and Search */}
        <div className="flex items-center justify-between mb-8 bg-white px-8 py-6 rounded-xl shadow-sm border border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-gray-900 tracking-tight">Detailed Performance Data</h2>
            <p className="text-sm text-gray-600 mt-1 font-medium">Job-level performance metrics and analytics</p>
          </div>

          <div className="flex items-center gap-4">
            {/* Search */}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search jobs, codes, locations"
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="block w-96 pl-11 pr-4 py-3 border border-gray-300 rounded-lg text-sm bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium shadow-sm"
              />
            </div>
          </div>
        </div>

        {/* Performance Table */}
        <div className="overflow-hidden border border-gray-200 rounded-xl bg-white shadow-sm">
          <div className="overflow-x-auto">
            <Table className="min-w-full">
              <TableHeader>
                <TableRow className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                  <TableHead className="px-6 py-5 text-left w-[280px]">
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-700 tracking-wide">
                      Job Title
                    </div>
                  </TableHead>
                  <TableHead className="px-6 py-5 text-center w-[140px]">
                    <div className="flex items-center justify-center gap-2 text-sm font-bold text-gray-700 tracking-wide">
                      Job Code
                    </div>
                  </TableHead>
                  <TableHead className="px-6 py-5 text-center w-[150px]">
                    <div className="flex items-center justify-center gap-2 text-sm font-bold text-gray-700 tracking-wide">
                      Location
                    </div>
                  </TableHead>
                  <TableHead className="px-6 py-5 text-center w-[120px]">
                    <div className="flex items-center justify-center gap-2 text-sm font-bold text-gray-700 tracking-wide">
                      Current Spent
                    </div>
                  </TableHead>
                  <TableHead className="px-6 py-5 text-center w-[100px]">
                    <div className="flex items-center justify-center gap-2 text-sm font-bold text-gray-700 tracking-wide">
                      Clicks
                    </div>
                  </TableHead>
                  <TableHead className="px-6 py-5 text-center w-[100px]">
                    <div className="flex items-center justify-center gap-2 text-sm font-bold text-gray-700 tracking-wide">
                      Applies
                    </div>
                  </TableHead>
                  <TableHead className="px-6 py-5 text-center w-[120px]">
                    <div className="flex items-center justify-center gap-2 text-sm font-bold text-gray-700 tracking-wide">
                      Achieved CTAs
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="bg-white divide-y divide-gray-100">
                {renderTableRows()}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Enhanced Pagination */}
        {!isTableLoading && filteredData.length > 0 && (
          <div className="mt-8 bg-gradient-to-r from-white to-gray-50 border border-gray-200 rounded-xl shadow-sm p-6">
            <DataTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalRecords}
              pageSize={pageSize}
              onPageChange={goToPage}
              onPageSizeChange={handlePageSizeChange}
              itemName="performance records"
              pageSizeOptions={[10, 25, 50, 100]}
            />
          </div>
        )}
      </div>
    </div>
  );
};
