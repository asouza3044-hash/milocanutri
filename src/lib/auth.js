import { saveNutricionista } from './neon';

const NEON_AUTH_BASE_URL = 
  import.meta.env.VITE_NEON_AUTH_URL || 
  'https://ep-square-credit-acnnqnvr.neonauth.sa-east-1.aws.neon.tech/neondb/auth';
const SESSION_STORAGE_KEY = 'milocanutri_user_session';

/**
 * Normalizes error messages to provide friendly Portuguese feedback
 */
function parseErrorMessage(errData, defaultMsg) {
  if (!errData) return defaultMsg;
  const message = (errData.message || errData.error || '').toLowerCase();
  
  if (message.includes('already exists') || message.includes('registered') || message.includes('unique constraint')) {
    return 'Este e-mail já está cadastrado no sistema.';
  }
  if (message.includes('invalid credentials') || message.includes('invalid email or password') || message.includes('not found')) {
    return 'E-mail ou senha incorretos. Por favor, verifique seus dados.';
  }
  if (message.includes('password') && (message.includes('short') || message.includes('length') || message.includes('character') || message.includes('small'))) {
    return 'A senha deve ter no mínimo 8 caracteres.';
  }
  return errData.message || defaultMsg;
}

/**
 * Sign up a new nutritionist
 */
export async function signUpUser(nome, email, password) {
  try {
    // 1. Call Neon Auth Sign Up
    const response = await fetch(`${NEON_AUTH_BASE_URL}/sign-up/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: nome,
        email: email,
        password: password,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      // If endpoint route mismatch fallback to /api/auth/sign-up/email
      if (response.status === 404) {
        const altResponse = await fetch(`${NEON_AUTH_BASE_URL}/api/auth/sign-up/email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: nome, email, password }),
        });
        const altData = await altResponse.json();
        if (!altResponse.ok) {
          throw new Error(parseErrorMessage(altData, 'Falha ao criar conta. Tente novamente.'));
        }
        return processSignUpSuccess(altData, nome, email);
      }
      throw new Error(parseErrorMessage(data, 'Falha ao criar conta. Tente novamente.'));
    }

    return await processSignUpSuccess(data, nome, email);
  } catch (error) {
    console.error('Sign up error:', error);
    throw error;
  }
}

async function processSignUpSuccess(data, nome, email) {
  // 2. Save nutritionist record in public.nutricionistas table
  try {
    await saveNutricionista(nome, email);
  } catch (dbErr) {
    console.warn('DB record insertion warning:', dbErr);
  }

  const userSession = {
    user: {
      id: data.user?.id || data.id || Date.now().toString(),
      name: nome,
      email: email,
    },
    token: data.token || data.session?.token || 'session_active',
    createdAt: new Date().toISOString(),
  };

  // 3. Persist session
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(userSession));
  return userSession;
}

/**
 * Sign in existing nutritionist
 */
export async function signInUser(email, password) {
  try {
    const response = await fetch(`${NEON_AUTH_BASE_URL}/sign-in/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 404) {
        const altResponse = await fetch(`${NEON_AUTH_BASE_URL}/api/auth/sign-in/email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const altData = await altResponse.json();
        if (!altResponse.ok) {
          throw new Error(parseErrorMessage(altData, 'E-mail ou senha incorretos.'));
        }
        return processSignInSuccess(altData, email);
      }
      throw new Error(parseErrorMessage(data, 'E-mail ou senha incorretos.'));
    }

    return processSignInSuccess(data, email);
  } catch (error) {
    console.error('Sign in error:', error);
    throw error;
  }
}

function processSignInSuccess(data, email) {
  const userName = data.user?.name || (typeof email === 'string' ? email.split('@')[0] : 'Usuário');
  const userSession = {
    user: {
      id: data.user?.id || data.id || Date.now().toString(),
      name: userName,
      email: email,
    },
    token: data.token || data.session?.token || 'session_active',
    createdAt: new Date().toISOString(),
  };

  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(userSession));
  return userSession;
}

/**
 * Get current persisted session
 */
export function getPersistedSession() {
  try {
    const saved = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!saved) return null;
    return JSON.parse(saved);
  } catch {
    return null;
  }
}

/**
 * Sign out user
 */
export async function signOutUser() {
  try {
    await fetch(`${NEON_AUTH_BASE_URL}/sign-out`, { method: 'POST' }).catch(() => {});
  } finally {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}
