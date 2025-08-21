import React, { useState, useRef, useEffect } from 'react';
import { Search, Filter, Plus, MoreHorizontal, ChevronDown, Pause, Edit, X, Calendar, Megaphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTablePagination } from '@/components/ui/data-table-pagination';
import { useNavigate } from '@tanstack/react-router';
import type { CampaignWithStats, Campaign, CampaignFilters } from '../types';
import { useDeleteCampaign, usePauseCampaign, getCampaignStatsByName } from '../hooks/useCampaigns';
//import { PaginatedClientFilter } from './PaginatedClientFilter';
import { useQueryClient } from '@tanstack/react-query';
import { PauseCampaignConfirmation } from './PauseCampaignConfirmation';
import { showErrorToast } from '@/lib/toast';
import { useFormState } from '@/contexts/FormStateContext'

interface CampaignTableProps {
  campaigns: CampaignWithStats[];
  searchTerm: string;
  onSearchChange: (value: string) => void;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  isLoading?: boolean;
  setFilters?: (filters: CampaignFilters) => void; // Optional prop to set filters
  dateRangeStart?: string;
  dateRangeEnd?: string;
  onDateRangeChange?: (startDate: string, endDate: string) => void;
  totalItems?: number; // Total items from server for pagination
  existingFilters?: CampaignFilters; // Current filters applied
  setSearchTerm?: (term: string) => void; // Optional prop to set search term
}

