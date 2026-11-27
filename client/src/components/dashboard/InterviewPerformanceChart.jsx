import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";

export function InterviewPerformanceChart({ performanceTrend = [], loading, error }) {
  return (
    <section className="min-w-0 rounded-[10px] border border-[#e3e8e4] bg-surface p-[18px] shadow-[0_7px_20px_rgba(23,33,38,0.035)] sm:p-6" aria-labelledby="interview-performance-trend-title">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[7px] bg-[#eaf1ec] text-[#397055]"><BarChart3 size={18} /></span>
        <div>
          <h2 id="interview-performance-trend-title" className="font-display text-lg">Interview performance</h2>
          <p className="mt-1 text-xs text-muted">Scores from your latest completed interviews.</p>
        </div>
      </div>

      <div className="mt-5 h-[250px] min-w-0" aria-live="polite">
        {loading ? (
          <div className="h-full animate-pulse rounded-lg bg-[#f0f3f0]" aria-label="Loading interview performance chart" />
        ) : error ? (
          <div className="flex h-full items-center justify-center rounded-lg bg-[#f7f8f7] px-5 text-center text-xs text-muted">Interview performance is unavailable right now.</div>
        ) : performanceTrend.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 rounded-lg bg-[#f7f8f7] px-5 text-center text-xs text-muted">
            <BarChart3 size={22} className="text-[#81978a]" />
            <p>No completed interviews with saved scores yet.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={toChartData(performanceTrend)} margin={{ top: 8, right: 12, left: -18, bottom: 2 }}>
              <CartesianGrid stroke="#e8ece8" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="dateLabel" tick={{ fill: "#71807d", fontSize: 10 }} axisLine={{ stroke: "#dce2de" }} tickLine={false} minTickGap={12} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: "#71807d", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullDate || "Interview date unavailable"}
                formatter={(value, _name, item) => [`${value} / 100`, `${item?.payload?.type || "Interview"} score` ]}
                contentStyle={{ border: "1px solid #dce2de", borderRadius: 10, fontSize: 12 }}
              />
              <Line type="monotone" dataKey="overallScore" name="Score" stroke="#47765b" strokeWidth={2.5} dot={{ r: 4, fill: "#47765b", stroke: "#fffdfa", strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      {!loading && !error && performanceTrend.length > 0 && <p className="mt-2 text-center text-[10px] text-muted">Interview scores are displayed chronologically · 0–100 scale</p>}
    </section>
  );
}

function toChartData(entries) {
  return entries.map((entry) => {
    const date = new Date(entry.completedAt);
    return {
      ...entry,
      dateLabel: Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      fullDate: Number.isNaN(date.getTime()) ? "Interview date unavailable" : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }),
    };
  });
}
