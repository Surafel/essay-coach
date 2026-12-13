import { SKILLS, SKILL_LABELS, type Skill } from "../../../shared/types";

const LEVEL = ["", "Beginning", "Developing", "Secure", "Strong"];

interface Props {
  scores: Record<Skill, number>;
  /** Optional second series (AI review) shown alongside the offline scores. */
  compare?: Record<Skill, number>;
  estimated?: Skill[];
}

/** Horizontal bars, one per rubric skill, scored 1–4. */
export function RubricChart({ scores, compare, estimated = [] }: Props) {
  return (
    <div className="rubric" role="table" aria-label="Scores by skill, out of 4">
      {compare && (
        <div className="rubric-legend" aria-hidden>
          <span><i className="swatch swatch-rules" /> Quick check</span>
          <span><i className="swatch swatch-ai" /> AI review</span>
        </div>
      )}
      {SKILLS.map((s) => (
        <div className="rubric-row" role="row" key={s}>
          <div className="rubric-label" role="rowheader">
            {SKILL_LABELS[s]}
            {estimated.includes(s) && !compare && (
              <span className="estimated" title="The offline check can only estimate this skill. Get AI feedback for a full assessment.">
                estimated
              </span>
            )}
          </div>
          <div className="rubric-bars" role="cell">
            <Bar value={scores[s]} kind="rules" />
            {compare && <Bar value={compare[s]} kind="ai" />}
          </div>
        </div>
      ))}
    </div>
  );
}

function Bar({ value, kind }: { value: number; kind: "rules" | "ai" }) {
  return (
    <div className="bar-track" aria-label={`${value} of 4 — ${LEVEL[value]}`}>
      <div className={`bar-fill bar-${kind} level-${value}`} style={{ width: `${(value / 4) * 100}%` }} />
      <span className="bar-value">
        {value}/4 <small>{LEVEL[value]}</small>
      </span>
    </div>
  );
}
