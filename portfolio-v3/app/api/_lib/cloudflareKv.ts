import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface CloudflareKvNamespace {
  get(key: string, type?: "text"): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

export async function getPortfolioKv(): Promise<CloudflareKvNamespace | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const kv = (env as { PORTFOLIO_KV?: CloudflareKvNamespace } | undefined)
      ?.PORTFOLIO_KV;
    if (kv && typeof kv.get === "function" && typeof kv.put === "function") {
      return kv;
    }
    return null;
  } catch {
    return null;
  }
}
