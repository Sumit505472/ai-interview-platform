import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  CircleHelp,
  LoaderCircle,
  MessagesSquare,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import { Button } from "../../components/common/Button";
import { PageHeader } from "../../components/common/PageHeader";
import { EmptyState, ErrorState, Loading } from "../../components/common/States";
import { getInterviewState, submitInterviewAnswer } from "../../services/interviews";

const MAX_ANSWER_LENGTH = 5000;

export function HRInterviewSession() {
  const { id } = useParams();
  const [interview, setInterview] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState(null);
  const [answeredQuestionCount, setAnsweredQuestionCount] = useState(0);
  const [totalQuestionCount, setTotalQuestionCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [syncNotice, setSyncNotice] = useState("");
  const [validationError, setValidationError] = useState("");
  const requestVersion = useRef(0);
  const submissionLock = useRef(null);
  const activeId = useRef(id);
  const currentQuestionRef = useRef(null);
  activeId.current = id;

  const loadState = useCallback(async ({ quiet = false, afterSubmission = false } = {}) => {
    const version = ++requestVersion.current;
    if (quiet) {
      if (afterSubmission) setSyncNotice("");
      else setSubmitError("");
    } else {
      setLoading(true);
      setLoadError("");
    }

    try {
      const data = await getInterviewState(id);
      if (version !== requestVersion.current || activeId.current !== id) return false;
      const parsed = validateInterviewState(data, id);
      const previousQuestion = currentQuestionRef.current;
      if (previousQuestion?._id && parsed.currentQuestion?._id && previousQuestion._id !== parsed.currentQuestion._id) {
        setAnswer("");
        setValidationError("");
      }
      currentQuestionRef.current = parsed.currentQuestion;
      setInterview(parsed.interview);
      setCurrentQuestion(parsed.currentQuestion);
      setEvaluation(parsed.currentQuestion?.evaluation || null);
      setAnsweredQuestionCount(parsed.answeredQuestionCount);
      setTotalQuestionCount(parsed.totalQuestionCount);
      setLoadError("");
      if (afterSubmission) setSyncNotice("");
      else if (quiet) setSubmitError("");
      return true;
    } catch (error) {
      if (version !== requestVersion.current || activeId.current !== id) return false;
      const message = getRequestError(error, "load");
      if (afterSubmission) {
        setSyncNotice(`Your answer was saved, but the latest interview state could not be loaded. ${message}`);
      } else if (quiet) {
        setSubmitError(message);
      } else {
        setLoadError(message);
      }
      return false;
    } finally {
      if (version === requestVersion.current && activeId.current === id && !quiet) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    currentQuestionRef.current = null;
    setInterview(null);
    setCurrentQuestion(null);
    setAnswer("");
    setEvaluation(null);
    setAnsweredQuestionCount(0);
    setTotalQuestionCount(0);
    setLoading(true);
    setLoadError("");
    setSubmitError("");
    setSyncNotice("");
    setValidationError("");
    setSubmitting(false);
    if (submissionLock.current?.id !== id) submissionLock.current = null;
    loadState();
    return () => {
      requestVersion.current += 1;
    };
  }, [id, loadState]);

  const handleAnswerChange = (event) => {
    setAnswer(event.target.value);
    setValidationError("");
    setSubmitError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submissionLock.current || !currentQuestion || interview?.status !== "IN_PROGRESS") return;

    const trimmedAnswer = answer.trim();
    if (!trimmedAnswer) {
      setValidationError("Write an answer before submitting.");
      return;
    }
    if (trimmedAnswer.length > MAX_ANSWER_LENGTH) {
      setValidationError(`Your answer must be ${MAX_ANSWER_LENGTH.toLocaleString()} characters or fewer.`);
      return;
    }
    if (currentQuestion.status !== "PENDING") return;

    const questionId = currentQuestion._id;
    const requestId = id;
    submissionLock.current = { id: requestId, questionId };
    setSubmitting(true);
    setSubmitError("");
    setSyncNotice("");
    setValidationError("");
    try {
      const result = await submitInterviewAnswer(requestId, { questionId, answer: trimmedAnswer });
      if (activeId.current !== requestId) return;
      if (!result?.success || (result.questionId && result.questionId !== questionId)) {
        throw new Error("The answer response was incomplete. Reload the interview state before trying again.");
      }

      const savedEvaluation = result.evaluation || null;
      const answeredQuestion = { ...currentQuestionRef.current, status: "ANSWERED" };
      currentQuestionRef.current = answeredQuestion;
      setCurrentQuestion(answeredQuestion);
      setEvaluation(savedEvaluation);
      setAnsweredQuestionCount((count) => Math.min(totalQuestionCount || count + 1, count + 1));
      setSyncNotice("Answer evaluated successfully.");
      await loadState({ quiet: true, afterSubmission: true });
      // A failed refresh does not undo a successfully saved answer.
      if (activeId.current === requestId && submissionLock.current?.questionId === questionId) {
        setSyncNotice((notice) => notice || "Answer evaluated successfully.");
      }
    } catch (error) {
      if (activeId.current !== requestId) return;
      if (error.response?.status === 409) {
        setSubmitError("The interview changed before your answer could be saved. Refreshing the current state…");
        const recovered = await loadState({ quiet: true });
        if (!recovered && activeId.current === requestId) {
          setSubmitError("The interview state changed, and Prepwise could not refresh it. Retry loading the state; your answer was not resubmitted.");
        }
      } else {
        setSubmitError(getRequestError(error, "submit"));
      }
    } finally {
      if (submissionLock.current?.id === requestId && submissionLock.current?.questionId === questionId) {
        submissionLock.current = null;
        if (activeId.current === requestId) setSubmitting(false);
      }
    }
  };

  if (loading) return <Loading label="Restoring your HR interview" />;

  if (loadError) {
    return (
      <section className="rounded-xl border border-[#ead8d3] bg-surface p-5 sm:p-8">
        <ErrorState message={loadError} />
        <div className="mt-4 flex justify-center">
          <Button type="button" variant="secondary" className="gap-2" onClick={() => loadState()}>
            <RefreshCw size={15} /> Retry loading
          </Button>
        </div>
      </section>
    );
  }

  if (!interview) return null;

  const total = totalQuestionCount || interview.totalQuestions || 0;
  const progress = total > 0 ? Math.min(100, Math.round((answeredQuestionCount / total) * 100)) : 0;
  const questionNumber = currentQuestion?.order || Math.min((interview.currentQuestionIndex || 0) + 1, total || 1);
  const questionAnswered = currentQuestion?.status === "ANSWERED";
  const canAnswer = interview.status === "IN_PROGRESS" && currentQuestion && !questionAnswered;

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-5 sm:gap-6">
      <PageHeader
        title="HR Mock Interview"
        description="Take your time and answer each question as clearly as you can."
        action={(
          <Link to="/interviews" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] border border-[#dce2de] px-3 text-[12px] font-bold text-ink transition hover:bg-[#f1f4f1] sm:px-4 sm:text-[13px]">
            <ArrowLeft size={15} /> <span className="hidden min-[420px]:inline">Interview setup</span><span className="min-[420px]:hidden">Back</span>
          </Link>
        )}
      />

      <section className="rounded-xl border border-line bg-surface p-4 shadow-[0_7px_20px_rgba(23,33,38,0.025)] sm:p-6" aria-label="Interview status and progress">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf1ec] px-3 py-1.5 text-[11px] font-bold text-[#397055]"><MessagesSquare size={14} /> {interview.type || "HR"} interview</span>
            <span className="rounded-full bg-[#f2f4f3] px-3 py-1.5 text-[11px] font-bold text-[#56645d]">{formatLabel(interview.difficulty)}</span>
          </div>
          <StatusBadge status={interview.status} />
        </div>

        <div className="mt-5 grid gap-2 sm:flex sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-lg">Question {questionNumber} <span className="text-muted">of {total || "—"}</span></p>
            <p className="mt-1 text-xs text-muted">{answeredQuestionCount} of {total || "—"} answered</p>
          </div>
          <p className="text-xs font-bold text-[#648171]">{progress}% complete</p>
        </div>
        <progress className="progress mt-3 h-2 w-full bg-[#edf0ed] text-[#6b9a7a]" value={progress} max="100" aria-label="Interview progress" />
      </section>

      {interview.status === "COMPLETED" ? (
        <section className="rounded-xl border border-[#dfe9e0] bg-surface p-5 sm:p-8">
          <EmptyState
            title="Interview completed"
            description="You have answered all questions in this interview. Your session is read-only."
            action={<p className="mt-2 rounded-lg bg-[#eff4ef] px-4 py-3 text-sm font-bold text-[#397055]">Overall score: {formatScore(interview.overallScore)}</p>}
          />
        </section>
      ) : interview.status === "ABANDONED" ? (
        <section className="rounded-xl border border-line bg-surface p-5 sm:p-8">
          <EmptyState title="Interview ended" description="This interview was abandoned and can no longer accept answers." />
        </section>
      ) : !currentQuestion ? (
        <section className="rounded-xl border border-[#ead8d3] bg-surface p-5 sm:p-8">
          <ErrorState message="The interview is in progress, but no current question was returned." />
          <div className="mt-4 flex justify-center"><Button type="button" variant="secondary" className="gap-2" onClick={() => loadState()}><RefreshCw size={15} /> Reload state</Button></div>
        </section>
      ) : (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.68fr)]">
          <section className="min-w-0 rounded-xl border border-line bg-surface p-5 shadow-[0_7px_20px_rgba(23,33,38,0.025)] sm:p-7">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf1ec] text-[#397055]"><Sparkles size={19} /></span>
              <div className="min-w-0">
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#648171]">AI interviewer</span>
                <p className="mt-1 text-[11px] font-semibold text-muted">{currentQuestion.category || "HR question"}</p>
              </div>
            </div>
            <h2 className="mt-6 break-words font-display text-xl leading-snug tracking-[-0.02em] sm:text-2xl">{currentQuestion.question}</h2>

            <form onSubmit={handleSubmit} className="mt-7">
              <label htmlFor="interview-answer" className="mb-2 flex items-center justify-between gap-3 text-xs font-bold text-ink">
                <span>Your answer</span>
                <span className={`font-mono text-[10px] font-medium ${answer.length >= MAX_ANSWER_LENGTH ? "text-[#a94438]" : "text-muted"}`}>
                  {answer.length.toLocaleString()} / {MAX_ANSWER_LENGTH.toLocaleString()}
                </span>
              </label>
              <textarea
                id="interview-answer"
                className="min-h-48 w-full resize-y rounded-lg border border-[#dce2de] bg-white px-3.5 py-3 text-sm leading-relaxed text-ink outline-none transition placeholder:text-[#9aa6a0] focus:border-[#6b9a7a] focus:ring-2 focus:ring-[#6b9a7a]/15 disabled:bg-[#f6f7f6] sm:min-h-56 sm:px-4"
                placeholder="Write your response here…"
                value={answer}
                onChange={handleAnswerChange}
                maxLength={MAX_ANSWER_LENGTH}
                disabled={!canAnswer || submitting}
                aria-describedby="answer-help answer-error"
              />
              <div className="mt-2 flex items-start gap-2 text-[11px] leading-relaxed text-muted" id="answer-help"><CircleHelp size={14} className="mt-0.5 shrink-0" /> Your answer is limited to 5,000 characters.</div>

              {validationError && <p id="answer-error" className="mt-3 rounded-lg border border-[#f0d7d2] bg-[#fff7f5] px-3 py-2.5 text-xs text-[#a94438]" role="alert">{validationError}</p>}
              {submitError && (
                <div className="mt-3 flex flex-col gap-2 rounded-lg border border-[#f0d7d2] bg-[#fff7f5] p-3 text-xs leading-relaxed text-[#a94438] sm:flex-row sm:items-center sm:justify-between">
                  <p role="alert">{submitError}</p>
                  {submitError.includes("refresh") || submitError.includes("Reload") ? <Button type="button" variant="ghost" className="shrink-0 gap-2" onClick={() => loadState({ quiet: true })}><RefreshCw size={14} /> Reload state</Button> : null}
                </div>
              )}
              {syncNotice && <p className="mt-3 flex items-center gap-2 rounded-lg border border-[#dce9df] bg-[#f2f7f2] px-3 py-2.5 text-xs font-semibold text-[#397055]" role="status"><CheckCircle2 size={15} /> {syncNotice}</p>}

              {questionAnswered && (
                <div className="mt-4 rounded-lg border border-[#dce9df] bg-[#f2f7f2] p-3.5 text-xs text-[#397055]" role="status">
                  <p className="flex items-center gap-2 font-bold"><CheckCircle2 size={15} /> Answer evaluated successfully</p>
                  {evaluation && <p className="mt-1.5 pl-[23px] text-[#56645d]">Saved score: {formatScore(evaluation.score)}</p>}
                  <p className="mt-1.5 pl-[23px] text-[#56645d]">Your answer is saved. Reload the interview state to restore the saved evaluation if needed.</p>
                </div>
              )}

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button type="submit" className="w-full gap-2 sm:w-auto" disabled={!canAnswer || submitting || Boolean(submissionLock.current)}>
                  {submitting ? <><LoaderCircle className="animate-spin" size={16} /> Evaluating your answer…</> : <>Submit answer <Send size={15} /></>}
                </Button>
                {questionAnswered && <Button type="button" variant="ghost" className="w-full gap-2 sm:w-auto" onClick={() => loadState({ quiet: true })}><RefreshCw size={14} /> Reload state</Button>}
              </div>
            </form>
          </section>

          <aside className="grid content-start gap-4">
            <section className="rounded-xl border border-[#dfe9e0] bg-[#eff4ef] p-5 sm:p-6">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#648171]"><Sparkles size={13} /> Session guide</span>
              <h3 className="mt-2 font-display text-lg">Take a moment to think</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">Use a specific example when you can. Your answer will be evaluated after you submit it.</p>
              <dl className="mt-5 grid gap-3 border-t border-[#dce6dd] pt-4 text-xs">
                <SessionDetail label="Question" value={`${questionNumber} of ${total || "—"}`} />
                <SessionDetail label="Answered" value={`${answeredQuestionCount} of ${total || "—"}`} />
                <SessionDetail label="Difficulty" value={formatLabel(interview.difficulty)} />
              </dl>
            </section>
            {evaluation && questionAnswered && (
              <section className="rounded-xl border border-line bg-surface p-5">
                <p className="text-[10px] font-mono uppercase tracking-[0.08em] text-muted">Saved evaluation</p>
                <p className="mt-2 font-display text-2xl text-[#397055]">{formatScore(evaluation.score)}</p>
                <p className="mt-1 text-xs text-muted">Your evaluation was restored from this interview.</p>
              </section>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

function validateInterviewState(data, requestedId) {
  const interview = data?.interview;
  if (!data?.success || !interview || !interview._id) {
    throw new Error("Prepwise returned incomplete interview data. Please retry loading the state.");
  }
  if (String(interview._id) !== String(requestedId)) {
    throw new Error("The returned interview does not match this session. Please retry.");
  }
  if (!["IN_PROGRESS", "COMPLETED", "ABANDONED"].includes(interview.status)) {
    throw new Error("This interview has an unrecognized status. Please retry or contact support.");
  }

  const question = data.currentQuestion || null;
  if (interview.status === "IN_PROGRESS" && (!question?._id || !question.question || !Number.isInteger(question.order))) {
    throw new Error("The interview state is missing its current question. Please retry loading the state.");
  }
  if (question && question.status !== "PENDING" && question.status !== "ANSWERED") {
    throw new Error("The current question has an unrecognized status. Please retry loading the state.");
  }
  const total = data.totalQuestionCount ?? interview.totalQuestions;
  const answered = data.answeredQuestionCount;
  if (!Number.isInteger(total) || total < 1 || !Number.isInteger(answered) || answered < 0) {
    throw new Error("The interview progress data is incomplete. Please retry loading the state.");
  }
  return {
    interview,
    currentQuestion: question,
    answeredQuestionCount: Math.min(answered, total),
    totalQuestionCount: total,
  };
}

function getRequestError(error, action) {
  if (error.response?.status === 400) return "This interview link is invalid. Check the address and try again.";
  if (error.response?.status === 401) return "Your session has expired or you are not signed in. Sign in and try again.";
  if (error.response?.status === 404) return "This interview was not found or is not available to your account.";
  if (error.response?.status === 409) return "The interview state changed. Reload the current state before continuing.";
  if (error.response?.status === 502) return error.response.data?.message || "The answer evaluation service is temporarily unavailable. Your answer is still here; please retry.";
  if (error.response?.status >= 500) return error.response.data?.message || `Prepwise could not ${action === "load" ? "load this interview" : "save your answer"}. Please try again.`;
  if (error.response) return error.response.data?.message || `Unable to ${action === "load" ? "load this interview" : "submit your answer"}. Please try again.`;
  if (error.message && !error.response) return error.message;
  return `Unable to ${action === "load" ? "reach the interview" : "submit your answer"}. Check your connection and retry.`;
}

function formatLabel(value) {
  if (!value) return "Unavailable";
  return String(value).toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatScore(value) {
  return typeof value === "number" && Number.isFinite(value) ? `${Number(value.toFixed(2))} / 100` : "Not available";
}

function StatusBadge({ status }) {
  const styles = status === "COMPLETED"
    ? "bg-[#eaf1ec] text-[#397055]"
    : status === "ABANDONED"
      ? "bg-[#fbe8e4] text-[#a94438]"
      : "bg-[#fff3df] text-[#94631d]";
  return <span className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${styles}`}>{formatLabel(status)}</span>;
}

function SessionDetail({ label, value }) {
  return <div className="flex items-center justify-between gap-3"><dt className="text-muted">{label}</dt><dd className="font-bold text-ink">{value}</dd></div>;
}
