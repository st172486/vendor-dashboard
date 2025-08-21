export function reponseSuccessInterceptor(response: any) {
  return response;
}

export function responseErrorInterceptor(error: any) {
  const statusCode = error?.response?.status;
  const isNetworkError = error?.toJSON?.().message === "Network Error";
  const requestUrl = error?.config?.url?.toLowerCase() || "";

  const skipUrls = [
    "titlesynonyms",
    "candidates/_distributionstats",
    "masterdata",
    "jobs/title/_search",
    "jobs/title/skills/_search",
    "candidates/_trynow",
  ];

  const shouldSkip = skipUrls.some((url) => requestUrl.includes(url));

  if (!Number.isInteger(statusCode) && isNetworkError && !shouldSkip) {
    console.error("Network error intercepted:", error);
  }

  return Promise.reject(error);
}
