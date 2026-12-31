"use client";
import { useEffect, useState } from "react";
import { parse } from "csv-parse/browser/esm/sync";
import { ChartNoAxesColumn, FileUp } from "lucide-react";
type Row = { image: string; ok: boolean; ms: number | null; language: string };
type LiveReport = {
  image_id: string;
  development_only: boolean;
  status: string;
  language: string;
  model: string;
  latency_ms: number;
  usage: Record<string, unknown>;
  ground_truth: Record<string, number>;
  measured: Record<string, number | string>;
  limitations: string[];
};
function readRows(text: string): Row[] {
  const rows: unknown = text.trimStart().startsWith("[")
    ? JSON.parse(text)
    : parse(text, {
        columns: true,
        bom: true,
        skip_empty_lines: true,
        trim: true,
      });
  if (!Array.isArray(rows) || !rows.length) throw Error();
  return rows.map((r) => {
    const status = String(r.status).toLowerCase();
    const ms =
      r.latency_ms == null || r.latency_ms === "" ? null : Number(r.latency_ms);
    if (
      typeof r.image_id !== "string" ||
      !r.image_id.trim() ||
      !["ok", "success", "pass", "failed", "fail", "error", "failure"].includes(
        status,
      ) ||
      (ms !== null &&
        (!Number.isFinite(ms) ||
          ms < 0 ||
          !["string", "number"].includes(typeof r.latency_ms)))
    )
      throw Error();
    return {
      image: r.image_id,
      ok: ["ok", "success", "pass"].includes(status),
      ms,
      language: String(r.language || "—"),
    };
  });
}
export default function Evaluation() {
  const [rows, set] = useState<Row[]>([]),
    [report, setReport] = useState<LiveReport | null>(null),
    [error, warn] = useState("");
  useEffect(() => {
    void fetch("/evaluation-live-sample.json")
      .then(async (response) => {
        if (!response.ok) return;
        setReport(await response.json());
      })
      .catch(() => undefined);
  }, []);
  const passed = rows.filter((r) => r.ok).length,
    times = rows
      .flatMap((r) => (r.ms === null ? [] : [r.ms]))
      .sort((a, b) => a - b);
  async function load(file: File) {
    try {
      if (file.size > 2000000) throw Error();
      set(readRows(await file.text()));
      warn("");
    } catch {
      set([]);
      warn(
        "Cannot read this run. Check the required columns, status values and 2 MB file limit.",
      );
    }
  }
  return (
    <main className="wrap section narrow">
      <div className="eyebrow">Evaluation</div>
      <h1>Benchmark results</h1>
      <p>Inspect recorded outcomes and latency. Files stay in your browser.</p>
      {report ? (
        <div className="card liveReport">
          <div className="bar">
            <strong>One recorded live development run</strong>
            <span className="tag">Not held-out accuracy</span>
          </div>
          <div className="detail">
            <div className="metrics liveMetrics">
              <div><small>Source labels matched</small><strong>{report.measured.label_source_matches} / {report.ground_truth.labels}</strong></div>
              <div><small>Shapes matched</small><strong>{report.measured.shape_matches} / {report.ground_truth.shapes}</strong></div>
              <div><small>Directed edges matched</small><strong>{report.measured.edge_matches} / {report.ground_truth.edges}</strong></div>
              <div><small>Protected formula exact</small><strong>{report.measured.protected_exact} / {report.ground_truth.protected}</strong></div>
              <div><small>OCR matched labels</small><strong>{String(report.measured.ocr_matched_labels ?? "Unavailable")} / {report.ground_truth.labels}</strong></div>
              <div><small>OCR character error</small><strong>{report.measured.ocr_character_error_rate == null ? "Unavailable" : Number(report.measured.ocr_character_error_rate).toFixed(3)}</strong></div>
              <div><small>Estimated layout overlaps</small><strong>{String(report.measured.estimated_layout_overlaps ?? "Unavailable")}</strong></div>
              <div><small>Measured latency</small><strong>{(report.latency_ms / 1000).toFixed(2)} s</strong></div>
              <div><small>Provider tokens</small><strong>{String(report.usage.totalTokenCount ?? "Unavailable")}</strong></div>
            </div>
            <p>
              {report.image_id} · {report.language} · {report.model}. Label and shape
              values come from explicit matching against the development ground truth.
              Translation semantics have not been bilingually reviewed.
            </p>
            {report.measured.layout_baseline_comparison === "not_available" && (
              <p>
                Baseline versus improved layout comparison is unavailable: there is
                only one development run, so no comparable before/after benchmark is reported.
              </p>
            )}
            <ul>
              {report.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}
            </ul>
          </div>
        </div>
      ) : (
        <div className="card detail">
          <p>No recorded run is available locally. This is not a benchmark success state.</p>
        </div>
      )}
      <div className="card report">
        {!rows.length ? (
          <div className="empty">
            <ChartNoAxesColumn />
            <h3>No benchmark loaded</h3>
            <p>
              Load an evaluation log to see measured results, including
              failures.
            </p>
          </div>
        ) : (
          <>
            <div className="metrics">
              <div>
                <small>Attempts</small>
                <strong>{rows.length}</strong>
              </div>
              <div>
                <small>Passed</small>
                <strong>
                  {passed} / {rows.length}
                </strong>
              </div>
              <div>
                <small>Median latency</small>
                <strong>
                  {times.length
                    ? (times[Math.floor((times.length - 1) / 2)] +
                        times[Math.floor(times.length / 2)]) /
                        2 +
                      " ms"
                    : "Unavailable"}
                </strong>
              </div>
            </div>
            <p>Latency in milliseconds · {times.length} recorded</p>
            <div className="runs">
              {rows.map((r, i) => (
                <div className="run" key={i}>
                  <span>
                    {r.image} · {r.language}
                  </span>
                  <span className={r.ok ? "pass" : "fail"}>
                    {r.ok ? "Pass" : "Failed"}
                  </span>
                  <div>
                    <div
                      style={{
                        width:
                          ((r.ms ?? 0) / Math.max(1, times.at(-1) ?? 1)) * 100 +
                          "%",
                      }}
                    />
                  </div>
                  <span>{r.ms ?? "—"}</span>
                </div>
              ))}
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <label className="btn primary relative focus-within:outline-2">
          <FileUp />
          Load results
          <input
            className="absolute inset-0 opacity-0 w-full cursor-pointer"
            type="file"
            accept=".csv,.json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void load(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <h3>Result file format</h3>
      <p>
        Use CSV with a header or a JSON array of rows. Include image_id and
        status (ok, success, pass, fail, failed, failure or error). Optional
        fields include language and latency_ms. Missing times are excluded from
        the median. Run success measures completion only.
      </p>
    </main>
  );
}
