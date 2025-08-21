import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';

interface PauseCampaignConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export const PauseCampaignConfirmation: React.FC<PauseCampaignConfirmationProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false
}) => {
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [showLearnMore, setShowLearnMore] = useState(false);

  if (!isOpen) {
    return null;
  }

  const handleConfirm = () => {
  // Call instantly without requiring the checkbox
  onConfirm();
  };

  const handleClose = () => {
    setIsConfirmed(false);
    setShowLearnMore(false);
    onClose();
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleClose} 
      title="Confirmation"
      maxWidth="max-w-lg"
    >
      <div className="space-y-6 text-left">
        {/* Warning message */}
        <div className="text-gray-600 text-base leading-relaxed text-left">
          <p className="mb-2 text-left">
            We will stop further promotion of your jobs right away, but it can take up to 48 hours for all partner sites to update. So you may still get a few applications from candidates.
          </p>
          <button
            type="button"
            onClick={() => setShowLearnMore(!showLearnMore)}
            className="text-blue-600 hover:text-blue-800 underline text-sm font-medium"
          >
            Learn more
          </button>
        </div>

        {/* Learn more content */}
        {showLearnMore && (
          <div className="bg-blue-50 p-4 rounded-lg text-sm text-gray-700 space-y-3 text-left">
            <div className="text-left">
              <span className="font-semibold">1. Job ads aren't hosted only on one platform:</span>
              <br />
              Once you post a job, it's syndicated to multiple publishers: job boards, aggregators, niche sites, social platforms, and sometimes partner networks.
            </div>
            <div className="text-left">
              <span className="font-semibold">2. Publishers cache data:</span>
              <br />
              Many job boards refresh their listings on a fixed schedule (e.g., every few hours or once a day). If you pause the job on your side, their system may not immediately reflect it until the next sync.
            </div>
            <div className="text-left">
              <span className="font-semibold">3. Aggregators re-share jobs:</span>
              <br />
              Some publishers re-share your jobs to third-party sites, which creates another layer of delay in removing them.
            </div>
            <div className="text-left">
              <span className="font-semibold">4. Candidates can apply from saved or cached postings:</span>
              <br />
              A candidate might click "apply" on a job they opened earlier (in a browser tab, app notification, or email alert). Even if the source job is paused, they may still be able to submit if the application link is still active.
            </div>
            <div className="text-left">
              <span className="font-semibold">5. Bid and budget updates take time:</span>
              <br />
              In programmatic job ad systems, CPC/CPA bidding updates need to propagate through multiple demand and supply systems before impressions stop.
            </div>
          </div>
        )}

        {/* Confirmation checkbox */}
        <div className="flex items-start space-x-3 text-left">
          <div className="flex items-center h-5">
            <input
              id="pause-confirmation"
              type="checkbox"
              checked={isConfirmed}
              onChange={(e) => setIsConfirmed(e.target.checked)}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
            />
          </div>
          <label 
            htmlFor="pause-confirmation" 
            className="text-gray-700 text-base font-medium cursor-pointer select-none text-left"
          >
            Confirm to Pause the Campaign
          </label>
        </div>

        {/* Action buttons */}
        <div className="flex justify-end space-x-3 pt-4">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
            className="px-6 py-2 cursor-pointer"
          >
            No
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isLoading || !isConfirmed}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? 'Pausing...' : 'Yes'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
