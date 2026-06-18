# Tasks for Copilot (Reconstruction Checklist)

Use this checklist when rebuilding source code from docs.

## Task 1 - Foundation

- Create Cloudflare Worker project scaffold.
- Add strict TypeScript setup.
- Implement unified response helpers.
- Implement request secret validation.
- Create environment template files early:
  - .dev.vars.example
  - .env.example
  - .dev.vars when local runtime needs a seeded file.
- Generate GPT_ACTION_SECRET during scaffold time and write the same value into the env file(s).

## Task 2 - Confluence core

- Implement space-enforced search endpoint.
- Implement normalized page endpoint.
- Implement children endpoint.
- Implement advanced search:
  - keyword expansion
  - synonym groups (VI/EN)
  - result merging and ranking.

## Task 3 - Payload-large handling

- Add body truncation controls.
- Emit bodyTruncated and bodyOriginalLength.
- Build retrievalMessage and retrievalPlan when truncated.
- Implement chunk endpoint using 1-based chunkIndex.

## Task 4 - Evidence bundle

- Implement keyword-driven evidence bundle endpoint.
- Respect includeBody/maxBodyChars/totalBodyChars budgets.
- Attach retrieval guidance for truncated pages.

## Task 5 - Jira endpoints

- Implement boards endpoint with project fallback.
- Implement board sprints endpoint.
- Implement sprint issues endpoint with configurable fields.
- Implement issue detail endpoint.
- Implement issue comments endpoint with pagination aggregation.
- Implement fields endpoint.

## Task 6 - Router wiring

- Wire every route in src/index.ts.
- Keep method policy: GET only (+ OPTIONS).

## Task 7 - OpenAPI specs

- Keep operationIds in sync with runtime routes.
- Include schema for retrievalPlan and chunk responses.
- Produce detailed OpenAPI documents with required fields, defaults, examples, response descriptions, and reusable components.

## Task 8 - Tests

- Add Vitest test suite for helpers, routes, and payload-large flow.
- Ensure test count and coverage are sufficient for all critical branches.

## Task 9 - Operations docs

- Keep deployment and test plan up to date with actual commands and endpoint set.
- Keep env bootstrap instructions up to date and explain how GPT_ACTION_SECRET is generated and synchronized.
