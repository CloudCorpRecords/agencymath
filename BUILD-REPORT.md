# BUILD REPORT — agencymath

Clean-room rebuild of `com.holstonai/holston-ai` v1.5.0
(remote-only MCP server at `https://holstonai.com/mcp`), regenerated
2026-12-10 as a forwarding client for Publish Wave 40 (the
original build tree was deleted by the 2026-11-27 storage
cleanup; this tree was regenerated from the surviving spec
and parity fixture). Package: `@reneturcios/agencymath`
0.1.0, registry name `io.github.CloudCorpRecords/agencymath`.

## Surface built

Kept captured surface: **11 tools built** (the fixture authority; any spec-omitted tools are absent).

| Tool | Required fields as served |
|------|---------------------------|
| `calculate_mvp_timeline_roi` | manual_process_hours_per_week, dev_headcount, project_scope |
| `generate_boilerplate_schema` | domain |
| `audit_ai_visibility` | url |
| `build_quote` | — |
| `build_systems_map` | systems |
| `calculate_manual_work_cost` | tasks |
| `calculate_missed_call_cost` | average_job_value_usd |
| `get_agent_templates` | — |
| `design_ai_agent` | industry, business_name |
| `generate_llms_txt` | url |
| `generate_business_schema` | — |

Each served tool carries exactly the keys
`description, inputSchema, name, title`, exactly as captured. The tool literals
were generated programmatically from
`harness/fixtures/agencymath.json` by
`publish/wave40-work/gen_wave40.py` (parse + re-serialise,
template substitution into `src/forward.ts`) — never
retyped — and a post-generation check (the
registration-integrity test suite, plus the parity
harness) confirmed the served literals deep-equal the
fixture's 11 tool objects, in order. Tools are
registered via the MCP SDK low-level Server API
(`ListToolsRequestSchema` / `CallToolRequestSchema`
handlers), not McpServer+zod.

## Fixture conflicts

**None.** The spec and the fixture agree on the tools'
names, descriptions, required fields and property shapes.

## Labelled reconstructions (from the spec's Wire section)

- Upstream endpoint pinned: `https://holstonai.com/mcp`.
- Env override `UPSTREAM_BASE_URL` — labelled reconstruction.
- The registry record declares NO headers on the remote:
  no auth header is ever sent, under any environment.
  Tests assert that no `Authorization` header (and no
  `X-API-Key` header) is sent with an empty environment,
  with a key-style variable present, and with
  `AUTHORIZATION` / `API_KEY` variables present.
- Error rendering `agencymath error:` text for upstream
  failures — labelled reconstruction.
- Upstream results pass through verbatim, including
  `isError` and extra fields. tools/call is forwarded as
  streamable-HTTP JSON-RPC: initialize (protocolVersion
  `2025-03-26`) → notifications/initialized → tools/call,
  honouring `Mcp-Session-Id` when issued; plain-JSON and
  SSE replies are both parsed. The forwarding core takes
  an injectable fetch; tests stub the upstream — no live
  network calls in tests.

## Deviations

None beyond the regeneration itself: this tree was rebuilt from the surviving spec + fixture after the 2026-11-27 storage cleanup deleted the original build.

## Lockfile

- Route: generated clean from birth in the build dir with no
  `node_modules` and no pre-existing lockfile:
  `npm install --package-lock-only --ignore-scripts --offline`
  (Route 3), then node_modules populated with `npm ci`.
- Parses as JSON; `name` == `@reneturcios/agencymath`.
- Package entries: **128**.
- sha256: `e15439d90d01315353ef9e5ce0b34397e66eb9164d819b32401e720fda43faf7`.

## server.json

- Description exactly: "Agency calculators and generators: ROI timelines, work costs, schemas, quotes and agent designs." — **96 characters**.
- npm package entry carries `"version": "0.1.0"`; the OCI entry
  (`ghcr.io/cloudcorprecords/agencymath:0.1.0`) carries **no**
  `version` field. Both entries carry packageArguments
  `[(type: positional, value: mcp)]` and transport stdio.
  Dockerfile (node:20-alpine, both stages) carries the label
  `io.modelcontextprotocol.server.name="io.github.CloudCorpRecords/agencymath"`.
  Container workflow `IMAGE` is `ghcr.io/cloudcorprecords/agencymath`
  and its smoke test asserts the server name `agencymath`.

## Verification (all run 2026-12-10, Publish Wave 40 prep + gates)

1. `npx tsc --noEmit` → exit 0.
2. `npm run build` → exit 0; real `dist/` produced (cli, forward,
   index, mcp, types — .js, .d.ts, .js.map each).
3. `node dist/cli.js --version` → `0.1.0` (covered by the CLI test suite).
4. `npm test` (fixture present) → **53 tests, 53 pass,
   0 fail, 0 skipped** (registration-integrity suite deep-equals the
   served tools/list against the fixture's 11 tools; plus session
   handling/reuse, env override, the no-Authorization-header assertions
   under every environment, verbatim argument forwarding and result
   pass-through including upstream isError, SSE parsing, error
   rendering, MCP-layer validation, and CLI behaviour).
5. In-tree repro (the exact 20 publish files in a scratch tree,
   fixture absent) → 49 pass, 0 fail, exactly
   4 fixture-guard skips.
6. Parity: `python3 harness/parity.py --original harness/fixtures/agencymath.json --rebuild "stdio:node builds/agencymath/dist/cli.js mcp" --out builds/agencymath/parity-out` -> **verdict PASS, parity 100.0** (11/11 identical, 0 missing, 0 extra). Output in `parity-out/`.
7. Fresh gates: mcpaudit PASS 100/100 grade
   A issues={'PARAMS_PARTIALLY_UNDESCRIBED': 2} (info-only where present);
   mcpvet REVIEW risk 50
   findings ['CAP-ENV-NET', 'CAP-FS-NET'] — the standard pair
   ACCEPTED-WITH-RATIONALE under GATE-POLICY.md (network-API class:
   env evidence is the documented endpoint configuration read in
   src; filesystem and shell evidence solely in test files; network
   is workflow plumbing plus the src fetch to the documented
   upstream).

