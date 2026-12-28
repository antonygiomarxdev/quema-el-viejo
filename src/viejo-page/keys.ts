/** The keys this phone has for a viejo. With none, it can only look. */
export interface Keys {
  build?: string;
  owner?: string;
}

const nameOf = (id: string) => `viejo:${id}`;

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

/** Merges the saved keys with the one in the build link, which wins over the saved one. */
export function loadKeys(id: string): Keys {
  const saved = JSON.parse(read(nameOf(id)) ?? "{}") as Keys;
  const build = new URLSearchParams(location.hash.slice(1)).get("build");
  if (!build || build === saved.build) return saved;
  const keys = { ...saved, build };
  saveKeys(id, keys);
  return keys;
}

/** The name this phone signs with, so we don't ask every time. */
export const loadAuthor = () => read("author") ?? "";
export const saveAuthor = (author: string) => write("author", author);
