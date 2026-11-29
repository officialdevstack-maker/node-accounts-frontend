import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/auth/login'
import Signup from './pages/auth/sign-up'
import ForgotPassword from './pages/auth/forgot-password'
import ResetPassword from './pages/auth/reset-password'
import VerifyEmail from './pages/auth/verify-email'
import Consent from './pages/oauth/consent'
import OAuthError from './pages/oauth/error'
import NotFound from './pages/not-found'
import Profile from './pages/profile'
import InfoPage from './pages/info'
import StatePages from './pages/states'
import Seo from './components/seo'
import Toaster from './components/toast/toaster'
import { toastRef } from './lib/toast'

const App = () => {
  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route
          path="/login"
          element={
            <>
              <Seo
                title="Sign in"
                description="Sign in to your Spurs account and continue to your apps."
              />
              <Login />
            </>
          }
        />
        <Route
          path="/signup"
          element={
            <>
              <Seo
                title="Create account"
                description="Create one secure Spurs account for every Spurs app."
              />
              <Signup />
            </>
          }
        />
        <Route
          path="/verify-email"
          element={
            <>
              <Seo title="Verify your email" noindex />
              <VerifyEmail />
            </>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <>
              <Seo
                title="Forgot password"
                description="Request a link to reset your Spurs account password."
              />
              <ForgotPassword />
            </>
          }
        />
        <Route
          path="/reset-password"
          element={
            <>
              <Seo title="Reset password" noindex />
              <ResetPassword />
            </>
          }
        />
        <Route
          path="/consent"
          element={
            <>
              <Seo title="Authorize app" noindex />
              <Consent />
            </>
          }
        />
        <Route
          path="/oauth/error"
          element={
            <>
              <Seo title="Authorization error" noindex />
              <OAuthError />
            </>
          }
        />
        <Route
          path="/profile"
          element={
            <>
              <Seo title="My account" noindex />
              <Profile />
            </>
          }
        />
        <Route path="/terms" element={<InfoPage page="terms" />} />
        <Route path="/privacy" element={<InfoPage page="privacy" />} />
        <Route path="/help" element={<InfoPage page="help" />} />
        <Route path="/states" element={<Navigate to="/states/empty" replace />} />
        <Route path="/states/:state" element={<StatePages />} />
        <Route
          path="*"
          element={
            <>
              <Seo title="Page not found" noindex />
              <NotFound />
            </>
          }
        />
      </Routes>

      <Toaster ref={toastRef} />
    </>
  )
}

export default App