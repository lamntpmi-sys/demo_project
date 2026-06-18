# Function Reference (Exact Source Behavior)

This document is a function-by-function analysis of the current implementation under src/.

## src/security/auth.ts

### assertGptActionSecret(request, env)

- Goal: block unauthorized requests before any upstream Atlassian call.
- Input:
  - request: incoming HTTP request.
  - env: includes GPT_ACTION_SECRET.
- Output:
  - null when header x-gpt-action-secret matches env secret.
  - Response error (401, UNAUTHORIZED) when missing/invalid.
- Side effects: none.

### buildAtlassianBasicAuth(email, apiToken)

- Goal: build Authorization header value for Atlassian Basic auth.
- Input:
  - email string
  - apiToken string
- Output:
  - "Basic <base64(email:token)>"
- Behavior details:
  - Uses btoa if available.
  - Falls back to Buffer when btoa missing.
  - Throws if no base64 encoder available.

## src/utils/http.ts

### atlassianGet(env, path, query?)

- Goal: perform authenticated upstream GET request.
- Input:
  - env with Atlassian base URL + credentials
  - path string
  - optional URLSearchParams
- Output:
  - raw fetch Response
- Behavior details:
  - strips trailing slash from base URL.
  - applies query params to URL.
  - sets headers:
    - Authorization: Basic ...
    - Accept: application/json

### readJsonSafe(response)

- Goal: safely parse upstream response body.
- Input: fetch Response.
- Output:
  - parsed JSON when content-type contains application/json.
  - { rawText } object otherwise.

## src/utils/response.ts

### jsonOk(data, meta?, init?)

- Goal: standardize success envelope.
- Input:
  - data object
  - optional meta object
  - optional ResponseInit
- Output:
  - Response.json({ success:true, data, meta? })

### jsonError(code, message, status=400, details?)

- Goal: standardize error envelope.
- Input:
  - code string
  - message string
  - HTTP status
  - optional details
- Output:
  - Response.json({ success:false, error:{...} }, { status })

## src/confluence/normalize.ts

### truncateText(value, maxChars)

- Goal: cap body text size while preserving truncation signal.
- Input:
  - value string
  - maxChars number
- Output:
  - { text, truncated, originalLength }
- Behavior details:
  - appends "\n...[truncated]" when truncated.
  - safe handling for maxChars <= 0.

### getConfluenceBodyStorage(raw)

- Goal: extract body.storage.value as string.
- Input: raw page payload.
- Output: string.

### chunkText(value, chunkIndex, chunkSize)

- Goal: compute chunk slicing info (0-based helper).
- Input:
  - full text
  - chunkIndex number
  - chunkSize number
- Output:
  - chunk payload + metadata (start/end/total/hasMore).

### buildConfluencePageChunkPlan(pageId, totalBodyChars, chunkSize)

- Goal: build deterministic chunk-call plan.
- Input:
  - pageId
  - totalBodyChars
  - chunkSize
- Output:
  - plan with action name, params template, calls[], message.

### normalizeConfluenceSearch(raw)

- Goal: normalize search/children result shapes into pages[].
- Input: raw search response.
- Output:
  - { pages, rawSize, start, limit }

### normalizeConfluencePage(raw, options?)

- Goal: normalize full page payload + apply optional body truncation.
- Input:
  - raw page payload
  - options:
    - includeBodyStorage (default true)
    - maxBodyChars (default 12000 inside function)
- Output:
  - normalized page object:
    - id/title/type/status
    - space/version/ancestors
    - bodyStorage/bodyRepresentation
    - bodyTruncated/bodyOriginalLength
    - webUrl

## src/confluence/search.ts

### parsePositiveInt(value, fallback, max=Infinity)

- Goal: robust query param parsing for positive ints.
- Output:
  - fallback when invalid/non-positive.
  - bounded by max.

### parseBoolean(value, fallback)

- Goal: parse common boolean forms from query strings.
- True values: 1,true,yes,y,on.
- False values: 0,false,no,n,off.
- Otherwise fallback.

### hasCqlSpaceFilter(cql)

- Goal: detect if CQL already contains space = ... clause.

### enforceConfluenceSpace(cql, spaceKey)

- Goal: guarantee all CQL queries target configured space key.
- Behavior:
  - empty cql => default space/type query.
  - existing space filter => rewritten to configured key.
  - no space filter => append enforced space condition.

### buildSearchQueries(keyword)

- Goal: create deduplicated multi-query search set.
- Input: keyword string.
- Output: queries[] containing valid CQL clauses only (for example `text ~ "term"`, `title ~ "term"`).
- Behavior:
  - expands synonym groups when keyword matches group terms.
  - MUST NOT emit raw keyword fragments like `service` as standalone query items.
  - This guard prevents upstream CQL parser failures and invalid field-name errors.

### fetchNormalizedConfluenceSearch(env, cql, limit, start)

