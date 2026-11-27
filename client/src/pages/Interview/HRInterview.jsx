import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock3,
  FileText,
  History,
  LoaderCircle,
  MessagesSquare,
  RotateCw,
  Sparkles,
} from "lucide-react";
import { Button } from "../../components/common/Button";
import { PageHeader } from "../../components/common/PageHeader";
import { getResumes } from "../../services/resumes";
import { startHRInterview } from "../../services/interviews";

const DIFFICULTIES = [
  { value: "EASY", label: "Easy", description: "Warm up with familiar interview prompts." },
  { value: "MEDIUM", label: "Medium", description: "Practice common behavioral questions." },
  { value: "HARD", label: "Hard", description: "Prepare for deeper, more nuanced prompts." },
];
const QUESTION_COUNTS = [3, 5, 10, 15];

export function HRInterview() {
  const navigate = useNavigate();
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [resumes, setResumes] = useState([]);
  const [resumesLoading, setResumesLoading] = useState(true);
  const [resumesError, setResumesError] = useState("");
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);
  const startLock = useRef(false);

  const loadResumes = useCallback(async () => {
    setResumesLoading(true);
    setResumesError("");
    try {
      const userResumes = await getResumes();
      const resumeList = Array.isArray(userResumes) ? userResumes : [];
      setResumes(resumeList);
      setSelectedResumeId((currentId) => (
        resumeList.some((resume) => resume._id === currentId) ? currentId : ""
      ));
    } catch (error) {
      setResumesError(getResumeErrorMessage(error));
    } finally {
      setResumesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (startLock.current) return;

    if (!DIFFICULTIES.some((option) => option.value === difficulty)) {
      setStartError("Choose an interview difficulty to continue.");
      return;
    }
    if (!QUESTION_COUNTS.includes(totalQuestions)) {
      setStartError("Choose between 3 and 15 interview questions.");
      return;
    }
    if (selectedResumeId && !resumes.some((resume) => resume._id === selectedResumeId)) {
      setStartError("That resume is no longer available. Choose another resume or continue without one.");
      return;
    }

    startLock.current = true;
    setStarting(true);
    setStartError("");
    const configuration = { difficulty, totalQuestions };
    if (selectedResumeId) configuration.resumeId = selectedResumeId;

    try {
      const result = await startHRInterview(configuration);
      const interviewId = result?.interview?._id;
      if (!result?.success || !interviewId) {
        setStartError("Prepwise did not return an interview ID. Please try again.");
        return;
      }
      navigate(`/interview/hr/${encodeURIComponent(interviewId)}`, {
        state: { difficulty, totalQuestions },
      });
    } catch (error) {
      setStartError(getStartErrorMessage(error));
    } finally {
      startLock.current = false;
      setStarting(false);
    }
  };

  const selectedResume = resumes.find((resume) => resume._id === selectedResumeId);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Set up your HR interview"
        description="Choose a difficulty and length, then practice with questions tailored to your experience."
        action={<Link to="/interviews/history" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] border border-[#dce2de] px-4 text-[13px] font-bold text-ink transition hover:bg-[#f1f4f1]"><History size={15} /> Interview History</Link>}
      />

      <form onSubmit={handleSubmit} className="grid items-start gap-5 min-[980px]:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
        <div className="grid min-w-0 gap-5">
          <section className="rounded-xl border border-line bg-surface p-5 shadow-[0_7px_20px_rgba(23,33,38,0.035)] sm:p-6" aria-labelledby="difficulty-title">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#eaf1ec] text-[#397055]"><MessagesSquare size={20} /></span>
              <div>
                <h2 id="difficulty-title" className="font-display text-lg">Choose your difficulty</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">You can adjust the challenge before starting.</p>
              </div>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Interview difficulty">
              {DIFFICULTIES.map((option) => {
                const selected = difficulty === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => { setDifficulty(option.value); setStartError(""); }}
                    className={`min-h-[118px] rounded-lg border p-4 text-left transition ${selected ? "border-[#6e9a7d] bg-[#f0f6f1] ring-2 ring-[#dce9df]" : "border-line bg-white hover:border-[#bdcec2] hover:bg-[#fafcfb]"}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <strong className="text-sm text-ink">{option.label}</strong>
                      <span className={`flex size-5 items-center justify-center rounded-full border ${selected ? "border-[#397055] bg-[#397055] text-white" : "border-[#cfd8d2] text-transparent"}`}><Check size={12} strokeWidth={3} /></span>
                    </span>
                    <span className="mt-2 block text-xs leading-[1.55] text-muted">{option.description}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5 shadow-[0_7px_20px_rgba(23,33,38,0.035)] sm:p-6" aria-labelledby="questions-title">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#fbe9e3] text-coral"><Clock3 size={20} /></span>
              <div>
                <h2 id="questions-title" className="font-display text-lg">Interview length</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">Select how many questions you want to practice.</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="Number of interview questions">
              {QUESTION_COUNTS.map((count) => {
                const selected = totalQuestions === count;
                return (
                  <button
                    key={count}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => { setTotalQuestions(count); setStartError(""); }}
                    className={`flex min-h-12 items-center justify-center gap-2 rounded-lg border text-sm font-bold transition ${selected ? "border-[#6e9a7d] bg-[#f0f6f1] text-[#2b604e]" : "border-line text-muted hover:border-[#bdcec2] hover:text-ink"}`}
                  >
                    {selected && <Check size={15} />} {count} questions
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5 shadow-[0_7px_20px_rgba(23,33,38,0.035)] sm:p-6" aria-labelledby="resume-title">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#eaf0f5] text-[#45677b]"><FileText size={20} /></span>
                <div>
                  <h2 id="resume-title" className="font-display text-lg">Personalize with a resume <span className="font-sans text-xs font-normal text-muted">Optional</span></h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted">Resume context helps tailor questions to your background.</p>
                </div>
              </div>
              {!resumesLoading && resumesError && (
                <button type="button" onClick={loadResumes} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#397055] hover:underline">
                  <RotateCw size={14} /> Retry
                </button>
              )}
            </div>

            {resumesLoading ? (
              <div className="mt-5 h-11 animate-pulse rounded-lg bg-[#e9eeea]" aria-label="Loading resumes" aria-busy="true" />
            ) : resumesError ? (
              <div className="mt-4 rounded-lg border border-[#f0d7d2] bg-[#fff7f5] p-3.5" role="alert">
                <p className="flex items-start gap-2 text-xs leading-relaxed text-[#a94438]"><AlertCircle size={16} className="mt-0.5 shrink-0" />{resumesError} You can still continue without a resume.</p>
                <button type="button" onClick={() => setSelectedResumeId("")} className="mt-2 text-xs font-bold text-[#397055] hover:underline">Continue without resume</button>
              </div>
            ) : resumes.length === 0 ? (
              <div className="mt-4 flex flex-col gap-2 rounded-lg border border-dashed border-[#cfd8d2] bg-[#fafcfb] p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-relaxed text-muted">You haven’t uploaded a resume yet. You can still start a general HR interview.</p>
                <span className="shrink-0 text-[11px] font-bold text-[#648171]">No resume selected</span>
              </div>
            ) : (
              <label className="mt-5 block">
                <span className="sr-only">Select an optional resume</span>
                <select
                  className="select select-bordered min-h-11 w-full rounded-lg border-line bg-white text-sm text-ink focus:border-[#6e9a7d] focus:outline-none"
                  value={selectedResumeId}
                  onChange={(event) => { setSelectedResumeId(event.target.value); setStartError(""); }}
                >
                  <option value="">No resume — general interview</option>
                  {resumes.map((resume) => (
                    <option key={resume._id} value={resume._id}>{resume.fileName || "Untitled resume"}</option>
                  ))}
                </select>
              </label>
            )}
          </section>
        </div>

        <aside className="min-w-0 rounded-xl border border-[#dfe9e0] bg-[#eff4ef] p-5 sm:p-6 min-[980px]:sticky min-[980px]:top-[100px]" aria-label="Interview configuration summary">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.08em] text-[#648171] uppercase"><Sparkles size={13} /> Your session</span>
          <h2 className="mt-2 font-display text-xl">Ready when you are</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">Here’s what your practice session will include.</p>

          <dl className="mt-6 grid gap-4 border-y border-[#dce6dd] py-5">
            <SummaryRow label="Interview type" value="HR mock interview" />
            <SummaryRow label="Difficulty" value={DIFFICULTIES.find((item) => item.value === difficulty)?.label || difficulty} />
            <SummaryRow label="Questions" value={`${totalQuestions} questions`} />
            <SummaryRow label="Resume context" value={selectedResume ? selectedResume.fileName || "Selected resume" : "None"} />
          </dl>

          <div className="mt-5 rounded-lg border border-[#dce6dd] bg-white/70 p-3.5">
            <p className="text-xs leading-relaxed text-muted">Your interview and first question will be prepared when you start. You can continue without a resume.</p>
          </div>

          {startError && (
            <p className="mt-4 flex items-start gap-2 rounded-lg border border-[#f0d7d2] bg-[#fff7f5] p-3 text-xs leading-relaxed text-[#a94438]" role="alert">
              <AlertCircle size={16} className="mt-0.5 shrink-0" /> {startError}
            </p>
          )}

          <Button type="submit" className="mt-5 w-full gap-2" disabled={starting}>
            {starting ? <><LoaderCircle className="animate-spin" size={16} /> Preparing your interview…</> : <>Start interview <ArrowRight size={16} /></>}
          </Button>
          {starting && <p className="mt-3 text-center text-[11px] leading-relaxed text-muted" aria-live="polite">Gemini is generating your first question. This may take a moment.</p>}
        </aside>
      </form>
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-4 text-xs">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="max-w-[65%] break-words text-right font-bold text-ink">{value}</dd>
    </div>
  );
}

function getResumeErrorMessage(error) {
  if (error.response?.status === 401) return "Your session has expired. Sign in again to load resumes.";
  return error.response?.data?.message || "Unable to load your resumes right now.";
}

function getStartErrorMessage(error) {
  if (error.response?.status === 401) return "Your session has expired. Sign in again before starting an interview.";
  if (error.response?.status === 502) return error.response.data?.message || "The question service is temporarily unavailable. Your settings are saved here; please retry.";
  if (!error.response) return "Unable to reach Prepwise. Check your connection and try again.";
  return error.response.data?.message || "Unable to start the interview. Please review your settings and try again.";
}
