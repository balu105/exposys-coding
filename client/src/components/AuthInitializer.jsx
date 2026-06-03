import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { selectCurrentToken, selectCurrentRole, logout } from '../redux/authSlice';
import api from '../services/api';

const AuthInitializer = ({ children }) => {
  const dispatch = useDispatch();
  const token = useSelector(selectCurrentToken);
  const role = useSelector(selectCurrentRole);

  useEffect(() => {
    const validateToken = async () => {
      if (!token) return;

      try {
        // Try to make a simple authenticated request to validate token
        const endpoint = role === 'admin' ? '/auth/admin/validate' : '/auth/validate';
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