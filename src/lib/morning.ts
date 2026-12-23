/** 飲んだ次の朝のひとこと。飲んだ日ごとに1つ、この端末に残す（書き出しにも入る） */
export const FEELS = ["すっきり", "ふつう", "つらい"] as const;
export type Feel = (typeof FEELS)[number];
/** cups：その日に飲んだ数（数えただけの1杯も入れる） */
export type Morning = { feel: Feel; cups: number };

const KEY = "sake-memo:mornings";
const SKIP_KEY = "sake-memo:morning-skip";

export function loadMornings(): Record<string, Morning> {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return {};
  }
}

/** 形の合うものだけ残す（書き出しファイルを読み込むときにも使う） */
function clean(v: unknown): Record<string, Morning> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  return Object.fromEntries(
    Object.entries(v as Record<string, Morning>).filter(
      ([date, m]) => /^\d{4}-\d{2}-\d{2}$/.test(date) && FEELS.includes(m?.feel) && Number.isFinite(m.cups) && m.cups > 0,
    ),
  );
}

function save(all: Record<string, Morning>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
  return all;
}

export function saveMorning(date: string, m: Morning) {
  return save({ ...loadMornings(), [date]: m });
}

export function importMornings(v: unknown) {
  save({ ...loadMornings(), ...clean(v) });
}

export function isSkipped(date: string) {
  try {
    return localStorage.getItem(SKIP_KEY) === date;
  } catch {
    return false;
  }
}

export function skipMorning(date: string) {
  try {
    localStorage.setItem(SKIP_KEY, date);
  } catch {}
}

/**
 * 「N杯までの日は、すっきりが多め」の N。5回以上たまってから、N杯以下の日が3日以上あって半分より多くすっきりなら、いちばん大きい N を返す。
 * どの日もすっきりだった時は、多い少ないの境目がないので出さない
 */
export function clearUpTo(all: Record<string, Morning>): number | null {
  const list = Object.values(all);
  if (list.length < 5 || list.every((m) => m.feel === "すっきり")) return null;
  // いちばん飲んだ日の数は出さない（そこまで飲んでよいように読めてしまうため）
  const most = Math.max(...list.map((m) => m.cups));
  const good = [...new Set(list.map((m) => m.cups))].filter((n) => {
    if (n >= most) return false;
    const days = list.filter((m) => m.cups <= n);
    return days.length >= 3 && days.filter((m) => m.feel === "すっきり").length > days.length / 2;
  });
  return good.length ? Math.max(...good) : null;
}
