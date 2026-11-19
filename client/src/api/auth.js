const CURRENT_USER_KEY = 'paripotes_current_user';

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.error || 'Une erreur est survenue');
  return data;
}

function getLegacyUser(username, password) {
  try {
    const users = JSON.parse(localStorage.getItem('paripotes_users') || '[]');
    return users.find(user => user.username.toLowerCase() === username.trim().toLowerCase() && user.password === password);
  } catch {
    return null;
  }
}

export const authAPI = {
  async register(username, password) {
    try {
      const result = await request('/api/auth/register', { method: 'POST', body: JSON.stringify({ username, password }) });
      this.setCurrentUser(result.user);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  async login(username, password) {
    try {
      const result = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      this.setCurrentUser(result.user);
      return { success: true };
    } catch (error) {
      const legacyUser = getLegacyUser(username, password);
      if (legacyUser) {
        try {
          const migrated = await request('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: legacyUser.username, password }) });
          this.setCurrentUser(migrated.user);
          return { success: true };
        } catch (migrationError) {
          return { success: false, error: migrationError.message };
        }
      }
      return { success: false, error: error.message };
    }
  },

  logout() {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  getCurrentUser() {
    const user = localStorage.getItem(CURRENT_USER_KEY);
    return user ? JSON.parse(user) : null;
  },

  setCurrentUser(user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  },

  async deleteAccount(username) {
    await request(`/api/auth/account/${encodeURIComponent(username)}`, { method: 'DELETE' });
    this.logout();
  },
};
