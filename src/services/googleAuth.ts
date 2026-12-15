import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

let isSigningIn = false;
// OAuth access tokens are cached strictly in memory (never written to localStorage/sessionStorage)
const cachedAccountTokens = new Map<string, string>();

function buildGoogleProvider(options?: {
  forceAccountSelect?: boolean;
  loginHint?: string;
}): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    provider.addScope(scope);
  }

  const customParams: Record<string, string> = {};
  if (options?.forceAccountSelect) {
    customParams.prompt = 'select_account';
  }
  if (options?.loginHint) {
    customParams.login_hint = options.loginHint;
    if (!customParams.prompt) {
      customParams.prompt = 'select_account';
    }
  }
  if (Object.keys(customParams).length > 0) {
    provider.setCustomParameters(customParams);
  }

  return provider;
}

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void,
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (isSigningIn) {
      // Do not disturb multi-account state while an interactive account-add popup is in flight
      return;
    }

    if (user) {
      const token = cachedAccountTokens.get(user.uid);
      if (token) {
        onAuthSuccess?.(user, token);
      } else if (cachedAccountTokens.size === 0) {
        onAuthFailure?.();
      }
    } else {
      cachedAccountTokens.clear();
      onAuthFailure?.();
    }
  });
};

export interface GoogleSignInOptions {
  /** Force Google's account picker so the user can add another Google account */
  forceAccountSelect?: boolean;
  /** Pre-fill a specific email when reconnecting an expired linked account */
  loginHint?: string;
}

export const googleSignIn = async (
  options?: GoogleSignInOptions,
): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const provider = buildGoogleProvider(options);
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Không thể lấy mã truy cập Gmail từ tài khoản Google.');
    }
    cachedAccountTokens.set(result.user.uid, credential.accessToken);
    return { user: result.user, accessToken: credential.accessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccountAccessToken = (uid: string): string | null =>
  cachedAccountTokens.get(uid) ?? null;

export const hasAccountAccessToken = (uid: string): boolean =>
  cachedAccountTokens.has(uid);

export const getActiveTokenUids = (): string[] => Array.from(cachedAccountTokens.keys());

export const clearAccountAccessToken = (uid: string): void => {
  cachedAccountTokens.delete(uid);
};

export const clearAllAccessTokens = (): void => {
  cachedAccountTokens.clear();
};

export const logout = async (): Promise<void> => {
  cachedAccountTokens.clear();
  await auth.signOut();
};
