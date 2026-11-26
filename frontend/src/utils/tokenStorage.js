import { TOKEN_KEY, TOKEN_PERSIST_KEY } from '../constants';

// Supports "remember me": persistent tokens go in localStorage, session-only
// tokens go in sessionStorage. We always check both places when reading.
export const tokenStorage = {
  get() {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
  },
  set(token, remember = true) {
    this.clear();
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(TOKEN_PERSIST_KEY, '1');
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_PERSIST_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  },
};
