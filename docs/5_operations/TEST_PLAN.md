# Test Plan (Code-Aligned)

## A. Automated tests

Run:

```bash
npm test
npm run -s typecheck
```

Expected:

- All Vitest tests pass.
- No TypeScript errors.

## A.1 Env bootstrap checks

- .dev.vars.example exists before deployment prompts.
- .env.example exists before deployment prompts.
- GPT_ACTION_SECRET appears in the env bootstrap files and matches the deployment secret workflow.

## B. Helper-level validations

- Secret validation returns 401 when header missing/invalid.
- Basic auth helper returns valid Basic header string.
- CQL space enforcement always targets {{CONFLUENCE_SPACE_KEY}}.
- Search and page normalization return expected compact fields.

## C. Confluence route validations

1. health route returns service ok.
2. search route enforces space filter in upstream call.
3. search-advanced returns ranked merged pages.
4. evidence-bundle returns compact evidence payload.
5. page route returns bodyTruncated/retrievalPlan for oversized page.
6. page chunk route returns correct chunk metadata and bodyChunk.
7. children route returns normalized child pages.

## D. Jira route validations

1. boards route defaults projectKeyOrId to {{JIRA_PROJECT_KEY_OR_ID}} when missing.
2. board sprints route forwards board id and state.
3. sprint issues route forwards fields and paging params.
4. issue detail route works with changelog expand.
5. issue comments route aggregates paginated comments.
6. fields route returns metadata payload.

## E. Manual integration checks (recommended)

```bash
curl -H "x-gpt-action-secret: <secret>" "https://<worker>/api/health"
curl -H "x-gpt-action-secret: <secret>" "https://<worker>/api/confluence/search-advanced?keyword=appointment&limit=3"
curl -H "x-gpt-action-secret: <secret>" "https://<worker>/api/confluence/evidence-bundle?keyword=manager&limit=2"
curl -H "x-gpt-action-secret: <secret>" "https://<worker>/api/jira/boards"
```

## E.1 OpenAPI quality checks

- Parameters include required/default/example metadata where applicable.
- Responses describe the actual success and error envelopes.
- Components include reusable page, chunk, retrievalPlan, and error schemas.
- Confluence schema operation scope includes health + Confluence endpoints + getJiraBoards.
- Jira schema operation scope includes health + boards/sprints/issues/detail/comments/fields endpoints.

## F. Payload-large regression checks

- Trigger getConfluencePage with small maxBodyChars and confirm:
  - bodyTruncated=true
  - retrievalPlan is present
- Call getConfluencePageChunk with valid chunkIndex/chunkSize and confirm chunk reconstruction metadata.
- Call getConfluencePageChunk with out-of-range chunkIndex and confirm INVALID_CHUNK_INDEX.

