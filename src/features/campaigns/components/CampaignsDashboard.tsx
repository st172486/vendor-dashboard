import { useState, useEffect, useRef } from 'react';
import { CampaignTable } from './CampaignTable';
import { useCampaignsWithStats, clearOngoingRequests } from '../hooks/useCampaigns';
import type { CampaignFilters } from '../types';
import { showCampaignErrorToast } from '@/lib/toast';
import { SmartApiError } from '@/components/common/error';
import { useQueryClient } from '@tanstack/react-query';

export const CampaignsDashboard = () => {
  // Helper function to get first day of current month for MTD stats
  const getFirstDayOfCurrentMonth = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth(); // 0-based (0 = January, 11 = December)

    // Format as YYYY-MM-DD
    const formattedDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    return formattedDate;
  };

  // Helper function to get today's date for MTD stats
  const getCurrentDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = today.getDate();

    // Format as YYYY-MM-DD
    const formattedDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return formattedDate;
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Track if we've already invalidated cache on mount to prevent infinite calls
  const hasInvalidatedOnMount = useRef(false);

  // MTD date range for campaign stats - always first day of current month to current date
  const [filters, setFilters] = useState<CampaignFilters>({
    dateRange: {
      start: new Date(getFirstDayOfCurrentMonth()),
      end: new Date(getCurrentDate())
    }
  });

  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useCampaignsWithStats(filters, currentPage, pageSize);

  // Ensure fresh data on page load/redirect - invalidate cache and refetch on mount (only once)
  useEffect(() => {
    if (!hasInvalidatedOnMount.current) {
      // Clear all campaign-related cache
      queryClient.removeQueries({ queryKey: ['campaigns'] });
      queryClient.removeQueries({ queryKey: ['campaignsWithStats'] });
      queryClient.removeQueries({ queryKey: ['campaignStats'] });
      
      // Force refetch fresh data
      refetch();
      
      hasInvalidatedOnMount.current = true;
    }
  }, [queryClient, refetch]); // Include refetch in dependencies

  // Show toast when there's an error
  useEffect(() => {
    if (error) {
      showCampaignErrorToast('loadCampaigns');
    }
  }, [error]);

  // Handle date range change from the date picker
  const handleDateRangeChange = (startDate: string, endDate: string) => {
    // Clear ongoing requests to ensure fresh data
    clearOngoingRequests();

    // Clear query cache for campaigns to force refetch
    queryClient.removeQueries({ queryKey: ['campaignsWithStats'] });

    setFilters(prevFilters => ({
      ...prevFilters,
      dateRange: {
        start: new Date(startDate),
        end: new Date(endDate)
      }
    }));
    setCurrentPage(1); // Reset to first page when date range changes
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1); // Reset to first page when search changes
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page
  };

  const handleRetry = () => {
    // Clear cache and trigger a re-fetch
    queryClient.removeQueries({ queryKey: ['campaigns'] });
    queryClient.removeQueries({ queryKey: ['campaignsWithStats'] });
    queryClient.removeQueries({ queryKey: ['campaignStats'] });
    window.location.reload();
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full">
          <SmartApiError
            error={error}
            onRetry={handleRetry}
            customMessage="Failed to load campaigns. Please try again."
            showGoHome={true}
            homePath="/dashboard"
          />
        </div>
      </div>
    );
  }

  const campaigns = data?.campaigns || [];

  return (
    <div className="min-h-screen page-transition" style={{ backgroundColor: 'rgb(241, 242, 244)' }}>
      {/* Main Content */}
      <div className="px-6 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Page Header - Dashboard breadcrumb and title */}
          <div className="mb-6">
            <div className="flex gap-2 text-sm text-gray-500 mb-2">
              <span>Dashboard</span>
              <span>›</span>
            </div>
            <h1 className="text-2xl font-semibold text-gray-900 mb-4 flex">Campaigns Dashboard 111</h1>
          </div>

          {/* Campaign Table */}
          <CampaignTable
            campaigns={campaigns}
            searchTerm={searchTerm}
            onSearchChange={handleSearchChange}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            isLoading={isLoading}
            setFilters={setFilters}
            dateRangeStart={filters.dateRange?.start ? filters.dateRange.start.toISOString().split('T')[0] : getFirstDayOfCurrentMonth()}
            dateRangeEnd={filters.dateRange?.end ? filters.dateRange.end.toISOString().split('T')[0] : getCurrentDate()}
            onDateRangeChange={handleDateRangeChange}
            totalItems={data?.total}
            existingFilters={filters}
            setSearchTerm={setSearchTerm}
          />
        </div>
      </div>
    </div>
  );
};