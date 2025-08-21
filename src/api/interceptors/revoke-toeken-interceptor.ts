export function revokeTokenInterceptor(config: any) {
    if (config.method === "post") {
      config.headers["Content-Type"] = "application/x-www-form-urlencoded";
    }
    return config;
  }
  