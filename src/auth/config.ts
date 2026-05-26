export interface CognitoConfig {
  region: string;
  userPoolId: string;
  clientId: string;
  domain: string;
  redirectUri: string;
  logoutUri: string;
}

function requireEnv(key: string): string {
  const value = import.meta.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value as string;
}

export const cognitoConfig: CognitoConfig = {
  region: requireEnv("VITE_COGNITO_REGION"),
  userPoolId: requireEnv("VITE_COGNITO_USER_POOL_ID"),
  clientId: requireEnv("VITE_COGNITO_CLIENT_ID"),
  domain: requireEnv("VITE_COGNITO_DOMAIN"),
  redirectUri: requireEnv("VITE_REDIRECT_URI"),
  logoutUri: requireEnv("VITE_LOGOUT_URI"),
};
