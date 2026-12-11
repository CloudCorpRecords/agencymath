# agencymath

Agency calculators and generators: ROI timelines, work costs, schemas, quotes and agent designs. agencymath is a local forwarding client for the hosted MCP service at holstonai.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back. Scores and grades are the vendor's own audit results; they are not an official or independent rating.

## The tools

- **`calculate_mvp_timeline_roi`** — Compares a Holston AI fixed-price 2–4 week build against a traditional ~6-month build. Required: `manual_process_hours_per_week`, `dev_headcount`, `project_scope`.
- **`generate_boilerplate_schema`** — Generates a production-ready Next.js App Router repository layout, Prisma schema, and PostgreSQL DDL for a business domain (b2b_saas, marketplace, healthcare_admin, logistics, restaurant_retail, professional_services, manufacturing). Required: `domain`.
- **`audit_ai_visibility`** — Audits a live public website and scores (0–100, grade A–F) how well AI assistants (ChatGPT, Claude, Perplexity) and search engines can find, read and cite it. Required: `url`.
- **`build_quote`** — Builds an itemized Holston AI quote from fixed prices: one-time builds, monthly plans, first-year total (monthly plans have a 12-month minimum), timeline, terms, fitting add-ons, and a shareable link to the quote on holstonai.com.
- **`build_systems_map`** — Draws a map of a company's software systems and how data moves between them (automatic, manual, export/import), as a Mermaid diagram with a shareable link. Required: `systems`.
- **`calculate_manual_work_cost`** — Calculates what manual, repetitive work caused by disconnected systems costs per year: staff hours, full-time equivalents, labor and error costs, five-year cost, and the savings from automating it. Required: `tasks`.
- **`calculate_missed_call_cost`** — Estimates the revenue a business loses each year to unanswered phone calls (missed calls, lost callers, lost customers, monthly and five-year loss) and how much an AI receptionist that answers every call could recover. Required: `average_job_value_usd`.
- **`get_agent_templates`** — Lists Holston AI's ready-built AI receptionist templates by industry (HVAC, plumbing, roofing, dental, law and more): the services, the questions the agent asks, the default call flow, optional steps, and emergency handling.
- **`design_ai_agent`** — Designs an AI receptionist for a business from Holston AI's templates: the step-by-step call flow, what it does at any point (pricing questions, emergencies, transfers), and a link to holstonai.com where the owner can edit it and talk to the agent out loud in their browser for free. Required: `industry`, `business_name`.
- **`generate_llms_txt`** — Reads a public website (homepage, sitemap and main pages) and writes a ready-to-upload llms.txt file that tells AI assistants who the business is, what it offers, where it works and which pages matter. Required: `url`.
- **`generate_business_schema`** — Builds ready-to-paste Organization or LocalBusiness structured data (JSON-LD) with address, phone, hours, service area, services, social profiles and optional FAQs.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/agencymath mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "agencymath": {
      "command": "npx",
      "args": ["-y", "@reneturcios/agencymath", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/agencymath
docker run --rm ghcr.io/cloudcorprecords/agencymath calculate_mvp_timeline_roi '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
agencymath calculate_mvp_timeline_roi '{"manual_process_hours_per_week":1,"dev_headcount":1,"project_scope":"website_launch"}'
agencymath generate_boilerplate_schema '{"domain":"b2b_saas"}'
agencymath --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `UPSTREAM_BASE_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://holstonai.com/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so agencymath sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `agencymath error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The kept captured surface is 11 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
