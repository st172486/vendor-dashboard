import { accountsApiClient } from "@/api/base-repository";


export async function getAccountTokens(sessionToken: string) {
  const res = await accountsApiClient.get(`/api/tokens?sessionToken=${sessionToken}`);
  return res.data;
}
