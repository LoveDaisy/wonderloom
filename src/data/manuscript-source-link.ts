// Private source traces are confined to a reserved local-preview namespace.
// They are not a general permission to use relative author-source URLs.
export function isManuscriptSourceUrl(value: string, localOnly = false) {
  if (localOnly) return /^\/writing-lab\/preview-sources\/[a-z0-9-]+\/[a-f0-9]{64}\.txt$/.test(value);
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}
