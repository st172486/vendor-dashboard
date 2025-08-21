import { toast } from 'sonner';

/**
 * Utility functions for displaying toast notifications
 * 
 * Usage Examples:
 * 
 * // Basic usage
 * showErrorToast(); // Shows default "Something went wrong" message
 * showErrorToast('Custom error message'); // Shows custom message
 * 
 * // Campaign-specific errors
 * showCampaignErrorToast('loadCampaigns'); // Uses predefined message
 * showCampaignErrorToast('loadCampaigns', 'Network timeout occurred'); // Uses custom message
 * 
 * // Handle API errors automatically
 * handleApiError(error); // Automatically determines message based on error type
 * handleApiError(error, 'Custom fallback message'); // Uses custom fallback
 * 
 * // Direct usage in components
 * showSuccessToast('Campaign created successfully!');
 * showWarningToast('This action cannot be undone');
 * showInfoToast('Loading campaign data...');
 */

export const showErrorToast = (message?: string) => {
  toast.error(message || 'Something went wrong. Please try again.');
};

export const showSuccessToast = (message?: string) => {
  toast.success(message || 'Operation completed successfully.');
};

export const showInfoToast = (message?: string) => {
  toast.info(message || 'Information');
};

export const showWarningToast = (message?: string) => {
  toast.warning(message || 'Warning');
};

/**
 * Campaign-specific error messages
 */
export const campaignErrorMessages = {
  loadCampaigns: 'Failed to load campaigns. Please refresh the page.',
  loadCampaignDetails: 'Failed to load campaign details. Please try again.',
  createCampaign: 'Failed to create campaign. Please check your details and try again.',
  updateCampaign: 'Failed to update campaign. Please try again.',
  deleteCampaign: 'Failed to delete campaign. Please try again.',
  submitCampaign: 'Failed to submit campaign. Please check your details and try again.',
  networkError: 'Network error. Please check your connection and try again.',
  serverError: 'Server error. Please try again later.',
  validationError: 'Please check your input and try again.',
} as const;

/**
 * Helper function to show campaign-specific error toasts
 */
export const showCampaignErrorToast = (errorType: keyof typeof campaignErrorMessages, customMessage?: string) => {
  const message = customMessage || campaignErrorMessages[errorType];
  showErrorToast(message);
};

/**
 * Helper function to handle API errors with default fallback
 */
export const handleApiError = (error: unknown, customMessage?: string) => {
  
  // You can add more sophisticated error parsing here
  if (error instanceof Error) {
    if (error.message.includes('network') || error.message.includes('fetch')) {
      showErrorToast(customMessage || campaignErrorMessages.networkError);
    } else if (error.message.includes('500') || error.message.includes('server')) {
      showErrorToast(customMessage || campaignErrorMessages.serverError);
    } else if (error.message.includes('400') || error.message.includes('validation')) {
      showErrorToast(customMessage || campaignErrorMessages.validationError);
    } else {
      showErrorToast(customMessage || 'Something went wrong. Please try again.');
    }
  } else {
    showErrorToast(customMessage || 'Something went wrong. Please try again.');
  }
};
