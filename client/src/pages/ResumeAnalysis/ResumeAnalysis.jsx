import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BrainCircuit,
  Check,
  Lightbulb,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { Button } from "../../components/common/Button";
import { PageHeader } from "../../components/common/PageHeader";
import {
  analyzeResume,
  getSavedResumeAnalysis,
} from "../../services/resumeAnalysis";

export function ResumeAnalysis() {
  const { id } = useParams();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notAnalyzed, setNotAnalyzed] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  const loadAnalysis = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    setNotAnalyzed(false);
    try {
      setAnalysis(await getSavedResumeAnalysis(id));
    } catch (error) {
      const isMissingAnalysis =
        error.response?.status === 404 &&
        error.response?.data?.message === "Resume analysis not found";
      if (isMissingAnalysis) {
        setAnalysis(null);
        setNotAnalyzed(true);
      } else {
        setLoadError(getErrorMessage(error, "Unable to load this resume analysis."));
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAnalysis();
  }, [loadAnalysis]);

  const runAnalysis = async () => {
    if (analyzing) return;
    setAnalyzing(true);
    setAnalysisError("");
    try {
      const updatedAnalysis = await analyzeResume(id);
      if (!updatedAnalysis) {
        throw new Error("Analysis completed without returning a result. Try reloading the page.");
      }
      setAnalysis(updatedAnalysis);
      setNotAnalyzed(false);
    } catch (error) {
      setAnalysisError(
        getErrorMessage(error, "Unable to analyze this resume. Please try again."),
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        title="AI resume analysis"
        description="Review the signals and recommendations generated from your resume."
        action={
          <Link
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] border border-[#dce2de] px-[15px] text-[13px] font-bold text-ink transition-colors hover:bg-[#f1f4f1]"
            to={`/resume/${id}`}
          >
            <ArrowLeft size={16} /> Resume details
          </Link>
        }
      />

      {loading ? (
        <AnalysisPageSkeleton />
      ) : loadError ? (
        <section className="flex min-h-[280px] flex-col items-center justify-center gap-4 rounded-xl border border-[#ead8d3] bg-surface p-6 text-center">
          <ErrorMessage message={loadError} />
          <Button type="button" variant="secondary" className="gap-2" onClick={loadAnalysis}>
            <RefreshCw size={15} /> Try again
          </Button>
        </section>
      ) : notAnalyzed || !analysis ? (
        <section className="flex min-h-[310px] flex-col items-center justify-center gap-4 rounded-xl border border-line bg-surface p-6 text-center shadow-[0_7px_20px_rgba(23,33,38,0.025)]">
          <span className="flex size-12 items-center justify-center rounded-full bg-[#fbe5de] text-coral">
            <Sparkles size={22} />
          </span>
          <div>
            <h2 className="font-display text-xl">Not analyzed yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Run an AI analysis to see a resume summary, strengths, skill gaps, and ATS feedback.
            </p>
          </div>
          {analysisError && <ErrorMessage message={analysisError} />}
          <AnalyzeButton analyzing={analyzing} onClick={runAnalysis} />
        </section>
      ) : (
        <>
          {analysisError && (
            <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-[#ead8d3] bg-[#fff8f6] p-4 sm:flex-row sm:items-center">
              <ErrorMessage message={analysisError} />
              <Button
                type="button"
                variant="secondary"
                className="shrink-0 gap-2"
                onClick={runAnalysis}
                disabled={analyzing}
              >
                <RefreshCw size={14} /> Retry analysis
              </Button>
            </div>
          )}

          <section className="grid gap-4 lg:grid-cols-[minmax(250px,0.72fr)_minmax(0,1.28fr)]">
            <ScoreCard analysis={analysis} />
            <section className="rounded-xl border border-line bg-surface p-5 shadow-[0_7px_20px_rgba(23,33,38,0.025)] sm:p-7">
              <SectionEyebrow icon={BrainCircuit}>Resume summary</SectionEyebrow>
              <h2 className="mt-4 font-display text-xl leading-relaxed text-ink sm:text-2xl">
                {analysis.summary}
              </h2>
              {analysis.model && (
                <p className="mt-5 text-xs text-muted">Generated with {analysis.model}</p>
              )}
            </section>
          </section>

          <section className="grid gap-3 sm:grid-cols-2" aria-label="Resume signals">
            <SignalCard
              title="Strengths"
              icon={Check}
              items={analysis.strengths}
              tone="positive"
            />
            <SignalCard
              title="Weaknesses"
              icon={X}
              items={analysis.weaknesses}
              tone="negative"
            />
            <SignalCard
              title="Missing skills"
              icon={Lightbulb}
              items={analysis.missingSkills}
              tone="warning"
            />
            <SignalCard
              title="Improvement suggestions"
              icon={TrendingUp}
              items={analysis.suggestions}
              tone="neutral"
            />
          </section>

          <section className="grid gap-5 rounded-xl border border-line bg-surface p-5 shadow-[0_7px_20px_rgba(23,33,38,0.025)] sm:grid-cols-[minmax(160px,0.65fr)_minmax(0,1.35fr)] sm:items-start sm:p-7">
            <div>
              <SectionEyebrow icon={ShieldCheck}>ATS feedback</SectionEyebrow>
              <h2 className="mt-3 font-display text-xl">Applicant tracking systems</h2>
            </div>
            <p className="whitespace-pre-line text-sm leading-7 text-[#536167]">
              {analysis.atsFeedback || "No ATS feedback was returned for this analysis."}
            </p>
          </section>

          <div className="flex justify-end">
            <AnalyzeButton analyzing={analyzing} onClick={runAnalysis} label="Run analysis again" />
          </div>
        </>
      )}
    </div>
  );
}

function ScoreCard({ analysis }) {
  const score = Number(analysis.overallScore);
  const safeScore = Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0;

  return (
    <section className="grid content-start gap-5 rounded-xl bg-navy p-5 text-white shadow-[0_12px_30px_rgba(23,33,38,0.1)] sm:p-7">
      <SectionEyebrow icon={TrendingUp} light>
        Overall score
      </SectionEyebrow>
      <div className="flex items-baseline gap-2">
        <strong className="font-display text-6xl font-bold tracking-[-0.07em]">
          {analysis.overallScore}
        </strong>
        <span className="font-mono text-sm text-[#a8bbba]">/ 100</span>
      </div>
      <div>
        <div className="mb-2 flex justify-between text-[11px] text-[#a8bbba]">
          <span>Resume score</span>
          <span>{safeScore}%</span>
        </div>
        <progress
          className="progress progress-primary h-2 w-full bg-[#395157]"
          value={safeScore}
          max="100"
          aria-label={`Overall resume score: ${safeScore} out of 100`}
        />
      </div>
    </section>
  );
}

function SignalCard({ title, icon: Icon, items = [], tone }) {
  const tones = {
    positive: "bg-[#e0eee2] text-[#579264]",
    negative: "bg-[#f9dfdc] text-[#c55b51]",
    warning: "bg-[#f8ebd1] text-[#a77a30]",
    neutral: "bg-[#e6e7f0] text-[#5d668c]",
  };
  const signals = Array.isArray(items) ? items : [];

  return (
    <article className="min-w-0 rounded-xl border border-line bg-surface p-5 shadow-[0_7px_20px_rgba(23,33,38,0.025)] sm:p-6">
      <div className="flex items-center gap-2.5">
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${tones[tone]}`}>
          <Icon size={17} />
        </span>
        <h2 className="font-display text-base">{title}</h2>
        <span className="ml-auto font-mono text-[11px] text-muted">{signals.length}</span>
      </div>
      {signals.length ? (
        <ul className="mt-5 grid gap-3">
          {signals.map((item, index) => (
            <li className="flex gap-2.5 text-sm leading-relaxed text-[#536167]" key={`${item}-${index}`}>
              <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-current opacity-50" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-muted">No items were returned in this section.</p>
      )}
    </article>
  );
}

function SectionEyebrow({ icon: Icon, children, light = false }) {
  return (
    <span className={`inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.08em] ${light ? "text-[#a8bbba]" : "text-[#6e8179]"}`}>
      <Icon size={15} /> {children}
    </span>
  );
}

function AnalyzeButton({ analyzing, onClick, label = "Analyze resume" }) {
  return (
    <Button
      type="button"
      className="gap-2 bg-coral text-white hover:bg-[#dc5c42]"
      onClick={onClick}
      disabled={analyzing}
    >
      {analyzing ? (
        <LoaderCircle className="animate-spin" size={16} />
      ) : (
        <Sparkles size={16} />
      )}
      {analyzing ? "Analyzing resume…" : label}
    </Button>
  );
}

function ErrorMessage({ message }) {
  return (
    <p className="max-w-xl text-sm leading-relaxed text-[#a94438]" role="alert">
      {message}
    </p>
  );
}

function AnalysisPageSkeleton() {
  return (
    <div className="grid animate-pulse gap-4" aria-label="Loading resume analysis" aria-busy="true">
      <div className="grid gap-4 lg:grid-cols-[minmax(250px,0.72fr)_minmax(0,1.28fr)]">
        <div className="min-h-[230px] rounded-xl bg-[#dfe8e3]" />
        <div className="grid min-h-[230px] content-start gap-4 rounded-xl border border-line bg-surface p-6">
          <span className="h-3 w-32 rounded bg-[#e9eeea]" />
          <span className="h-5 w-4/5 rounded bg-[#e9eeea]" />
          <span className="h-5 w-3/5 rounded bg-[#e9eeea]" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
          <div className="min-h-[185px] rounded-xl border border-line bg-surface p-5" key={item}>
            <span className="block h-8 w-36 rounded bg-[#e9eeea]" />
            <span className="mt-6 block h-3 w-full rounded bg-[#e9eeea]" />
            <span className="mt-3 block h-3 w-4/5 rounded bg-[#e9eeea]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}
