import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { APIProvider } from "@/context/APIContext";
import Index from "./pages/Index";
import MainApp from "./pages/MainApp";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AuthModal from "./components/AuthModal";
import NotFound from "./pages/NotFound";
import TestLogin from "./components/TestLogin";
import Standalone2FAModal from "./components/Standalone2FAModal";
import { useState } from "react";

const queryClient = new QueryClient();

const AppRoutes = () => {
  const { isAuthenticated, loading, login, register } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [show2FA, setShow2FA] = useState(false);
  const [pendingLogin, setPendingLogin] = useState<{email: string, password: string} | null>(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-primary flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route 
          path="/" 
          element={
            isAuthenticated ? (
              <Navigate to="/app" replace />
            ) : (
              <Index onShowAuthModal={() => setShowAuthModal(true)} />
            )
          } 
        />
        <Route 
          path="/app" 
          element={
            isAuthenticated ? (
              <MainApp />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onLogin={async (email: string, password: string, twoFactorCode?: string) => {
          const result = await login(email, password, twoFactorCode);
          if (result && result.requires_2fa) {
            setPendingLogin({ email, password });
            setShow2FA(true);
            return result;
          }
          return result;
        }}
        onRegister={register}
      />
      
      <Standalone2FAModal
        isOpen={show2FA}
        onClose={() => {
          setShow2FA(false);
          setPendingLogin(null);
        }}
        onVerify={async (code: string) => {
          if (!pendingLogin) return;
          await login(pendingLogin.email, pendingLogin.password, code);
          setShow2FA(false);
          setPendingLogin(null);
          setShowAuthModal(false);
        }}
        email={pendingLogin?.email || ""}
      />
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <APIProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </APIProvider>
  </QueryClientProvider>
);

export default App;
