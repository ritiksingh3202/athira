import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { Shell } from "@/components/ui/Shell";
import { HomePage } from "@/pages/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { StudentDashboardPage } from "@/pages/StudentDashboardPage";
import { TutorDashboardPage } from "@/pages/TutorDashboardPage";
import { SessionRoomPage } from "@/pages/SessionRoomPage";
import { Spinner } from "@/components/ui/Spinner";

function Protected({ role, children }: { role?: "student" | "tutor"; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <Shell>
        <Spinner label="Loading session…" />
      </Shell>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <Shell>{children}</Shell>;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route
          path="/"
          element={
            <Shell>
              <HomePage />
            </Shell>
          }
        />
        <Route
          path="/login"
          element={
            <Shell>
              <LoginPage />
            </Shell>
          }
        />
        <Route
          path="/register"
          element={
            <Shell>
              <RegisterPage />
            </Shell>
          }
        />

        <Route
          path="/student"
          element={
            <Protected role="student">
              <StudentDashboardPage />
            </Protected>
          }
        />
        <Route
          path="/tutor"
          element={
            <Protected role="tutor">
              <TutorDashboardPage />
            </Protected>
          }
        />
        <Route
          path="/session/:sessionId"
          element={
            <Protected>
              <SessionRoomPage />
            </Protected>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
