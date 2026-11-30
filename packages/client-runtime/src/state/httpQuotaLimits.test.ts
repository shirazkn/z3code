import type { ServerConfig } from "@t3tools/contracts";
import { expect, it } from "vite-plus/test";

import { withHttpQuotaLimits } from "./httpQuotaLimits.ts";

const weekly = { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 40 };
const own = { checkedAt: "2026-11-30T10:00:00.000Z", windows: [] };
const account = (id: string, providerInstanceId?: string) => ({
  id,
  label: id,
  ...(providerInstanceId ? { providerInstanceId } : {}),
  windows: [weekly],
});
const config = (...quotaAccounts: ReturnType<typeof account>[]) =>
  ({
    providers: [{ instanceId: "antigravity" }, { instanceId: "codex", usageLimits: own }],
    usageLimitSources: [
      { id: "hub", kind: "cliproxy", accounts: [] },
      {
        id: "http-agy",
        kind: "http",
        checkedAt: "2026-11-30T11:00:00.000Z",
        accounts: [],
        quotaAccounts,
      },
    ],
  }) as unknown as ServerConfig;

it("gives a provider without limits the quota bound to it, and takes it off the source", () => {
  const next = withHttpQuotaLimits(config(account("google", "antigravity")));
  expect(next.providers[0]?.usageLimits).toEqual({
    checkedAt: "2026-11-30T11:00:00.000Z",
    windows: [{ ...weekly, windowDurationMins: 10080 }],
  });
  expect(next.usageLimitSources?.map((source) => source.id)).toEqual(["hub"]);
});

it("leaves unbound quotas on the source and a provider's own limits alone", () => {
  const before = config(account("plan"), account("codex", "codex"), account("gone", "removed"));
  expect(withHttpQuotaLimits(before)).toBe(before);
  const mixed = withHttpQuotaLimits(config(account("plan"), account("google", "antigravity")));
  expect(mixed.usageLimitSources?.[1]?.quotaAccounts?.map(({ id }) => id)).toEqual(["plan"]);
});
