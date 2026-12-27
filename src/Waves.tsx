import { useMemo, useState, useRef, useEffect } from "react";
import {
  Activity,
  ZoomIn,
  ZoomOut,
  Maximize,
  MousePointer2,
} from "lucide-react";
import { parseVcd, type Trace } from "./logic";

function Path({
  trace,
  end,
  width,
}: {
  trace: Trace;
  end: number;
  width: number;
}) {
  let last = 18;
  let d = "";
  const labels = [];
  for (const [i, [t, v]] of trace.values.entries()) {
    const x = (t / end) * width;
    const stop = ((trace.values[i + 1]?.[0] ?? end) / end) * width;
    if (v.length === 1) {
      const y = v === "1" ? 8 : v === "0" ? 28 : 18;
      d += "M" + x + " " + (i ? last : y) + "V" + y + "H" + stop;
      last = y;
    } else {
      const pad = Math.min(3, (stop - x) / 2);
      d +=
        "M" +
        x +
        " 18L" +
        (x + pad) +
        " 8H" +
        (stop - pad) +
        "L" +
        stop +
        " 18L" +
        (stop - pad) +
        " 28H" +
        (x + pad) +
        "Z";
    }
    if ((v.length > 1 || /[xz]/i.test(v)) && stop - x > v.length * 8)
      labels.push(
        <text
          key={i}
          x={(x + stop) / 2}
          y="22"
          textAnchor="middle"
          fill="currentColor"
        >
          {v}
        </text>,
      );
  }
  return (
    <svg viewBox={"0 0 " + width + " 36"} preserveAspectRatio="none">
      <path
        d={d}
        stroke="currentColor"
        vectorEffect="non-scaling-stroke"
        strokeWidth="1.7"
        fill="none"
      />
      {labels}
    </svg>
  );
}

export function Waves({ raw }: { raw: string }) {
  const { signals, end, unit, skipped } = useMemo(() => parseVcd(raw), [raw]);
  const [zoom, setZoom] = useState(1),
    [cursor, setCursor] = useState(0.4375);
  const plot = useRef<HTMLDivElement>(null);
  const [width, resize] = useState(1000);
  useEffect(() => {
    if (!plot.current) return;
    const observer = new ResizeObserver(([entry]) =>
      resize(entry.contentRect.width),
    );
    observer.observe(plot.current);
    return () => observer.disconnect();
  }, [raw]);
  const time = Math.round(cursor * end);
  const format = (n: number) =>
    String(+(n * parseInt(unit || "1") || n).toFixed(2)) +
    " " +
    unit.replace(/^\d+\s*/, "");
  return (
    <section className="waves panel">
      <div className="bar">
        <Activity className="accent" /> <strong>Waveforms</strong>
        {skipped && <span>Partial trace</span>}
        <div className="space" />
        {!!signals.length && (
          <>
            <span className="cursor">
              <MousePointer2 />
              {format(time)}
            </span>
            <button
              title="Zoom out"
              disabled={zoom === 1}
              onClick={() => setZoom(zoom / 2)}
            >
              <ZoomOut />
            </button>
            <span>{zoom}×</span>
            <button
              title="Zoom in"
              disabled={zoom >= 16}
              onClick={() => setZoom(zoom * 2)}
            >
              <ZoomIn />
            </button>
            <button title="Fit waveform" onClick={() => setZoom(1)}>
              <Maximize />
            </button>
          </>
        )}
      </div>
      {signals.length ? (
        <div className="scroll">
          <div
            className="display"
            style={{
              width:
                "calc(var(--labels) + (100% - var(--labels)) * " + zoom + ")",
            }}
          >
            <div className="labels">
              <div>
                Signal <span>Value</span>
              </div>
              {signals.map((s) => (
                <div key={s.id}>
                  <b>{s.name}</b>
                  <code>
                    {s.values.findLast(([t]) => t <= time)?.[1] ?? "x"}
                  </code>
                </div>
              ))}
            </div>
            <div
              ref={plot}
              style={{ backgroundSize: 12.5 / zoom + "% 100%" }}
              className="plot"
              role="slider"
              aria-label="Time cursor"
              aria-valuenow={time}
              aria-valuemin={0}
              aria-valuemax={end}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft")
                  setCursor(
                    Math.max(
                      0,
                      Math.min(
                        1,
                        (time + (e.key === "ArrowRight" ? 1 : -1)) / end,
                      ),
                    ),
                  );
              }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setCursor(e.nativeEvent.offsetX / e.currentTarget.clientWidth);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1)
                  setCursor(
                    Math.max(
                      0,
                      Math.min(
                        1,
                        (e.clientX -
                          e.currentTarget.getBoundingClientRect().left) /
                          e.currentTarget.clientWidth,
                      ),
                    ),
                  );
              }}
            >
              <div className="ticks">
                {Array.from({ length: 8 * zoom }, (_, i) => (
                  <span key={i}>{format((i * end) / (8 * zoom))}</span>
                ))}
              </div>
              {signals.map((s, i) => (
                <div
                  key={s.id}
                  style={{
                    color: [
                      "var(--mint)",
                      "var(--blue)",
                      "var(--purple)",
                      "var(--gold)",
                      "var(--cyan)",
                    ][i % 5],
                  }}
                >
                  <Path width={width} trace={s} end={end} />
                </div>
              ))}
              <i style={{ left: (time / end) * 100 + "%" }} />
            </div>
          </div>
        </div>
      ) : (
        <div className="empty">
          Run a testbench that writes wave.vcd to inspect signals.
        </div>
      )}
    </section>
  );
}
