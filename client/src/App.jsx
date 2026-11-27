import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { Landing } from "./pages/Landing/Landing";
import { Login } from "./pages/Login/Login";
import { Register } from "./pages/Register/Register";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { Dashboard } from "./pages/Dashboard/Dashboard";
import { Resume } from "./pages/Resume/Resume";
import { ResumeDetails } from "./pages/Resume/ResumeDetails";
import { ResumeAnalysis } from "./pages/ResumeAnalysis/ResumeAnalysis";
import { HRInterview } from "./pages/Interview/HRInterview";
import { HRInterviewSession } from "./pages/Interview/HRInterviewSession";
export default function App() {
  const applicationRoutes = [
    ["/practice", "Practice", "Practice sessions coming next."],
    ["/history", "History", "Your practice history is coming next."],
    ["/profile", "Settings", "Profile and settings are coming next."],
  ];

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/resume" element={<Resume />} />
        <Route path="/resume/:id/analysis" element={<ResumeAnalysis />} />
        <Route path="/resume/:id" element={<ResumeDetails />} />
        <Route path="/interviews" element={<HRInterview />} />
        <Route path="/interview/hr/:id" element={<HRInterviewSession />} />
        {applicationRoutes.map(([path, title, description]) => (
          <Route
            key={path}
            path={path}
            element={
              <PlaceholderPage
                eyebrow="Workspace"
                title={title}
                description={description}
              />
            }
          />
        ))}
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
