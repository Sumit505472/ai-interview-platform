import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CircleHelp,
  Clock3,
  FileText,
  History,
  RefreshCw,
  RotateCcw,
  Video,
} from "lucide-react";
import { Button } from "../../components/common/Button";
import { PageHeader } from "../../components/common/PageHeader";
import { EmptyState, ErrorState, Loading } from "../../components/common/States";
import { getInterviewHistory } from "../../services/interviews";

const PAGE_SIZE = 10;
const STATUS_FILTERS = [
  ["", "All statuses"],
  ["IN_PROGRESS", "In Progress"],
  ["COMPLETED", "Completed"],
  ["ABANDONED", "Abandoned"],
];
const DIFFICULTY_FILTERS = [
  ["", "All difficulties"],
  ["EASY", "Easy"],
  ["MEDIUM", "Medium"],
  ["HARD", "Hard"],
];

export function InterviewHistory() {
  const [status, setStatus] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestSequence = useRef(0);
  const mounted = useRef(false);

  const loadHistory = useCallback(async () => {
    const requestId = ++requestSequence.current;
    const params = { page, limit: PAGE_SIZE };
    if (status) params.status = status;
    if (difficulty) params.difficulty = difficulty;
    setLoading(true);
    setError("");

    try {
      const response = await getInterviewHistory(params);
      if (!mounted.current || requestId !== requestSequence.current) return;
      const result = validateHistoryResponse(response, page);
      if (result.pagination.totalPages > 0 && result.pagination.page > result.pagination.totalPages) {
        setPage(result.pagination.totalPages);
        return;
      }
      if (result.pagination.totalPages === 0 && page > 1) {
        setPage(1);
        return;
      }
      setHistory(result.interviews);
      setPagination(result.pagination);
    } catch (requestError) {
      if (!mounted.current || requestId !== requestSequence.current) return;
      setError(getHistoryError(requestError));
      setHistory([]);
      setPagination(null);
    } finally {
      if (mounted.current && requestId === requestSequence.current) setLoading(false);
    }
  }, [page, status, difficulty]);

  useEffect(() => {
    mounted.current = true;
    loadHistory();
    return () => {
      mounted.current = false;
      requestSequence.current += 1;
    };
  }, [loadHistory]);

  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const clearFilters = () => {
    setStatus("");
    setDifficulty("");
    setPage(1);
  };

  const hasFilters = Boolean(status || difficulty);
  const clearable = hasFilters || page !== 1;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-5 sm:gap-6">
      <PageHeader
        title="Interview History"
        description="Review completed practice and return to interviews you have in progress."
        action={<Link to="/interviews" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] bg-navy px-4 text-[13px] font-bold text-white transition hover:bg-[#234954]"><Video size={15} /> Start New Interview</Link>}
      />

      <section className="rounded-xl border border-line bg-surface p-4 shadow-[0_7px_20px_rgba(23,33,38,0.025)] sm:p-5" aria-label="Filter interview history">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <label className="grid gap-1.5 text-xs font-semibold text-ink" htmlFor="history-status-filter">
            Status
            <select id="history-status-filter" className="select select-bordered min-h-10 w-full rounded-[7px] border-[#dce2de] bg-white text-xs font-normal text-ink" value={status} onChange={updateFilter(setStatus)}>
              {STATUS_FILTERS.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink" htmlFor="history-difficulty-filter">
            Difficulty
            <select id="history-difficulty-filter" className="select select-bordered min-h-10 w-full rounded-[7px] border-[#dce2de] bg-white text-xs font-normal text-ink" value={difficulty} onChange={updateFilter(setDifficulty)}>
              {DIFFICULTY_FILTERS.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
            </select>
          </label>
          <Button type="button" variant="ghost" className="gap-2" disabled={!clearable || loading} onClick={clearFilters}><RotateCcw size={14} /> Clear filters</Button>
        </div>
      </section>

      {loading ? (
        <Loading label="Loading interview history" />
      ) : error ? (
        <section className="rounded-xl border border-[#ead8d3] bg-surface p-5 sm:p-8">
          <ErrorState message={error} />
          <div className="mt-4 flex justify-center"><Button type="button" variant="secondary" className="gap-2" onClick={loadHistory}><RefreshCw size={15} /> Retry</Button></div>
        </section>
      ) : pagination?.totalItems === 0 ? (
        <section className="rounded-xl border border-line bg-surface p-5 sm:p-8">
          <EmptyState
            title={hasFilters ? "No matching interviews" : "No interviews yet"}
            description={hasFilters ? "Try different filters or clear them to see all your interviews." : "Your interview sessions will appear here after you start practicing."}
            action={hasFilters
              ? <Button type="button" variant="secondary" className="mt-2 gap-2" onClick={clearFilters}><RotateCcw size={14} /> Clear filters</Button>
              : <Link to="/interviews" className="mt-2 inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] bg-navy px-4 text-[13px] font-bold text-white hover:bg-[#234954]"><Video size={15} /> Start New Interview</Link>}
          />
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted" aria-live="polite">
            <p><strong className="text-ink">{pagination?.totalItems ?? history.length}</strong> matching {pagination?.totalItems === 1 ? "interview" : "interviews"}</p>
            <p>Showing {history.length ? `${(pagination.page - 1) * pagination.limit + 1}–${Math.min(pagination.page * pagination.limit, pagination.totalItems)}` : "0"} of {pagination?.totalItems ?? 0}</p>
          </div>

          <div className="grid gap-4">
            {history.length
              ? history.map((interview) => <InterviewCard key={String(interview.interviewId)} interview={interview} />)
              : <section className="rounded-xl border border-line bg-surface p-5"><EmptyState title="No interviews on this page" description="The history changed while this page was loading. Try reloading or return to the previous page." action={<Button type="button" variant="secondary" className="mt-2 gap-2" onClick={loadHistory}><RefreshCw size={14} /> Reload page</Button>} /></section>}
          </div>

          <nav className="flex flex-col items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row" aria-label="Interview history pagination">
            <p className="text-xs text-muted">
              {pagination?.totalPages
                ? <>Page <strong className="text-ink">{pagination.page}</strong> of <strong className="text-ink">{pagination.totalPages}</strong></>
                : "No pages to display"}
            </p>
            <div className="flex w-full gap-2 sm:w-auto">
              <Button type="button" variant="ghost" className="w-full gap-2 sm:w-auto" disabled={loading || !pagination || pagination.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ArrowLeft size={14} /> Previous</Button>
              <Button type="button" variant="ghost" className="w-full gap-2 sm:w-auto" disabled={loading || !pagination?.hasNextPage} onClick={() => setPage((current) => current + 1)}>Next <ArrowRight size={14} /></Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}

function InterviewCard({ interview }) {
  const total = validCount(interview.totalQuestions);
  const answered = validCount(interview.answeredQuestions);
  const countsValid = total !== null && total > 0 && answered !== null;
  const progress = countsValid ? Math.min(100, Math.round((answered / total) * 100)) : null;
  const id = encodeURIComponent(interview.interviewId);
  const canResume = interview.status === "IN_PROGRESS" && interview.type === "HR";
  const canViewReport = interview.status === "COMPLETED";

  return (
    <article className="min-w-0 rounded-xl border border-line bg-surface p-4 shadow-[0_7px_20px_rgba(23,33,38,0.025)] sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg">{formatType(interview.type)} interview</h2>
            <StatusBadge status={interview.status} />
          </div>
          <p className="mt-1 text-xs text-muted">{formatLabel(interview.difficulty)} difficulty</p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Detail icon={CircleHelp} label="Questions" value={total === null ? "Unavailable" : total} />
            <Detail icon={History} label="Answered" value={answered === null ? "Unavailable" : answered} />
            <Detail icon={CalendarDays} label="Started" value={formatDate(interview.startedAt)} />
            <Detail icon={Clock3} label="Completed" value={interview.completedAt ? formatDate(interview.completedAt) : "—"} />
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-[auto_1fr_auto] sm:items-center">
            <span className="text-[11px] text-muted">Progress</span>
            {progress !== null ? <progress className="progress h-2 w-full bg-[#edf0ed] text-[#6b9a7a]" value={progress} max="100" aria-label={`${progress}% of questions answered`} /> : <span className="text-xs text-muted">Unavailable</span>}
            <span className="text-right text-[11px] font-semibold text-ink">{progress === null ? "—" : `${progress}% (${answered}/${total})`}</span>
          </div>
        </div>

        <div className="flex min-w-0 flex-col items-stretch gap-3 border-t border-line pt-4 lg:w-48 lg:shrink-0 lg:items-end lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          {interview.status === "COMPLETED" && (
            <div className="text-left lg:text-right"><p className="text-[10px] font-mono uppercase tracking-[0.07em] text-muted">Overall score</p><p className="mt-1 font-display text-xl text-ink">{isScore(interview.overallScore) ? `${formatScore(interview.overallScore)} / 100` : "Unavailable"}</p></div>
          )}
          {canViewReport && <Link to={`/interviews/${id}/report`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] bg-navy px-4 text-[12px] font-bold text-white transition hover:bg-[#234954]"><FileText size={15} /> View Report</Link>}
          {canResume && <Link to={`/interview/hr/${id}`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] bg-[#eaf1ec] px-4 text-[12px] font-bold text-[#2b604e] transition hover:bg-[#dce9df]"><RotateCcw size={15} /> Resume Interview</Link>}
          {interview.status === "IN_PROGRESS" && interview.type !== "HR" && <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted"><CircleHelp size={14} className="mt-0.5 shrink-0" /> Resuming this interview type is not available yet.</p>}
          <div className="text-left text-[11px] text-muted lg:text-right">{interview.status === "COMPLETED" ? "Completed" : interview.status === "ABANDONED" ? "Abandoned" : "In progress"}</div>
        </div>
      </div>
    </article>
  );
}

function Detail({ icon: Icon, label, value }) {
  return <div className="flex min-w-0 items-start gap-2"><Icon size={14} className="mt-0.5 shrink-0 text-[#648171]" /><div className="min-w-0"><p className="text-[10px] text-muted">{label}</p><p className="mt-1 break-words text-xs font-semibold text-ink">{value}</p></div></div>;
}

function StatusBadge({ status }) {
  const style = status === "COMPLETED"
    ? "bg-[#eaf1ec] text-[#397055]"
    : status === "ABANDONED"
      ? "bg-[#fbe8e4] text-[#a94438]"
      : "bg-[#fff3df] text-[#94631d]";
  return <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${style}`}>{formatLabel(status)}</span>;
}

function validateHistoryResponse(response, requestedPage) {
  const pagination = response?.pagination;
  if (!response?.success || !Array.isArray(response.interviews) || !pagination) throw new Error("Prepwise returned an unexpected interview history response.");
  const validPagination = [pagination.page, pagination.limit, pagination.totalItems, pagination.totalPages].every((value) => Number.isInteger(value) && value >= 0) && pagination.page >= 1 && pagination.limit >= 1 && typeof pagination.hasNextPage === "boolean" && pagination.totalPages === Math.ceil(pagination.totalItems / pagination.limit) && pagination.hasNextPage === (pagination.page < pagination.totalPages);
  if (!validPagination || pagination.page !== requestedPage) throw new Error("Prepwise returned invalid interview history pagination details.");
  if (response.interviews.length > pagination.limit) throw new Error("Prepwise returned more interviews than the requested page size.");
  for (const interview of response.interviews) {
    if (!interview?.interviewId || !["HR", "TECHNICAL"].includes(interview.type) || !["IN_PROGRESS", "COMPLETED", "ABANDONED"].includes(interview.status)) {
      throw new Error("Prepwise returned an interview record with missing or invalid details.");
    }
  }
  return { interviews: response.interviews, pagination };
}

function getHistoryError(error) {
  if (error.response?.status === 401) return "Your session has expired. Sign in again to view interview history.";
  if (error.response?.status === 400) return error.response.data?.message || "The selected history filters are invalid. Clear filters and retry.";
  if (error.response) return error.response.data?.message || "Unable to load interview history. Please try again.";
  return error.message || "Unable to reach Prepwise. Check your connection and retry.";
}

function formatType(type) {
  return type === "HR" ? "HR" : type === "TECHNICAL" ? "Technical" : "Interview";
}

function formatLabel(value) {
  if (typeof value !== "string" || !value) return "Unavailable";
  if (value === "HR") return "HR";
  return value.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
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

function formatDate(value) {
  if (!value) return "Unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unavailable" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
