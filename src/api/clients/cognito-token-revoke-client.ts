import axios from "axios";
import config from "@/config";
import { revokeTokenInterceptor } from "@/api/interceptors/revoke-toeken-interceptor";
import {
  reponseSuccessInterceptor,
  responseErrorInterceptor,
} from "@/api/interceptors/response-interceptors";

export const cognitoTokenRevokeClient = axios.create({
  baseURL: config.auth.cognito.revokeEndpoint,
});

cognitoTokenRevokeClient.interceptors.request.use(revokeTokenInterceptor);
cognitoTokenRevokeClient.interceptors.response.use(
  reponseSuccessInterceptor,
  responseErrorInterceptor
);
