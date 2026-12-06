/** The query parameter a shared link uses: https://…/?p=<project id> */
export const SHARE_PARAM = "p";

export const sharedProjectId = (search = window.location.search) =>
  new URLSearchParams(search).get(SHARE_PARAM);

export const shareUrl = (id: string, location: Location = window.location) => {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set(SHARE_PARAM, id);
  return url.toString();
};

/** Put the open project in the address bar without adding a history entry. */
export const showInAddressBar = (id: string) => {
  const url = shareUrl(id);
  if (url !== window.location.href) {
    window.history.replaceState(null, "", url);
  }
};

/** Back to the plain app URL, e.g. after the open project is deleted. */
export const clearAddressBar = () => {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  window.history.replaceState(null, "", url.toString());
};

/**
 * Share with the system share sheet where there is one (phones), otherwise
 * copy to the clipboard. Resolves to what happened, for the status bar.
 */
export const shareLink = async (
  url: string,
  title: string
): Promise<"shared" | "copied" | "cancelled"> => {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ url, title });
      return "shared";
    } catch (error) {
      if ((error as DOMException)?.name === "AbortError") {
        return "cancelled";
      }
      // Fall back to copying if the share sheet is unavailable.
    }
  }
  await navigator.clipboard.writeText(url);
  return "copied";
};
