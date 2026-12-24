"use client";

import { useEffect, useState } from "react";
import { localDate } from "@/lib/buddy";
import { tr } from "@/lib/i18n";
import { clearUpTo, FEELS, isSkipped, loadMornings, saveMorning, skipMorning, type Morning } from "@/lib/morning";
import { loadTallies } from "@/lib/tally";
import type { TastingRecord } from "@/lib/types";

/** 飲んだ次の日（朝5時から）に開くと、どうだったかを1回だけ聞く。✕ でその日は出さない */
export default function MorningCard({ records, onSaved }: { records: TastingRecord[]; onSaved: (all: Record<string, Morning>) => void }) {
  const [day, setDay] = useState<{ date: string; cups: number } | null>(null);
  const [saved, setSaved] = useState<Record<string, Morning> | null>(null);
  useEffect(() => {
    const now = new Date();
    if (now.getHours() < 5) return;
    const date = localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    const cups = records.filter((r) => r.date === date).length + loadTallies().filter((t) => t.date === date).length;
    setDay(cups > 0 && !loadMornings()[date] && !isSkipped(date) ? { date, cups } : null);
  }, [records]);
  if (!day) return null;

  const upTo = saved && clearUpTo(saved);
  return (
    <section className="moment-card" aria-label={tr("翌朝のひとこと")}>
      {saved ? (
        <p role="status" className="morning-done">
          <strong>{tr("残しました")}</strong>
          <span className="muted">
            {upTo !== null
              ? tr("これまで{0}回：{1}杯までの日は、すっきりが多めです", Object.keys(saved).length, upTo)
              : tr("たまってくると、何杯の日にすっきりが多いか出ます")}
          </span>
        </p>
      ) : (
        <>
          <strong>{tr("おはよう。きのうの{0}杯、どうだった？", day.cups)}</strong>
          <button
            type="button"
            className="moment-close"
            aria-label={tr("閉じる")}
            onClick={() => {
              skipMorning(day.date);
              setDay(null);
            }}
          >
            ✕
          </button>
          <div className="morning-feels">
            {FEELS.map((feel) => (
              <button
                key={feel}
                type="button"
                className="btn-secondary"
                onClick={() => {
                  const all = saveMorning(day.date, { feel, cups: day.cups });
                  setSaved(all);
                  onSaved(all);
                }}
              >
                {tr(feel)}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
