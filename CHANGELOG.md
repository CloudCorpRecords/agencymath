# Changelog

## 0.1.0 (2026-12-10)

- First release: a forwarding client for the hosted com.holstonai/holston-ai MCP server (v1.5.0). All captured tools are answered locally for tools/list, and every tools/call is forwarded upstream over a streamable-HTTP JSON-RPC session (initialize, notifications/initialized, tools/call, honouring the Mcp-Session-Id header when the upstream issues one).
- Tools: `calculate_mvp_timeline_roi`, `generate_boilerplate_schema`, `audit_ai_visibility`, `build_quote`, `build_systems_map`, `calculate_manual_work_cost`, `calculate_missed_call_cost`, `get_agent_templates`, `design_ai_agent`, `generate_llms_txt`, `generate_business_schema` — the kept captured surface, 11 tools.
- Upstream results pass through verbatim, including the isError flag; upstream failures surface as `agencymath error:` text results.
- One bin serves the CLI (one subcommand per tool, plus `--version`) and the stdio MCP server (`mcp` subcommand). The registry record declares no headers on the remote, so no auth header is ever sent.
