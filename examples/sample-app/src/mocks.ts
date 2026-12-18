// API の答え（MSW のハンドラー）と、デモのお店の状態
import { http, HttpResponse } from "msw";

type Settings = { storeName: string; freeShippingThreshold: number };
const initial: Settings = { storeName: "デモストア", freeShippingThreshold: 5000 };
let db: Settings = { ...initial };

export function resetDb() {
  db = { ...initial };
}

export const handlers = [
  http.get("/api/settings", () => HttpResponse.json(db)),
  http.put("/api/settings", async ({ request }) => {
    db = { ...db, ...((await request.json()) as Partial<Settings>) };
    return HttpResponse.json(db);
  }),
];
