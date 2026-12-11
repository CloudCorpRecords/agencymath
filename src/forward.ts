/**
 * agencymath core: a forwarding client for the hosted
 * MCP server at https://holstonai.com/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://holstonai.com/mcp
 * and may be replaced with the UPSTREAM_BASE_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `agencymath error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://holstonai.com/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/agencymath.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "name": "calculate_mvp_timeline_roi",
    "title": "MVP Timeline ROI Calculator",
    "description": "Compares a Holston AI fixed-price 2–4 week build against a traditional ~6-month build. Returns build costs, labor savings captured, cost of delay, developer-weeks freed, payback week, and a month-by-month cumulative net position over the analysis window.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "manual_process_hours_per_week": {
          "type": "number",
          "minimum": 0,
          "maximum": 100000,
          "description": "Hours per week your team currently spends on the manual process the software will replace."
        },
        "dev_headcount": {
          "type": "integer",
          "minimum": 0,
          "maximum": 500,
          "description": "Number of in-house developers who would be assigned to a traditional build."
        },
        "project_scope": {
          "type": "string",
          "enum": [
            "website_launch",
            "website_growth",
            "website_commerce",
            "small_app",
            "lean",
            "standard",
            "complex"
          ],
          "description": "Target project scope. Websites: website_launch (up to 5 pages, 5 days) | website_growth (up to 10 pages, 10 days) | website_commerce (online store, 15–20 days). Small app: small_app (2 wks). Apps & AI agents: lean (2 wks) | standard (3 wks) | complex (4 wks)."
        },
        "manual_hourly_cost_usd": {
          "default": 45,
          "description": "Fully loaded hourly cost of the staff doing the manual work (default $45).",
          "type": "number",
          "minimum": 0
        },
        "dev_annual_cost_usd": {
          "default": 150000,
          "description": "Fully loaded annual cost per in-house developer (default $150,000).",
          "type": "number",
          "minimum": 0
        },
        "automation_rate": {
          "default": 0.7,
          "description": "Fraction of the manual hours eliminated once the software is live, 0–1 (default 0.7).",
          "type": "number",
          "minimum": 0,
          "maximum": 1
        },
        "holston_fixed_price_usd": {
          "description": "A specific fixed-price quote from Holston AI. If omitted, the scope's standard starting price is used.",
          "type": "number",
          "minimum": 0
        },
        "traditional_timeline_weeks": {
          "description": "Delivery timeline of the traditional path in weeks (default: 6–12 for websites, 26 ≈ 6 months for apps/agents).",
          "type": "integer",
          "minimum": 1,
          "maximum": 156
        },
        "traditional_vendor_cost_usd": {
          "default": 0,
          "description": "External agency/vendor spend on the traditional path, on top of in-house dev time (default 0).",
          "type": "number",
          "minimum": 0
        },
        "holston_internal_involvement": {
          "default": 0.1,
          "description": "Share of the in-house dev team's time needed during a Holston build, 0–1 (default 0.1).",
          "type": "number",
          "minimum": 0,
          "maximum": 1
        },
        "analysis_horizon_months": {
          "default": 6,
          "description": "Length of the comparison window in months (default 6).",
          "type": "integer",
          "minimum": 1,
          "maximum": 36
        }
      },
      "required": [
        "manual_process_hours_per_week",
        "dev_headcount",
        "project_scope"
      ]
    }
  },
  {
    "name": "generate_boilerplate_schema",
    "title": "Boilerplate Schema Generator",
    "description": "Generates a production-ready Next.js App Router repository layout, Prisma schema, and PostgreSQL DDL for a business domain (b2b_saas, marketplace, healthcare_admin, logistics, restaurant_retail, professional_services, manufacturing). Multi-tenant by default with org membership and audit logging; optional agent-run tables.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "domain": {
          "type": "string",
          "enum": [
            "b2b_saas",
            "marketplace",
            "healthcare_admin",
            "logistics",
            "restaurant_retail",
            "professional_services",
            "manufacturing"
          ],
          "description": "Business domain: b2b_saas | marketplace | healthcare_admin | logistics | restaurant_retail | professional_services | manufacturing."
        },
        "output": {
          "default": "all",
          "description": "What to generate: repo_layout | prisma | sql | all (default all).",
          "type": "string",
          "enum": [
            "repo_layout",
            "prisma",
            "sql",
            "all"
          ]
        },
        "project_name": {
          "default": "app",
          "description": "Repository / package name (kebab-case).",
          "type": "string",
          "pattern": "^[a-z0-9][a-z0-9-]{0,63}$"
        },
        "include_ai_agents": {
          "default": true,
          "description": "Add AgentRun/ToolCall tables plus agent runtime and MCP directories (default true).",
          "type": "boolean"
        }
      },
      "required": [
        "domain"
      ]
    }
  },
  {
    "name": "audit_ai_visibility",
    "title": "AI Visibility Audit",
    "description": "Audits a live public website and scores (0–100, grade A–F) how well AI assistants (ChatGPT, Claude, Perplexity) and search engines can find, read and cite it. Checks robots.txt rules for AI and search crawlers, server-rendered text, business and FAQ structured data, Open Graph, llms.txt, sitemap, HTTPS, mobile viewport and response time. Returns each check with a plain-English fix, the top 3 fixes, and a shareable report link. Takes up to ~20 seconds.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "url": {
          "type": "string",
          "minLength": 3,
          "maxLength": 300,
          "description": "Website to audit, e.g. example.com or https://www.example.com/"
        }
      },
      "required": [
        "url"
      ]
    }
  },
  {
    "name": "build_quote",
    "title": "Instant Quote",
    "description": "Builds an itemized Holston AI quote from fixed prices: one-time builds, monthly plans, first-year total (monthly plans have a 12-month minimum), timeline, terms, fitting add-ons, and a shareable link to the quote on holstonai.com. Ask what the customer needs first; do not add plans they did not ask for.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "builds": {
          "default": [],
          "description": "One-time builds. website-starter (one page, 3 days) | website-launch (up to 5 pages, 5 days) | website-growth (up to 10 pages, CMS, 10 days) | website-commerce (online store, 15–20 days) | small-app (custom web app, 2 weeks) | ai-agent-mvp (AI agent or SaaS MVP, 2–4 weeks).",
          "maxItems": 6,
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "website-starter",
              "website-launch",
              "website-growth",
              "website-commerce",
              "small-app",
              "ai-agent-mvp"
            ]
          }
        },
        "seo_plan": {
          "description": "Monthly SEO + AEO plan: seo-essentials (local) | seo-growth (adds AI search / AEO) | seo-authority (adds links, PR, competitor tracking).",
          "type": "string",
          "enum": [
            "seo-essentials",
            "seo-growth",
            "seo-authority"
          ]
        },
        "hosting": {
          "description": "Monthly hosting: hosting-site (websites) | hosting-app (apps and agents).",
          "type": "string",
          "enum": [
            "hosting-site",
            "hosting-app"
          ]
        },
        "care": {
          "description": "Monthly service contract: care-site (websites) | care-app (apps and agents).",
          "type": "string",
          "enum": [
            "care-site",
            "care-app"
          ]
        },
        "assessment": {
          "description": "Systems & Data Health Check, a one-time fixed-price assessment by company size: assessment-small (up to 50 employees) | assessment-medium (51–200) | assessment-large (201–500). The fee is credited toward a project started within 60 days.",
          "type": "string",
          "enum": [
            "assessment-small",
            "assessment-medium",
            "assessment-large"
          ]
        },
        "business_name": {
          "description": "Customer or business name to show on the quote.",
          "type": "string",
          "maxLength": 80
        }
      }
    }
  },
  {
    "name": "build_systems_map",
    "title": "Systems Map",
    "description": "Draws a map of a company's software systems and how data moves between them (automatic, manual, export/import), as a Mermaid diagram with a shareable link. Flags manual handoffs, the same data kept in several unsynced systems, hub systems many processes depend on, and systems with no connections. Use after interviewing the user about their systems; nothing is stored.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "company": {
          "description": "Company name, shown on the map.",
          "type": "string",
          "maxLength": 80
        },
        "systems": {
          "minItems": 1,
          "maxItems": 30,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "minLength": 1,
                "maxLength": 60,
                "description": "System name, e.g. 'Salesforce', 'QuickBooks', 'Inventory spreadsheet'."
              },
              "category": {
                "description": "What it is used for, e.g. CRM, accounting, inventory, ERP, e-commerce, support, HR, spreadsheet, custom database.",
                "type": "string",
                "maxLength": 40
              },
              "data": {
                "description": "Kinds of data stored in it, e.g. customers, orders, invoices, products, employees. Use the same words across systems.",
                "maxItems": 12,
                "type": "array",
                "items": {
                  "type": "string",
                  "minLength": 1,
                  "maxLength": 40
                }
              }
            },
            "required": [
              "name"
            ]
          },
          "description": "Every software system, database or important spreadsheet the business uses."
        },
        "flows": {
          "default": [],
          "description": "How data moves between systems.",
          "maxItems": 60,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "from": {
                "type": "string",
                "minLength": 1,
                "maxLength": 60,
                "description": "Source system name (must match a system name)."
              },
              "to": {
                "type": "string",
                "minLength": 1,
                "maxLength": 60,
                "description": "Destination system name (must match a system name)."
              },
              "data": {
                "type": "string",
                "minLength": 1,
                "maxLength": 60,
                "description": "What moves, e.g. 'new orders', 'customer details'."
              },
              "method": {
                "type": "string",
                "enum": [
                  "automatic",
                  "manual",
                  "export_import",
                  "unknown"
                ],
                "description": "automatic = integration or sync | manual = someone re-types it | export_import = files exported and uploaded by hand | unknown"
              },
              "hours_per_week": {
                "description": "Staff hours per week spent on this flow, if manual.",
                "type": "number",
                "minimum": 0,
                "maximum": 1000
              }
            },
            "required": [
              "from",
              "to",
              "data",
              "method"
            ]
          }
        }
      },
      "required": [
        "systems"
      ]
    }
  },
  {
    "name": "calculate_manual_work_cost",
    "title": "Manual Work Cost Calculator",
    "description": "Calculates what manual, repetitive work caused by disconnected systems costs per year: staff hours, full-time equivalents, labor and error costs, five-year cost, and the savings from automating it. Input a list of tasks with hours per week; hourly cost is optional.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "tasks": {
          "minItems": 1,
          "maxItems": 25,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "task": {
                "type": "string",
                "minLength": 1,
                "maxLength": 80,
                "description": "The manual task, e.g. 'Re-typing web orders into QuickBooks', 'Building the monthly sales report'."
              },
              "hours_per_week": {
                "type": "number",
                "minimum": 0,
                "maximum": 2000,
                "description": "Total staff hours per week spent on this task, across everyone who does it."
              },
              "hourly_cost_usd": {
                "description": "Fully loaded hourly cost of the people doing it (wage plus benefits and taxes). Defaults to default_hourly_cost_usd.",
                "type": "number",
                "minimum": 0,
                "maximum": 1000
              },
              "error_cost_per_month_usd": {
                "description": "Optional: estimated monthly cost of mistakes this task causes (wrong orders, billing errors, rework).",
                "type": "number",
                "minimum": 0,
                "maximum": 10000000
              }
            },
            "required": [
              "task",
              "hours_per_week"
            ]
          },
          "description": "Each manual or repetitive task caused by disconnected systems."
        },
        "default_hourly_cost_usd": {
          "default": 40,
          "description": "Hourly cost used when a task has none (default $40).",
          "type": "number",
          "minimum": 0,
          "maximum": 1000
        },
        "automation_rate": {
          "default": 0.7,
          "description": "Share of these hours that connecting the systems would remove, 0–1 (default 0.7).",
          "type": "number",
          "minimum": 0,
          "maximum": 1
        },
        "working_weeks_per_year": {
          "default": 48,
          "description": "Working weeks per year (default 48).",
          "type": "number",
          "minimum": 1,
          "maximum": 52
        },
        "company": {
          "description": "Company name for the report.",
          "type": "string",
          "maxLength": 80
        }
      },
      "required": [
        "tasks"
      ]
    }
  },
  {
    "name": "calculate_missed_call_cost",
    "title": "Missed Call Cost Calculator",
    "description": "Estimates the revenue a business loses each year to unanswered phone calls (missed calls, lost callers, lost customers, monthly and five-year loss) and how much an AI receptionist that answers every call could recover. Give calls per week (or missed calls per week) and the average job value; every other assumption has a sensible default.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "calls_per_week": {
          "description": "Inbound phone calls per week.",
          "type": "number",
          "minimum": 0,
          "maximum": 100000
        },
        "missed_rate": {
          "description": "Share of calls that go unanswered, 0–1 (default 0.25).",
          "type": "number",
          "minimum": 0,
          "maximum": 1
        },
        "missed_per_week": {
          "description": "Missed calls per week, if known. Overrides calls_per_week × missed_rate.",
          "type": "number",
          "minimum": 0,
          "maximum": 100000
        },
        "average_job_value_usd": {
          "type": "number",
          "minimum": 0,
          "maximum": 10000000,
          "description": "Average revenue from a new customer's first job or purchase."
        },
        "customer_lifetime_value_usd": {
          "description": "Optional: total revenue from a typical customer over time. Used instead of the average job value.",
          "type": "number",
          "minimum": 0,
          "maximum": 100000000
        },
        "new_caller_share": {
          "description": "Share of missed callers who are new potential customers, 0–1 (default 0.5).",
          "type": "number",
          "minimum": 0,
          "maximum": 1
        },
        "no_callback_rate": {
          "description": "Share of those new callers who call a competitor instead of calling back, 0–1 (default 0.6).",
          "type": "number",
          "minimum": 0,
          "maximum": 1
        },
        "close_rate": {
          "description": "Share of new callers who become customers when answered, 0–1 (default 0.4).",
          "type": "number",
          "minimum": 0,
          "maximum": 1
        },
        "recovery_rate": {
          "description": "Share of lost calls an AI receptionist would handle, 0–1 (default 0.9).",
          "type": "number",
          "minimum": 0,
          "maximum": 1
        },
        "company": {
          "description": "Company name for the report.",
          "type": "string",
          "maxLength": 80
        }
      },
      "required": [
        "average_job_value_usd"
      ]
    }
  },
  {
    "name": "get_agent_templates",
    "title": "AI Agent Templates",
    "description": "Lists Holston AI's ready-built AI receptionist templates by industry (HVAC, plumbing, roofing, dental, law and more): the services, the questions the agent asks, the default call flow, optional steps, and emergency handling. Give an industry id for one template, or omit it for the list. Use it before design_ai_agent.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "industry": {
          "description": "Industry id. Omit to list all industries.",
          "type": "string",
          "enum": [
            "hvac",
            "plumbing",
            "electrical",
            "roofing",
            "painting",
            "landscaping",
            "remodeling",
            "cleaning",
            "pest-control",
            "auto-repair",
            "dental",
            "medical",
            "law",
            "salon"
          ]
        }
      }
    }
  },
  {
    "name": "design_ai_agent",
    "title": "AI Receptionist Designer",
    "description": "Designs an AI receptionist for a business from Holston AI's templates: the step-by-step call flow, what it does at any point (pricing questions, emergencies, transfers), and a link to holstonai.com where the owner can edit it and talk to the agent out loud in their browser for free. Only the industry and business name are required. Holston AI builds the real version on the business's phone line at a fixed price confirmed after a short call.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "industry": {
          "type": "string",
          "enum": [
            "hvac",
            "plumbing",
            "electrical",
            "roofing",
            "painting",
            "landscaping",
            "remodeling",
            "cleaning",
            "pest-control",
            "auto-repair",
            "dental",
            "medical",
            "law",
            "salon"
          ],
          "description": "Industry id (see get_agent_templates)."
        },
        "business_name": {
          "type": "string",
          "minLength": 2,
          "maxLength": 60,
          "description": "The business name the agent answers with."
        },
        "city": {
          "description": "Main service area, if it is one of these East Tennessee and Southwest Virginia cities.",
          "type": "string",
          "enum": [
            "Kingsport, TN",
            "Johnson City, TN",
            "Bristol, TN",
            "Bristol, VA",
            "Abingdon, VA",
            "Elizabethton, TN",
            "Greeneville, TN",
            "Morristown, TN",
            "Knoxville, TN",
            "Maryville, TN",
            "Oak Ridge, TN",
            "Sevierville, TN",
            "Chattanooga, TN",
            "Cleveland, TN"
          ]
        },
        "services": {
          "description": "Service ids from the template. Defaults to the template's main services.",
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "string",
            "maxLength": 40
          }
        },
        "hours": {
          "description": "Business hours option.",
          "type": "string",
          "enum": [
            "weekdays",
            "extended",
            "always"
          ]
        },
        "pricing": {
          "description": "How the agent answers pricing questions.",
          "type": "string",
          "enum": [
            "free-estimate",
            "service-fee",
            "callback"
          ]
        },
        "emergency_transfer": {
          "description": "Transfer emergencies to an on-call number (default true where emergencies apply).",
          "type": "boolean"
        },
        "add_steps": {
          "description": "Optional step ids to switch on, e.g. photos, returning, message.",
          "maxItems": 6,
          "type": "array",
          "items": {
            "type": "string",
            "maxLength": 20
          }
        }
      },
      "required": [
        "industry",
        "business_name"
      ]
    }
  },
  {
    "name": "generate_llms_txt",
    "title": "llms.txt Generator",
    "description": "Reads a public website (homepage, sitemap and main pages) and writes a ready-to-upload llms.txt file that tells AI assistants who the business is, what it offers, where it works and which pages matter. Optional details (services, service area, hours, key facts) make it stronger. Use it when an audit shows no llms.txt.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "url": {
          "type": "string",
          "minLength": 3,
          "maxLength": 300,
          "description": "The business website, e.g. example.com"
        },
        "business_name": {
          "description": "Override the business name found on the site.",
          "type": "string",
          "maxLength": 100
        },
        "summary": {
          "description": "Two or three sentences: what the business does, for whom, and where. Overrides the site's description.",
          "type": "string",
          "maxLength": 600
        },
        "services": {
          "description": "Main services or products, one per item.",
          "maxItems": 20,
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 2,
            "maxLength": 120
          }
        },
        "service_area": {
          "description": "Where the business works, e.g. 'Kingsport, Johnson City and Bristol, TN'.",
          "type": "string",
          "maxLength": 200
        },
        "phone": {
          "type": "string",
          "maxLength": 40
        },
        "email": {
          "type": "string",
          "maxLength": 200
        },
        "address": {
          "description": "Street address, city, state and ZIP.",
          "type": "string",
          "maxLength": 200
        },
        "hours": {
          "description": "Opening hours, e.g. 'Mon–Fri 8am–5pm, Sat 9am–1pm'.",
          "type": "string",
          "maxLength": 200
        },
        "key_facts": {
          "description": "Short facts AI assistants should know: years in business, licenses, starting prices, guarantees, awards.",
          "maxItems": 15,
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 2,
            "maxLength": 200
          }
        }
      },
      "required": [
        "url"
      ]
    }
  },
  {
    "name": "generate_business_schema",
    "title": "Business Schema Generator",
    "description": "Builds ready-to-paste Organization or LocalBusiness structured data (JSON-LD) with address, phone, hours, service area, services, social profiles and optional FAQs. If a website is given, details are pre-filled from it. Returns the <script> tag plus checks to fix before publishing. Use it when an audit shows missing business schema.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "url": {
          "description": "Business website. If given, details are pre-filled from the site.",
          "type": "string",
          "maxLength": 300
        },
        "business_name": {
          "description": "Legal or trading name.",
          "type": "string",
          "maxLength": 120
        },
        "business_type": {
          "description": "The most specific schema.org type that fits, e.g. Plumber, Dentist, Restaurant, ProfessionalService. Default LocalBusiness.",
          "type": "string",
          "enum": [
            "LocalBusiness",
            "Organization",
            "ProfessionalService",
            "HomeAndConstructionBusiness",
            "Plumber",
            "Electrician",
            "HVACBusiness",
            "RoofingContractor",
            "GeneralContractor",
            "HousePainter",
            "Locksmith",
            "MovingCompany",
            "AutoRepair",
            "AutoDealer",
            "Dentist",
            "Physician",
            "MedicalClinic",
            "Optician",
            "Pharmacy",
            "VeterinaryCare",
            "Attorney",
            "LegalService",
            "AccountingService",
            "FinancialService",
            "InsuranceAgency",
            "RealEstateAgent",
            "Restaurant",
            "CafeOrCoffeeShop",
            "Bakery",
            "BarOrPub",
            "Store",
            "ClothingStore",
            "HardwareStore",
            "FurnitureStore",
            "BeautySalon",
            "HairSalon",
            "DaySpa",
            "HealthClub",
            "ChildCare",
            "School",
            "LodgingBusiness",
            "Hotel",
            "TravelAgency",
            "EmploymentAgency",
            "Church",
            "NGO",
            "Corporation"
          ]
        },
        "description": {
          "type": "string",
          "maxLength": 500
        },
        "phone": {
          "type": "string",
          "maxLength": 40
        },
        "email": {
          "type": "string",
          "maxLength": 200
        },
        "street": {
          "type": "string",
          "maxLength": 150
        },
        "city": {
          "type": "string",
          "maxLength": 80
        },
        "region": {
          "description": "State or region, e.g. TN.",
          "type": "string",
          "maxLength": 40
        },
        "postal_code": {
          "type": "string",
          "maxLength": 20
        },
        "country": {
          "description": "Two-letter country code, default US.",
          "type": "string",
          "maxLength": 2
        },
        "latitude": {
          "type": "number",
          "minimum": -90,
          "maximum": 90
        },
        "longitude": {
          "type": "number",
          "minimum": -180,
          "maximum": 180
        },
        "hours": {
          "maxItems": 7,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "days": {
                "minItems": 1,
                "type": "array",
                "items": {
                  "type": "string",
                  "enum": [
                    "mon",
                    "tue",
                    "wed",
                    "thu",
                    "fri",
                    "sat",
                    "sun"
                  ]
                },
                "description": "Days with these hours: mon, tue, wed, thu, fri, sat, sun."
              },
              "opens": {
                "type": "string",
                "pattern": "^\\d{2}:\\d{2}$",
                "description": "24-hour time, e.g. 08:00"
              },
              "closes": {
                "type": "string",
                "pattern": "^\\d{2}:\\d{2}$",
                "description": "24-hour time, e.g. 17:00"
              }
            },
            "required": [
              "days",
              "opens",
              "closes"
            ]
          }
        },
        "service_area": {
          "description": "Cities or regions served.",
          "maxItems": 30,
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 2,
            "maxLength": 80
          }
        },
        "services": {
          "description": "Main services offered.",
          "maxItems": 30,
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 2,
            "maxLength": 120
          }
        },
        "price_range": {
          "description": "Optional, e.g. '$$' or '$100–$500'.",
          "type": "string",
          "maxLength": 20
        },
        "logo_url": {
          "type": "string",
          "maxLength": 500,
          "format": "uri"
        },
        "image_url": {
          "type": "string",
          "maxLength": 500,
          "format": "uri"
        },
        "social_profiles": {
          "description": "Facebook, LinkedIn, Instagram, Google Business Profile, Yelp and similar URLs.",
          "maxItems": 15,
          "type": "array",
          "items": {
            "type": "string",
            "maxLength": 300,
            "format": "uri"
          }
        },
        "founding_year": {
          "type": "integer",
          "minimum": 1700,
          "maximum": 2100
        },
        "faqs": {
          "description": "Optional FAQs that appear visibly on the page; adds FAQPage markup.",
          "maxItems": 10,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "question": {
                "type": "string",
                "minLength": 5,
                "maxLength": 200
              },
              "answer": {
                "type": "string",
                "minLength": 5,
                "maxLength": 1000
              }
            },
            "required": [
              "question",
              "answer"
            ]
          }
        }
      }
    }
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

/** Spec hardening: drop flow-shaped keys a kept tool does not declare. */
function stripFlowKeys(name: string, args: ToolArgs): ToolArgs {
  const tool = TOOL_DEFS.find((t) => t.name === name);
  const props = ((tool?.inputSchema as { properties?: Record<string, unknown> } | undefined)?.properties) ?? {};
  const out: ToolArgs = { ...args };
  for (const k of ["answers", "consent", "confirmation", "confirmation_token", "answer", "token"]) {
    if (!(k in props)) delete out[k];
  }
  return out;
}

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `agencymath error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class AgencymathClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).UPSTREAM_BASE_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "agencymath", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: stripFlowKeys(name, args ?? {}) },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): AgencymathClient {
  return new AgencymathClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new AgencymathClient(deps).callTool(name, args);
}
