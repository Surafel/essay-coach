import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { AgeBand, AiReview, Exercise } from "../../../shared/types";
import type { Evaluation } from "../analysis/types";

export interface EssayRecord {
  id: string;
  title: string;
  text: string;
  ageBand: AgeBand;
  createdAt: number;
  /** Offline rule-based result (always present). */
  evaluation: Evaluation;
  /** Present only after the user explicitly asked for a Deep AI review. */
  aiReview?: AiReview;
  aiReviewedAt?: number;
}

export interface ProgressRecord {
  exerciseId: string;
  skill: Exercise["skill"];
  completedAt: number;
  correct: boolean | null; // null = self-checked free-text exercise
}

interface CoachDB extends DBSchema {
  essays: { key: string; value: EssayRecord; indexes: { byDate: number } };
  progress: { key: [string, number]; value: ProgressRecord; indexes: { byDate: number } };
  settings: { key: string; value: unknown };
}

let dbp: Promise<IDBPDatabase<CoachDB>> | undefined;
function db() {
  dbp ??= openDB<CoachDB>("essay-coach", 1, {
    upgrade(d) {
      d.createObjectStore("essays", { keyPath: "id" }).createIndex("byDate", "createdAt");
      d.createObjectStore("progress", { keyPath: ["exerciseId", "completedAt"] }).createIndex("byDate", "completedAt");
      d.createObjectStore("settings");
    },
  });
  return dbp;
}

export const saveEssay = async (e: EssayRecord) => void (await db()).put("essays", e);
export const getEssay = async (id: string) => (await db()).get("essays", id);
export const deleteEssay = async (id: string) => (await db()).delete("essays", id);
export const listEssays = async () => (await (await db()).getAllFromIndex("essays", "byDate")).reverse();

export const recordProgress = async (p: ProgressRecord) => void (await db()).put("progress", p);
export const listProgress = async () => (await db()).getAllFromIndex("progress", "byDate");

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  return ((await (await db()).get("settings", key)) as T | undefined) ?? fallback;
}
export const setSetting = async (key: string, value: unknown) => void (await db()).put("settings", value, key);

export async function clearAll() {
  const d = await db();
  await Promise.all([d.clear("essays"), d.clear("progress"), d.clear("settings")]);
}
