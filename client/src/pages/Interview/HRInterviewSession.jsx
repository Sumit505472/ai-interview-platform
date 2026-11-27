import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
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
import { AnswerEvaluation } from "../../components/interview/AnswerEvaluation";
import { getInterviewState, getNextInterviewQuestion, submitInterviewAnswer } from "../../services/interviews";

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
  const [progressing, setProgressing] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [stateRecoveryError, setStateRecoveryError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [progressionError, setProgressionError] = useState("");
  const [syncNotice, setSyncNotice] = useState("");
  const [validationError, setValidationError] = useState("");
  const [confirmationRequired, setConfirmationRequired] = useState(false);
  const requestVersion = useRef(0);
  const operationLock = useRef(null);
  const mounted = useRef(false);
  const activeId = useRef(id);
  const currentQuestionRef = useRef(null);
  const answerRef = useRef("");
  activeId.current = id;

  const setDraft = (value) => {
    answerRef.current = value;
    setAnswer(value);
  };

  const loadState = useCallback(async ({ quiet = false, afterOperation = "" } = {}) => {
    const version = ++requestVersion.current;
    if (!quiet) {
      setLoading(true);
      setLoadError("");
    }

    try {
      const data = await getInterviewState(id);
      if (version !== requestVersion.current || activeId.current !== id) return false;
      const parsed = validateInterviewState(data, id);
      const previousQuestion = currentQuestionRef.current;
      const changedQuestion = previousQuestion?._id && parsed.currentQuestion?._id && String(previousQuestion._id) !== String(parsed.currentQuestion._id);
      const restoredAnswer = typeof parsed.currentQuestion?.answer === "string" ? parsed.currentQuestion.answer : null;
      if (changedQuestion) {
        setDraft(restoredAnswer || "");
        setValidationError("");
      } else if (restoredAnswer !== null) {
        setDraft(restoredAnswer);
      }

      currentQuestionRef.current = parsed.currentQuestion;
      setInterview(parsed.interview);
      setCurrentQuestion(parsed.currentQuestion);
      setEvaluation(parsed.currentQuestion?.evaluation || null);
      setAnsweredQuestionCount(parsed.answeredQuestionCount);
      setTotalQuestionCount(parsed.totalQuestionCount);
      setLoadError("");
      setStateRecoveryError("");
      setConfirmationRequired(false);
      setSyncNotice("");
      if (afterOperation === "answer") setSubmitError("");
      if (afterOperation === "progression") setProgressionError("");
      return true;
    } catch (error) {
      if (version !== requestVersion.current || activeId.current !== id) return false;
      const message = getRequestError(error, "load");
      if (!quiet) setLoadError(message);
      else setStateRecoveryError(message);
      if (afterOperation) {
        setSyncNotice(`The ${afterOperation} succeeded, but Prepwise could not refresh the interview state.`);
      }
      return false;
    } finally {
      if (version === requestVersion.current && activeId.current === id && !quiet) setLoading(false);
    }
  }, [id]);

  const recoverState = useCallback(async () => {
    setRecovering(true);
    const requestId = id;
    try {
      return await loadState({ quiet: true });
    } finally {
      if (mounted.current && activeId.current === requestId) setRecovering(false);
    }
  }, [id, loadState]);

  useEffect(() => {
    currentQuestionRef.current = null;
    answerRef.current = "";
    setInterview(null);
    setCurrentQuestion(null);
    setAnswer("");
    setEvaluation(null);
    setAnsweredQuestionCount(0);
    setTotalQuestionCount(0);
    setLoading(true);
    setSubmitting(false);
    setProgressing(false);
    setRecovering(false);
    setLoadError("");
    setStateRecoveryError("");
    setSubmitError("");
    setProgressionError("");
    setSyncNotice("");
    setValidationError("");
    setConfirmationRequired(false);
    operationLock.current = null;
    mounted.current = true;
    loadState();
    return () => {
      mounted.current = false;
      requestVersion.current += 1;
    };
  }, [id, loadState]);

  const handleAnswerChange = (event) => {
    setDraft(event.target.value);
    setValidationError("");
    setSubmitError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (operationLock.current || confirmationRequired || !currentQuestion || interview?.status !== "IN_PROGRESS") return;
    const trimmedAnswer = answerRef.current.trim();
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
    const lock = { kind: "answer", id: requestId, questionId };
    operationLock.current = lock;
    setSubmitting(true);
    setSubmitError("");
    setStateRecoveryError("");
    setSyncNotice("");
    setValidationError("");
    try {
      const result = await submitInterviewAnswer(requestId, { questionId, answer: trimmedAnswer });
      if (!mounted.current || activeId.current !== requestId) return;
      if (!result?.success || (result.questionId && String(result.questionId) !== String(questionId))) {
        throw new Error("The answer response was incomplete. Reload the interview state before continuing.");
      }
      markCurrentQuestionAnswered(result.evaluation || null, trimmedAnswer);
      setAnsweredQuestionCount((count) => Math.min(totalQuestionCount || count + 1, count + 1));
      await loadState({ quiet: true, afterOperation: "answer" });
    } catch (error) {
      if (!mounted.current || activeId.current !== requestId) return;
      if (error.response?.status === 409 || !error.response) {
        setSubmitError(error.response?.status === 409
          ? "The interview state changed while submitting. Checking the saved answer…"
          : "The connection ended before Prepwise confirmed the answer. Checking the saved state…");
        const recovered = await recoverState();
        if (!recovered && mounted.current && activeId.current === requestId) {
          setConfirmationRequired(true);
          setSubmitError("The answer may or may not have been saved. Reload the interview state before taking another action; your draft is preserved.");
        } else if (mounted.current && activeId.current === requestId) {
          const current = currentQuestionRef.current;
          setSubmitError(current?.status === "ANSWERED"
            ? "This answer is already saved. Review its evaluation and continue when ready."
            : "The answer was not saved. Your draft is preserved, so you can submit it again.");
        }
      } else {
        setSubmitError(getRequestError(error, "answer"));
      }
    } finally {
      if (operationLock.current === lock) {
        operationLock.current = null;
        if (mounted.current && activeId.current === requestId) setSubmitting(false);
      }
    }
  };

  const handleProgress = async () => {
    if (operationLock.current || confirmationRequired || !currentQuestion || interview?.status !== "IN_PROGRESS" || currentQuestion.status !== "ANSWERED") return;
    const requestId = id;
    const questionId = currentQuestion._id;
    const lock = { kind: "progression", id: requestId, questionId };
    operationLock.current = lock;
    setProgressing(true);
    setProgressionError("");
    setSubmitError("");
    setStateRecoveryError("");
    setSyncNotice("");
    try {
      const result = await getNextInterviewQuestion(requestId);
      if (!mounted.current || activeId.current !== requestId) return;
      if (!result?.success || !result.interview || String(result.interview._id) !== String(requestId)) {
        throw new Error("Prepwise returned an incomplete progression response. Reload the interview state before retrying.");
      }

      if (result.completed === true) {
        if (result.interview.status !== "COMPLETED") throw new Error("The completion response did not include a completed interview status.");
        const overallScore = result.overallScore ?? result.interview.overallScore ?? null;
        setInterview({ ...result.interview, overallScore });
        setAnsweredQuestionCount(totalQuestionCount || result.interview.totalQuestions || answeredQuestionCount);
        setSyncNotice("Interview completed successfully.");
        await loadState({ quiet: true, afterOperation: "completion" });
      } else {
        const nextQuestion = result.question;
        const expectedOrder = currentQuestion.order + 1;
        if (
          result.interview.status !== "IN_PROGRESS" ||
          !nextQuestion?._id || !nextQuestion.question || !Number.isInteger(nextQuestion.order) ||
          nextQuestion.order !== expectedOrder ||
          result.interview.currentQuestionIndex !== nextQuestion.order - 1
        ) {
          throw new Error("Prepwise returned inconsistent question progression. Reload the interview state before retrying.");
        }
        // Only clear the previous answer and evaluation after the backend confirms progression.
        currentQuestionRef.current = nextQuestion;
        setCurrentQuestion(nextQuestion);
        setInterview(result.interview);
        setDraft("");
        setEvaluation(null);
        setValidationError("");
        const newTotal = result.interview.totalQuestions || totalQuestionCount;
        setTotalQuestionCount(newTotal);
        await loadState({ quiet: true, afterOperation: "progression" });
      }
    } catch (error) {
      if (!mounted.current || activeId.current !== requestId) return;
      if (error.response?.status === 409 || !error.response) {
        setProgressionError(error.response?.status === 409
          ? "The interview changed while moving forward. Checking the current state…"
          : "The connection ended before progression was confirmed. Checking the current state…");
        const recovered = await recoverState();
        if (!recovered && mounted.current && activeId.current === requestId) {
          setConfirmationRequired(true);
          setProgressionError("Progression could not be confirmed. Reload the interview state before trying again.");
        } else if (mounted.current && activeId.current === requestId) {
          setProgressionError("The current state has been refreshed. Review it before continuing; progression was not automatically repeated.");
        }
      } else {
        setProgressionError(getRequestError(error, "progression"));
      }
    } finally {
      if (operationLock.current === lock) {
        operationLock.current = null;
        if (mounted.current && activeId.current === requestId) setProgressing(false);
      }
    }
  };

  function markCurrentQuestionAnswered(savedEvaluation, submittedAnswer) {
    const answeredQuestion = { ...currentQuestionRef.current, status: "ANSWERED" };
    currentQuestionRef.current = answeredQuestion;
    setCurrentQuestion(answeredQuestion);
    setEvaluation(savedEvaluation);
    setDraft(submittedAnswer);
  }

  if (loading) return <Loading label="Restoring your HR interview" />;

  if (loadError) {
    return (
      <section className="rounded-xl border border-[#ead8d3] bg-surface p-5 sm:p-8">
        <ErrorState message={loadError} />
        <div className="mt-4 flex justify-center"><Button type="button" variant="secondary" className="gap-2" onClick={() => loadState()}><RefreshCw size={15} /> Retry loading</Button></div>
      </section>
    );
  }

  if (!interview) return null;

  const total = totalQuestionCount || interview.totalQuestions || 0;
  const progress = total > 0 ? Math.min(100, Math.round((answeredQuestionCount / total) * 100)) : 0;
  const questionNumber = currentQuestion?.order || Math.min((interview.currentQuestionIndex || 0) + 1, total || 1);
  const questionAnswered = currentQuestion?.status === "ANSWERED";
  const finalQuestion = questionNumber >= total;
  const busy = submitting || progressing || recovering;
  const canAnswer = interview.status === "IN_PROGRESS" && currentQuestion && !questionAnswered && !confirmationRequired;

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-5 sm:gap-6">
      <PageHeader
        title="HR Mock Interview"
        description="Take your time and answer each question as clearly as you can."
        action={<Link to="/interviews" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] border border-[#dce2de] px-3 text-[12px] font-bold text-ink transition hover:bg-[#f1f4f1] sm:px-4 sm:text-[13px]"><ArrowLeft size={15} /> <span className="hidden min-[420px]:inline">Interview setup</span><span className="min-[420px]:hidden">Back</span></Link>}
      />

      {stateRecoveryError && (
        <div className="flex flex-col gap-3 rounded-lg border border-[#f0d7d2] bg-[#fff7f5] p-3 text-xs text-[#a94438] sm:flex-row sm:items-center sm:justify-between" role="alert">
          <span className="flex items-start gap-2"><AlertCircle size={15} className="mt-0.5 shrink-0" /> {confirmationRequired ? "The latest server state is unconfirmed. " : "State refresh failed. "}{stateRecoveryError}</span>
          <Button type="button" variant="ghost" className="shrink-0 gap-2" disabled={recovering || busy} onClick={recoverState}><RefreshCw size={14} /> {recovering ? "Reloading…" : "Reload state"}</Button>
        </div>
      )}
      {syncNotice && <p className="rounded-lg border border-[#dce9df] bg-[#f2f7f2] px-3 py-2.5 text-xs font-semibold text-[#397055]" role="status">{syncNotice}</p>}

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
        <section className="rounded-xl border border-[#dce9df] bg-surface p-5 sm:p-8">
          <EmptyState
            title="Interview completed"
            description="You have answered all questions in this interview. Your session is read-only."
            action={(
              <div className="mt-2 grid gap-3 text-left sm:grid-cols-2">
                <CompletionDetail label="Overall interview score" value={formatScore(interview.overallScore)} />
                <CompletionDetail label="Questions answered" value={`${Math.min(answeredQuestionCount, total)} of ${total}`} />
                <CompletionDetail label="Difficulty" value={formatLabel(interview.difficulty)} />
                <CompletionDetail label="Status" value="Completed" />
              </div>
            )}
          />
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to={`/interviews/${encodeURIComponent(id)}/report`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[7px] bg-navy px-4 text-[13px] font-bold text-white transition hover:bg-[#234954]">View Detailed Report</Link>
            <Link to="/interviews" className="inline-flex min-h-10 items-center justify-center rounded-[7px] border border-[#dce2de] px-4 text-[13px] font-bold text-ink transition hover:bg-[#f1f4f1]">Return to HR interview setup</Link>
            <Link to="/interviews/history" className="inline-flex min-h-10 items-center justify-center rounded-[7px] border border-[#dce2de] px-4 text-[13px] font-bold text-ink transition hover:bg-[#f1f4f1]">View Interview History</Link>
          </div>
        </section>
      ) : interview.status === "ABANDONED" ? (
        <section className="rounded-xl border border-line bg-surface p-5 sm:p-8"><EmptyState title="Interview ended" description="This interview was abandoned and can no longer accept answers." /></section>
      ) : !currentQuestion ? (
        <section className="rounded-xl border border-[#ead8d3] bg-surface p-5 sm:p-8">
          <ErrorState message="The interview is in progress, but no current question was returned." />
          <div className="mt-4 flex justify-center"><Button type="button" variant="secondary" className="gap-2" onClick={recoverState}><RefreshCw size={15} /> Reload state</Button></div>
        </section>
      ) : (
        <>
          <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.68fr)]">
            <section className="min-w-0 rounded-xl border border-line bg-surface p-5 shadow-[0_7px_20px_rgba(23,33,38,0.025)] sm:p-7">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf1ec] text-[#397055]"><Sparkles size={19} /></span>
                <div className="min-w-0"><span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#648171]">AI interviewer</span><p className="mt-1 text-[11px] font-semibold text-muted">{currentQuestion.category || "HR question"}</p></div>
              </div>
              <h2 className="mt-6 break-words font-display text-xl leading-snug tracking-[-0.02em] sm:text-2xl">{currentQuestion.question}</h2>

              {questionAnswered ? (
                <div className="mt-7">
                  {answer ? (
                    <>
                      <label htmlFor="submitted-answer" className="mb-2 flex items-center justify-between gap-3 text-xs font-bold text-ink"><span>Your submitted answer</span><span className="font-mono text-[10px] font-medium text-muted">{answer.length.toLocaleString()} / {MAX_ANSWER_LENGTH.toLocaleString()}</span></label>
                      <textarea id="submitted-answer" className="min-h-40 w-full resize-y rounded-lg border border-[#dce2de] bg-[#f6f7f6] px-3.5 py-3 text-sm leading-relaxed text-ink sm:px-4" value={answer} readOnly aria-label="Submitted answer" />
                    </>
                  ) : <p className="rounded-lg bg-[#f6f7f6] px-3.5 py-3 text-xs text-muted">The saved answer text is not available from the restored interview state.</p>}
                  {!evaluation && <p className="mt-4 rounded-lg border border-[#f0e5c8] bg-[#fffaf0] p-3 text-xs text-[#795d26]" role="status">This question is marked answered, but its evaluation was not included in the response.</p>}
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-7">
                  <label htmlFor="interview-answer" className="mb-2 flex items-center justify-between gap-3 text-xs font-bold text-ink">
                    <span>Your answer</span><span className={`font-mono text-[10px] font-medium ${answer.length >= MAX_ANSWER_LENGTH ? "text-[#a94438]" : "text-muted"}`}>{answer.length.toLocaleString()} / {MAX_ANSWER_LENGTH.toLocaleString()}</span>
                  </label>
                  <textarea
                    id="interview-answer"
                    className="min-h-48 w-full resize-y rounded-lg border border-[#dce2de] bg-white px-3.5 py-3 text-sm leading-relaxed text-ink outline-none transition placeholder:text-[#9aa6a0] focus:border-[#6b9a7a] focus:ring-2 focus:ring-[#6b9a7a]/15 disabled:bg-[#f6f7f6] sm:min-h-56 sm:px-4"
                    placeholder="Write your response here…"
                    value={answer}
                    onChange={handleAnswerChange}
                    maxLength={MAX_ANSWER_LENGTH}
                    disabled={!canAnswer || busy}
                    aria-describedby="answer-help answer-error"
                  />
                  <div className="mt-2 flex items-start gap-2 text-[11px] leading-relaxed text-muted" id="answer-help"><CircleHelp size={14} className="mt-0.5 shrink-0" /> Your answer is limited to 5,000 characters.</div>
                  {validationError && <p id="answer-error" className="mt-3 rounded-lg border border-[#f0d7d2] bg-[#fff7f5] px-3 py-2.5 text-xs text-[#a94438]" role="alert">{validationError}</p>}
                  {submitError && <p className="mt-3 rounded-lg border border-[#f0d7d2] bg-[#fff7f5] px-3 py-2.5 text-xs leading-relaxed text-[#a94438]" role="alert">{submitError}</p>}
                  <Button type="submit" className="mt-5 w-full gap-2 sm:w-auto" disabled={!canAnswer || busy || Boolean(operationLock.current)}>
                    {submitting ? <><LoaderCircle className="animate-spin" size={16} /> Evaluating your answer…</> : <>Submit answer <Send size={15} /></>}
                  </Button>
                </form>
              )}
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
            </aside>
          </div>

          {questionAnswered && evaluation && <AnswerEvaluation evaluation={evaluation} />}

          {questionAnswered && (
            <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
              {progressionError && <p className="mb-3 rounded-lg border border-[#f0d7d2] bg-[#fff7f5] px-3 py-2.5 text-xs leading-relaxed text-[#a94438]" role="alert">{progressionError}</p>}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 text-xs font-semibold text-[#397055]" role="status"><CheckCircle2 size={16} /> Answer evaluated successfully</p>
                <Button type="button" className="w-full gap-2 sm:w-auto" disabled={busy || confirmationRequired || Boolean(operationLock.current)} onClick={handleProgress}>
                  {progressing ? <><LoaderCircle className="animate-spin" size={16} /> {finalQuestion ? "Completing interview…" : "Generating next question…"}</> : <>{finalQuestion ? "Finish Interview" : "Next Question"}<Sparkles size={15} /></>}
                </Button>
              </div>
              {(progressing || recovering) && <p className="mt-3 text-center text-[11px] text-muted" aria-live="polite">{progressing ? (finalQuestion ? "Calculating your final interview score…" : "Generating your next question. This may take a moment.") : "Checking your saved interview state…"}</p>}
            </section>
          )}
        </>
      )}
    </div>
  );

  function markCurrentQuestionAnswered(savedEvaluation, submittedAnswer) {
    const answeredQuestion = { ...currentQuestionRef.current, status: "ANSWERED" };
    currentQuestionRef.current = answeredQuestion;
    setCurrentQuestion(answeredQuestion);
    setEvaluation(savedEvaluation);
    setDraft(submittedAnswer);
  }
}

