// Ensures the "entries" table exists. Runs once per isolate (cheap, idempotent
// thanks to IF NOT EXISTS) so a freshly auto-provisioned D1 database is ready
// to use without any manual `wrangler d1 execute` / migrations step.
let schemaReady = null;
function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        value TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      )`
    ).run();
  }
  return schemaReady;
}

export default {
  async fetch(request, env) {
    await ensureSchema(env);
    const url = new URL(request.url);

    // POST /save   body: raw text OR { "value": "some string" }
    // Optional auth: set SAVE_TOKEN as a secret, then send header
    //   Authorization: Bearer <token>
    if (request.method === "POST" && url.pathname === "/save") {
      if (env.SAVE_TOKEN) {
        const auth = request.headers.get("authorization") || "";
        if (auth !== `Bearer ${env.SAVE_TOKEN}`) {
          return new Response("Unauthorized", { status: 401 });
        }
      }

      let value;
      const contentType = request.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const body = await request.json().catch(() => ({}));
        value = body.value;
      } else {
        value = await request.text();
      }

      if (!value) {
        return new Response("Missing value", { status: 400 });
      }

      await env.DB.prepare("INSERT INTO entries (value) VALUES (?)")
        .bind(value)
        .run();

      return new Response("Saved", { status: 200 });
    }

    // GET /entries -> list recent entries (JSON)
    if (request.method === "GET" && url.pathname === "/entries") {
      const { results } = await env.DB.prepare(
        "SELECT * FROM entries ORDER BY id DESC LIMIT 50"
      ).all();
      return Response.json(results);
    }

    return new Response("Not found", { status: 404 });
  },
};
