import { CheckCircle2, MessageSquareText, Sparkles } from "lucide-react";

const CRITERIA = [
  ["relevance", "Relevance"],
  ["clarity", "Clarity"],
  ["structure", "Structure"],
  ["completeness", "Completeness"],
];

export function AnswerEvaluation({ evaluation, titleId = "answer-evaluation-title" }) {
  const score = isScore(evaluation?.score, 100) ? evaluation.score : null;
  const strengths = toTextList(evaluation?.strengths);
  const improvements = toTextList(evaluation?.improvements);
  const feedback = typeof evaluation?.feedback === "string" ? evaluation.feedback.trim() : "";

  return (
    <section className="rounded-xl border border-[#dce9df] bg-surface p-4 shadow-[0_7px_20px_rgba(23,33,38,0.025)] sm:p-6" aria-labelledby={titleId}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf1ec] text-[#397055]"><Sparkles size={19} /></span>
          <div>
            <h3 id={titleId} className="font-display text-lg">AI answer evaluation</h3>
            <p className="mt-1 text-xs text-muted">Feedback saved for this question.</p>
          </div>
        </div>
        <div className="rounded-lg bg-[#eff4ef] px-3.5 py-2 text-right" aria-label={`Overall answer score ${score === null ? "unavailable" : `${score} out of 100`}`}>
          <p className="text-[10px] font-mono uppercase tracking-[0.07em] text-[#648171]">Overall score</p>
          <p className="mt-0.5 font-display text-xl text-[#2b604e]">{score === null ? "—" : `${score} / 100`}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {CRITERIA.map(([key, label]) => {
          const value = isScore(evaluation?.[key], 25) ? evaluation[key] : null;
          const percentage = value === null ? 0 : value * 4;
          return (
            <div key={key}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink">{label}</span>
                <span className="font-mono text-muted">{value === null ? "—" : `${value} / 25`}</span>
              </div>
              <progress
                className="progress h-2 w-full bg-[#edf0ed] text-[#6b9a7a]"
                value={percentage}
                max="100"
                aria-label={`${label}: ${value === null ? "score unavailable" : `${value} out of 25`}`}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid gap-4 border-t border-line pt-5 md:grid-cols-2">
        <FeedbackList title="Strengths" items={strengths} icon="strength" />
        <FeedbackList title="Improvements" items={improvements} icon="improvement" />
      </div>

      <div className="mt-5 rounded-lg border border-line bg-[#fafbf9] p-4">
        <p className="flex items-center gap-2 text-xs font-bold text-ink"><MessageSquareText size={15} className="text-[#648171]" /> AI feedback</p>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#536167]">
          {feedback || "No written feedback is available for this evaluation."}
        </p>
      </div>
    </section>
  );
}

function FeedbackList({ title, items, icon }) {
  const Icon = icon === "strength" ? CheckCircle2 : Sparkles;
  return (
    <div>
      <h4 className="flex items-center gap-2 text-xs font-bold text-ink"><Icon size={15} className="text-[#648171]" /> {title}</h4>
      {items.length ? (
        <ul className="mt-2 grid gap-2">
          {items.map((item, index) => <li key={`${item}-${index}`} className="flex items-start gap-2 text-xs leading-relaxed text-[#536167]"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#83a38a]" />{item}</li>)}
        </ul>
      ) : <p className="mt-2 text-xs text-muted">No {title.toLowerCase()} were recorded.</p>}
    </div>
  );
}

function isScore(value, max) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max;
}

function toTextList(value) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === "string").map((item) => item.trim()).filter(Boolean)
    : [];
}
