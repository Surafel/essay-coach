import { useEffect, useState } from "react";
import { SKILLS, SKILL_LABELS, type Skill } from "../../../shared/types";
import { listEssays, listProgress, type EssayRecord, type ProgressRecord } from "../db/db";

/** Score history per skill (oldest → newest) plus completed exercises. */
export function ProgressPage() {
  const [essays, setEssays] = useState<EssayRecord[] | null>(null);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);

  useEffect(() => {
    listEssays().then((e) => setEssays([...e].reverse()));
    listProgress().then(setProgress);
  }, []);

  if (!essays) return <p className="muted">Loading…</p>;

  const scoresOf = (e: EssayRecord) => e.aiReview?.scores ?? e.evaluation.scores;
  const bySkill = (s: Skill) => progress.filter((p) => p.skill === s);

  return (
    <section className="stack">
      <h1>Progress</h1>
      {essays.length === 0 && progress.length === 0 ? (
        <div className="card"><p>Check an essay or finish some exercises to see your progress here.</p></div>
      ) : (
        <div className="card">
          <table className="progress-table">
            <thead>
              <tr>
                <th scope="col">Skill</th>
                <th scope="col">Score trend ({essays.length} essay{essays.length === 1 ? "" : "s"})</th>
                <th scope="col">Latest</th>
                <th scope="col">Exercises</th>
              </tr>
            </thead>
            <tbody>
              {SKILLS.map((s) => {
                const series = essays.map((e) => scoresOf(e)[s]);
                const attempts = bySkill(s);
                const correct = attempts.filter((a) => a.correct === true).length;
                const marked = attempts.filter((a) => a.correct !== null).length;
                return (
                  <tr key={s}>
                    <th scope="row">{SKILL_LABELS[s]}</th>
                    <td><Sparkline values={series} label={SKILL_LABELS[s]} /></td>
                    <td>{series.length ? `${series[series.length - 1]}/4` : "—"}</td>
                    <td>
                      {attempts.length}
                      {marked > 0 && <span className="muted small"> ({correct}/{marked} correct)</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length === 0) return <span className="muted">—</span>;
  const w = 140, h = 36, pad = 4;
  const x = (i: number) => (values.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (values.length - 1));
  const y = (v: number) => h - pad - ((v - 1) / 3) * (h - 2 * pad);
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  return (
    <svg className="sparkline" width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${label} scores: ${values.join(", ")}`}>
      <line x1={pad} x2={w - pad} y1={y(3)} y2={y(3)} className="spark-guide" />
      <polyline points={points} className="spark-line" />
      {values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={3} className="spark-dot" />)}
    </svg>
  );
}
