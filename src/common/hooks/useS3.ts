import { useMutation } from '@tanstack/react-query';
import { s3Api, type PresignedUrlRequest, type S3MakeObjectPublicRequest, type S3UrlValidationRequest } from '../services/s3Api';
import { showErrorToast, showSuccessToast } from '@/lib/toast';

/**
 * Hook for getting presigned URL for S3 file upload
 * @returns Mutation hook for requesting presigned URL
 */
export const useGetPresignedUrl = () => {
  return useMutation({
    mutationFn: (request: PresignedUrlRequest) => s3Api.getPresignedUrl(request),
    onSuccess: () => {
      
    },
    onError: (error) => {
      showErrorToast(error instanceof Error ? error.message : 'Failed to get presigned URL');
    },
  });
};

/**
 * Hook for making S3 object public
 * @returns Mutation hook for making object public
 */
export const useMakeObjectPublic = () => {
  return useMutation({
    mutationFn: (request: S3MakeObjectPublicRequest) => s3Api.makeObjectPublic(request),
    onSuccess: () => {
      
    },
    onError: (error) => {
      showErrorToast(error instanceof Error ? error.message : 'Failed to make object public');
    },
  });
};

/**
 * Hook for validating S3 URL
 * @returns Mutation hook for validating S3 URL
 */
export const useValidateS3Url = () => {
  return useMutation({
    mutationFn: (request: S3UrlValidationRequest) => s3Api.validateS3Url(request),
    onSuccess: () => {
      
    },
    onError: (error) => {
      showErrorToast(error instanceof Error ? error.message : 'Failed to validate S3 URL');
    },
  });
};

/**
 * Hook for uploading file to S3 using presigned URL (PUT method)
 * @returns Mutation hook for uploading file to S3
 */
export const useUploadFileToS3 = () => {
  return useMutation({
    mutationFn: async ({ file, presignedUrl }: { 
      file: File; 
      presignedUrl: string;
    }) => {
      const response = await fetch(presignedUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': 'application/octet-stream',
        },
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Upload failed: ${response.statusText} - ${errorText}`);
      }
      
      return response;
    },
    onSuccess: () => {
      showSuccessToast('File uploaded successfully');
    },
    onError: (error) => {
      showErrorToast(error instanceof Error ? error.message : 'Failed to upload file');
    },
  });
};

/**
 * Combined hook for complete file upload flow (get presigned URL + upload file)
 * @returns Object with mutation functions and loading states
 */
export const useS3FileUpload = () => {
  const getPresignedUrlMutation = useGetPresignedUrl();
  const uploadFileToS3Mutation = useUploadFileToS3();
  const makeObjectPublicMutation = useMakeObjectPublic();
  
  const uploadFile = async (file: File, fileName?: string) => {
    try {
      // Step 1: Extract file info from the selected file
      const fileExtension = file.name.split('.').pop() || '';
      // Remove the extension from the file name to get just the base name
      const baseFileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const finalFileName = fileName || baseFileName;
      
      
      // Step 2: Get presigned URL from backend using file info
      const presignedData = await getPresignedUrlMutation.mutateAsync({
        fileName: finalFileName,
        fileExtension
      });
      
      // Step 3: Upload the actual file to S3 using the presigned URL
      await uploadFileToS3Mutation.mutateAsync({
        file,
        presignedUrl: presignedData.uploadUrl
      });
      
      // Step 4: Make the uploaded object public using the key from presigned URL
      const publicUrlData = await makeObjectPublicMutation.mutateAsync({
        objectKey: presignedData.key
      });
      
      // Extract display name from the public URL
      // URL format: https://bucket.s3.region.amazonaws.com/orgs/1/uuid/filename-timestamp
      const urlParts = publicUrlData.publicUrl.split('/');
      const lastPart = urlParts[urlParts.length - 3]; // e.g., "surajExcelTest-08/14/202519:01:04csv"
      // Extract just the filename part before the timestamp
      const displayName = lastPart.split('-')[0]; // e.g., "surajExcelTest"
      
      return {
        ...presignedData,
        publicUrl: publicUrlData.publicUrl,
        displayName: displayName,
        success: publicUrlData.success
      };
    } catch (error) {
      console.error('Complete upload flow failed:', error);
      throw error;
    }
  };
  
  return {
    uploadFile,
    isLoading: getPresignedUrlMutation.isPending || uploadFileToS3Mutation.isPending || makeObjectPublicMutation.isPending,
    isError: getPresignedUrlMutation.isError || uploadFileToS3Mutation.isError || makeObjectPublicMutation.isError,
    error: getPresignedUrlMutation.error || uploadFileToS3Mutation.error || makeObjectPublicMutation.error,
    reset: () => {
      getPresignedUrlMutation.reset();
      uploadFileToS3Mutation.reset();
      makeObjectPublicMutation.reset();
    }
  };
};
