import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { useProgrammaticJobStatsData, useCampaign } from '../hooks/useCampaigns';
import type { ProgrammaticJobStatsResponse } from '../types';

interface ChartDataPoint {
  date: string;
  dailyApplies: number;
  dailyClicks: number;
  dailySpend: number;
}

interface CampaignChartProps {
  campaignId?: string;
  title?: string;
  height?: number;
  appliesColor?: string;
  clicksColor?: string;
  spendColor?: string;
  isLoading?: boolean;
}

export const CampaignChart: React.FC<CampaignChartProps> = ({
  campaignId,
  title = "Daily Applies, Clicks & Spend Trend",
  height = 320,
  appliesColor = "#f59e0b",
  clicksColor = "#3b82f6",
  spendColor = "#6b7280",
  isLoading = false
}) => {
  // State to track which lines are visible
  const [visibleLines, setVisibleLines] = React.useState({
    dailyApplies: true,
    dailyClicks: true,
    dailySpend: true
  });

  // Get programmatic job stats data if campaignId is provided
  const { data: jobStatsData } = useProgrammaticJobStatsData(campaignId || '');
  const typedJobStatsData = jobStatsData as ProgrammaticJobStatsResponse | undefined;

  // Get campaign data for currency information
  const { data: campaign } = useCampaign(campaignId || '');

  // Helper function to format currency for tooltips
  const formatCurrencyForTooltip = (amount: number) => {
    const currencySymbols: Record<string, string> = {
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'INR': '₹',
      'CAD': '$',
      'AUD': '$',
      'NZD': '$'
    };

    const currency = campaign?.currencyCode || 'USD';
    const symbol = currencySymbols[currency] || '$';
    return `${symbol}${amount}`;
  };

  // Helper function to format date for chart display
  const formatChartDate = (dateString: string) => {
    // Handle timezone-aware date formatting for chart labels
    const date = dateString.includes('T') || dateString.includes('Z') || dateString.includes('+') || dateString.includes('-', 10)
      ? new Date(dateString) // ISO string with timezone info
      : new Date(dateString + 'T00:00:00'); // Add time component to treat as local date

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC' // Force UTC to prevent timezone shifts for date-only values
    });
  };

  // Transform jobstats data for chart - only use real data or show empty chart with structure
  const getChartData = (): ChartDataPoint[] => {
    if (typedJobStatsData && typedJobStatsData.stats && typedJobStatsData.stats.length > 0) {
      // Sort by date to ensure proper chronological order
      const sortedStats = [...typedJobStatsData.stats].sort((a, b) =>
        new Date(a.activityDate).getTime() - new Date(b.activityDate).getTime()
      );

      return sortedStats.map(stat => ({
        date: formatChartDate(stat.activityDate),
        dailyApplies: stat.applyCount,
        dailyClicks: stat.clickCount,
        dailySpend: stat.grossCPC // Set spend to 0 as specified
      }));
    }

    // Return empty chart structure with axes when no data available
    return [
      { date: 'No Data', dailyApplies: 0, dailyClicks: 0, dailySpend: 0 }
    ];
  };

  const chartData = getChartData();

  // Calculate dynamic chart domains based on actual data
  const getChartDomains = () => {
    if (chartData.length === 0) {
      return {
        leftDomain: [0, 10] as [number, number],
        spendDomain: [0, 10] as [number, number]
      };
    }

    const appliesValues = chartData.map(d => d.dailyApplies);
    const clicksValues = chartData.map(d => d.dailyClicks);
    const spendValues = chartData.map(d => d.dailySpend);

    const appliesMin = Math.min(...appliesValues);
    const appliesMax = Math.max(...appliesValues);
    const clicksMin = Math.min(...clicksValues);
    const clicksMax = Math.max(...clicksValues);
    const spendMin = Math.min(...spendValues);
    const spendMax = Math.max(...spendValues);

    // Calculate combined domain for left axis (applies and clicks)
    const leftMin = Math.min(appliesMin, clicksMin);
    const leftMax = Math.max(appliesMax, clicksMax);
    const leftPadding = Math.max(1, (leftMax - leftMin) * 0.1);

    const spendPadding = Math.max(1, (spendMax - spendMin) * 0.1);

    return {
      leftDomain: [Math.max(0, leftMin - leftPadding), leftMax + leftPadding] as [number, number],
      spendDomain: [Math.max(0, spendMin - spendPadding), spendMax + spendPadding] as [number, number]
    };
  };

  const { leftDomain, spendDomain } = getChartDomains();

  // Handle legend click to toggle line visibility
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleLegendClick = (data: any) => {
    const dataKey = String(data.dataKey);
    if (!dataKey || dataKey === 'undefined') return;

    setVisibleLines(prev => {
      const newVisibleLines = {
        ...prev,
        [dataKey]: !prev[dataKey as keyof typeof prev]
      };

      // If all lines are hidden, show all lines
      const allHidden = !newVisibleLines.dailyApplies && !newVisibleLines.dailyClicks && !newVisibleLines.dailySpend;
      if (allHidden) {
        return {
          dailyApplies: true,
          dailyClicks: true,
          dailySpend: true
        };
      }

      return newVisibleLines;
    });
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="h-6 bg-gray-200 rounded animate-pulse w-64"></div>
        </div>
        <div style={{ height: height }} className="bg-gray-100 rounded animate-pulse flex items-center justify-center">
          <div className="text-gray-400">Loading chart...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {/* {showDateRangeSelector && (
          <select 
            value={selectedDateRange}
            onChange={(e) => handleDateRangeChange(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {dateRangeOptions.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        )} */}
      </div>

      <div style={{ height: `${height}px` }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#6b7280' }}
              label={{
                value: 'Date',
                position: 'insideBottom',
                offset: -5,
                style: { textAnchor: 'middle', fontSize: '12px', fill: '#6b7280' }
              }}
            />
            <YAxis
              yAxisId="left"
              orientation="left"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#6b7280' }}
              domain={leftDomain}
              tickFormatter={(value) => Number(value).toFixed(2)}
              label={{
                value: 'Count',
                angle: -90,
                position: 'insideLeft',
                style: { textAnchor: 'middle', fontSize: '12px', fill: '#6b7280' }
              }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#6b7280' }}
              domain={spendDomain}
              tickFormatter={(value) => Number(value).toFixed(2)}
              label={{
                value: `Spend (${campaign?.currencyCode || 'USD'})`,
                angle: -90,
                position: 'insideRight',
                style: { textAnchor: 'middle', fontSize: '12px', fill: '#6b7280' }
              }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                fontSize: '14px'
              }}
              labelStyle={{
                color: '#374151',
                fontWeight: '600',
                marginBottom: '4px'
              }}
              formatter={(value, name) => {
                // Only show tooltip data for visible lines
                if (name === 'Daily Applies' && !visibleLines.dailyApplies) return null;
                if (name === 'Daily Clicks' && !visibleLines.dailyClicks) return null;
                if (name === 'Daily Spend' && !visibleLines.dailySpend) return null;

                if (name === 'Daily Applies') {
                  return [value, 'Daily Applies'];
                } else if (name === 'Daily Clicks') {
                  return [value, 'Daily Clicks'];
                } else if (name === 'Daily Spend') {
                  return [formatCurrencyForTooltip(Number(value)), 'Daily Spend'];
                }
                return [value, name];
              }}
              labelFormatter={(label) => `Date: ${label}`}
            />
            <Legend
              onClick={handleLegendClick}
              wrapperStyle={{
                paddingTop: '20px',
                cursor: 'pointer'
              }}
              iconType="line"
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="dailyApplies"
              stroke={visibleLines.dailyApplies ? appliesColor : '#e5e7eb'}
              strokeWidth={visibleLines.dailyApplies ? 2 : 1}
              dot={{ fill: visibleLines.dailyApplies ? appliesColor : '#e5e7eb', strokeWidth: 2, r: visibleLines.dailyApplies ? 4 : 2 }}
              name="Daily Applies"
              hide={!visibleLines.dailyApplies}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="dailyClicks"
              stroke={visibleLines.dailyClicks ? clicksColor : '#e5e7eb'}
              strokeWidth={visibleLines.dailyClicks ? 2 : 1}
              dot={{ fill: visibleLines.dailyClicks ? clicksColor : '#e5e7eb', strokeWidth: 2, r: visibleLines.dailyClicks ? 4 : 2 }}
              name="Daily Clicks"
              hide={!visibleLines.dailyClicks}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="dailySpend"
              stroke={visibleLines.dailySpend ? spendColor : '#e5e7eb'}
              strokeWidth={visibleLines.dailySpend ? 2 : 1}
              dot={{ fill: visibleLines.dailySpend ? spendColor : '#e5e7eb', strokeWidth: 2, r: visibleLines.dailySpend ? 4 : 2 }}
              name="Daily Spend"
              hide={!visibleLines.dailySpend}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Helper text for interactive functionality */}
      <div className="mt-3 text-sm text-gray-500 text-center">
        Click the chart labels (Daily Applies, Daily Clicks, Daily Spend) to show or hide lines.
      </div>
    </div>
  );
};