# simple-worker-alpha

A minimal Cloudflare Worker that accepts a string over HTTP and saves it to a D1 database, so you can check it later with a query or a curl.

## Endpoints

- `POST /save` — save a string
  - JSON body: `{ "value": "some string" }`
  - or raw text body with any other content-type
  - optional auth: if `SAVE_TOKEN` secret is set, send `Authorization: Bearer <token>`
- `GET /entries` — returns the last 50 saved entries as JSON

## Setup

```bash
npm install

# create the D1 database
npm run db:create
# copy the printed database_id into wrangler.toml (database_id field)

# create the table
npm run db:migrate:remote

# (optional) set a shared secret so only your server can POST
npx wrangler secret put SAVE_TOKEN

# deploy
npm run deploy
```

## Usage

```bash
# save a string
curl -X POST https://simple-worker-alpha.<your-subdomain>.workers.dev/save \
  -H "Content-Type: application/json" \
  -d '{"value":"hello world"}'

# with auth enabled
curl -X POST https://simple-worker-alpha.<your-subdomain>.workers.dev/save \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"value":"hello world"}'

# read entries back
curl https://simple-worker-alpha.<your-subdomain>.workers.dev/entries
```

## Local development

```bash
npm run db:migrate:local
npm run dev
```
