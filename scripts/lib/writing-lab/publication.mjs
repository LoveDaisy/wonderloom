// Positive publication identity is necessary, but never overrides a veto. A
// migration marker is not publication authority, regardless of its value.
export function isPublishedManuscript(data, kind = 'directors-cut') {
  return ['directors-cut', 'historical-publication'].includes(kind)
    && data.type === kind && data.status === 'published'
    && (!Object.hasOwn(data, 'publish') || data.publish === true)
    && (!Object.hasOwn(data, 'authoritative') || data.authoritative === true)
    && (!Object.hasOwn(data, 'migration_candidate') || data.migration_candidate === false)
    && !Object.hasOwn(data, 'migration_status');
}
