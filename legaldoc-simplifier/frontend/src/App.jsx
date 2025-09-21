import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext.jsx';
import Layout from './components/layout/Layout.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import LoadingSpinner from './components/common/LoadingSpinner.jsx';

// Pages - lazy load for better performance
const HomePage = React.lazy(() => import('./pages/HomePage.jsx'));
const LoginPage = React.lazy(() => import('./pages/auth/LoginPage.jsx'));
const RegisterPage = React.lazy(() => import('./pages/auth/RegisterPage.jsx'));
const DashboardPage = React.lazy(() => import('./pages/DashboardPage.jsx'));
const UploadPage = React.lazy(() => import('./pages/UploadPage.jsx'));
const DocumentPage = React.lazy(() => import('./pages/DocumentPage.jsx'));
const AnalysisPage = React.lazy(() => import('./pages/AnalysisPage.jsx'));
const HistoryPage = React.lazy(() => import('./pages/HistoryPage.jsx'));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage.jsx'));
const NotFoundPage = React.lazy(() => import('./pages/NotFoundPage.jsx'));

function App() {
  const { isAuthenticated, isLoading } = useAuth();

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="App min-h-screen bg-gray-50">
      <React.Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <LoadingSpinner size="lg" />
          </div>
        }
      >
        <Routes>
          {/* Public routes */}
          <Route
            path="/"
            element={
              isAuthenticated ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <Layout>
                  <HomePage />
                </Layout>
              )
            }
          />
          
          <Route
            path="/login"
            element={
              isAuthenticated ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <Layout>
                  <LoginPage />
                </Layout>
              )
            }
          />
          
          <Route
            path="/register"
            element={
              isAuthenticated ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <Layout>
                  <RegisterPage />
                </Layout>
              )
            }
          />

          {/* Protected routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Layout authenticated>
                  <DashboardPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/upload"
            element={
              <ProtectedRoute>
                <Layout authenticated>
                  <UploadPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/document/:documentId"
            element={
              <ProtectedRoute>
                <Layout authenticated>
                  <DocumentPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/analysis/:documentId"
            element={
              <ProtectedRoute>
                <Layout authenticated>
                  <AnalysisPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <Layout authenticated>
                  <HistoryPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Layout authenticated>
                  <ProfilePage />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* 404 route */}
          <Route
            path="*"
            element={
              <Layout>
                <NotFoundPage />
              </Layout>
            }
          />
        </Routes>
      </React.Suspense>
    </div>
  );
}

export default App;