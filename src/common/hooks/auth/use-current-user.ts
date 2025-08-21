import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchUserAttributes } from 'aws-amplify/auth';

export const CURRENT_USER_QUERY_KEY = ['current-user'];

export interface CurrentUserAttributes {
  sub?: string;
  email?: string;
  given_name?: string;
  family_name?: string;
  name?: string;
  [key: string]: unknown; // Allow for additional attributes
}

const fetchCurrentUserAttributes = async (): Promise<CurrentUserAttributes> => {
  const attributes = await fetchUserAttributes();
  return attributes;
};

export const useCurrentUser = () => {
  const query = useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: fetchCurrentUserAttributes,
    staleTime: Infinity, // Never becomes stale - persists until logout
    gcTime: Infinity, // Never gets garbage collected
    refetchOnMount: false, // Don't refetch when component mounts
    refetchOnWindowFocus: false, // Don't refetch when window regains focus
    refetchOnReconnect: false, // Don't refetch when reconnecting
    retry: 1, // Only retry once on failure
  });

  return {
    currentUser: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
};

// Helper hook to manually load user data (useful for initial app load)
export const useLoadCurrentUser = () => {
  const queryClient = useQueryClient();
  
  const loadCurrentUser = async () => {
    const attributes = await fetchCurrentUserAttributes();
    queryClient.setQueryData(CURRENT_USER_QUERY_KEY, attributes);
    return attributes;
  };

  return { loadCurrentUser };
};

// Helper function to clear user data on logout
export const clearCurrentUser = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.removeQueries({ queryKey: CURRENT_USER_QUERY_KEY });
  queryClient.clear(); // Optional: clear all cache if needed
};