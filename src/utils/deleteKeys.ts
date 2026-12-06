import { shareUrl } from "./shareLink";

/**
 * Delete keys for drawings saved in this browser, by project id. Storage can
 * be unavailable (private browsing, blocked cookies), so every access copes
 * with failure: the drawing still saves, it just can't be deleted from here.
 */
const STORAGE_KEY = "redux-paint:delete-keys";

const readAll = (): Record<string, string> => {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return stored && typeof stored === "object" ? stored : {};
  } catch {
    return {};
  }
};

const writeAll = (keys: Record<string, string>) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // Not saved; see above.
  }
};

export const getDeleteKey = (id: string): string | undefined => readAll()[id];

export const ownedProjectIds = (): Set<string> => new Set(Object.keys(readAll()));

export const rememberDeleteKey = (id: string, key: string) =>
  writeAll({ ...readAll(), [id]: key });

export const forgetDeleteKey = (id: string) => {
  const { [id]: _removed, ...rest } = readAll();
  writeAll(rest);
};

/**
 * A link that opens the drawing and lets whoever has it delete it. The key is
 * after the #, which browsers never send to the server.
 */
export const deleteLink = (id: string, key: string, location?: Location) =>
  `${shareUrl(id, location)}#delete=${encodeURIComponent(key)}`;

/** The key from a delete link in the address bar, if there is one. */
export const deleteKeyFromHash = (hash = window.location.hash) =>
  new URLSearchParams(hash.replace(/^#/, "")).get("delete");
