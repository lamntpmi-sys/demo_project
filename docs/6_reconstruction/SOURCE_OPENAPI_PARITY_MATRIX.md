# Source/OpenAPI Parity Matrix (1:1)

This document is the strict traceability map from implementation (src/) and API specs (openapi/) to documentation requirements.

## 1) Router parity (src/index.ts)

### Global behaviors

- OPTIONS -> `204` with empty body.
- Every request must pass `assertGptActionSecret()` before route dispatch.
- Non-GET methods -> `405 METHOD_NOT_ALLOWED`.
- Unknown route -> `404 NOT_FOUND`.
- Unhandled exception -> `500 INTERNAL_ERROR`.

### Route matching order

1. `/api/health`
2. `/api/confluence/search`
3. `/api/confluence/search-advanced`
4. `/api/confluence/evidence-bundle`
5. `/api/confluence/page/{id}/chunk` (regex before page route)
6. `/api/confluence/page/{id}`
7. `/api/confluence/children/{id}`
8. `/api/jira/boards`
9. `/api/jira/board/{boardId}/sprints`
10. `/api/jira/sprint/{sprintId}/issues`
11. `/api/jira/issue/{issueIdOrKey}/comments`
12. `/api/jira/issue/{issueIdOrKey}`
13. `/api/jira/fields`

## 2) Confluence parity (src/confluence/*)

### 2.1 Query parsing rules

- `parsePositiveInt`:
  - if invalid or <= 0 -> fallback
  - then clamp by max
- `parseBoolean`:
  - true: 1,true,yes,y,on
  - false: 0,false,no,n,off
  - otherwise fallback

### 2.2 Space enforcement rules

- `enforceConfluenceSpace` always forces configured `CONFLUENCE_SPACE_KEY`.
- Behavior cases:
  - empty CQL -> `space = "<key>" and type = page`
  - existing space filter -> rewritten
  - no space filter -> appended

### 2.3 Search advanced rules

- Keyword expansion includes synonym groups (VI/EN):
  - lá»‹ch háº¹n/appointment/booking/visit/consultation
  - tráº¡ng thÃ¡i/status/state
  - khÃ¡ch hÃ ng/bá»‡nh nhÃ¢n/customer/patient
  - bÃ¡c sÄ©/doctor/clinician
  - thanh toÃ¡n/payment/billing
  - Ä‘Æ¡n thuá»‘c/prescription/medication
  - há»“ sÆ¡/record/profile
  - quy trÃ¬nh/workflow/process
- Query generation rule (mandatory): every generated item must be a valid CQL clause, typically `text ~ "<term>"` or `title ~ "<term>"`.
- Forbidden generation pattern: raw keyword tokens (for example `service`) must never be emitted as standalone CQL fragments.
- Reason: raw tokens can trigger Confluence errors like `BadRequestException: Could not parse cql` or `No field exists with the name: '<token>'`.
- Multi-query execution -> merge by page id -> score sort -> title tie-break.

### 2.4 Payload-budget constants (exact)

- Page endpoint:
  - `DEFAULT_PAGE_MAX_BODY_CHARS = 45000`
  - `MAX_PAGE_MAX_BODY_CHARS = 120000`
- Chunk endpoint:
  - `DEFAULT_PAGE_CHUNK_SIZE = 30000`
  - `MAX_PAGE_CHUNK_SIZE = 50000`
- Evidence bundle:
  - `DEFAULT_BUNDLE_MAX_BODY_CHARS = 18000`
  - `MAX_BUNDLE_MAX_BODY_CHARS = 50000`
  - `DEFAULT_BUNDLE_TOTAL_BODY_CHARS = 90000`
  - `MAX_BUNDLE_TOTAL_BODY_CHARS = 180000`

### 2.5 Truncation/retrievalPlan rules

- Normalized page always contains:
  - `bodyStorage`
  - `bodyRepresentation`
  - `bodyTruncated`
  - `bodyOriginalLength`
- If truncated, response can include:
  - `retrievalMessage`
  - `retrievalPlan`
- retrievalPlan details:
  - `operationId = getConfluencePageChunk`
  - `endpoint = /api/confluence/page/{id}/chunk`
  - `calls[]` are 1-based (`chunkIndex` starts at 1)
  - includes fixed instruction strings for GPT reconstruction flow

### 2.6 Chunk endpoint rules

- Input:
  - `chunkIndex` default 1, max 1000
  - `chunkSize` default 30000, max 50000
- Validation:
  - if `chunkIndex > totalChunks` -> `INVALID_CHUNK_INDEX` (400)
- Output includes:
  - `totalChars`, `chunkIndex`, `chunkSize`, `totalChunks`, `startChar`, `endChar`, `hasNextChunk`, `bodyChunk`

### 2.7 Evidence bundle rules

