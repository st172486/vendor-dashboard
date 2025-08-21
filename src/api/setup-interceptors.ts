import { revokeTokenInterceptor } from "@/api/interceptors/revoke-toeken-interceptor";
import { axiosInterceptor } from "@/api/interceptors/axios-interceptor";
import { reponseSuccessInterceptor, responseErrorInterceptor } from "./interceptors/response-interceptors";
import { 
  apiV1Client,
  apiV2Client,
  apiV3Client,
  apiV4Client,
  apiV5Client,
  apiV6Client,
  cognitoTokenRevokeClient 
} from "./clients";

// ✅ Register interceptors like Arya 3.0

const registerInterceptors = () => {
  // Register standard interceptors for all API clients
  const apiClients = [apiV1Client, apiV2Client, apiV3Client, apiV4Client, apiV5Client, apiV6Client];
  
  apiClients.forEach(client => {
    client.interceptors.request.use(axiosInterceptor);
    client.interceptors.response.use(reponseSuccessInterceptor, responseErrorInterceptor);
  });

  // Register special interceptor for cognito token revoke client
  cognitoTokenRevokeClient.interceptors.request.use(revokeTokenInterceptor);
  cognitoTokenRevokeClient.interceptors.response.use(
    reponseSuccessInterceptor,
    responseErrorInterceptor
  );
};

export default registerInterceptors;
