export function getRefreshToken(): string | null {
  const refreshTokenRegex = /.*Cognito.*\.refreshToken$/;

  const localToken = Object.keys(localStorage).find((key) =>
    key.match(refreshTokenRegex)
  );

  if (localToken) return localStorage.getItem(localToken);

  const cookieToken = document.cookie
    .split("; ")
    .find((cookie) => refreshTokenRegex.test(cookie.split("=")[0]));

  if (cookieToken) {
    const [, value] = cookieToken.split("=");
    return decodeURIComponent(value);
  }
  return null;
}
