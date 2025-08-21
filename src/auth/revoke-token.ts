import { getRefreshToken } from "./token-utils";
import config from "@/config";
import { cognitoTokenRevokeClient } from "@/api/base-repository";

export async function revokeCognitoRefreshToken(): Promise<void> {
  const token = getRefreshToken();
  if (!token) return;

  const body = new URLSearchParams();
  body.append("token", token);
  body.append("client_id", config.auth.cognito.clientId);

  await cognitoTokenRevokeClient.post("revoke", body);
}
