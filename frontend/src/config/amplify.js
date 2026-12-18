import { Amplify } from 'aws-amplify';
import { fetchAuthSession } from 'aws-amplify/auth';

const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID;
const userPoolClientId = import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID;
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

export const isCognitoConfigured = Boolean(userPoolId && userPoolClientId);
export const isApiConfigured = Boolean(apiBaseUrl);

let configured = false;

export function configureAmplify() {
  if (configured || !isCognitoConfigured) return;
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
        loginWith: { email: true }
      }
    }
  });
  configured = true;
}

export async function getCognitoToken() {
  if (!isCognitoConfigured) return null;
  try {
    const session = await fetchAuthSession();
    return session.tokens?.accessToken?.toString() || session.tokens?.idToken?.toString() || null;
  } catch {
    return null;
  }
}
