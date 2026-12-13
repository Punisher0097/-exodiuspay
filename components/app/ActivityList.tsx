"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { readActivity, solscan, short, type Activity } from "@/lib/activity";
export function ActivityList() {
  const [list, setList] = useState<Activity[] | null>(null);
  useEffect(() => setList(readActivity()), []);
  if (!list) return <div className="mt-10 h-24" />;
  if (!list.length) return (
    <div className="mt-10 border-t border-line pt-8">
      <p className="text-[16px]">Nothing here yet.</p>
      <p className="mt-2 text-[14px] text-ash">Confirmed payments appear here with their transaction.</p>
      <Link href="/app/" className="btn btn-primary mt-6">Send a payment</Link>
    </div>
  );
  return (
    <ul className="mt-10">
      {list.map((a) => (
        <li key={a.sig} className="flex items-center justify-between gap-6 border-t border-line py-4">
          <div><p className="text-[15px]">{a.summary}</p><p className="mt-1 font-mono text-[12px] text-ash">{new Date(a.at).toLocaleString()} · {a.kind}</p></div>
          <a href={solscan(a.sig)} target="_blank" rel="noreferrer" className="font-mono text-[12.5px] text-mist underline shrink-0">{short(a.sig, 5)}</a>
        </li>
      ))}
    </ul>
  );
}
