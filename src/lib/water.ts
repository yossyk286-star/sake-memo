import { today } from "./lastScan";

/** 今夜のカウンターで押したお水。時刻だけを、この端末に2週間ぶん残す */
export type Water = { date: string; at: number };

const KEY = "sake-memo:water";
const KEEP_DAYS = 14;

function load(): Water[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function save(all: Water[]) {
  const from = Date.now() - KEEP_DAYS * 86400000;
  const kept = all.filter((w) => w.at >= from);
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {}
  return kept.filter((w) => w.date === today());
}

export function todayWaters(): Water[] {
  return load().filter((w) => w.date === today());
}

export function addWater(): Water[] {
  return save([...load(), { date: today(), at: Date.now() }]);
}

/** 今日最後に押したお水を取り消す */
export function removeLastWater(): Water[] {
  const all = load();
  const i = all.map((w) => w.date === today()).lastIndexOf(true);
  if (i >= 0) all.splice(i, 1);
  return save(all);
}

/** お酒とお水を飲んだ順に並べる */
export function drinkOrderOf(sakeTimes: number[], waters: Water[]): ("sake" | "water")[] {
  return [...sakeTimes.map((at) => ({ at, kind: "sake" as const })), ...waters.map((w) => ({ at: w.at, kind: "water" as const }))]
    .sort((a, b) => a.at - b.at)
    .map((x) => x.kind);
}