export const CampaignTable: React.FC<CampaignTableProps> = ({
  campaigns,
  searchTerm,
  onSearchChange,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isLoading,
  setFilters,
  dateRangeStart,
  dateRangeEnd,
  onDateRangeChange,
  totalItems,
  existingFilters,
  setSearchTerm
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const deleteCampaignMutation = useDeleteCampaign();
  const pauseCampaignMutation = usePauseCampaign();

  const [statusFilter, setStatusFilter] = useState<string>('All States');
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  // const [clientFilter, setClientFilter] = useState<string[]>([]);

  // Only fetch clients when client dropdown is opened to reduce API calls
  // Removed: using PaginatedClientFilter component now
  const [activeActionDropdown, setActiveActionDropdown] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(dateRangeStart || '');
  const [tempEndDate, setTempEndDate] = useState(dateRangeEnd || '');

  // Refs for dropdown containers
  const statusDropdownRef = useRef<HTMLDivElement>(null);
  const datePickerRef = useRef<HTMLDivElement>(null);
  const actionDropdownRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  // Pause campaign confirmation modal state
  const [showPauseConfirmation, setShowPauseConfirmation] = useState(false);
  const [isPausingCampaign, setIsPausingCampaign] = useState(false);
  const [campaignToPause, setCampaignToPause] = useState<CampaignWithStats | null>(null);
  const { setCampaignData } = useFormState()

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      // Close status dropdown if clicked outside
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(target)) {
        setShowStatusDropdown(false);
      }

      // Close action dropdown if clicked outside any of them
      const clickedInsideAnyActionDropdown = Object.values(actionDropdownRefs.current).some(ref =>
        ref?.contains(target)
      );

      if (!clickedInsideAnyActionDropdown && activeActionDropdown) {
        setActiveActionDropdown(null);
      }
    };

    // Add event listener
    document.addEventListener('mousedown', handleClickOutside);

    // Cleanup event listener
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeActionDropdown]);

  // Update temp dates when props change
  useEffect(() => {
    setTempStartDate(dateRangeStart || '');
    setTempEndDate(dateRangeEnd || '');
  }, [dateRangeStart, dateRangeEnd]);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
        setShowDatePicker(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowDatePicker(false);
      }
    };

    if (showDatePicker) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showDatePicker]);

  // Format date range for display - timezone independent
  const formatDateRange = (start: string, end: string) => {
    if (!start || !end) return 'Select Date Range';

    // Parse date strings as local dates to avoid timezone conversion issues
    // Split the date string (YYYY-MM-DD) and create date with local timezone
    const parseLocalDate = (dateStr: string) => {
      const [year, month, day] = dateStr.split('-').map(Number);
      return new Date(year, month - 1, day); // month is 0-indexed in Date constructor
    };

    const startDate = parseLocalDate(start);
    const endDate = parseLocalDate(end);
    const currentYear = new Date().getFullYear();

    // Format options based on whether the dates are in the current year
    const formatOptions: Intl.DateTimeFormatOptions = startDate.getFullYear() === currentYear && endDate.getFullYear() === currentYear
      ? { month: 'short', day: 'numeric' }
      : { month: 'short', day: 'numeric', year: 'numeric' };

    const startFormatted = startDate.toLocaleDateString('en-US', formatOptions);
    const endFormatted = endDate.toLocaleDateString('en-US', formatOptions);

    // If same date, show only once
    if (start === end) {
      return startFormatted;
    }

    return `${startFormatted} – ${endFormatted}`;
  };

  // Handle date range application
  const applyDateRange = () => {
    if (onDateRangeChange) {
      onDateRangeChange(tempStartDate, tempEndDate);
    }
    setShowDatePicker(false);
  };

  const cancelDateRange = () => {
    setTempStartDate(dateRangeStart || '');
    setTempEndDate(dateRangeEnd || '');
    setShowDatePicker(false);
  };

  // Date range shortcuts
  const getDateRangeShortcuts = () => {
    const now = new Date();

    // Helper function to format date to YYYY-MM-DD using local timezone
    const formatDate = (date: Date) => {
      // Use local timezone methods to avoid UTC conversion issues
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    // Helper function to get start of month in local timezone
    const getStartOfMonth = (year: number, month: number) => {
      // Create date string in YYYY-MM-DD format directly
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-01`;
      return dateStr;
    };

    // Helper function to get end of month in local timezone
    const getEndOfMonth = (year: number, month: number) => {
      // Get the last day of the month
      const lastDay = new Date(year, month + 1, 0).getDate();
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      return dateStr;
    };

    // Helper function to get today in local timezone
    const getToday = () => {
      return formatDate(now);
    };

    // Helper function to get start of week (Monday) - preserving local timezone
    const getStartOfWeek = (date: Date) => {
      const newDate = new Date(date);
      const day = newDate.getDay();
      const diff = newDate.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Monday start
      newDate.setDate(diff);
      return newDate;
    };

    // Helper function to get end of week (Sunday) - preserving local timezone
    const getEndOfWeek = (date: Date) => {
      const startOfWeek = getStartOfWeek(new Date(date));
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      return endOfWeek;
    };

    return [
      {
        label: 'This Week',
        getValue: () => {
          const startOfWeek = getStartOfWeek(new Date());
          const endOfWeek = getEndOfWeek(new Date());
          return { start: formatDate(startOfWeek), end: formatDate(endOfWeek) };
        }
      },
      {
        label: 'Last Week',
        getValue: () => {
          const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          const startOfWeek = getStartOfWeek(lastWeek);
          const endOfWeek = getEndOfWeek(lastWeek);
          return { start: formatDate(startOfWeek), end: formatDate(endOfWeek) };
        }
      },
      {
        label: 'This Month',
        getValue: () => {
          // Start of current month to today - using string-based approach to avoid timezone issues
          const startOfMonth = getStartOfMonth(now.getFullYear(), now.getMonth());
          const today = getToday();
          return { start: startOfMonth, end: today };
        }
      },
      {
        label: 'Last Month',
        getValue: () => {
          // Complete last month (first day to last day) - using string-based approach
          const lastMonthYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
          const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
          const startOfLastMonth = getStartOfMonth(lastMonthYear, lastMonth);
          const endOfLastMonth = getEndOfMonth(lastMonthYear, lastMonth);
          return { start: startOfLastMonth, end: endOfLastMonth };
        }
      }
    ];
  };

  const handleShortcutClick = (shortcut: { label: string; getValue: () => { start: string; end: string } }) => {
    const { start, end } = shortcut.getValue();
    setTempStartDate(start);
    setTempEndDate(end);
    // Auto-apply shortcut selection for better UX
    if (onDateRangeChange) {
      onDateRangeChange(start, end);
    }
    setShowDatePicker(false);
  };

  // Use useCampaignsWithStats hook with dynamic filters - only when filters are explicitly set

  const statusOptions = [
    'All States',
    'Active',
    'In Review',
    'Paused'
  ];

  // Generate client options from clients query and sort by name (case-insensitive)
  // Removed: clientOptions now handled by PaginatedClientFilter component

  const handleCampaignClick = (campaignId: string) => {
    // Navigate to campaign overview
    navigate({ to: '/campaignOverview/$id', params: { id: campaignId } });
  };

  const getStatusBadge = (status: CampaignWithStats['status']) => {
    const statusStyles = {
      'Active': 'bg-green-100 text-green-800',
      'Review': 'bg-yellow-100 text-yellow-800',
      'InActive': 'bg-red-100 text-red-800',
      'Paused': 'bg-red-100 text-red-800',
      'Completed': 'bg-blue-100 text-blue-800',
      'Pending': 'bg-orange-100 text-orange-800',
    };

    const statusLabels = {
      'Active': 'Active',
      'Review': 'In Review',
      'InActive': 'Paused',
      'Paused': 'Paused',
      'Completed': 'Completed',
      'Pending': 'Pending',
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded ${statusStyles[status] || 'bg-gray-100 text-gray-800'}`}>
        {statusLabels[status] || status}
      </span>
    );
  };

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Ongoing';

    // Handle both ISO datetime strings and simple date strings
    let datePart: string;
    
    if (dateString.includes('T')) {
      // Extract date part from ISO datetime string (e.g., "2025-08-14T00:00:00Z" -> "2025-08-14")
      datePart = dateString.split('T')[0];
    } else {
      // Already a simple date string (e.g., "2025-08-14")
      datePart = dateString;
    }

    // Parse date string as local date to avoid timezone conversion issues
    // Split the date string (YYYY-MM-DD) and create date with local timezone
    const [year, month, day] = datePart.split('-').map(Number);
    
    // Validate the parsed values
    if (isNaN(year) || isNaN(month) || isNaN(day)) {
      console.warn('Invalid date format received:', dateString);
      return 'Invalid Date';
    }
    
    const localDate = new Date(year, month - 1, day); // month is 0-indexed in Date constructor

    return localDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  // Filter campaigns based on search term, status, and client - DISABLED for real-time filtering
  // Only use the campaigns passed from parent component (server-side filtering and pagination)
  const filteredCampaigns = campaigns; // No client-side filtering

  // Use campaigns directly since pagination is handled server-side
  const paginatedCampaigns = filteredCampaigns;

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchTerm.trim()) {
      const filters: CampaignFilters = {
        ...existingFilters,
        client: searchTerm.trim(),
      };
      if (setFilters) {
        setFilters(filters);
      }
      setHasSearched(true);
    }
  };

  const handleClearSearch = () => {
    onSearchChange(''); // Clear the search term (set to empty string, equivalent to null)
    setHasSearched(false); // Reset search state
    // Call the api/CentriqCampaign/search API with empty search term
    if (setFilters) {
      setFilters({  ...existingFilters,client: '' }); // This should trigger the search API call with empty client parameter
    }
  };

  // Function to handle Apply button click using useCampaignsWithStats
  // const handleApplyClientFilter = () => {
  //   if (clientFilter.length > 0) {
  //     // Create filters for useCampaignsWithStats
  //     // For now, we'll use the client names directly
  //     // In future, we could optimize by getting client IDs
  //     const filters: CampaignFilters = {
  //       ...existingFilters,
  //        clientNames: clientFilter,
  //     };

  //     // Trigger useCampaignsWithStats hook with client filters
  //     if (setFilters) {
  //       setFilters(filters);
  //     }
  //   } else {
  //     // Clear filters if no specific clients selected
  //     if (setFilters) {
  //       setFilters({ client: '' });
  //     }
  //   }
  // };

  // Function to handle Clear button click
  // const handleClearClientFilter = () => {
  //   setClientFilter([]);

  //   // Clear filters in parent component
  //   if (setFilters) {
  //     const restFilters = { ...(existingFilters || {}) };
  //    delete restFilters.clientNames;
  //    setFilters(restFilters);
  //   }
  // };

  // Function to handle status filter selection
  const handleStatusFilterSelect = (selectedStatus: string) => {
    setStatusFilter(selectedStatus);
    setShowStatusDropdown(false);

    // Apply status filter
    if (setFilters) {
      if (selectedStatus === 'All States') {
        // Clear status filter but keep other filters
        const restFilters = { ...(existingFilters || {}) };
        delete restFilters.status;
        setFilters(restFilters);
      } else {
        // Map display names to actual status values that the backend expects
        const statusMap: Record<string, Campaign['status']> = {
          'Active': 'Active',
          'In Review': 'Review',
          'Paused': 'InActive'  // Frontend shows "Paused" but backend expects "InActive"
        };

        const mappedStatus = statusMap[selectedStatus];
        if (mappedStatus) {
          const filters: CampaignFilters = {
            ...existingFilters,
            status: mappedStatus,
          };
          setFilters(filters);
        }
      }
    }
  };

  // Render empty state when no campaigns exist (not loading and no campaigns)
  if (!isLoading && paginatedCampaigns.length === 0) {
    return (
      <>
        {/* Search and Filters */}
        <div className="px-4 sm:px-6 py-4">
          <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
              {/* Search Input */}
              <div className="relative flex-shrink-0 w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search campaigns"
                  value={searchTerm}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onKeyDown={handleSearchKeyPress}
                  className="pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full transition-all duration-200 placeholder:text-gray-500 placeholder:font-normal"
                />
                {hasSearched && searchTerm && (
                  <button
                    onClick={handleClearSearch}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    type="button"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Client Filter Dropdown */}
              {/* <div className="flex-shrink-0 w-full sm:w-auto">
                <PaginatedClientFilter
                  selectedClients={clientFilter}
                  onClientFilterChange={setClientFilter}
                  onApplyFilter={handleApplyClientFilter}
                  onClearFilter={handleClearClientFilter}
                />
              </div> */}

              {/* Status Filter Dropdown */}
              <div className="relative flex-shrink-0 w-full sm:w-auto" ref={statusDropdownRef}>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-gray-600 flex items-center gap-2 w-full sm:w-[200px] justify-between cursor-pointer transition-all duration-200 hover:border-blue-300 hover:bg-blue-50"
                  onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Filter className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">
                      {statusFilter === 'All States' ? 'Filter by status' : statusFilter}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 flex-shrink-0" />
                </Button>

                {showStatusDropdown && (
                  <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-[100] min-w-[180px] w-full max-w-[250px] animate-in fade-in-0 zoom-in-95 duration-200">
                    {statusOptions.map((option) => (
                      <button
                        key={option}
                        onClick={() => handleStatusFilterSelect(option)}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg transition-colors duration-150 ${statusFilter === option ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-700'
                          }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Date Range Picker */}
              {onDateRangeChange && dateRangeStart && dateRangeEnd && (
                <div className="relative flex-shrink-0 w-full sm:w-auto" ref={datePickerRef}>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-gray-600 flex items-center gap-2 w-full sm:w-[280px] justify-between cursor-pointer transition-all duration-200 hover:border-blue-300 hover:bg-blue-50"
                    onClick={() => setShowDatePicker(!showDatePicker)}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <Calendar className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">
                        {formatDateRange(dateRangeStart, dateRangeEnd)}
                      </span>
                    </div>
                    <ChevronDown className="w-4 h-4 flex-shrink-0" />
                  </Button>

                  {showDatePicker && (
                    <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl p-6 z-[100] w-full min-w-[400px] max-w-[450px] animate-in fade-in-0 zoom-in-95 duration-200">
                      {/* Date Range Shortcuts */}
                      <div className="mb-6">
                        <h3 className="text-sm font-semibold text-gray-800 mb-3">Quick Select</h3>
                        <div className="grid grid-cols-2 gap-3">
                          {getDateRangeShortcuts().map((shortcut) => (
                            <button
                              key={shortcut.label}
                              type="button"
                              onClick={() => handleShortcutClick(shortcut)}
                              className="px-4 py-2.5 text-sm font-medium border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 text-gray-700 hover:text-blue-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                              {shortcut.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Divider */}
                      <div className="border-t border-gray-100 mb-6"></div>

                      {/* Custom Date Inputs */}
                      <div className="mb-6">
                        <h3 className="text-sm font-semibold text-gray-800 mb-3">Custom Range</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label htmlFor="start-date" className="block text-xs font-medium text-gray-600 mb-2">Start Date</label>
                            <input
                              id="start-date"
                              type="date"
                              value={tempStartDate}
                              onChange={(e) => setTempStartDate(e.target.value)}
                              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            />
                          </div>
                          <div>
                            <label htmlFor="end-date" className="block text-xs font-medium text-gray-600 mb-2">End Date</label>
                            <input
                              id="end-date"
                              type="date"
                              value={tempEndDate}
                              onChange={(e) => setTempEndDate(e.target.value)}
                              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row justify-end gap-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="cursor-pointer px-4 py-2 hover:bg-gray-50 transition-colors order-2 sm:order-1"
                          onClick={cancelDateRange}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={applyDateRange}
                          className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer px-4 py-2 transition-colors order-1 sm:order-2"
                        >
                          Apply
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Create Campaign Button */}
            <div className="flex-shrink-0 w-full xl:w-auto">
              <Button
                onClick={() => { navigate({ to: '/campaign-setup' }); setCampaignData({}); }}
                className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer whitespace-nowrap w-full xl:w-auto justify-center transition-all duration-200 hover:shadow-lg focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create New Campaign
              </Button>
            </div>
          </div>
        </div>

        {/* Empty State - Centered */}
        <div className="flex flex-col items-center justify-center py-20 px-6">
          <div className="flex flex-col items-center space-y-6 max-w-md text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
              <Megaphone className="w-10 h-10 text-gray-400" />
            </div>
            <div className="text-gray-500">
              <div className="text-xl font-semibold mb-3 text-gray-700">
                {existingFilters ? 'No campaigns found' : 'No campaigns created yet'}
              </div>
              <div className="text-gray-600 leading-relaxed">
                {existingFilters
                  ? 'Try adjusting your search terms or filters to find campaigns.'
                  : 'Start your first campaign to connect with your target audience.'
                }
              </div>
               <div className="text-gray-600 leading-relaxed">
                    {existingFilters && (
                      <Button
                        size="sm"
                        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-all duration-200 hover:shadow-lg"
                        onClick={() => {
                          if (setFilters) setFilters({});
                          // if (setClientFilter) setClientFilter([]);
                          if (setStatusFilter) setStatusFilter('All States');
                          if (setSearchTerm) setSearchTerm('');
                        }}
                      >
                        Clear filters
                      </Button>
                    )}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  const handleActionClick = (campaignId: string, action: 'edit' | 'InActive' | 'view' | 'duplicate' | 'delete') => {
    const campaign = campaigns.find(c => c.id === campaignId);

    // Close dropdown immediately
    setActiveActionDropdown(null);

    switch (action) {
      case 'edit':
        navigate({ to: '/campaign-setup', search: { campaignId: campaignId } });
        break;
      case 'InActive':
        if (campaign) {
          setCampaignToPause(campaign);
          setShowPauseConfirmation(true);
        }
        break;
      case 'view':
        handleCampaignClick(campaignId);
        break;
      case 'duplicate':
        // TODO: Implement duplicate campaign logic
        break;
      case 'delete':
        if (campaign && window.confirm(`Are you sure you want to delete campaign "${campaign.name}"? This action cannot be undone.`)) {
          deleteCampaignMutation.mutate(campaignId);
        }
        break;
    }
  };

  const handleConfirmPause = async () => {
    if (!campaignToPause) {
      return;
    }

    try {
      setIsPausingCampaign(true);
      // Trigger pause immediately; onSuccess in usePauseCampaign updates core caches
      await pauseCampaignMutation.mutateAsync(campaignToPause);

      // Invalidate any aggregated views so they refetch fresh data
      queryClient.invalidateQueries({ queryKey: ['campaignsWithStats'] });
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      setShowPauseConfirmation(false);
      setCampaignToPause(null);
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : 'Failed to pause campaign');
    } finally {
      setIsPausingCampaign(false);
    }
  };

  const handleCancelPause = () => {
    setShowPauseConfirmation(false);
    setCampaignToPause(null);
  };

  return (
    <>
      {/* Data Table Section */}
      {/* <div className="mb-4 flex">
        <h2 className="text-lg font-semibold text-gray-900">Data Table</h2>
      </div> */}

      {/* Data Table Card */}
      <div className="">
        {/* Search and Filters */}
        <div className="px-4 sm:px-6 py-4">
          <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
              {/* Search Input */}
              <div className="relative flex-shrink-0 w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search campaigns"
                  value={searchTerm}
                  onChange={(e) => {
                    const val = e.target.value;
                    onSearchChange(val);
                    // If user manually cleared the field and a search had been performed, auto-reset filters & refetch
                    if (hasSearched && val.trim() === '') {
                      // replicate handleClearSearch side-effects
                      if (setFilters) {
                        setFilters({  ...existingFilters, client: '' });
                      }
                      // Reset internal searched flag
                      setHasSearched(false);
                    }
                  }}
                  onKeyDown={handleSearchKeyPress} // Add onKeyDown handler
                  className="pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full transition-all duration-200 placeholder:text-gray-500 placeholder:font-normal"
                />
                {hasSearched && searchTerm && (
                  <button
                    onClick={handleClearSearch}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    type="button"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Client Filter Dropdown */}
              {/* <div className="flex-shrink-0 w-full sm:w-auto">
                <PaginatedClientFilter
                  selectedClients={clientFilter}
                  onClientFilterChange={setClientFilter}
                  onApplyFilter={handleApplyClientFilter}
                  onClearFilter={handleClearClientFilter}
                />
              </div> */}

              {/* Status Filter Dropdown */}
              <div className="relative flex-shrink-0 w-full sm:w-auto" ref={statusDropdownRef}>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-gray-600 flex items-center gap-2 w-full sm:w-[200px] justify-between cursor-pointer transition-all duration-200 hover:border-blue-300 hover:bg-blue-50"
                  onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Filter className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">
                      {statusFilter === 'All States' ? 'Filter by status' : statusFilter}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 flex-shrink-0" />
                </Button>

                {showStatusDropdown && (
                  <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-[100] min-w-[180px] w-full max-w-[250px] animate-in fade-in-0 zoom-in-95 duration-200">
                    {statusOptions.map((option) => (
                      <button
                        key={option}
                        onClick={() => handleStatusFilterSelect(option)}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg transition-colors duration-150 ${statusFilter === option ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-700'
                          }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Date Range Picker */}
              {onDateRangeChange && dateRangeStart && dateRangeEnd && (
                <div className="relative flex-shrink-0 w-full sm:w-auto" ref={datePickerRef}>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-gray-600 flex items-center gap-2 w-full sm:w-[280px] justify-between cursor-pointer transition-all duration-200 hover:border-blue-300 hover:bg-blue-50"
                    onClick={() => setShowDatePicker(!showDatePicker)}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <Calendar className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">
                        {formatDateRange(dateRangeStart, dateRangeEnd)}
                      </span>
                    </div>
                    <ChevronDown className="w-4 h-4 flex-shrink-0" />
                  </Button>

                  {showDatePicker && (
                    <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl p-6 z-[100] w-full min-w-[400px] max-w-[450px] animate-in fade-in-0 zoom-in-95 duration-200">
                      {/* Date Range Shortcuts */}
                      <div className="mb-6">
                        <h3 className="text-sm font-semibold text-gray-800 mb-3">Quick Select</h3>
                        <div className="grid grid-cols-2 gap-3">
                          {getDateRangeShortcuts().map((shortcut) => (
                            <button
                              key={shortcut.label}
                              type="button"
                              onClick={() => handleShortcutClick(shortcut)}
                              className="px-4 py-2.5 text-sm font-medium border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 text-gray-700 hover:text-blue-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                              {shortcut.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Divider */}
                      <div className="border-t border-gray-100 mb-6"></div>

                      {/* Custom Date Inputs */}
                      <div className="mb-6">
                        <h3 className="text-sm font-semibold text-gray-800 mb-3">Custom Range</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label htmlFor="start-date" className="block text-xs font-medium text-gray-600 mb-2">Start Date</label>
                            <input
                              id="start-date"
                              type="date"
                              value={tempStartDate}
                              onChange={(e) => setTempStartDate(e.target.value)}
                              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            />
                          </div>
                          <div>
                            <label htmlFor="end-date" className="block text-xs font-medium text-gray-600 mb-2">End Date</label>
                            <input
                              id="end-date"
                              type="date"
                              value={tempEndDate}
                              onChange={(e) => setTempEndDate(e.target.value)}
                              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row justify-end gap-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="cursor-pointer px-4 py-2 hover:bg-gray-50 transition-colors order-2 sm:order-1"
                          onClick={cancelDateRange}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={applyDateRange}
                          className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer px-4 py-2 transition-colors order-1 sm:order-2"
                        >
                          Apply
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Create Campaign Button */}
            <div className="flex-shrink-0 w-full xl:w-auto">
              <Button
                onClick={() => { navigate({ to: '/campaign-setup' }); setCampaignData({}); }}
                className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer whitespace-nowrap w-full xl:w-auto justify-center transition-all duration-200 hover:shadow-lg focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create New Campaign
              </Button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 min-w-[1200px]">
            <table className="w-full table-fixed">
              <colgroup>
                <col className="w-[220px]" />
                <col className="w-[160px]" />
                <col className="w-[130px]" />
                <col className="w-[200px]" />
                <col className="w-[140px]" />
                <col className="w-[90px]" />
                <col className="w-[90px]" />
                <col className="w-[90px]" />
                <col className="w-[90px]" />
                <col className="w-[90px]" />
                <col className="w-[110px]" />
                <col className="w-[110px]" />
                <col className="w-[110px]" />
                <col className="w-[100px]" />
              </colgroup>
              <thead
                className="bg-gray-100 border-b-4 border-gray-400 shadow-sm"
              >
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Campaign Name
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Client Name
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Campaign Window
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Current Spend
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Clicks
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Applies
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    CPC
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    CPA
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    CTA%
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Bot Clicks
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Invalid Clicks
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Latent Clicks
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoading ? (
                  // Show skeleton rows while loading
                  Array.from({ length: pageSize }).map((_, index) => (
                    <tr key={`skeleton-${index}`} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-6 bg-gray-200 rounded-full animate-pulse w-16"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="flex flex-col">
                          <div className="h-4 bg-gray-200 rounded animate-pulse w-16 mb-1"></div>
                          <div className="w-full max-w-[120px]">
                            <div className="h-3 bg-gray-200 rounded animate-pulse w-12 mb-1"></div>
                            <div className="w-full bg-gray-200 rounded-full h-2 animate-pulse"></div>
                            <div className="h-3 bg-gray-200 rounded animate-pulse w-8 mt-1"></div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="w-8 h-8 bg-gray-200 rounded animate-pulse"></div>
                      </td>
                    </tr>
                  ))
                ) : (
                  paginatedCampaigns.map((campaign, index) => {
                    const campaignStats = getCampaignStatsByName(queryClient, campaign.name) as Record<string, unknown> | null;
                    return (
                      <tr
                        key={campaign.id}
                        className="hover:bg-gray-50 cursor-pointer"
                        onClick={() => handleCampaignClick(campaign.id)}
                      >
                        <td className="px-6 py-4 text-left">
                          <div className="break-words">
                            <div className="text-sm font-normal text-gray-900 break-words" title={campaign.name}>{campaign.name}</div>
                            <div className="text-xs text-gray-500 break-words" title={campaign.description}>{campaign.description}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-left">
                          <div className="text-sm font-normal text-gray-900 break-words" title={campaign.clientName}>
                            {campaign.clientName || '-'}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-left">
                          {getStatusBadge(campaign.status)}
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-gray-900 break-words text-left">
                          {formatDate(campaign.startDate)} - {formatDate(campaign.endDate)}
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-gray-900 text-left">
                          <div className="flex flex-col">
                            <div className="mb-1 text-left">
                              {formatCurrency(Number(campaignStats?.spent || 0), campaign.currencyCode)}
                            </div>
                            <div className="w-full max-w-[120px]">
                              <div className="flex justify-start text-xs text-gray-500 mb-1">
                                <span>{formatCurrency(campaign.budget || 0, campaign.currencyCode)}</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full transition-all duration-300 ${((Number(campaignStats?.spent || 0) / (campaign.budget || 1)) * 100) >= 90
                                    ? 'bg-red-500'
                                    : ((Number(campaignStats?.spent || 0) / (campaign.budget || 1)) * 100) >= 75
                                      ? 'bg-yellow-500'
                                      : 'bg-green-500'
                                    }`}
                                  style={{
                                    width: `${Math.min(((Number(campaignStats?.spent || 0) / (campaign.budget || 1)) * 100), 100)}%`
                                  }}
                                ></div>
                              </div>
                              <div className="text-xs text-gray-500 mt-1 text-left">
                                {((Number(campaignStats?.spent || 0) / (campaign.budget || 1)) * 100).toFixed(0)}%
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-gray-900 text-left">
                          {Number(campaignStats?.clicks || 0).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-gray-900 text-left">
                          {Number(campaignStats?.applies || 0).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-gray-900 text-left">
                          {formatCurrency(Number(campaignStats?.cpc || 0), campaign.currencyCode)}
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-gray-900 text-left">
                          {formatCurrency(Number(campaignStats?.cpa || 0), campaign.currencyCode)}
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-gray-900 text-left">
                          {campaignStats?.cta || campaignStats?.conversionRate || campaign.conversionRate ? `${Number(campaignStats?.cta || campaignStats?.conversionRate || campaign.conversionRate || 0).toFixed(1)}%` : '0.0%'}
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-gray-900 text-left">
                          {Number(campaignStats?.botClicks || 0).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-gray-900 text-left">
                          {Number(campaignStats?.invalidClicks || 0).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-sm font-normal text-gray-900 text-left">
                          {Number(campaignStats?.latentClicks || 0).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-left" onClick={(e) => e.stopPropagation()}>
                          <div
                            className="relative"
                            ref={(el) => {
                              if (el) {
                                actionDropdownRefs.current[campaign.id] = el;
                              }
                            }}
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 cursor-pointer"
                              data-campaign-id={campaign.id}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();

                                if (activeActionDropdown === campaign.id) {
                                  setActiveActionDropdown(null);
                                } else {
                                  setActiveActionDropdown(campaign.id);
                                }
                              }}
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>

                            {activeActionDropdown === campaign.id && (
                              <div
                                className="absolute bg-white border border-gray-200 rounded-lg shadow-xl min-w-[120px] z-[9999]"
                                style={{
                                  right: '0',
                                  ...(index >= paginatedCampaigns.length - 2
                                    ? { bottom: '100%', marginBottom: '4px' }
                                    : { top: '100%', marginTop: '4px' }
                                  )
                                }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleActionClick(campaign.id, 'edit');
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 first:rounded-t-lg transition-colors duration-150 cursor-pointer select-none active:bg-blue-100"
                                >
                                  <Edit className="w-4 h-4" />
                                  Edit
                                </div>

                                <div
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if (campaign.status !== 'InActive' && campaign.status !== 'Review') {
                                      handleActionClick(campaign.id, 'InActive');
                                    }
                                  }}
                                  className={`w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors duration-150 select-none ${campaign.status === 'InActive' || campaign.status === 'Review'
                                      ? 'text-gray-400 cursor-not-allowed'
                                      : 'text-gray-700 hover:bg-orange-50 hover:text-orange-700 cursor-pointer active:bg-orange-100'
                                    }`}
                                >
                                  <Pause className="w-4 h-4" />
                                  Pause
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        <DataTablePagination
          currentPage={currentPage}
          totalPages={Math.ceil((totalItems || campaigns.length) / pageSize)}
          totalItems={totalItems || campaigns.length}
          pageSize={pageSize}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          itemName="campaigns"
        />
      </div>

      {/* Pause Campaign Confirmation Modal */}
      <PauseCampaignConfirmation
        isOpen={showPauseConfirmation}
        onClose={handleCancelPause}
        onConfirm={handleConfirmPause}
        isLoading={isPausingCampaign}
      />
    </>
  );
};