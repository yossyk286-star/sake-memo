import { tr } from "@/lib/i18n";
import type { DayTaste } from "@/lib/bottleLife";

const W = 300;
const H = 96;

/** 開けてからの★の変化を線でつなぐ。2日ぶん以上の記録がある瓶だけ */
export default function TasteLine({ points }: { points: DayTaste[] }) {
  if (points.length < 2) return null;
  const last = points[points.length - 1].day;
  const x = (d: number) => 22 + (d / Math.max(1, last)) * (W - 44);
  const y = (s: number) => 12 + ((5 - s) / 4.5) * (H - 24);
  const top = Math.max(...points.map((p) => p.score));
  const best = points.filter((p) => p.score === top);
  const name = (d: number) => (d === 0 ? tr("当日") : tr("{0}日目", d));
  // 日が近い所で字が重ならないよう、となりと離れている点だけに日を書く
  const labels = points.filter((p, i) => i === 0 || i === points.length - 1 || (x(p.day) - x(points[i - 1].day) > 52 && x(last) - x(p.day) > 52));
  return (
    <figure className="taste-line">
      <figcaption>{tr("開けてからの味")}</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label={points.map((p) => `${name(p.day)} ★${p.score}`).join(tr("、"))}>
        {[5, 3, 1].map((s) => (
          <line key={s} x1="8" x2={W - 8} y1={y(s)} y2={y(s)} className="taste-line-grid" />
        ))}
        <polyline points={points.map((p) => `${x(p.day)},${y(p.score)}`).join(" ")} className="taste-line-path" />
        {points.map((p) => (
          <circle key={p.day} cx={x(p.day)} cy={y(p.score)} r="5.5" className="taste-line-dot" />
        ))}
        {labels.map((p) => (
          <text
            key={p.day}
            x={x(p.day)}
            y={H + 16}
            textAnchor={p.day === last ? "end" : p === points[0] ? "start" : "middle"}
            dx={p.day === last ? 18 : p === points[0] ? -18 : 0}
          >
            {name(p.day)} ★{p.score}
          </text>
        ))}
      </svg>
      {best.length === 1 && <p>{best[0].day === 0 ? tr("開けた日がいちばん好きでした") : tr("{0}日目がいちばん好きでした", best[0].day)}</p>}
    </figure>
  );
}
