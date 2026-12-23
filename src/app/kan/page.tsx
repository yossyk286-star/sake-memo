"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import BackLink from "@/components/BackLink";
import { beep } from "@/lib/beep";
import { getBottle } from "@/lib/db";
import { tr } from "@/lib/i18n";
import { useWakeLock } from "@/lib/useWakeLock";

/** つける時間の目安（徳利1本。お湯をわかして火を止め、肩までつけた時）。蔵元の案内にあった時間 */
const KANS = [
  { serve: "ぬる燗", temp: "ぬる燗（40℃）", deg: 40, sec: 150 },
  { serve: "熱燗", temp: "熱燗（50℃）", deg: 50, sec: 180 },
] as const;
type Serve = (typeof KANS)[number]["serve"];

const KEY = "sake-memo:kan-times";

/** 自分で直した時間。徳利やお湯の量で変わるので、次からもその時間で始める */
function loadTimes(): Partial<Record<Serve, number>> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Record<Serve, number>>;
    return Object.fromEntries(Object.entries(v ?? {}).filter(([, n]) => typeof n === "number" && n >= 30 && n <= 900));
  } catch {
    return {};
  }
}

const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;

/** お燗のタイマー。家のお酒の「お燗をつける」から ?bottle=id で来る */
function Kan() {
  const id = useSearchParams().get("bottle");
  const router = useRouter();
  const [name, setName] = useState("");
  const [serve, setServe] = useState<Serve>("ぬる燗");
  const [times, setTimes] = useState<Partial<Record<Serve, number>>>({});
  useEffect(() => {
    setTimes(loadTimes());
    if (id) getBottle(id).then((b) => setName(b?.name ?? ""));
  }, [id]);
  const kan = KANS.find((k) => k.serve === serve)!;
  const total = times[serve] ?? kan.sec;

  // 終わる時刻で持つので、画面を消して戻っても時計はずれない
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const left = endAt === null ? total : Math.max(0, Math.ceil((endAt - now) / 1000));
  const running = endAt !== null && left > 0;
  const done = endAt !== null && left === 0;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [running]);
  useWakeLock(running);
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!done) return;
    navigator.vibrate?.([200, 100, 200, 100, 200]);
    beep(audio.current, 3);
  }, [done]);
  useEffect(() => () => void audio.current?.close().catch(() => {}), []);

  function start() {
    try {
      audio.current ??= new AudioContext();
      audio.current.resume().catch(() => {});
    } catch {}
    const t = Date.now();
    setNow(t);
    setEndAt(t + total * 1000);
  }
  function change(d: number) {
    const next = { ...times, [serve]: Math.min(900, Math.max(30, total + d)) };
    setTimes(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }

  return (
    <>
      <section className="card kan">
        {name && <h2>{name}</h2>}
        <div className="chip-wrap">
          {KANS.map((k) => (
            <button
              key={k.serve}
              type="button"
              className="chip"
              aria-pressed={serve === k.serve}
              disabled={running}
              onClick={() => (setServe(k.serve), setEndAt(null))}
            >
              {tr(k.serve)} {k.deg}℃
            </button>
          ))}
        </div>
        <p className="kan-clock" role="timer">
          {mmss(left)}
        </p>
        <div className="kan-bar" aria-hidden="true">
          <i style={{ width: `${(1 - left / total) * 100}%` }} />
        </div>
        {endAt === null && (
          <div className="kan-adjust">
            <button type="button" className="btn-secondary" disabled={total <= 30} onClick={() => change(-15)}>
              {tr("15秒へらす")}
            </button>
            <button type="button" className="btn-secondary" disabled={total >= 900} onClick={() => change(15)}>
              {tr("15秒ふやす")}
            </button>
          </div>
        )}
        <p className="kan-say" aria-live="polite">
          {done ? tr("できあがり。徳利を引き上げてください") : running ? tr("つけています") : ""}
        </p>
        <ol className="kan-steps">
          <li>{tr("徳利の八分目まで注ぐ")}</li>
          <li>{tr("お湯をわかして、火を止める")}</li>
          <li>{tr("肩までつけて、下のボタンを押す")}</li>
        </ol>
        <p className="muted">{tr("徳利1本の目安です。徳利やお湯の量で変わるので、ぬるい時は時間をふやしてください。徳利は熱くなるので気をつけて。")}</p>
      </section>
      {running ? (
        <button type="button" className="btn-secondary" onClick={() => setEndAt(null)}>
          {tr("やめる")}
        </button>
      ) : (
        <button type="button" className={done ? "btn-secondary" : "btn-primary"} onClick={start}>
          {done ? tr("もう1本つける") : tr("つけ始める")}
        </button>
      )}
      {done && id && (
        <button type="button" className="btn-primary" onClick={() => router.replace(`/new?bottle=${id}&kan=${encodeURIComponent(kan.serve)}`)}>
          {tr("飲んだ・記録する")}
        </button>
      )}
    </>
  );
}

export default function KanPage() {
  return (
    <>
      <header className="sub-header">
        <BackLink fallback="/bottles" />
        <h1>{tr("お燗")}</h1>
      </header>
      <main className="content" style={{ paddingTop: 16 }}>
        <Suspense>
          <Kan />
        </Suspense>
      </main>
    </>
  );
}
