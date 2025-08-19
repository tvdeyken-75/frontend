import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import pb from '@services/pocketbase';
import PropTypes from 'prop-types';
import Login from '@components/Login';
import MainPage from '@components/MainPage';
import TestModal from '@components/TestModal';
import TestFahrbefehl from '@components/Tourplanung/TestFahrbefehl';
import FahrbefehlPreview from '@components/Tourplanung/FahrbefehlPreview';
import FullscreenMap from '@components/FullscreenMap';
import { useEffect, useRef } from 'react';

function PrivateRoute({ children }) {
  return pb.authStore.isValid ? children : <Navigate to="/login" replace />;
}

PrivateRoute.propTypes = {
  children: PropTypes.node.isRequired
};

function App() {
  const navigate = useNavigate();
  const isMounted = useRef(true);

  useEffect(() => {
    const abortController = new AbortController();

    const checkToken = () => {
      const token = localStorage.getItem('token');
      // Check if token is valid (you can implement your own logic here)
      if (!token) {
        alert('Your session has expired. Please log in again.');
        // Optionally, redirect to login
        navigate('/login');
      }
    };

    const checkDatabaseConnection = async () => {
      try {
        await pb.collection('fahrzeug').getList(1, 1, {
          signal: abortController.signal
        });
        console.log('Database connection successful');
      } catch (error) {
        if (isMounted.current && !error.message?.includes('autocancelled')) {
          console.error('Database connection error:', error);
          // We can still log the error without updating state
        }
      }
    };

    checkToken();
    checkDatabaseConnection();

    return () => {
      isMounted.current = false;
      abortController.abort();
    };
  }, [navigate]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/fullscreen-map" element={<FullscreenMap />} />
        <Route path="/test-modal" element={<TestModal />} />
        <Route path="/test-fahrbefehl" element={<TestFahrbefehl />} />
        <Route path="/fahrbefehl-preview" element={<FahrbefehlPreview />} />
        <Route
          path="/*"
          element={
            <PrivateRoute>
              <MainPage />
            </PrivateRoute>
          }
        />
      </Routes>
    </>
  );
}

export default App;
