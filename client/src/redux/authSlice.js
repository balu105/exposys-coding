import { createSlice } from '@reduxjs/toolkit';

const getStoredUser = () => {
  try { return JSON.parse(localStorage.getItem('edx_user') || 'null'); }
  catch { return null; }
};

const getStoredItem = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user:        getStoredUser(),
    token:       getStoredItem('edx_token'),
    role:        getStoredItem('edx_role'),
    tenantType:  getStoredItem('edx_tenant_type'),
    isLoading:   false,
    isAuthenticated: !!getStoredItem('edx_token'),
  },
  reducers: {
    setCredentials: (state, { payload }) => {
      state.user            = payload.user;
      state.token           = payload.token;
      state.role            = payload.role;
      state.tenantType      = payload.tenantType || payload.user?.tenant_type || null;
      state.isAuthenticated = true;
      try {
        localStorage.setItem('edx_token', payload.token);
        localStorage.setItem('edx_role',  payload.role);
        localStorage.setItem('edx_tenant_type', state.tenantType || '');
        localStorage.setItem('edx_user',  JSON.stringify(payload.user));
      } catch { /* ignore storage errors */ }
    },
    setToken: (state, { payload }) => {
      state.token           = payload;
      state.isAuthenticated = !!payload;
      try {
        if (payload) localStorage.setItem('edx_token', payload);
        else localStorage.removeItem('edx_token');
      } catch { /* ignore */ }
    },
    logout: (state) => {
      state.user = null; state.token = null; state.role = null; state.tenantType = null;
      state.isAuthenticated = false;
      try {
        localStorage.removeItem('edx_token');
        localStorage.removeItem('edx_role');
        localStorage.removeItem('edx_tenant_type');
        localStorage.removeItem('edx_user');
      } catch { /* ignore */ }
    },
    setLoading: (state, { payload }) => { state.isLoading = payload; },
  },
});

export const { setCredentials, setToken, logout, setLoading } = authSlice.actions;
export default authSlice.reducer;
export const selectCurrentUser  = (s) => s.auth.user;
export const selectCurrentToken = (s) => s.auth.token;
export const selectCurrentRole  = (s) => s.auth.role;
export const selectCurrentTenantType = (s) => s.auth.tenantType;
export const selectIsAuth       = (s) => s.auth.isAuthenticated;
