# Technical Architecture (Code-Aligned)

## 1) System Overview

Flow:

1. CustomGPT calls Cloudflare Worker endpoint with x-gpt-action-secret.
2. Worker validates secret before any upstream call.
3. Worker calls Atlassian REST (Confluence/Jira) with Basic Auth.
4. Worker normalizes and returns deterministic JSON envelopes.
5. CustomGPT answers from evidence only.

## 2) Runtime and Constraints

- Runtime: Cloudflare Workers.
- Language: TypeScript strict mode.
- Data store: none (MVP).
- HTTP model: native fetch only.
- Allowed methods: GET (+ OPTIONS preflight).

## 3) Security Model

- Incoming request gate: assertGptActionSecret().
- Upstream auth: Basic auth generated from ATLASSIAN_EMAIL:ATLASSIAN_API_TOKEN.
- Never expose secrets in response payloads.
- Non-2xx upstream responses are wrapped into standardized error envelopes.

## 4) Module Responsibilities

- src/index.ts
  - Router and route matching.
  - Method guard and global error fallback.
- src/security/auth.ts
  - Request secret validation.
  - Atlassian Basic Auth builder.
- src/utils/http.ts
  - Shared Atlassian GET client.
  - Safe JSON/text reader.
- src/utils/response.ts
  - Unified success/error envelope helpers.
- src/confluence/normalize.ts
  - Normalization of search/page payloads.
  - Truncation metadata and chunk helper primitives.
- src/confluence/search.ts
  - Keyword expansion, CQL space enforcement, ranking/merge.
- src/confluence/routes.ts
  - Confluence endpoint handlers.
  - Payload budget controls.
  - Oversized-page retrieval plan and chunk endpoint.
- src/jira/routes.ts
  - Jira endpoint handlers.
  - Sprint/reporting primitives and comment aggregation.

## 5) Confluence Design Decisions

### Space isolation

- Every Confluence search is forced into CONFLUENCE_SPACE_KEY ({{CONFLUENCE_SPACE_KEY}}).

### Search quality

- search-advanced expands keyword by VI/EN synonym groups.
- Multiple queries run, pages merged by id, then ranked.

### Payload safety

- Page and bundle endpoints use body length caps.
- Truncation emits explicit metadata:
  - bodyTruncated
  - bodyOriginalLength
- If truncated, response includes retrieval guidance:
  - retrievalMessage
  - retrievalPlan

### Chunk retrieval strategy

- Dedicated endpoint: GET /api/confluence/page/{id}/chunk
- chunkIndex is 1-based.
- Returns both chunk content and reconstruction metadata.

## 6) Jira Design Decisions

- Default project behavior uses env fallback {{JIRA_PROJECT_KEY_OR_ID}}.
- Sprint analysis path can be composed by GPT actions:
  - boards -> active sprint -> sprint issues -> issue detail/comments -> fields.
- Comments endpoint aggregates multi-page Jira comments to reduce action call count.

## 7) Operational Envelope

- Successful responses always jsonOk(data, meta).
- Failures always jsonError(code, message, status, details?).
- Unknown errors are caught and emitted as INTERNAL_ERROR.

