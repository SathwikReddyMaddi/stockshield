import { api } from "./authApi";
export async function options(path) {
  let items = [],
    page = 1;
  while (true) {
    let r = await api.get("/" + path, { params: { page: page++, size: 100 } });
    items.push(...r.items);
    if (items.length >= r.total || !r.items.length) return items;
  }
}
