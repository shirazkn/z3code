import type {
  ProviderInstanceId,
  ServerConfig,
  ServerProviderUsageLimits,
} from "@t3tools/contracts";

// HTTP sources send no window length; every provider's session and weekly windows have these.
const WINDOW_MINUTES = { session: 5 * 60, weekly: 7 * 24 * 60 } as const;

/** Makes a quota bound to a provider that reports no limits that provider's own, on every limits surface. */
export function withHttpQuotaLimits(config: ServerConfig): ServerConfig {
  const limits = new Map<ProviderInstanceId, ServerProviderUsageLimits>();
  const usageLimitSources = config.usageLimitSources?.flatMap((source) => {
    const quotas = source.kind === "http" ? source.quotaAccounts : undefined;
    const unbound = quotas?.filter(({ providerInstanceId: id, windows }) => {
      const provider = config.providers.find((candidate) => candidate.instanceId === id);
      if (!id || !provider || provider.usageLimits || limits.has(id)) return true;
      limits.set(id, {
        checkedAt: source.checkedAt,
        windows: windows.map((window) =>
          window.kind === "session" || window.kind === "weekly"
            ? { ...window, windowDurationMins: WINDOW_MINUTES[window.kind] }
            : window,
        ),
      });
      return false;
    });
    if (!unbound || unbound.length === quotas?.length) return [source];
    return unbound.length > 0 ? [{ ...source, quotaAccounts: unbound }] : [];
  });
  if (limits.size === 0) return config;
  return {
    ...config,
    usageLimitSources,
    providers: config.providers.map((provider) => {
      const usageLimits = limits.get(provider.instanceId);
      return usageLimits ? { ...provider, usageLimits } : provider;
    }),
  };
}
