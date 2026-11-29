import type { OrganId } from "./anatomy-data";

export function replaceSelectedOrgan(browser: Pick<Window, "location" | "history">, organ: OrganId) {
  const url = new URL(browser.location.href);
  if (organ === "heart") url.searchParams.delete("organ");
  else url.searchParams.set("organ", organ);
  if (url.href !== browser.location.href) browser.history.replaceState(browser.history.state, "", url);
}
