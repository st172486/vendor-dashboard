import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { useProgrammaticJobStatsData, useCampaign } from '../hooks/useCampaigns';
import type { ProgrammaticJobStatsResponse } from '../types';

interface CampaignMetricsProps {
  campaignId?: string;
  isLoading?: boolean;
  // Remove fallback props - only use jobstats data or zero
}

export const CampaignMetrics: React.FC<CampaignMetricsProps> = ({
  campaignId,
  isLoading = false
}) => {
  // Get programmatic job stats data if campaignId is provided
  const { data: jobStatsData } = useProgrammaticJobStatsData(campaignId || '');
  const typedJobStatsData = jobStatsData as ProgrammaticJobStatsResponse | undefined;

  // Get campaign data to access currency information
  const { data: campaign } = useCampaign(campaignId || '');

  // Use jobstats data if available, otherwise use zero
  const totalSpend = typedJobStatsData?.spent ?? 0;
  const achievedCTAs = typedJobStatsData?.cta ?? 0;
  const averageCPA = typedJobStatsData?.cpa ?? 0;
  const totalApply = typedJobStatsData?.applies??0; // Use 0 for Total Apply as specified
  const stats = typedJobStatsData?.stats??[];
  const statsCount = stats.length;
  const netapply = statsCount > 1 ? stats[statsCount - 1].applyCount - stats[statsCount - 2].applyCount : (stats[0]?.applyCount || 0);
  const netClick = statsCount > 1 ? stats[statsCount - 1].clickCount - stats[statsCount - 2].clickCount : (stats[0]?.clickCount || 0);
  const netSpend = statsCount > 1 ? stats[statsCount - 1].grossCPC - stats[statsCount - 2].grossCPC : (stats[0]?.grossCPC || 0);

  
  // Use zero for change values since we don't have historical comparison yet
  const spendChange = (statsCount > 1 && stats[statsCount - 2].grossCPC !== 0) ? (((netSpend) / stats[statsCount - 2].grossCPC) * 100) : 100;
  const ctaChange = statsCount > 1 ? (netClick !== 0 ? (netapply / netClick) * 100 : 0) : typedJobStatsData?.cta ?? 0;
  const cpaChange = 0;
  const totalApplyChange = (statsCount > 1 && stats[statsCount - 2].applyCount !== 0) ? ((netapply / stats[statsCount - 2].applyCount) * 100) : 100;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: campaign?.currencyCode || 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(amount);
  };

  const formatPercentage = (value: number) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(1)}%`;
  };

  const renderMetricCard = (title: string, value: string, change: number, isPercentage: boolean = false) => {
    const isPositive = change >= 0;
    const changeColor = isPercentage 
      ? (title === "Average CPA" ? (isPositive ? "text-red-600" : "text-green-600") : (isPositive ? "text-green-600" : "text-red-600"))
      : (isPositive ? "text-green-600" : "text-red-600");
    
    const Icon = isPositive ? TrendingUp : TrendingDown;

    if (isLoading) {
      return (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="h-4 bg-gray-200 rounded animate-pulse mb-2 w-24"></div>
              <div className="h-8 bg-gray-200 rounded animate-pulse w-20"></div>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-4 bg-gray-200 rounded animate-pulse w-12"></div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
            <p className="text-2xl font-semibold text-gray-900">{value}</p>
          </div>
          <div className={`flex items-center gap-1 ${changeColor}`}>
            <Icon className="w-4 h-4" />
            <span className="text-sm font-medium">{formatPercentage(change)}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {renderMetricCard("Total Spend", formatCurrency(totalSpend), spendChange)}
      {renderMetricCard("Achieved CTAs", achievedCTAs.toLocaleString(), ctaChange)}
      {renderMetricCard("Average CPA", formatCurrency(averageCPA), cpaChange)}
      {renderMetricCard("Total Applies", `${totalApply}`, totalApplyChange)}
    </div>
  );
};