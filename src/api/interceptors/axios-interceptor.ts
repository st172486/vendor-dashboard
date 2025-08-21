import { fetchAuthSession } from "aws-amplify/auth";
import type { InternalAxiosRequestConfig } from 'axios';

export async function axiosInterceptor(_config: InternalAxiosRequestConfig) {
 
  if (_config.method === "patch") {
    _config.headers["Content-Type"] = "application/json-patch+json";
  }

  const managementUser = localStorage.getItem("ManagementUser");
  const impersonate = localStorage.getItem("Impersonate");

  try {
    const session = await fetchAuthSession();
    
    const accessToken = session?.tokens?.accessToken;

    _config.headers.Authorization = `Bearer ${accessToken}`;
    // _config.headers["x-app-id"] = config.appId;
    _config.headers["x-arya-client"] = "arya-webapp";

    if (managementUser && impersonate) {
      _config.headers["x-impersonate"] = impersonate;
    }

    return _config;
  } catch (err) {
    console.error(err);
    const client = localStorage.getItem("Client");
    window.location.href = client ? `/${client}` : "/";
    return _config;
  }
}
