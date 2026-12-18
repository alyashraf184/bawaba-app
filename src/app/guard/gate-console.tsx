"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { checkPass, type CheckResult } from "./actions";
import { CodeEntry } from "./code-entry";
import { QrCamera } from "./qr-camera";
import { RecentScans, type RecentScan } from "./recent-scans";
import { ScanResult } from "./scan-result";

/** Cameras see the same QR many times a second; ignore repeats for this long. */
const REPEAT_SCAN_MS = 5000;
/**
 * How long an answer stays on screen. A green "Allow entry" left showing could
 * be taken, at a glance, for the NEXT visitor's answer.
 */
const RESULT_SHOW_MS = 30_000;

/** The guard's working screen: camera, code box, the answer, and recent checks. */
export function GateConsole({ initialScans }: { initialScans: RecentScan[] }) {
  const router = useRouter();
  const [result, setResult] = useState<CheckResult | null>(null);
  const [pending, setPending] = useState(false);
  const [scans, setScans] = useState(initialScans);
  const busy = useRef(false);
  const lastScan = useRef({ text: "", at: 0 });

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), RESULT_SHOW_MS);
    return () => clearTimeout(timer);
  }, [result]);

  async function check(input: { kind: "qr"; text: string } | { kind: "code"; code: string }) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      const next = await checkPass(input);
      setResult(next);
      navigator.vibrate?.(next.ok && next.outcome.result === "granted" ? 120 : [120, 80, 120]);
      if (next.ok) {
        const o = next.outcome;
        setScans((list) =>
          [
            {
              id: `${next.checkedAt}-${list.length}`,
              scannedAt: next.checkedAt,
              method: input.kind,
              result: o.result,
              denyReason: o.deny_reason,
              visitorName: o.visitor_name,
            } satisfies RecentScan,
            ...list,
          ].slice(0, 15),
        );
      } else if (next.error === "no_active_shift") {
        router.refresh();
      }
    } catch {
      setResult({ ok: false, error: "unexpected" });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  function onScan(text: string) {
    const now = Date.now();
    if (text === lastScan.current.text && now - lastScan.current.at < REPEAT_SCAN_MS) return;
    lastScan.current = { text, at: now };
    void check({ kind: "qr", text });
  }

  return (
    <div className="space-y-6">
      <div aria-busy={pending} className={pending ? "opacity-60 transition-opacity" : undefined}>
        {result && <ScanResult result={result} />}
      </div>
      <QrCamera onScan={onScan} />
      <CodeEntry onCode={(code) => void check({ kind: "code", code })} disabled={pending} />
      <RecentScans scans={scans} />
    </div>
  );
}
