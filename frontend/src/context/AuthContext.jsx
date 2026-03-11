import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

// IMPORTANT: Enable Axios to send secure cookies cross-origin to our backend
axios.defaults.withCredentials = true;

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Axios Interceptor for Automatic Token Refresh!
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      // Pass through successful responses
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // If 401 Unauthorized (Expired Token) and we haven't retried yet
                if (
          error.response?.status === 401 &&
          !originalRequest._retry &&
          !originalRequest.url.includes('/api/auth/refresh')
        ) {
          originalRequest._retry = true;

          try {
            // Attempt Silent Refresh!
            // The secure HttpOnly cookie will automatically be sent in this request
            const res = await axios.post('http://localhost:5000/api/auth/refresh');

            // Success! Grab the new token holding a fresh 15m lifespan
            const newAccessToken = res.data.token;

            // Update Axios headers with the fresh token
            axios.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
            originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;

            // Retry the original failed request!
            return axios(originalRequest);
          } catch (refreshError) {
            // Refresh Token is expired or invalid. Hard Logout the user.
            console.error('Session expired. Logging out.');
            if (logout) logout(false); // False prevents recursive backend loop
            return Promise.reject(refreshError);
          }
        }
        return Promise.reject(error);
      }
    );

    // Cleanup interceptor on unmount
    return () => axios.interceptors.response.eject(interceptor);
  }, []);

  // Initialization Root Check
  useEffect(() => {
    const silentBoot = async () => {
      try {
        // Try jumping straight into a refresh token request since we have NO local storage.
        // If a valid cookie exists, this will log them back in.
        const res = await axios.post('http://localhost:5000/api/auth/refresh');

        const token = res.data.token;
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

        // Fetch User Payload
        const userRes = await axios.get('http://localhost:5000/api/auth/me');
        setUser(userRes.data);
      } catch (error) {
        // Expected behavior if they truly have no active session. Do nothing.
      } finally {
        setLoading(false);
      }
    };

    silentBoot();
  }, []);

  const login = async (email, password) => {
    const res = await axios.post('http://localhost:5000/api/auth/login', { email, password });

    // Set Memory Token only!
    axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;

    const userRes = await axios.get('http://localhost:5000/api/auth/me');
    setUser(userRes.data);
  };

  const register = async (name, email, password, organizationName) => {
    const res = await axios.post('http://localhost:5000/api/auth/register', { name, email, password, organizationName });

    // Set Memory Token only!
    axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;

    const userRes = await axios.get('http://localhost:5000/api/auth/me');
    setUser(userRes.data);
  };

  // The frontend component triggers `logout()` manually clicking the top-nav action.
  // Passing pingBackend = false allows our Interceptor to trigger a soft state-wipe without hitting the backend.
  const logout = async (pingBackend = true) => {
    if (pingBackend) {
      try {
        await axios.post('http://localhost:5000/api/auth/logout');
      } catch (e) {
        console.error("Logout ping failed", e);
      }
    }

    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
