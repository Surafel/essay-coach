import { useEffect, useState } from "react";
import { SKILLS } from "../../../shared/types";
import { deleteEssay, listEssays, type EssayRecord } from "../db/db";
import { BANDS } from "../rubrics/ageBands";

const average = (e: EssayRecord) => {
  const s = e.aiReview?.scores ?? e.evaluation.scores;
  return SKILLS.reduce((a, k) => a + s[k], 0) / SKILLS.length;
};

export function HistoryPage() {
  const [essays, setEssays] = useState<EssayRecord[] | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  useEffect(() => {
    listEssays().then(setEssays);
  }, []);

  async function remove(id: string) {
    await deleteEssay(id);
    setEssays((list) => list?.filter((e) => e.id !== id) ?? null);
    setConfirming(null);
  }

  if (!essays) return <p className="muted">Loading…</p>;

  return (
    <section className="stack">
      <h1>My essays</h1>
      {essays.length === 0 ? (
        <div className="card">
          <p>No essays yet. <a href="#/">Check your first essay →</a></p>
        </div>
      ) : (
        <ul className="essay-list">
          {essays.map((e) => (
            <li key={e.id} className="card essay-item">
              <a href={`#/results/${e.id}`} className="essay-link">
                <strong>{e.title}</strong>
                <span className="muted small">
                  {BANDS[e.ageBand].label} · {new Date(e.createdAt).toLocaleDateString()} · {e.evaluation.metrics.words} words
                  {e.aiReview && " · AI reviewed"}
                </span>
              </a>
              <span className="score-badge" aria-label={`Average score ${average(e).toFixed(1)} out of 4`}>
                {average(e).toFixed(1)}
              </span>
              {confirming === e.id ? (
                <span className="row">
                  <button className="btn btn-small btn-danger" onClick={() => remove(e.id)}>Delete</button>
                  <button className="btn btn-small btn-ghost" onClick={() => setConfirming(null)}>Cancel</button>
                </span>
              ) : (
                <button className="btn btn-small btn-ghost" aria-label={`Delete ${e.title}`} onClick={() => setConfirming(e.id)}>
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
