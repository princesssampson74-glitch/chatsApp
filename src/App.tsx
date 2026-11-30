import React, { useEffect, useRef } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { IncomingCallModal } from './components/modals/IncomingCallModal';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { OfflineBanner } from './components/ui/OfflineBanner';
import { ToastContainer } from './components/ui/ToastContainer';
import { useAuthInitializer } from './hooks/useAuth';
import { useRealtime } from './hooks/useRealtime';
import { AccountSettings } from './pages/AccountSettings';
import { AddContact } from './pages/AddContact';
import { CallScreen } from './pages/CallScreen';
import { ChatConversation } from './pages/ChatConversation';
import { ChatsList } from './pages/ChatsList';
import { ContactProfile } from './pages/ContactProfile';
import { CreateGroup } from './pages/CreateGroup';
import { EditProfile } from './pages/EditProfile';
import { EmailLogin } from './pages/EmailLogin';
import { GroupConversation } from './pages/GroupConversation';
import { GroupInfo } from './pages/GroupInfo';
import { HelpPage } from './pages/HelpPage';
import { JoinGroup } from './pages/JoinGroup';
import { NewChat } from './pages/NewChat';
import { NotificationSettings } from './pages/NotificationSettings';
import { Onboarding } from './pages/Onboarding';
import { OtpVerification } from './pages/OtpVerification';
import { PhoneLogin } from './pages/PhoneLogin';
import { PrivacySettings } from './pages/PrivacySettings';
import { ProfileSetup } from './pages/ProfileSetup';
import { Register } from './pages/Register';
import { Settings } from './pages/Settings';
import { SplashScreen } from './pages/SplashScreen';
import { StarredMessages } from './pages/StarredMessages';
import { useAuthStore } from './store/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10_000,
    },
  },
});

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const userId = useAuthStore((s) => s.userId);
  const initialized = useAuthStore((s) => s.initialized);
  if (!initialized) return null;
  if (!userId) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  useAuthInitializer();
  useRealtime();
  const userId = useAuthStore((s) => s.userId);
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
      queryClient.clear();
    }
    prevUserIdRef.current = userId;
  }, [userId]);

  return (
    <ErrorBoundary>
      <OfflineBanner />
      <Routes>
        <Route path="/" element={<SplashScreen />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/login/phone" element={<PhoneLogin />} />
        <Route path="/login/otp" element={<OtpVerification />} />
        <Route path="/login/email" element={<EmailLogin />} />
        <Route path="/register" element={<Register />} />
        <Route path="/join/:token" element={<JoinGroup />} />
        <Route
          path="/profile/setup"
          element={
            <PrivateRoute>
              <ProfileSetup />
            </PrivateRoute>
          }
        />
        <Route
          path="/chats"
          element={
            <PrivateRoute>
              <ChatsList />
            </PrivateRoute>
          }
        />
        <Route
          path="/chats/new"
          element={
            <PrivateRoute>
              <NewChat />
            </PrivateRoute>
          }
        />
        <Route
          path="/chats/:chatId"
          element={
            <PrivateRoute>
              <ChatConversation />
            </PrivateRoute>
          }
        />
        <Route
          path="/groups/create"
          element={
            <PrivateRoute>
              <CreateGroup />
            </PrivateRoute>
          }
        />
        <Route
          path="/groups/:groupId"
          element={
            <PrivateRoute>
              <GroupConversation />
            </PrivateRoute>
          }
        />
        <Route
          path="/groups/:groupId/info"
          element={
            <PrivateRoute>
              <GroupInfo />
            </PrivateRoute>
          }
        />
        <Route
          path="/contacts/add"
          element={
            <PrivateRoute>
              <AddContact />
            </PrivateRoute>
          }
        />
        <Route
          path="/contacts/:userId"
          element={
            <PrivateRoute>
              <ContactProfile />
            </PrivateRoute>
          }
        />
        <Route
          path="/call/:userId"
          element={
            <PrivateRoute>
              <CallScreen />
            </PrivateRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <PrivateRoute>
              <Settings />
            </PrivateRoute>
          }
        />
        <Route
          path="/settings/account"
          element={
            <PrivateRoute>
              <AccountSettings />
            </PrivateRoute>
          }
        />
        <Route
          path="/settings/privacy"
          element={
            <PrivateRoute>
              <PrivacySettings />
            </PrivateRoute>
          }
        />
        <Route
          path="/settings/notifications"
          element={
            <PrivateRoute>
              <NotificationSettings />
            </PrivateRoute>
          }
        />
        <Route
          path="/settings/starred"
          element={
            <PrivateRoute>
              <StarredMessages />
            </PrivateRoute>
          }
        />
        <Route
          path="/settings/help"
          element={
            <PrivateRoute>
              <HelpPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/settings/profile"
          element={
            <PrivateRoute>
              <EditProfile />
            </PrivateRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <IncomingCallModal />
      <ToastContainer />
    </ErrorBoundary>
  );
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
