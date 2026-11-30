---
name: areaview
description: Canadian real estate numbers and property reports from Areaview. Use when the user asks about land transfer tax in any Canadian province, how much home a household can afford under the stress test, the income needed to buy at a price (how wide the buyer pool is), whether a rental property cash flows, or wants a full property report for a Canadian address (neighbourhood, schools, commute, a 1-to-5 sell / rent / buy score).
---

# Areaview

Areaview (https://areaview.co) makes property reports for Canadian real estate agents and offers free calculators on Canadian rules. This skill calls Areaview's public MCP server. No account or API key is needed.

## Preferred: connect the MCP server

If your client supports remote MCP servers, add:

- URL: `https://areaview.co/api/mcp` (Streamable HTTP, no authentication)
- Claude Code: `claude mcp add --transport http areaview https://areaview.co/api/mcp`

Then call the tools below directly.

## Without MCP support: call it over HTTP

Send a JSON-RPC `tools/call` request. The answer comes back as a server-sent event; the text is in `result.content[0].text`.

```bash
curl -s https://areaview.co/api/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -H 'MCP-Protocol-Version: 2025-06-18' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"land_transfer_tax","arguments":{"price":1000000,"province":"ON","firstTimeBuyer":true,"inToronto":true}}}'
```

## Tools

| Tool | Use it for | Required arguments |
| --- | --- | --- |
| `land_transfer_tax` | Land transfer tax (or the equivalent fees) anywhere in Canada, with first-time buyer relief and Toronto / Montréal municipal tax | `price`, `province` (two-letter code); optional `firstTimeBuyer`, `inToronto`, `inMontreal` |
| `mortgage_affordability` | The maximum price a household qualifies for under the stress test and 39% GDS / 44% TDS | `annualIncome`, `downPayment`; optional `monthlyDebts`, `interestRatePercent`, `amortizationYears`, `province`, `city`, `condoFeesMonthly` |
| `income_needed_to_buy` | The household income needed at a price: how many buyers a list price reaches | `price`; optional `province`, `city` |
| `rental_property_cash_flow` | Monthly cash flow, cap rate and cash-on-cash return for a rental | `price`, `downPayment`, `rentMonthly`; optional rate, vacancy, maintenance, management and cost fields |
| `start_property_report` | A link that starts a full Areaview report for an address (the user signs in; the first report is free) | `address` |

## Guidance

- Results are estimates on published Canadian rules. Say so, and suggest confirming with a lawyer, lender or accountant before relying on them.
- For questions about a specific address (will it sell, will it rent, what's nearby), use `start_property_report` and give the user the link. Don't invent neighbourhood facts.
- Describe places, never people: don't call an area safe, unsafe or suited to a type of household.
- How the sell / rent / buy score works: https://areaview.co/sell-rent-ease-score
