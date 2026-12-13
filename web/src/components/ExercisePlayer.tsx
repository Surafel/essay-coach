import { useState } from "react";
import { SKILL_LABELS, type Exercise } from "../../../shared/types";
import { recordProgress } from "../db/db";

interface Props {
  exercise: Exercise;
  done?: boolean;
  onDone?: (id: string) => void;
}

const isChoice = (e: Exercise) => !!e.options?.length && e.answerIndex !== undefined && e.answerIndex >= 0;

/** Plays one exercise: multiple choice is auto-marked; free-text shows a model answer and self-check list. */
export function ExercisePlayer({ exercise: e, done, onDone }: Props) {
  const [choice, setChoice] = useState<number | null>(null);
  const [answer, setAnswer] = useState(e.text ?? "");
  const [submitted, setSubmitted] = useState(false);

  const finish = async (correct: boolean | null) => {
    setSubmitted(true);
    await recordProgress({ exerciseId: e.id, skill: e.skill, completedAt: Date.now(), correct });
    onDone?.(e.id);
  };

  return (
    <article className={`card exercise${done ? " exercise-done" : ""}`}>
      <header className="exercise-head">
        <span className={`chip chip-${e.skill}`}>{SKILL_LABELS[e.skill]}</span>
        <h3>{e.title}</h3>
        {done && <span className="pill pill-ok">Done ✓</span>}
      </header>
      <p>{e.prompt}</p>

      {isChoice(e) ? (
        <fieldset className="options" disabled={submitted}>
          <legend className="sr-only">Choose an answer</legend>
          {e.options!.map((o, i) => {
            const state = submitted ? (i === e.answerIndex ? "correct" : i === choice ? "wrong" : "") : "";
            return (
              <label key={i} className={`option ${state} ${choice === i ? "chosen" : ""}`}>
                <input type="radio" name={e.id} checked={choice === i} onChange={() => setChoice(i)} />
                {o}
              </label>
            );
          })}
          {!submitted && (
            <button className="btn" disabled={choice === null} onClick={() => finish(choice === e.answerIndex)}>
              Check answer
            </button>
          )}
        </fieldset>
      ) : (
        <>
          {e.text && <blockquote className="source">{e.text}</blockquote>}
          <label className="sr-only" htmlFor={`ans-${e.id}`}>Your answer</label>
          <textarea
            id={`ans-${e.id}`}
            className="answer"
            rows={3}
            value={answer}
            onChange={(ev) => setAnswer(ev.target.value)}
            disabled={submitted}
          />
          {!submitted && (
            <button className="btn" disabled={!answer.trim() || answer.trim() === e.text?.trim()} onClick={() => finish(null)}>
              I'm done — compare
            </button>
          )}
        </>
      )}

      {submitted && (
        <div className="feedback" role="status">
          {isChoice(e) && <p className={choice === e.answerIndex ? "ok" : "warn"}>{choice === e.answerIndex ? "Correct! 🎉" : "Not quite."}</p>}
          {e.explanation && <p>{e.explanation}</p>}
          {!isChoice(e) && e.modelAnswer && (
            <p>
              <strong>One possible answer:</strong> {e.modelAnswer}
            </p>
          )}
          {!isChoice(e) && e.checklist && (
            <>
              <strong>Check your answer:</strong>
              <ul className="checklist">
                {e.checklist.map((c) => <li key={c}>{c}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
    </article>
  );
}