- For each ranked page:
  - fetch full page upstream
  - apply per-page budget and global total budget
  - attach score/matchedQueries/excerpt/spaceKey
  - attach retrievalPlan when truncated
- When page fetch fails:
  - include `{ id, error: { status, details } }` item in pages array

## 3) Jira parity (src/jira/routes.ts)

### 3.1 Parsing and bounds

- `intParam` returns fallback if missing/invalid/less than min.
- `pageSize` is capped at 100.
- `maxComments` is capped at 2000.

### 3.2 Endpoint defaults

- Boards:
  - `projectKeyOrId = query || env.JIRA_PROJECT_KEY_OR_ID || "{{JIRA_PROJECT_KEY_OR_ID}}"`
- Board sprints:
  - `state=active`
  - `startAt=0`
  - `maxResults=50`
- Sprint issues:
  - `startAt=0`
  - `maxResults=100`
  - default fields include `customfield_10016`
- Issue detail:
  - default `expand=changelog`
- Issue comments:
  - default `expand=renderedBody`
  - loops pages until end or `maxComments`
  - returns `issueIdOrKey`, `total`, `returned`, `truncated`, `comments`

## 4) OpenAPI parity requirements

## 4.1 openapi/custom-gpt-action-for-confluence.yaml

Must document:

- Security scheme `gptActionSecret` (apiKey header `x-gpt-action-secret`)
- tags for Health, Confluence Search, and Confluence Page operations
- Operation scope in this file:
  - `healthCheck`
  - `searchConfluence`
  - `searchConfluenceAdvanced`
  - `getConfluenceEvidenceBundle`
  - `getConfluencePage`
  - `getConfluencePageChunk`
  - `getConfluenceChildPages`
  - `getJiraBoards`
- Schema fields for large payload handling:
  - `bodyTruncated`
  - `bodyOriginalLength`
  - `retrievalMessage`
  - `retrievalPlan`
  - chunk response fields
- Detailed component modeling for Confluence payloads:
  - search page entity
  - advanced page entity with `score` and `matchedQueries`
  - evidence bundle page entity including optional per-page error
  - retrieval plan call model with 1-based `chunkIndex`
- Parameter and response detail requirements:
  - `required` flags must be present for params
  - representative `example` values for core params and key fields
  - success/error response descriptions for each operation
- Params defaults:
  - `maxBodyChars` page default 45000
  - `maxBodyChars` bundle default 18000
  - `totalBodyChars` bundle default 90000
  - chunk defaults (index 1, size 30000)

## 4.2 src/jira/custom-gpt-action-for-jira-sprint-report.yaml

Must document:

- tags for Health, Jira Boards, Jira Sprints, and Jira Issues
- Jira analysis operationIds:
  - `healthCheck`
  - `getJiraBoards`
  - `getBoardSprints`
  - `getSprintIssues`
  - `getIssueDetail`
  - `getIssueComments`
  - `getJiraFields`
- Query defaults that mirror source behavior for sprints/issues/comments.
- Detailed reusable component schemas for:
  - board list payload
  - sprint list payload
  - sprint issues payload
  - issue detail payload
  - aggregated comments payload
  - field metadata payload
- Parameter metadata quality:
  - each parameter includes required/default where applicable
  - examples are provided for key filters (`projectKeyOrId`, `fields`, `expand`)
  - path parameters are explicitly typed and marked required
- Response metadata quality:
  - each operation includes explicit success and error responses
  - errors reference common `ApiError` schema

## 4.3 Shared OpenAPI quality gates (both files)

- `openapi: 3.1.0` and non-empty `info.description`
- `servers` points to deployed Worker base URL
- reusable schema-first modeling (avoid anonymous deep object duplication unless unique)
- response envelope parity with runtime:
  - success: `{ success:true, data, meta? }`
  - error: `{ success:false, error }`

## 5) Cross-file consistency obligations

When source changes, docs must be updated in same change set:

- docs/2_functional/API_CONTRACT.md
- docs/2_functional/GPT_ACTION_BEHAVIOR.md
- docs/3_technical/ARCHITECTURE.md
- docs/3_technical/ATLASSIAN_MAPPING.md
- docs/3_technical/FUNCTION_REFERENCE.md
- docs/6_reconstruction/RECONSTRUCTION_SPEC.md
- this file (SOURCE_OPENAPI_PARITY_MATRIX.md)

## 6) Mandatory regression checklist

1. Endpoint inventory in docs equals router inventory in src/index.ts.
2. All default values and max caps in docs equal source constants/parsing logic.
3. Chunk index base (1-based) is documented consistently in all docs.
4. RetrievalPlan flow is documented in both functional and technical docs.
5. OpenAPI operationIds and schemas match runtime behavior.
6. test/normalize.test.ts covers payload-large flow and jira aggregation flow.

