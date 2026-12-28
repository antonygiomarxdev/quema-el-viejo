/** The keys this phone has for a viejo. With none, it can only look. */
export interface Keys {
  build?: string;
  owner?: string;
  /** Its name and when it was last open, to offer the way back from the landing. */
  name?: string;
  seen?: number;
}

const nameOf = (id: string) => `viejo:${id}`;
const lastOf = (id: string) => `last:${id}`;
const reportOf = (id: string) => `reported:${id}`;

const read = (name: string) => {
  try {
    return localStorage.getItem(name);
  } catch {
    return null; // some browsers refuse storage in private mode
  }
};
const write = (name: string, value: string) => {
  try {
    localStorage.setItem(name, value);
  } catch {
    // It works without saving: the key is still in the link
  }
};

export const saveKeys = (id: string, keys: Keys) => write(nameOf(id), JSON.stringify(keys));

export const forgetKeys = (id: string) => {
  try {
    localStorage.removeItem(nameOf(id));
    localStorage.removeItem(lastOf(id));
  } catch {
    // Nothing was saved either
  }
};

/** The viejos this phone can build, last opened first. */
export function savedViejos(): { id: string; name: string }[] {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(nameOf("")))
      .map((key) => ({ id: key.slice(nameOf("").length), ...(JSON.parse(read(key) ?? "{}") as Keys) }))
      .filter((viejo): viejo is Keys & { id: string; name: string } =>
        Boolean(viejo.name && (viejo.build || viejo.owner)),
      )
      .sort((a, b) => (b.seen ?? 0) - (a.seen ?? 0));
  } catch {
    return [];
  }
}

const savedKeys = (id: string) => JSON.parse(read(nameOf(id)) ?? "{}") as Keys;

/** The key that puts this phone in charge of the viejo, if it has it. */
export const ownerKey = (id: string) => savedKeys(id).owner;

/** The viejos this phone already reported, so it never does it twice. */
export const wasReported = (id: string) => read(reportOf(id)) !== null;
export const saveReported = (id: string) => write(reportOf(id), "1");

export const buildKeyIn = (link: string) => link.match(/[#&]build=(\w+)/)?.[1];
/** The owner code in a private link, or on its own, which is how the first ones were saved. */
export const ownerCodeIn = (text: string) => text.match(/[#&]owner=(\w+)/)?.[1] ?? text.match(/^\s*(\w+)\s*$/)?.[1];

/**
 * Reads the owner code from the address and takes it out right away, so sharing the page from the browser menu
 * never gives it away. What stays is the build link, and the saved one wins: a private link can be an old one.
 */
export function takeOwnerCode(id: string) {
  if (!location.hash.includes("owner=")) return undefined;
  const code = ownerCodeIn(location.hash);
  const build = savedKeys(id).build ?? buildKeyIn(location.hash);
  history.replaceState(null, "", build ? `#build=${build}` : location.pathname + location.search);
  return code;
}

/** Merges the saved keys with the one in the build link, which wins over the saved one. */
export function loadKeys(id: string): Keys {
  const saved = savedKeys(id);
  const build = buildKeyIn(location.hash);
  if (!build || build === saved.build) return saved;
  const keys = { ...saved, build };
  saveKeys(id, keys);
  return keys;
}

/** The newest contribution this phone has shown, to tell what is new on the next visit. Missing on the first one. */
export const loadLast = (id: string) => {
  const last = read(lastOf(id));
  return last === null ? undefined : Number(last);
};
export const saveLast = (id: string, n: number) => write(lastOf(id), String(n));

/** The name this phone signs with, so we don't ask every time. */
export const loadAuthor = () => read("author") ?? "";
export const saveAuthor = (author: string) => write("author", author);
