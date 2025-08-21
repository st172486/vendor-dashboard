import React from 'react';
import { Button } from '@/components/ui/button';

interface CampaignActionsProps {
  status: 'Active' | 'Paused' | 'Completed' | 'Draft' | 'Review' | 'InActive';
  onPauseCampaign?: () => void;
  onResumeCampaign?: () => void;
  onEditCampaign?: () => void;
}

export const CampaignActions: React.FC<CampaignActionsProps> = ({
  status,
  onPauseCampaign,
  onResumeCampaign
}) => {
  const getStatusBadge = (status: string) => {
    const statusStyles = {
      'Active': 'bg-green-100 text-green-800',
      'Paused': 'bg-red-100 text-red-800',
      'Completed': 'bg-blue-100 text-blue-800',
      'Draft': 'bg-gray-100 text-gray-800',
      'Review': 'bg-yellow-100 text-yellow-800',
      'InActive': 'bg-red-100 text-red-800',
    };

    // Map status to display text
    const statusDisplayText = {
      'Active': 'Active',
      'Paused': 'Paused',
      'Completed': 'Completed',
      'Draft': 'Draft',
      'Review': 'In Review',
      'InActive': 'Paused',
    };

    const displayText = statusDisplayText[status as keyof typeof statusDisplayText] || status;

    return (
      <span className={`px-3 py-1 text-sm font-medium rounded ${statusStyles[status as keyof typeof statusStyles] || 'bg-gray-100 text-gray-800'}`}>
        {displayText}
      </span>
    );
  };

  const getActionButton = () => {
    switch (status) {
      case 'Active':
        return (
          <div className="flex gap-2">
            <Button
              onClick={onPauseCampaign}
              className="bg-red-600 hover:bg-red-700 text-white cursor-pointer"
            >
              Pause Campaign
            </Button>
          </div>
        );
      case 'Paused':
        return (
          <div className="flex gap-2">
            <Button
              onClick={onResumeCampaign}
              className="bg-green-600 hover:bg-green-700 text-white cursor-pointer"
            >
              Resume Campaign
            </Button>
          </div>
        );
      case 'InActive':
        return (
          <Button
            disabled
            className="bg-red-400 text-white cursor-not-allowed"
          >
            Paused Campaign
          </Button>
        );
      case 'Review':
        // Don't show any action button when status is Review
        return null;
      case 'Draft':
        return (
          <div className="flex gap-2">
            <Button
              onClick={onPauseCampaign}
              className="bg-red-600 hover:bg-red-700 text-white cursor-pointer"
            >
              Pause Campaign
            </Button>
          </div>
        );
      case 'Completed':
        return (
          <Button
            disabled
            className="bg-gray-400 text-white cursor-not-allowed"
          >
            Campaign Completed
          </Button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-semibold text-gray-900">Campaign Overview</h2>
        {getStatusBadge(status)}
      </div>
      {getActionButton()}
    </div>
  );
};