function validateInterviewState(data, requestedId) {
  const interview = data?.interview;
  if (!data?.success || !interview?._id) throw new Error("Prepwise returned incomplete interview data. Please retry loading the state.");
  if (String(interview._id) !== String(requestedId)) throw new Error("The returned interview does not match this session. Please retry.");
  if (!["IN_PROGRESS", "COMPLETED", "ABANDONED"].includes(interview.status)) throw new Error("This interview has an unrecognized status. Please retry or contact support.");

  const question = data.currentQuestion || null;
  if (interview.status === "IN_PROGRESS" && (!question?._id || !question.question || !Number.isInteger(question.order))) {
    throw new Error("The interview state is missing its current question. Please retry loading the state.");
  }
  if (question && question.status !== "PENDING" && question.status !== "ANSWERED") throw new Error("The current question has an unrecognized status. Please retry loading the state.");
  const total = data.totalQuestionCount ?? interview.totalQuestions;
  const answered = data.answeredQuestionCount;
  if (!Number.isInteger(total) || total < 1 || !Number.isInteger(answered) || answered < 0) throw new Error("The interview progress data is incomplete. Please retry loading the state.");
  return { interview, currentQuestion: question, answeredQuestionCount: Math.min(answered, total), totalQuestionCount: total };
}

function getRequestError(error, action) {
  if (error.response?.status === 400) return "This interview link is invalid. Check the address and try again.";
  if (error.response?.status === 401) return "Your session has expired or you are not signed in. Sign in and try again.";
  if (error.response?.status === 404) return "This interview was not found or is not available to your account.";
  if (error.response?.status === 409) return "The interview state changed. Reload the current state before continuing.";
  if (error.response?.status === 502) return error.response.data?.message || (action === "progression" ? "The question generation service is temporarily unavailable. Your answer and evaluation are preserved; retry when ready." : "The answer evaluation service is temporarily unavailable. Your answer is still here; please retry.");
  if (error.response?.status >= 500) return error.response.data?.message || `Prepwise could not ${action === "load" ? "load this interview" : action === "progression" ? "continue this interview" : "save your answer"}. Please try again.`;
  if (error.response) return error.response.data?.message || `Unable to ${action === "load" ? "load this interview" : action === "progression" ? "continue this interview" : "submit your answer"}. Please try again.`;
  if (error.message && !error.response) return error.message;
  return `Unable to ${action === "load" ? "reach the interview" : action === "progression" ? "reach the interview service" : "submit your answer"}. Check your connection and retry.`;
}

function formatLabel(value) {
  if (!value) return "Unavailable";
  return String(value).toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatScore(value) {
  return typeof value === "number" && Number.isFinite(value) ? `${Number(value.toFixed(2))} / 100` : "Not available";
}

function StatusBadge({ status }) {
  const styles = status === "COMPLETED" ? "bg-[#eaf1ec] text-[#397055]" : status === "ABANDONED" ? "bg-[#fbe8e4] text-[#a94438]" : "bg-[#fff3df] text-[#94631d]";
  return <span className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${styles}`}>{formatLabel(status)}</span>;
}

function SessionDetail({ label, value }) {
  return <div className="flex items-center justify-between gap-3"><dt className="text-muted">{label}</dt><dd className="font-bold text-ink">{value}</dd></div>;
}

function CompletionDetail({ label, value }) {
  return <div className="rounded-lg border border-line bg-[#fafbf9] p-3"><dt className="text-[11px] text-muted">{label}</dt><dd className="mt-1 text-sm font-bold text-ink">{value}</dd></div>;
}
