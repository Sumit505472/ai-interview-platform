import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock3, FileText, Gauge, MessagesSquare, RefreshCw, Target } from "lucide-react";
import api from "../../services/api";
import { AnalysisOverview } from "../../components/dashboard/AnalysisOverview";
import { InterviewPreview } from "../../components/dashboard/InterviewPreview";
import { QuickActions } from "../../components/dashboard/QuickActions";
import { RecentActivity } from "../../components/dashboard/RecentActivity";
import { ResumeOverview, ResumeOverviewSkeleton } from "../../components/dashboard/ResumeOverview";
import { StatCard, StatSkeleton } from "../../components/dashboard/StatCard";
import { Button } from "../../components/common/Button";
import { getInterviewStats } from "../../services/interviews";
import { analyzeResume, getSavedResumeAnalysis } from "../../services/resumeAnalysis";

const InterviewPerformanceChart = lazy(() => import("../../components/dashboard/InterviewPerformanceChart").then((module) => ({ default: module.InterviewPerformanceChart })));

export function Dashboard() {
  const [dashboard, setDashboard] = useState({ user: null, resumes: [], analysis: null });
  const [interviewDashboard, setInterviewDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [interviewStatsLoading, setInterviewStatsLoading] = useState(true);
  const [interviewStatsError, setInterviewStatsError] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const dashboardRequestSequence = useRef(0);
  const dashboardMounted = useRef(false);
  const statsRequestSequence = useRef(0);
  const statsMounted = useRef(false);

  const loadDashboard = useCallback(async () => {
    const requestId = ++dashboardRequestSequence.current;
    setLoading(true);
    setError(false);
    try {
      const [{ data: userData }, { data: resumeData }] = await Promise.all([
        api.get("/api/auth/me"),
        api.get("/api/resume"),
      ]);
      const resumes = [...(resumeData.resumes || resumeData || [])].sort(
        (first, second) => getResumeTime(second) - getResumeTime(first),
      );
      const latestResume = resumes[0];
      let analysis = null;
      if (latestResume?._id) {
        try {
          analysis = await getSavedResumeAnalysis(latestResume._id);
        } catch (analysisError) {
          if (analysisError.response?.status !== 404) throw analysisError;
        }
      }
      if (!dashboardMounted.current || requestId !== dashboardRequestSequence.current) return;
      setDashboard({ user: userData.user || userData, resumes, analysis });
    } catch {
      if (dashboardMounted.current && requestId === dashboardRequestSequence.current) setError(true);
    } finally {
      if (dashboardMounted.current && requestId === dashboardRequestSequence.current) setLoading(false);
    }
  }, []);

  const loadInterviewDashboard = useCallback(async () => {
    const requestId = ++statsRequestSequence.current;
    setInterviewStatsLoading(true);
    setInterviewStatsError("");
    try {
      const response = await getInterviewStats();
      if (!statsMounted.current || requestId !== statsRequestSequence.current) return;
      setInterviewDashboard(validateInterviewStats(response));
    } catch (requestError) {
      if (!statsMounted.current || requestId !== statsRequestSequence.current) return;
      setInterviewStatsError(getInterviewStatsError(requestError));
    } finally {
      if (statsMounted.current && requestId === statsRequestSequence.current) setInterviewStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    dashboardMounted.current = true;
    loadDashboard();
    return () => {
      dashboardMounted.current = false;
      dashboardRequestSequence.current += 1;
    };
  }, [loadDashboard]);

  useEffect(() => {
    statsMounted.current = true;
    loadInterviewDashboard();
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") loadInterviewDashboard();
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      statsMounted.current = false;
      statsRequestSequence.current += 1;
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [loadInterviewDashboard]);

  const analyzeLatestResume = async () => {
    const resume = dashboard.resumes[0];
    if (!resume?._id || analyzing) return;

    setAnalyzing(true);
    setAnalysisError("");
    try {
      const analysis = await analyzeResume(resume._id);
      setDashboard((current) => ({ ...current, analysis }));
    } catch (analysisRequestError) {
      setAnalysisError(analysisRequestError.response?.data?.message || "Unable to analyze this resume. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-[10px] border border-[#ead8d3] bg-surface p-[30px] text-center">
        <strong className="text-[17px] text-[#9d493d]">Unable to load dashboard data.</strong>
        <p className="text-[13px] text-muted">We could not retrieve your preparation workspace.</p>
        <button className="inline-flex items-center justify-center gap-2 rounded-[7px] bg-navy px-4 py-3 text-[13px] font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#234954]" onClick={loadDashboard}>Try again</button>
      </div>
    );
  }

  const { user, resumes, analysis } = dashboard;
  const latestResume = resumes[0];
  const firstName = getFirstName(user);
  const stats = interviewDashboard?.stats;
  const averageScore = isScore(stats?.averageScore) ? `${formatScore(stats.averageScore)}/100` : "Unavailable";

  return (
    <div className="grid gap-6">
      <header className="flex flex-col items-start justify-between gap-6 min-[701px]:flex-row min-[701px]:items-end">
        <div>
          <span className="font-mono text-[10px] tracking-[0.08em] text-[#6e8179] uppercase">Your preparation space</span>
          <h1 className="mt-2 font-display text-[28px] leading-[1.12] tracking-[-0.04em] sm:text-[32px]">Good to see you, {firstName}.</h1>
          <p className="mt-2 text-sm leading-[1.6] text-muted">Turn your experience into a stronger interview conversation.</p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-[10px] min-[701px]:grid-cols-3 min-[1260px]:grid-cols-6 min-[961px]:gap-[14px]" aria-label="Overview statistics">
        <StatCard icon={FileText} label="Resumes" value={resumes.length} hint="Uploaded documents" tone="sage" />
        <StatCard icon={Target} label="Latest resume score" value={analysis ? analysis.overallScore : "Not analyzed yet"} hint={analysis ? "Overall score" : "Analyze your latest resume"} tone="coral" />
        {interviewStatsLoading && !interviewDashboard ? (
          ["total", "completed", "in-progress", "average"].map((key) => <StatSkeleton key={key} />)
        ) : (
          <>
            <StatCard icon={MessagesSquare} label="Total interviews" value={stats?.totalInterviews ?? "Unavailable"} hint={interviewStatsError && !stats ? "Statistics unavailable" : "All interview sessions"} tone="blue" />
            <StatCard icon={CheckCircle2} label="Completed interviews" value={stats?.completedInterviews ?? "Unavailable"} hint="Completed sessions" tone="sage" />
            <StatCard icon={Clock3} label="In-progress interviews" value={stats?.inProgressInterviews ?? "Unavailable"} hint="Sessions in progress" tone="slate" />
            <StatCard icon={Gauge} label="Average interview score" value={averageScore} hint={!stats && interviewStatsError ? "Statistics unavailable" : stats?.averageScore == null ? "No completed scored interviews" : "Across scored completed interviews"} tone="coral" />
          </>
        )}
      </section>

      {interviewStatsError && (
        <div className="flex flex-col gap-3 rounded-lg border border-[#ead8d3] bg-[#fff7f5] p-3 text-xs text-[#9d493d] sm:flex-row sm:items-center sm:justify-between" role="alert">
          <p>{interviewDashboard ? "Interview statistics could not be refreshed. Showing the last loaded values." : interviewStatsError}</p>
          <Button type="button" variant="ghost" className="shrink-0 gap-2" onClick={loadInterviewDashboard}><RefreshCw size={14} /> Retry statistics</Button>
        </div>
      )}

      <div className="grid gap-[18px] min-[961px]:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <ResumeOverview resume={latestResume} analysis={analysis} onAnalyze={analyzeLatestResume} analyzing={analyzing} analysisError={analysisError} />
        <AnalysisOverview resume={latestResume} analysis={analysis} onAnalyze={analyzeLatestResume} analyzing={analyzing} analysisError={analysisError} />
      </div>

      <div className="grid gap-[18px] min-[961px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <QuickActions />
        <RecentActivity resumes={resumes} analysis={analysis} />
      </div>

      <Suspense fallback={<div className="h-[300px] animate-pulse rounded-[10px] border border-line bg-surface" aria-label="Loading interview performance chart" />}>
        <InterviewPerformanceChart
          performanceTrend={interviewDashboard?.performanceTrend || []}
          loading={interviewStatsLoading && !interviewDashboard}
          error={Boolean(interviewStatsError && !interviewDashboard)}
        />
      </Suspense>

      <InterviewPreview
        recentInterviews={interviewDashboard?.recentInterviews || []}
        latestInProgressInterview={interviewDashboard?.latestInProgressInterview || null}
        loading={interviewStatsLoading && !interviewDashboard}
        error={interviewStatsError && !interviewDashboard ? interviewStatsError : ""}
        onRetry={loadInterviewDashboard}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-6">
      <div className="grid min-h-[90px] gap-[18px] min-[701px]:flex min-[701px]:items-end min-[701px]:justify-between">
        <div><span className="block h-2.5 w-[130px] animate-pulse rounded-[5px] bg-[#e9eeea]" /><span className="mt-3 block h-[31px] w-[270px] animate-pulse rounded-[5px] bg-[#e9eeea]" /><span className="mt-2.5 block h-[13px] w-[290px] animate-pulse rounded-[5px] bg-[#e9eeea]" /></div>
      </div>
      <section className="grid grid-cols-2 gap-[10px] min-[701px]:grid-cols-3 min-[1260px]:grid-cols-6 min-[961px]:gap-[14px]">{Array.from({ length: 6 }, (_, index) => <StatSkeleton key={index} />)}</section>
      <div className="grid gap-[18px] min-[961px]:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <ResumeOverviewSkeleton />
        <section className="grid min-h-[270px] gap-[19px] rounded-[10px] border border-[#e3e8e4] bg-surface p-[18px] shadow-[0_7px_20px_rgba(23,33,38,0.035)] sm:p-6"><span className="block h-[22px] w-[210px] animate-pulse rounded-[5px] bg-[#e9eeea]" /><span className="mx-auto mt-[18px] block size-[132px] animate-pulse rounded-full bg-[#e9eeea]" /></section>
      </div>
    </div>
  );
}

function validateInterviewStats(response) {
  const stats = response?.stats;
  const validCount = (value) => Number.isInteger(value) && value >= 0;
  if (!response?.success || !stats || !["performanceTrend", "recentInterviews"].every((key) => Array.isArray(response[key])) || !(response.latestInProgressInterview === null || typeof response.latestInProgressInterview === "object")) {
    throw new Error("Prepwise returned an unexpected interview statistics response.");
  }
  if (!["totalInterviews", "completedInterviews", "inProgressInterviews", "abandonedInterviews", "totalAnsweredQuestions"].every((key) => validCount(stats[key]))) {
    throw new Error("Interview statistics contain invalid counts.");
  }
  if (!(stats.averageScore === null || isScore(stats.averageScore)) || !(stats.highestScore === null || isScore(stats.highestScore))) {
    throw new Error("Interview statistics contain invalid score values.");
  }
  if (response.performanceTrend.length > 10 || response.recentInterviews.length > 5) throw new Error("Prepwise returned too many dashboard interview records.");
  for (const entry of response.performanceTrend) {
    if (!entry?.interviewId || (entry.type !== "HR" && entry.type !== "TECHNICAL") || !isScore(entry.overallScore) || !isDate(entry.completedAt)) {
      throw new Error("Interview performance trend contains an invalid entry.");
    }
  }
  for (const entry of response.recentInterviews) {
    if (!isInterviewRecord(entry) || !validCount(entry.totalQuestions) || !validCount(entry.answeredQuestions)) {
      throw new Error("Recent interview activity contains an invalid entry.");
    }
  }
  if (response.latestInProgressInterview && (
    !isInterviewRecord(response.latestInProgressInterview) ||
    response.latestInProgressInterview.type !== "HR" ||
    response.latestInProgressInterview.status !== "IN_PROGRESS" ||
    !validCount(response.latestInProgressInterview.totalQuestions) ||
    !validCount(response.latestInProgressInterview.answeredQuestions)
  )) throw new Error("The unfinished HR interview data is invalid.");

  return {
    stats,
    performanceTrend: response.performanceTrend,
    recentInterviews: response.recentInterviews,
    latestInProgressInterview: response.latestInProgressInterview,
  };
}

function isInterviewRecord(entry) {
  return Boolean(entry?.interviewId) && ["HR", "TECHNICAL"].includes(entry.type) && ["IN_PROGRESS", "COMPLETED", "ABANDONED"].includes(entry.status);
}

function isScore(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
}

function isDate(value) {
  return Boolean(value) && !Number.isNaN(new Date(value).getTime());
}

function formatScore(value) {
  return Number.isInteger(value) ? value : Number(value.toFixed(2));
}

function getInterviewStatsError(error) {
  if (error.response?.status === 401) return "Your session has expired. Sign in again to load interview statistics.";
  if (error.response) return error.response.data?.message || "Unable to load interview statistics. Please try again.";
  return error.message || "Unable to reach Prepwise. Check your connection and retry.";
}

function getFirstName(user) {
  const name = user?.fullname || user?.fullName || user?.name;
  return name?.trim()?.split(/\s+/)[0] || "there";
}

function getResumeTime(resume) {
  return new Date(resume.uploadedAt || resume.createdAt || 0).getTime();
}
