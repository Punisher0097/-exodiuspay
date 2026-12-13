import { create } from "zustand";

// One store drives the website's phone screen, the Payment Stream and the
// interactive chapters, so every view of the product stays in sync.

export type Chapter = "hero" | "send" | "fees" | "verify" | "claim" | "receipt";
export type Asset = "SOL" | "USDC";
export type RecipientType = "x" | "email" | "wallet" | "link";
export type Route = { label: string; kind: "x" | "dev" | "wallet"; pct: number };
export type ClaimStage = "idle" | "travelling" | "sealed" | "opening" | "claimed";

interface State {
  chapter: Chapter;
  amount: string;
  asset: Asset;
  rtype: RecipientType;
  recipient: string;
  routes: Route[];
  verified: boolean; // the demo instruction verifies against its ML-DSA-65 signature
  claim: ClaimStage;
  set: (p: Partial<Omit<State, "set" | "setPct">>) => void;
  setPct: (i: number, pct: number) => void;
}

export const DEFAULT_RECIPIENT: Record<RecipientType, string> = {
  x: "@mara",
  email: "mara@studio.io",
  wallet: "7Qp4…Xr9m",
  link: "Secure claim link",
};

export const useQ = create<State>((set, get) => ({
  chapter: "hero",
  amount: "250",
  asset: "USDC",
  rtype: "x",
  recipient: "@mara",
  routes: [
    { label: "@mara", kind: "x", pct: 50 },
    { label: "Developer", kind: "dev", pct: 30 },
    { label: "Treasury wallet", kind: "wallet", pct: 20 },
  ],
  verified: true,
  claim: "idle",
  set: (p) => set(p),
  // keep the split at exactly 100%: the other routes give or take in proportion
  setPct: (i, pct) => {
    const routes = get().routes.map((r) => ({ ...r }));
    pct = Math.max(5, Math.min(90, Math.round(pct)));
    const rest = routes.filter((_, j) => j !== i);
    const restSum = rest.reduce((a, r) => a + r.pct, 0) || 1;
    const remain = 100 - pct;
    let acc = 0;
    rest.forEach((r, k) => {
      r.pct = k === rest.length - 1 ? remain - acc : Math.max(5, Math.round((r.pct / restSum) * remain));
      acc += r.pct;
    });
    routes[i].pct = pct;
    set({ routes });
  },
}));
