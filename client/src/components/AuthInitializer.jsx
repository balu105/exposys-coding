import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { selectCurrentToken, selectCurrentRole, logout } from '../redux/authSlice';
import api from '../services/api';

const isTokenExpired = (token) => {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!payload.exp) return false;
    return payload.exp < Math.floor(Date.now() / 1000);
  } catch {
    return true;
  }
};

const AuthInitializer = ({ children }) => {
  const dispatch = useDispatch();
  const token = useSelector(selectCurrentToken);
  const role = useSelector(selectCurrentRole);

  useEffect(() => {
    const validateToken = async () => {
      if (!token) return;

      if (isTokenExpired(token)) {
        dispatch(logout());
        return;
      }

      try {
        // Try to make a simple authenticated request to validate token
        const isAdmin = ['admin', 'super_admin', 'recruiter'].includes(role);
        const endpoint = isAdmin ? '/auth/admin/validate' : '/auth/validate';
        await api.get(endpoint);
      } catch (error) {
        // If token is invalid, logout
        dispatch(logout());
      }
    };

    validateToken();
  }, [token, role, dispatch]);

  return children;
};

export default AuthInitializer;