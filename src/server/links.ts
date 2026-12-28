export const viewUrl = (site: URL, id: string) => new URL(`/v/${id}`, site).href;

/** The key goes after `#`, which the browser never sends to the server. */
export const buildUrl = (site: URL, id: string, key: string) => `${viewUrl(site, id)}#build=${key}`;
