import { api } from "./authApi";
export const move = (path, data, key) =>
  api.post("/inventory/" + path, data, { headers: { "Idempotency-Key": key } });
export function money(n) {
  let s = String(n).padStart(3, "0");
  return (
    "₹" +
    new Intl.NumberFormat("en-IN").format(BigInt(s.slice(0, -2))) +
    "." +
    s.slice(-2)
  );
}
