import { ArrowRight, CalendarDays, CircleHelp, FileText, History, MessagesSquare, RotateCcw, Video } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../common/Button";

export function InterviewPreview({
  recentInterviews = [],
  latestInProgressInterview = null,
  loading = false,
  error = "",
  onRetry,
}) {
  return (
    <section className="min-w-0 rounded-[10px] border border-[#dfe9e0] bg-[#eff4ef] p-[18px] sm:p-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[10px] tracking-[0.08em] text-[#6e8179] uppercase">Interview practice</span>
          <h2 className="mt-2 font-display text-xl leading-[1.2] tracking-[-0.03em]">Your interview activity</h2>
        </div>
        <Link to="/interviews/history" className="inline-flex min-h-9 items-center gap-1.5 rounded-[7px] border border-[#dce6dd] bg-surface px-3 text-[11px] font-bold text-[#397055] transition hover:bg-[#f7faf7]">View All Interviews <ArrowRight size={13} /></Link>
      </div>

      {loading ? (
        <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" aria-label="Loading interview activity">
          <div className="h-40 animate-pulse rounded-lg bg-white/70" />
          <div className="h-40 animate-pulse rounded-lg bg-white/70" />
        </div>
      ) : error ? (
        <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-lg border border-[#ead8d3] bg-white/70 p-4 sm:flex-row sm:items-center">
          <p className="text-xs leading-relaxed text-[#9d493d]">Interview activity is unavailable. Resume and analysis data are still available above.</p>
          <Button type="button" variant="ghost" className="shrink-0 gap-2" onClick={onRetry}><RotateCcw size={14} /> Retry</Button>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <ContinueCard interview={latestInProgressInterview} />
          <RecentInterviews interviews={recentInterviews} />
        </div>
      )}
    </section>
  );
}

function ContinueCard({ interview }) {
  if (!interview) {
    return (
      <article className="flex min-h-40 flex-col items-start justify-center rounded-lg border border-[#dce6dd] bg-surface p-5">
        <span className="flex size-9 items-center justify-center rounded-lg bg-[#eaf1ec] text-[#397055]"><MessagesSquare size={18} /></span>
        <h3 className="mt-3 font-display text-base">Ready for your next practice?</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted">Start an HR mock interview and build confidence one answer at a time.</p>
        <Link to="/interviews" className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#397055] hover:underline">Start Interview <ArrowRight size={13} /></Link>
      </article>
    );
  }

  const total = validCount(interview.totalQuestions);
  const answered = validCount(interview.answeredQuestions);
  const progress = total && answered !== null ? Math.min(100, Math.round((answered / total) * 100)) : null;

  return (
    <article className="rounded-lg border border-[#dce6dd] bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div><span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#648171]">Pick up where you left off</span><h3 className="mt-2 font-display text-lg">Continue interview</h3></div>
        <span className="rounded-full bg-[#fff3df] px-2.5 py-1 text-[10px] font-bold text-[#94631d]">In Progress</span>
      </div>
      <p className="mt-2 text-xs text-muted">{interview.type === "HR" ? "HR" : "Interview"} · {formatLabel(interview.difficulty)} difficulty</p>
      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <Info icon={History} label="Answered" value={answered === null ? "Unavailable" : answered} />
        <Info icon={CircleHelp} label="Total questions" value={total === null ? "Unavailable" : total} />
      </div>
      <div className="mt-4">
        {progress === null ? <p className="text-[11px] text-muted">Progress unavailable</p> : <><div className="mb-1.5 flex justify-between gap-3 text-[10px]"><span className="text-muted">Progress</span><span className="font-semibold text-ink">{progress}%</span></div><progress className="progress h-2 w-full bg-[#edf0ed] text-[#6b9a7a]" value={progress} max="100" aria-label={`${progress}% of interview questions answered`} /></>}
      </div>
      <Link to={`/interview/hr/${encodeURIComponent(interview.interviewId)}`} className="mt-4 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-[7px] bg-navy px-4 text-[11px] font-bold text-white transition hover:bg-[#234954]">Resume Interview <RotateCcw size={14} /></Link>
    </article>
  );
}

function RecentInterviews({ interviews }) {
  return (
    <article className="min-w-0 rounded-lg border border-[#dce6dd] bg-surface p-5">
      <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-base">Recent interviews</h3><p className="mt-1 text-[11px] text-muted">Your latest interview sessions</p></div><History size={17} className="text-[#648171]" /></div>
      {interviews.length ? (
        <div className="mt-3 grid divide-y divide-[#edf0ed]">
          {interviews.map((interview) => <RecentInterviewRow key={String(interview.interviewId)} interview={interview} />)}
        </div>
      ) : <div className="flex min-h-28 flex-col items-center justify-center gap-2 text-center text-xs text-muted"><Video size={19} /><p>No interview records yet.</p></div>}
    </article>
  );
}

function RecentInterviewRow({ interview }) {
  const completed = interview.status === "COMPLETED";
  const canResume = interview.status === "IN_PROGRESS" && interview.type === "HR";
  const reportUrl = `/interviews/${encodeURIComponent(interview.interviewId)}/report`;
  const sessionUrl = `/interview/hr/${encodeURIComponent(interview.interviewId)}`;
  const content = (
    <>
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f1f4f1] text-[#648171]"><FileText size={15} /></span>
        <div className="min-w-0"><p className="truncate text-xs font-semibold text-ink">{interview.type === "HR" ? "HR" : "Technical"} interview <span className="font-normal text-muted">· {formatLabel(interview.difficulty)}</span></p><p className="mt-1 flex items-center gap-1 text-[10px] text-muted"><CalendarDays size={11} /> {formatDate(interview.completedAt || interview.startedAt)}</p></div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1"><StatusBadge status={interview.status} />{completed && <span className="text-[10px] font-bold text-ink">{isScore(interview.overallScore) ? `${formatScore(interview.overallScore)}/100` : "Score unavailable"}</span>}{canResume && <span className="text-[10px] font-bold text-[#397055]">Resume <ArrowRight size={11} className="inline" /></span>}</div>
    </>
  );
  if (completed) return <Link to={reportUrl} className="flex min-w-0 items-center justify-between gap-3 py-3 first:pt-1 last:pb-0 hover:bg-[#fafbf9]">{content}</Link>;
  if (canResume) return <Link to={sessionUrl} className="flex min-w-0 items-center justify-between gap-3 py-3 first:pt-1 last:pb-0 hover:bg-[#fafbf9]">{content}</Link>;
  return <div className="flex min-w-0 items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">{content}</div>;
}

function Info({ icon: Icon, label, value }) {
  return <div className="flex items-center gap-2"><Icon size={13} className="text-[#648171]" /><span className="text-muted">{label}:</span><strong className="text-ink">{value}</strong></div>;
}

function StatusBadge({ status }) {
  const color = status === "COMPLETED" ? "bg-[#eaf1ec] text-[#397055]" : status === "ABANDONED" ? "bg-[#fbe8e4] text-[#a94438]" : "bg-[#fff3df] text-[#94631d]";
  return <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${color}`}>{formatLabel(status)}</span>;
}

function validCount(value) {
  return Number.isInteger(value) && value >= 0 ? value : null;
}

function isScore(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
}

function formatScore(value) {
  return Number.isInteger(value) ? value : Number(value.toFixed(2));
}

function formatLabel(value) {
  if (typeof value !== "string" || !value) return "Unavailable";
  return value.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
