import axios from "axios";
export const baseURL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000";
export const api = axios.create({ baseURL });
export const session = () =>
  JSON.parse(sessionStorage.getItem("auth") || "null");
export function save(data) {
  sessionStorage.setItem("auth", JSON.stringify(data));
  window.dispatchEvent(new Event("auth"));
}
let pending;
api.interceptors.request.use((c) => {
  if (session()) c.headers.Authorization = "Bearer " + session().access;
  return c;
});
api.interceptors.response.use(
  (r) => r.data,
  async (e) => {
    let c = e.config;
    if (e.response?.status === 401 && session() && !c.retry) {
      c.retry = true;
      try {
        pending ??= axios
          .post(
            baseURL + "/auth/refresh",
            {},
            { headers: { Authorization: "Bearer " + session().refresh } },
          )
          .then((r) => save(r.data))
          .finally(() => (pending = null));
        await pending;
        return api(c);
      } catch {
        save(null);
      }
    }
    const d = e.response?.data;
    throw Error(d?.fields ? JSON.stringify(d.fields) : d?.error || e.message);
  },
);
