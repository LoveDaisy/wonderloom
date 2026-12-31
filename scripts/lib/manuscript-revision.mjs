// Only the publication allowlist may pin a production revision. Checkout/env
// pointers still have to match this value; daily main drift is a separate fact.
export function pinnedSourceSha(source) {
  if (source.pinnedSha === undefined) return undefined;
  if (source.localOnly || typeof source.pinnedSha !== 'string' || !/^[0-9a-f]{40}$/.test(source.pinnedSha)) throw new Error(`Invalid pinned source SHA: ${source.id}`);
  return source.pinnedSha;
}
