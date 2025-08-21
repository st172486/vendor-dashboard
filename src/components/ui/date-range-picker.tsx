import React, { useState, useRef, useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { Button } from './button';

interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onDateChange: (startDate: string, endDate: string) => void;
  className?: string;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  startDate,
  endDate,
  onDateChange,
  className = ""
}) => {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(startDate);
  const [tempEndDate, setTempEndDate] = useState(endDate);
  const datePickerRef = useRef<HTMLDivElement>(null);

  // Update temp dates when props change
  useEffect(() => {
    setTempStartDate(startDate);
    setTempEndDate(endDate);
  }, [startDate, endDate]);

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

  const formatDateRange = (start: string, end: string) => {
    // Handle timezone-aware date formatting for date range display
    const parseDate = (dateString: string) => {
      // If the dateString includes timezone info, use it as-is
      // Otherwise, treat it as a local date to avoid timezone shifts
      return dateString.includes('T') || dateString.includes('Z') || dateString.includes('+') || dateString.includes('-', 10)
        ? new Date(dateString) // ISO string with timezone info
        : new Date(dateString + 'T00:00:00'); // Add time component to treat as local date
    };

    const startDate = parseDate(start);
    const endDate = parseDate(end);
    const currentYear = new Date().getFullYear();

    // Format options based on whether the dates are in the current year
    // Use UTC timezone to prevent date shifts for date-only values
    const formatOptions: Intl.DateTimeFormatOptions = startDate.getFullYear() === currentYear && endDate.getFullYear() === currentYear
      ? { month: 'short', day: 'numeric' }
      : { month: 'short', day: 'numeric', year: 'numeric' };

    // Use browser's locale for formatting
    const locale = navigator.language || 'en-US';
    const startFormatted = startDate.toLocaleDateString(locale, formatOptions);
    const endFormatted = endDate.toLocaleDateString(locale, formatOptions);

    // If same date, show only once
    if (start === end) {
      return startFormatted;
    }

    return `${startFormatted} – ${endFormatted}`;
  };

  const handleTempDateChange = (type: 'start' | 'end', value: string) => {
    if (type === 'start') {
      setTempStartDate(value);
    } else {
      setTempEndDate(value);
    }
  };

  const applyDateRange = () => {
    onDateChange(tempStartDate, tempEndDate);
    setShowDatePicker(false);
  };

  const cancelDateRange = () => {
    setTempStartDate(startDate);
    setTempEndDate(endDate);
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
      // Create date string in YYYY-MM-DD format and parse it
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
    onDateChange(start, end);
    setShowDatePicker(false);
  };

  return (
    <div className={`relative ${className}`} ref={datePickerRef}>
      <button
        type="button"
        className="flex items-center justify-between gap-3 bg-white px-4 py-3 rounded-lg border border-gray-300 cursor-pointer hover:border-blue-400 hover:shadow-sm transition-all duration-200 w-full text-left focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        onClick={() => setShowDatePicker(!showDatePicker)}
      >
        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-blue-600" />
          <span className="text-sm font-medium text-gray-800">{formatDateRange(startDate, endDate)}</span>
        </div>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${showDatePicker ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>      {/* Date Picker Dropdown */}
      {showDatePicker && (
        <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl p-6 z-50 min-w-[400px] animate-in fade-in-0 zoom-in-95 duration-200">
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
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="start-date" className="block text-xs font-medium text-gray-600 mb-2">Start Date</label>
                <input
                  id="start-date"
                  type="date"
                  value={tempStartDate}
                  onChange={(e) => handleTempDateChange('start', e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                />
              </div>
              <div>
                <label htmlFor="end-date" className="block text-xs font-medium text-gray-600 mb-2">End Date</label>
                <input
                  id="end-date"
                  type="date"
                  value={tempEndDate}
                  onChange={(e) => handleTempDateChange('end', e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                />
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer px-4 py-2 hover:bg-gray-50 transition-colors"
              onClick={cancelDateRange}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={applyDateRange}
              className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer px-4 py-2 transition-colors"
            >
              Apply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};