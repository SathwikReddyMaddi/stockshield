import { useEffect, useState } from "react";
import { api } from "../api/authApi";
export const notify = (message) =>
  window.dispatchEvent(new CustomEvent("toast", { detail: message }));
export function useData(path, rev = 0) {
  const [data, set] = useState();
  useEffect(() => {
    let live = true;
    set(undefined);
    if (path)
      api
        .get(path)
        .then((r) => live && set(r))
        .catch((e) => {
          if (live) {
            set(null);
            notify(e.message);
          }
        });
    return () => {
      live = false;
    };
  }, [path, rev]);
  return data;
}
