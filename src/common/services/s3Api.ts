import { apiV1Client } from '@/api/clients';

export interface PresignedUrlRequest {
  fileName: string;
  fileExtension: string;
}

export interface PresignedUrlResponse {
  uploadUrl: string;
  key: string;
}

export interface S3MakeObjectPublicRequest {
  objectKey: string;
}

export interface S3MakeObjectPublicResponse {
  publicUrl: string;
  success: boolean;
  message?: string;
}

export interface S3UrlValidationRequest {
  url: string;
}

export interface S3UrlValidationResponse {
  isValid: boolean;
  exists: boolean;
  message?: string;
  metadata?: Record<string, unknown>;
}

export interface S3ApiService {
  getPresignedUrl: (request: PresignedUrlRequest) => Promise<PresignedUrlResponse>;
  makeObjectPublic: (request: S3MakeObjectPublicRequest) => Promise<S3MakeObjectPublicResponse>;
  validateS3Url: (request: S3UrlValidationRequest) => Promise<S3UrlValidationResponse>;
}

// API service for S3 operations
export const s3Api: S3ApiService = {
  getPresignedUrl: async (request: PresignedUrlRequest): Promise<PresignedUrlResponse> => {
    const response = await apiV1Client.post('/fileUpload/presigned-url', {
      fileName: request.fileName,
      fileExtension: request.fileExtension
    });
    return response.data;
  },

  makeObjectPublic: async (request: S3MakeObjectPublicRequest): Promise<S3MakeObjectPublicResponse> => {
    const response = await apiV1Client.post('/fileUpload/url', {
      objectKey: request.objectKey
    });
    return response.data;
  },

  validateS3Url: async (request: S3UrlValidationRequest): Promise<S3UrlValidationResponse> => {
    const response = await apiV1Client.post('/fileUpload/validate-s3-url', {
      url: request.url
    });
    return response.data;
  },
};