- Goal: execute one Confluence search and normalize pages.
- Output:
  - { pages, raw }
- Error behavior:
  - throws Error enriched with code/status/raw when upstream not ok.

### searchConfluenceByKeyword(env, keyword, limit, start=0)

- Goal: execute all generated queries, merge/rank pages.
- Output:
  - { keyword, queries, pages, rawSize }
- Behavior:
  - fetchLimit is max(limit,10)
  - dedupe by page id
  - score-based sorting then title tie-break

## src/confluence/routes.ts

### toErrorResponse(error, fallbackCode, fallbackMessage)

- Goal: normalize thrown errors into error envelope.

### buildChunkCalls(pageId, totalChars, chunkSize)

- Goal: create 1-based chunk calls for retrievalPlan.

### buildPageRetrievalPlan(pageId, title, totalChars, recommendedChunkSize)

- Goal: produce GPT-consumable plan for oversized pages.
- Output includes:
  - operationId getConfluencePageChunk
  - endpoint
  - requiredParams
  - instructions
  - calls[]

### addRetrievalPlanIfTruncated(page, recommendedChunkSize)

- Goal: attach retrievalMessage and retrievalPlan when page is truncated.

### fetchRawConfluencePage(env, pageId)

- Goal: shared upstream page fetch with expand body.storage/version/space/ancestors.

### handleConfluenceSearch(request, env)

- Goal: route handler for /api/confluence/search.
- Input params: cql, limit, start.
- Output: normalized search response.

### handleConfluenceSearchAdvanced(request, env)

- Goal: route handler for /api/confluence/search-advanced.
- Input params: keyword (required), limit, start.
- Output: ranked merged pages.
- Error: MISSING_KEYWORD when keyword empty.

### handleConfluencePage(request, env, pageId)

- Goal: route handler for /api/confluence/page/{id}.
- Input params:
  - path pageId
  - query includeBody, maxBodyChars
- Output:
  - normalized page
  - optional retrievalPlan when truncated

### handleConfluencePageChunk(request, env, pageId)

- Goal: route handler for /api/confluence/page/{id}/chunk.
- Input params:
  - pageId
  - chunkIndex (1-based)
  - chunkSize
- Output:
  - one bodyChunk + chunk metadata
- Error:
  - INVALID_CHUNK_INDEX if out of range

### handleConfluenceChildren(request, env, pageId)

- Goal: route handler for /api/confluence/children/{id}.
- Input params: pageId, limit, start, expand.
- Output: normalized child pages.

### handleConfluenceEvidenceBundle(request, env)

- Goal: route handler for /api/confluence/evidence-bundle.
- Input params:
  - keyword required
  - limit
  - includeBody
  - maxBodyChars
  - totalBodyChars
- Output:
  - keyword, queries, pages[] with score/matchedQueries
  - retrievalPlan for truncated pages
- Error:
  - MISSING_KEYWORD when empty

### buildAdvancedSearchQueries(keyword)

- Goal: export helper alias to buildSearchQueries.

## src/jira/routes.ts

### intParam(value, fallback, min=0)

- Goal: safe integer parsing for Jira query params.

### jiraGetOrError(env, path, query, code, message, endpoint)

- Goal: shared Jira upstream GET + envelope wrapping.
- Output:
  - jsonOk(raw, meta) on success
  - jsonError(...) on failure

### handleJiraBoards(request, env)

- Goal: GET /api/jira/boards
- Behavior:
  - projectKeyOrId from query or env or fallback {{JIRA_PROJECT_KEY_OR_ID}}.

### handleJiraBoardSprints(request, env, boardId)

- Goal: GET /api/jira/board/{boardId}/sprints
- Defaults:
  - state=active
  - startAt=0
  - maxResults=50

### handleJiraSprintIssues(request, env, sprintId)

- Goal: GET /api/jira/sprint/{sprintId}/issues
- Defaults:
  - startAt=0
  - maxResults=100
  - fields includes customfield_10016

### handleJiraIssueDetail(request, env, issueIdOrKey)

- Goal: GET /api/jira/issue/{issueIdOrKey}
- Default expand: changelog.

### handleJiraIssueComments(request, env, issueIdOrKey)

- Goal: GET /api/jira/issue/{issueIdOrKey}/comments
- Behavior:
  - paginates upstream comments endpoint
  - aggregates until end or maxComments
- Output fields:
  - issueIdOrKey, total, returned, truncated, comments[]

### handleJiraFields(request, env)

- Goal: GET /api/jira/fields

## src/index.ts

### default.fetch(request, env)

- Goal: top-level Worker router.
- Behavior order:
  1. OPTIONS -> 204.
  2. auth validation.
  3. method guard (GET only).
  4. exact route matching and handler dispatch.
  5. not-found envelope when no route matches.
  6. catch-all INTERNAL_ERROR envelope.

