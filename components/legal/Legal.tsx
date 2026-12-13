import { Nav } from "@/components/home/Nav";
import { Footer } from "@/components/home/Footer";

export function Legal({ label, title, updated, blocks }: { label: string; title: string; updated: string; blocks: [string, string][] }) {
  return (
    <><Nav solid /><main id="main" className="pt-28">
      <div className="frame pb-24"><div className="mx-auto max-w-[720px]">
        <p className="t-label">{label}</p>
        <h1 className="t-h2 mt-4">{title}</h1>
        <p className="mt-3 text-[14px] text-ash">Last updated {updated}</p>
        <div className="mt-12">
          {blocks.map(([h, p]) => (
            <section key={h} className="border-t border-line py-7">
              <h2 className="text-[17px] tracking-[-0.02em]">{h}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-mist">{p}</p>
            </section>
          ))}
        </div>
      </div></div>
    </main><Footer /></>
  );
}
