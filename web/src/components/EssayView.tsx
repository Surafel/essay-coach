import { useMemo, useState } from "react";
import { SKILL_LABELS } from "../../../shared/types";
import type { Issue } from "../analysis/types";

interface Props {
  text: string;
  issues: Issue[];
}

/** Read-only essay with clickable inline highlights; selecting one shows the explanation and fix. */
export function EssayView({ text, issues }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const inline = useMemo(() => issues.filter((i) => i.inline !== false), [issues]);

  const pieces = useMemo(() => {
    const out: (string | Issue)[] = [];
    let pos = 0;
    for (const i of inline) {
      if (i.start < pos) continue;
      if (i.start > pos) out.push(text.slice(pos, i.start));
      out.push(i);
      pos = i.end;
    }
    out.push(text.slice(pos));
    return out;
  }, [text, inline]);

  const current = issues.find((i) => i.id === selected);

  return (
    <div className="essay-view">
      <div className="essay-text">
        {pieces.map((p, k) =>
          typeof p === "string" ? (
            <span key={k}>{p}</span>
          ) : (
            <button
              key={p.id}
              type="button"
              className={`hl hl-${p.skill}${selected === p.id ? " hl-active" : ""}`}
              onClick={() => setSelected(selected === p.id ? null : p.id)}
              aria-expanded={selected === p.id}
              aria-label={`${text.slice(p.start, p.end)}: ${p.message}`}
            >
              {text.slice(p.start, p.end)}
            </button>
          ),
        )}
      </div>
      {current && (
        <div className={`issue-card issue-${current.skill}`} role="status">
          <div className="issue-skill">{SKILL_LABELS[current.skill]}</div>
          <p>{current.message}</p>
          {current.suggestion && <p className="issue-suggestion">💡 {current.suggestion}</p>}
          <button className="btn btn-ghost btn-small" onClick={() => setSelected(null)}>Close</button>
        </div>
      )}
      <div className="legend" aria-hidden>
        {(["conventions", "fluency", "wordChoice", "organization", "ideas", "voice"] as const).map((s) =>
          issues.some((i) => i.skill === s) ? (
            <span key={s} className={`legend-item hl-${s}`}>{SKILL_LABELS[s]}</span>
          ) : null,
        )}
      </div>
    </div>
  );
}
