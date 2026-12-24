import { nightNow } from "./lastScan";
import type { Bottle, Kind, TastingRecord } from "./types";

/** 瓶のよくある量（ml）。登録のときに選ばなかったら種類で決める */
export const BOTTLE_SIZES = [300, 500, 720, 750, 1800];
const USUAL_SIZE: Record<Kind, number> = { 日本酒: 720, ワイン: 750, ビール: 350, ウイスキー: 700, 焼酎: 720, その他: 500 };

export function sizeOf(b: Bottle) {
  return b.size ?? USUAL_SIZE[b.kind ?? "その他"];
}

/** 1回に注ぐ量。ウイスキーはショット、ビールは1本ずつ。ほかは設定の量 */
function pourOf(b: Bottle, pour: number) {
  if (b.kind === "ウイスキー") return 30;
  if (b.kind === "ビール") return sizeOf(b);
  return pour;
}

/** 残りの割合（0〜1）と、あと何杯か（45） */
export function remaining(b: Bottle, mine: TastingRecord[], pour: number) {
  const size = sizeOf(b);
  const p = pourOf(b, pour);
  // 自分で残りを決めていたら、そこから後の記録の分だけ減らす
  const start = b.leftSet ? size * b.leftSet.ratio : size;
  const used = b.leftSet ? Math.max(0, mine.length - b.leftSet.count) : mine.length;
  const left = Math.max(0, start - used * p);
  return { ratio: left / size, cups: Math.floor(left / p) };
}

/** 開けた日。決めていなければ、その瓶で最初に記録した日（46） */
export function openedOf(b: Bottle, mine: TastingRecord[]) {
  return b.openedAt ?? (mine.length ? mine.map((r) => r.date).sort()[0] : null);
}

/** 開けてから飲みきりたい日数の目安。目安のないもの（蒸留酒など）は null */
export function drinkWithin(b: Bottle): number | null {
  if (b.kind === "日本酒") return isNama(b) ? 7 : b.style === "スパークリング" ? 2 : 30;
  if (b.kind === "ワイン") return b.style === "スパークリング" ? 2 : 5;
  if (b.kind === "その他" && b.style === "梅酒") return null;
  return null;
}

export function daysSinceDate(date: string, now = nightNow()) {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(y, m - 1, d).getTime();
  return Math.round(t / 86_400_000);
}

/** 開けてからの日ごとの★（同じ日に何回か書いたら平均）。開ける前の日付の記録は数えない */
export type DayTaste = { day: number; score: number };
export function tasteByDay(b: Bottle, mine: TastingRecord[]): DayTaste[] {
  const opened = openedOf(b, mine);
  if (!opened) return [];
  const map = new Map<number, number[]>();
  for (const r of mine) {
    const [y, m, d] = r.date.split("-").map(Number);
    const day = daysSinceDate(opened, new Date(y, m - 1, d));
    if (day >= 0) map.set(day, [...(map.get(day) ?? []), r.overall]);
  }
  return [...map].map(([day, s]) => ({ day, score: Math.round((s.reduce((a, n) => a + n, 0) / s.length) * 2) / 2 })).sort((a, b) => a.day - b.day);
}

export function isNama(b: Bottle) {
  return b.kind === "日本酒" && (b.style === "生酒" || /生酒|生原酒/.test(b.name));
}

/** 開けていない生酒を、買ってから飲みたい日数の目安。冷蔵庫に置いた場合 */
const NAMA_WITHIN = 60;

/** 「先に飲む順」の1行。left は目安まであと何日か（過ぎたら負）。急がないお酒は null */
export type DrinkNext = { bottle: Bottle; opened: number | null; left: number | null };

/** 先に飲みたい順。開けた瓶は飲みきりたい日まで、開けていない生酒は買った日からで比べる。とっておく瓶は入れない */
export function drinkFirst(bottles: Bottle[], records: TastingRecord[], today: string): DrinkNext[] {
  return bottles
    .filter((b) => !b.finished && !(b.keep && b.keep.date >= today))
    .map((bottle) => {
      const at = openedOf(
        bottle,
        records.filter((r) => r.bottleId === bottle.id),
      );
      const opened = at ? daysSinceDate(at) : null;
      const within = drinkWithin(bottle);
      const left = opened !== null ? (within === null ? null : within - opened) : isNama(bottle) ? NAMA_WITHIN - daysSinceDate(bottle.boughtAt) : null;
      return { bottle, opened, left };
    })
    .sort((a, b) => (a.left ?? Infinity) - (b.left ?? Infinity) || (b.opened ?? -1) - (a.opened ?? -1) || 0);
}
