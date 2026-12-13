import { useEffect, useMemo, useState } from "react";
import { SKILLS, SKILL_LABELS, type AgeBand, type Exercise, type Skill } from "../../../shared/types";
import { ExercisePlayer } from "../components/ExercisePlayer";
import { getEssay, getSetting, listProgress, type EssayRecord } from "../db/db";
import { buildExercises, exercisesFor } from "../exercises/generator";
import { BANDS } from "../rubrics/ageBands";

export function ExercisesPage({ essayId }: { essayId?: string }) {
  const [essay, setEssay] = useState<EssayRecord | null>(null);
  const [band, setBand] = useState<AgeBand>("11-13");
  const [done, setDone] = useState<Set<string>>(new Set());
  const [skill, setSkill] = useState<Skill | "all">("all");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const progress = await listProgress();
      setDone(new Set(progress.map((p) => p.exerciseId)));
      const e = essayId ? await getEssay(essayId) : undefined;
      setEssay(e ?? null);
      setBand(e?.ageBand ?? (await getSetting<AgeBand>("ageBand", "11-13")));
      setLoaded(true);
    })();
  }, [essayId]);

  // Built once per essay so finishing an exercise doesn't reshuffle the list.
  const set = useMemo(
    () => (essay ? buildExercises(essay.text, essay.evaluation, done, essay.aiReview) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [essay],
  );

  const markDone = (id: string) => setDone((d) => new Set(d).add(id));
  const render = (list: Exercise[]) =>
    list.map((e) => <ExercisePlayer key={e.id} exercise={e} done={done.has(e.id)} onDone={markDone} />);

  if (!loaded) return <p className="muted">Loading…</p>;

  if (set && essay) {
    return (
      <section className="stack">
        <div>
          <p className="muted small"><a href={`#/results/${essay.id}`}>← Back to feedback</a></p>
          <h1>Practice for “{essay.title}”</h1>
          <p className="muted">Exercises chosen for the skills that need the most work.</p>
        </div>
        {set.fromEssay.length > 0 && (
          <>
            <h2>From your essay</h2>
            {render(set.fromEssay)}
          </>
        )}
        <h2>Skill practice</h2>
        {render(set.practice)}
        <a className="btn" href="#/practice">More practice →</a>
      </section>
    );
  }

  const list = exercisesFor(band, skill === "all" ? undefined : skill);
  return (
    <section className="stack">
      <div>
        <h1>Practice</h1>
        <p className="muted">
          Exercises for {BANDS[band].label.toLowerCase()}. Check an essay to get practice chosen just for you.
        </p>
      </div>
      <div className="chips-row" role="group" aria-label="Filter by skill">
        {(["all", ...SKILLS] as const).map((s) => (
          <button key={s} className={`chip-btn ${skill === s ? "on" : ""}`} aria-pressed={skill === s} onClick={() => setSkill(s)}>
            {s === "all" ? "All skills" : SKILL_LABELS[s]}
          </button>
        ))}
      </div>
      <p className="muted small">
        {list.filter((e) => done.has(e.id)).length} of {list.length} completed
      </p>
      {render(list)}
    </section>
  );
}
