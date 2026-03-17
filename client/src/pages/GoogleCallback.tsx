import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const GoogleCallback: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    const userStr = params.get('user');

    if (token && userStr) {
      const user = JSON.parse(userStr);
      login(user, token);
      navigate('/');
    } else {
      navigate('/login');
    }
  }, [location, login, navigate]);

  return <div className="h-screen flex items-center justify-center font-bold text-xl">Authenticating with Google...</div>;
};

export default GoogleCallback;
