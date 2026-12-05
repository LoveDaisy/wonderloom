// A launch and an experiment share the upstream return-link contract.
// URL APIs preserve existing queries/fragments and encode each value once.
export function demoUrl(base: string, params = ''): string {
  const url = new URL(base);
  url.searchParams.set('from', 'wonderloom');
  for (const [key, value] of new URLSearchParams(params)) {
    if (key !== 'from') url.searchParams.set(key, value);
  }
  return url.href;
}
