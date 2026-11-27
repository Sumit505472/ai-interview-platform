import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AnswerEvaluation } from "../../components/interview/AnswerEvaluation";
import { Button } from "../../components/common/Button";
import { PageHeader } from "../../components/common/PageHeader";
import { ErrorState, Loading } from "../../components/common/States";
import { getInterviewReport } from "../../services/interviews";

const CRITERIA = [
  ["averageRelevance", "averageRelevancePercentage", "Relevance"],
  ["averageClarity", "averageClarityPercentage", "Clarity"],
  ["averageStructure", "averageStructurePercentage", "Structure"],
  ["averageCompleteness", "averageCompletenessPercentage", "Completeness"],
];

export function InterviewReport() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestVersion = useRef(0);
  const mounted = useRef(false);
  const activeId = useRef(id);
  activeId.current = id;

  const loadReport = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError(null);
    try {
      const response = await getInterviewReport(id);
      if (!mounted.current || version !== requestVersion.current || activeId.current !== id) return;
      setReport(validateReport(response, id));
    } catch (requestError) {
      if (!mounted.current || version !== requestVersion.current || activeId.current !== id) return;
      setError(describeReportError(requestError));
    } finally {
      if (mounted.current && version === requestVersion.current && activeId.current === id) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    mounted.current = true;
    setReport(null);
    setLoading(true);
    setError(null);
    loadReport();
    return () => {
      mounted.current = false;
      requestVersion.current += 1;
    };
  }, [id, loadReport]);

  if (loading) return <Loading label="Preparing your interview report" />;

  if (error) {
    const incomplete = error.kind === "incomplete";
    return (
      <section className="rounded-xl border border-[#ead8d3] bg-surface p-5 sm:p-8">
        <ErrorState message={error.message} />
        <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
          <Button type="button" variant="secondary" className="gap-2" onClick={loadReport}><RefreshCw size={15} /> Try again</Button>
          {incomplete && <Link to={`/interview/hr/${encodeURIComponent(id)}`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] border border-[#dce2de] px-4 text-[13px] font-bold text-ink hover:bg-[#f1f4f1]"><ArrowLeft size={15} /> Return to interview</Link>}
        </div>
      </section>
    );
  }

  if (!report) return null;

  const { interview } = report;
  const orderedQuestions = [...report.questions].sort((a, b) => a.order - b.order);
  const chartData = orderedQuestions.map((question) => ({
    questionLabel: `Q${question.order}`,
    order: question.order,
    score: question.score,
  }));

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-5 sm:gap-6">
      <PageHeader
        title="Interview performance report"
        description="Review your overall performance, feedback, and answer-by-answer results."
        action={<Link to="/dashboard" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] border border-[#dce2de] px-3 text-[12px] font-bold text-ink transition hover:bg-[#f1f4f1] sm:px-4 sm:text-[13px]"><ArrowLeft size={15} /> Back to Dashboard</Link>}
      />

      <section className="rounded-xl border border-line bg-surface p-5 shadow-[0_7px_20px_rgba(23,33,38,0.025)] sm:p-7">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#eaf1ec] px-3 py-1.5 text-[11px] font-bold text-[#397055]">{formatLabel(interview.type)} interview</span>
              <span className="rounded-full bg-[#f2f4f3] px-3 py-1.5 text-[11px] font-bold text-[#56645d]">{formatLabel(interview.difficulty)}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf1ec] px-3 py-1.5 text-[11px] font-bold text-[#397055]"><CheckCircle2 size={13} /> {formatLabel(interview.status)}</span>
            </div>
            <h2 className="mt-4 font-display text-xl sm:text-2xl">Your interview at a glance</h2>
            <div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
              <Metadata icon={FileText} label="Questions" value={formatCount(interview.totalQuestions)} />
              <Metadata icon={CheckCircle2} label="Answered" value={formatCount(interview.answeredQuestions)} />
              <Metadata icon={Clock3} label="Duration" value={formatDuration(interview.durationInSeconds)} />
              <Metadata icon={CalendarDays} label="Started" value={formatDate(interview.startedAt)} />
              <Metadata icon={CalendarDays} label="Completed" value={formatDate(interview.completedAt)} />
            </div>
          </div>
          <ScoreRing score={interview.overallScore} />
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="performance-title">
        <div className="flex items-start gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-[#eaf1ec] text-[#397055]"><Award size={19} /></span>
          <div><h2 id="performance-title" className="font-display text-lg">Performance breakdown</h2><p className="mt-1 text-xs text-muted">Average evaluation scores across your answers.</p></div>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {CRITERIA.map(([averageKey, percentageKey, label]) => (
            <PerformanceMetric
              key={averageKey}
              label={label}
              average={report.performanceBreakdown?.[averageKey]}
              percentage={report.performanceBreakdown?.[percentageKey]}
            />
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="question-chart-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 id="question-chart-title" className="font-display text-lg">Question-by-question scores</h2><p className="mt-1 text-xs text-muted">Answer scores from 0 to 100.</p></div>
          <span className="text-[11px] text-muted">Each bar is labeled by question number.</span>
        </div>
        <div className="mt-5 h-64 min-w-0 sm:h-80" role="img" aria-label={`Bar chart of scores for ${orderedQuestions.length} interview questions`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 2 }}>
              <CartesianGrid stroke="#e8ece8" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="questionLabel" tick={{ fill: "#71807d", fontSize: 11 }} axisLine={{ stroke: "#dce2de" }} tickLine={false} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: "#71807d", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => [`${value} / 100`, "Answer score"]} labelFormatter={(label) => `Question ${String(label).replace("Q", "")}`} contentStyle={{ border: "1px solid #dce2de", borderRadius: 10, fontSize: 12 }} />
              <Bar dataKey="score" name="Score" fill="#6b9a7a" radius={[5, 5, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <ScoreHighlight title="Highest-scoring question" question={report.highestScoringQuestion} icon={TrendingUp} />
          <ScoreHighlight title="Lowest-scoring question" question={report.lowestScoringQuestion} icon={TrendingDown} />
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <FeedbackSection title="Aggregate strengths" items={report.aggregateStrengths} kind="strength" />
        <FeedbackSection title="Aggregate improvements" items={report.aggregateImprovements} kind="improvement" />
      </div>

      <section className="grid gap-4" aria-labelledby="question-review-title">
        <div><h2 id="question-review-title" className="font-display text-xl">Detailed question review</h2><p className="mt-1 text-xs text-muted">Expand a question to review its submitted answer and saved evaluation.</p></div>
        {orderedQuestions.map((question) => (
          <QuestionReview key={String(question.questionId)} question={question} />
        ))}
      </section>

      <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <Link to="/dashboard" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] border border-[#dce2de] px-4 text-[13px] font-bold text-ink transition hover:bg-[#f1f4f1]"><ArrowLeft size={15} /> Back to Dashboard</Link>
        <Link to="/interviews/history" className="inline-flex min-h-10 items-center justify-center rounded-[7px] border border-[#dce2de] px-4 text-[13px] font-bold text-ink transition hover:bg-[#f1f4f1]">View Interview History</Link>
        <Link to="/interviews" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] bg-navy px-4 text-[13px] font-bold text-white transition hover:bg-[#234954]">Start Another Interview <ArrowRight size={15} /></Link>
      </div>
    </div>
  );
}

function validateReport(data, requestedId) {
  const report = data && typeof data === "object" ? data : null;
  const interview = report?.interview;
  if (!report?.success || !interview || !Array.isArray(report.questions)) {
    throw new Error("The report response is incomplete. Please retry.");
  }
  if (String(interview.interviewId) !== String(requestedId)) throw new Error("The report does not match this interview. Please retry.");
  if (interview.status !== "COMPLETED") throw Object.assign(new Error("This interview report is available after the interview is completed."), { kind: "incomplete" });
  if (report.questions.length === 0) throw new Error("This completed interview has no question results to display.");
  const questionIds = new Set();
  for (const question of report.questions) {
    if (
      !question || !question.questionId || !Number.isInteger(question.order) || question.order < 1 ||
      typeof question.question !== "string" || typeof question.category !== "string" ||
      typeof question.candidateAnswer !== "string" || !isInRange(question.score, 0, 100)
    ) throw new Error("One or more question results are missing required report data. Please retry.");
    if (questionIds.has(String(question.questionId))) throw new Error("The report contains duplicate question results. Please retry.");
    questionIds.add(String(question.questionId));
  }
  return {
    ...report,
    aggregateStrengths: textList(report.aggregateStrengths),
    aggregateImprovements: textList(report.aggregateImprovements),
  };
}

function describeReportError(error) {
  if (error.kind === "incomplete" || error.response?.status === 409) {
    return { kind: "incomplete", message: error.response?.data?.message || error.message || "This interview report is available after completion." };
  }
  if (error.response?.status === 400) return { kind: "error", message: "This interview link is invalid. Check the address and try again." };
  if (error.response?.status === 401) return { kind: "error", message: "Your session has expired. Sign in again to view this report." };
  if (error.response?.status === 404) return { kind: "error", message: "This interview report was not found or is not available to your account." };
  if (error.response) return { kind: "error", message: error.response.data?.message || "Unable to load this interview report. Please try again." };
  return { kind: "error", message: error.message || "Unable to reach Prepwise. Check your connection and try again." };
}

function ScoreRing({ score }) {
  const valid = isInRange(score, 0, 100);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = valid ? circumference * (1 - score / 100) : circumference;
  return (
    <div className="flex shrink-0 flex-col items-center gap-2 self-center rounded-xl bg-[#f7f9f7] px-6 py-4" role="img" aria-label={`Overall interview score: ${valid ? `${score} out of 100` : "unavailable"}`}>
      <svg className="size-32 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#e4eae4" strokeWidth="8" />
        {valid && <circle cx="50" cy="50" r={radius} fill="none" stroke="#6b9a7a" strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} />}
      </svg>
      <div className="-mt-[106px] grid size-20 place-content-center text-center">
        <strong className="font-display text-xl text-ink">{valid ? score : "—"}</strong>
        <span className="text-[10px] text-muted">out of 100</span>
      </div>
      <span className="mt-3 text-xs font-bold text-ink">Overall score</span>
    </div>
  );
}

function Metadata({ icon: Icon, label, value }) {
  return <div className="flex min-w-0 items-start gap-2.5"><Icon size={15} className="mt-0.5 shrink-0 text-[#648171]" /><div className="min-w-0"><p className="text-[11px] text-muted">{label}</p><p className="mt-1 break-words text-xs font-semibold text-ink">{value}</p></div></div>;
}

function PerformanceMetric({ label, average, percentage }) {
  const validAverage = isInRange(average, 0, 25);
  const validPercentage = isInRange(percentage, 0, 100);
  return (
    <div className="rounded-lg border border-line bg-[#fafbf9] p-4">
      <div className="flex items-center justify-between gap-3"><h3 className="text-xs font-bold text-ink">{label}</h3><span className="font-mono text-[11px] text-muted">{validAverage ? `${average} / 25` : "Score unavailable"}</span></div>
      {validPercentage ? (
        <>
          <progress className="progress mt-3 h-2 w-full bg-[#edf0ed] text-[#6b9a7a]" value={percentage} max="100" aria-label={`${label}: ${percentage} percent`} />
          <p className="mt-2 text-right text-[11px] font-semibold text-[#536167]">{percentage}% normalized</p>
        </>
      ) : <p className="mt-3 text-xs text-muted">Percentage unavailable</p>}
    </div>
  );
}

function ScoreHighlight({ title, question, icon: Icon }) {
  if (!question || !isInRange(question.score, 0, 100)) {
    return <div className="rounded-lg border border-line p-4"><p className="text-xs font-bold text-ink">{title}</p><p className="mt-2 text-xs text-muted">No score available.</p></div>;
  }
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-lg border border-line p-4">
      <Icon size={17} className="mt-0.5 shrink-0 text-[#648171]" />
      <div className="min-w-0"><p className="text-[11px] font-bold text-ink">{title} · Question {question.order}</p><p className="mt-1 break-words text-xs leading-relaxed text-muted">{question.question}</p><p className="mt-2 font-mono text-xs font-bold text-ink">{question.score} / 100</p></div>
    </div>
  );
}

function FeedbackSection({ title, items, kind }) {
  const list = textList(items);
  return (
    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="font-display text-lg">{title}</h2>
      {list.length ? <ul className="mt-4 grid gap-3">{list.map((item, index) => <li key={`${item}-${index}`} className="flex items-start gap-2.5 text-sm leading-relaxed text-[#536167]"><span className={`mt-1.5 size-2 shrink-0 rounded-full ${kind === "strength" ? "bg-[#6b9a7a]" : "bg-[#c28b55]"}`} />{item}</li>)}</ul> : <p className="mt-3 rounded-lg bg-[#f7f8f7] p-3 text-xs text-muted">No {kind === "strength" ? "aggregate strengths" : "aggregate improvements"} were recorded.</p>}
    </section>
  );
}

function QuestionReview({ question }) {
  const id = `question-review-${String(question.questionId).replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const evaluation = {
    score: question.score,
    relevance: question.relevance,
    clarity: question.clarity,
    structure: question.structure,
    completeness: question.completeness,
    feedback: question.feedback,
    strengths: question.strengths,
    improvements: question.improvements,
  };
  return (
    <details className="group overflow-hidden rounded-xl border border-line bg-surface">
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4 outline-none transition hover:bg-[#fafbf9] focus-visible:ring-2 focus-visible:ring-[#6b9a7a] sm:p-5">
        <div className="flex min-w-0 items-start gap-3"><span className="grid size-9 shrink-0 place-content-center rounded-lg bg-[#eaf1ec] text-xs font-bold text-[#397055]">{question.order}</span><div className="min-w-0"><p className="text-[10px] font-mono uppercase tracking-[0.07em] text-[#648171]">{question.category || "Interview question"}</p><p className="mt-1 line-clamp-2 break-words text-sm font-semibold leading-relaxed text-ink">{question.question}</p></div></div>
        <span className="flex shrink-0 items-center gap-2 text-xs font-bold text-ink">{question.score} / 100 <span className="text-muted transition group-open:rotate-90">›</span></span>
      </summary>
      <div className="grid min-w-0 gap-4 border-t border-line p-4 sm:p-5">
        <div className="min-w-0 rounded-lg bg-[#fafbf9] p-4">
          <h3 className="text-xs font-bold text-ink">Submitted answer</h3>
          <p className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words text-sm leading-relaxed text-[#536167]">{question.candidateAnswer || "No answer text is available."}</p>
        </div>
        <AnswerEvaluation evaluation={evaluation} titleId={`${id}-evaluation-title`} />
      </div>
    </details>
  );
}

function formatLabel(value) {
  if (typeof value !== "string" || !value) return "Unavailable";
  if (value.toUpperCase() === "HR") return "HR";
  return value.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatCount(value) {
  return Number.isInteger(value) && value >= 0 ? value : "Unavailable";
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "Unavailable";
  const rounded = Math.floor(seconds);
  return `${Math.floor(rounded / 60)}m ${rounded % 60}s`;
}

function formatDate(value) {
  if (!value) return "Unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unavailable" : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function isInRange(value, minimum, maximum) {
  return typeof value === "number" && Number.isFinite(value) && value >= minimum && value <= maximum;
}

function textList(value) {
  return Array.isArray(value) ? value.filter((item) => typeof item === "string").map((item) => item.trim()).filter(Boolean) : [];
}
