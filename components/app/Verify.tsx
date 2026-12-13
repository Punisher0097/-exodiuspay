"use client";
import { useEffect, useState } from "react";
type Rec = { kind: string; payload: Record<string, string | number>; signature: string; key_fp: string; created_at: string; valid: boolean; currentKey: string };
export function Verify() {
  const [key, setKey] = useState<{ fingerprint: string; publicKey: string } | null>(null);
  const [id, setId] = useState("");
  const [rec, setRec] = useState<Rec | null>(null);
  const [err, setErr] = useState("");
  const look = async (rid: string) => {
    setErr(""); setRec(null);
    const r = await fetch(`/api/records/${encodeURIComponent(rid.trim())}/`); const j = await r.json();
    if (!r.ok) setErr(j.error || "Not found."); else setRec(j);
  };
  useEffect(() => {
    fetch("/api/pq/").then((r) => r.json()).then((j) => j.fingerprint && setKey(j)).catch(() => {});
    const q = new URLSearchParams(location.search).get("id"); if (q) { setId(q); look(q); }
  }, []);
  return (
    <div>
      <div className="plate p-4 font-mono text-[12.5px]"><p className="t-label">Exodiuspay signing key</p><p className="mt-2 text-mist">ML-DSA-65 · FIPS 204 · {key ? key.fingerprint : "not configured"}</p></div>
      <div className="mt-6 flex gap-2">
        <input value={id} onChange={(e) => setId(e.target.value)} placeholder="Receipt id" aria-label="Receipt id" className="field font-mono text-[13px]" />
        <button type="button" onClick={() => look(id)} disabled={!id} className="btn btn-quiet !h-12 shrink-0">Verify</button>
      </div>
      {err && <p className="mt-4 text-[13px] text-[#d6a98a]">{err}</p>}
      {rec && (
        <div className="plate mt-4 p-4">
          <p className={`text-[15px] ${rec.valid ? "text-ok" : "text-[#d6a98a]"}`}>{rec.valid ? "Signature valid" : "Signature does not verify"}</p>
          <p className="mt-1 text-[12px] text-ash">{rec.kind} · {new Date(rec.created_at).toLocaleString()} · key {rec.key_fp}</p>
          <dl className="mt-4 space-y-1.5 font-mono text-[12.5px]">
            {Object.entries(rec.payload).map(([k, v]) => (<div key={k} className="grid grid-cols-[100px_1fr] gap-3"><dt className="text-ash">{k}</dt><dd className="break-all text-mist">{String(v)}</dd></div>))}
          </dl>
        </div>
      )}
    </div>
  );
}
