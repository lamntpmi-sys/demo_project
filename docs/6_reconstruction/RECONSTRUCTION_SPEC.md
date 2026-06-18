# Reconstruction Spec (Docs -> Code)

Use this spec with the docs folder to regenerate the codebase with Copilot.

## 1) Required source modules

Must exist:

- src/index.ts
- src/types.ts
- src/security/auth.ts
- src/utils/http.ts
- src/utils/response.ts
- src/confluence/normalize.ts
- src/confluence/search.ts
- src/confluence/routes.ts
- src/jira/routes.ts

## 1.1) Required environment artifacts

The reconstructed project must also include environment template files created during scaffold time:

- .dev.vars.example
- .env.example

If the local workflow needs a seeded runtime env file, it must also create:

- .dev.vars

These files must include every runtime variable used by the Worker, including GPT_ACTION_SECRET.

Environment defaults (`ATLASSIAN_BASE_URL`, `CONFLUENCE_SPACE_KEY`, `JIRA_PROJECT_KEY_OR_ID`, `ATLASSIAN_EMAIL`, `ATLASSIAN_API_TOKEN`) must be sourced from docs/0_agent/PROJECT_VARIABLE_REGISTRY.md only. Other docs must reference tokens (`{{ATLASSIAN_BASE_URL}}`, `{{CONFLUENCE_SPACE_KEY}}`, `{{JIRA_PROJECT_KEY_OR_ID}}`, `{{ATLASSIAN_EMAIL}}`, `{{ATLASSIAN_API_TOKEN}}`) instead of hardcoded values.

This reconstruction package is tenant-agnostic: it must work for any Atlassian domain, Jira project key/id, and Confluence space key configured in the registry.

## 2) Mandatory runtime behavior

- GET-only API policy (plus OPTIONS=204).
- Header-gated auth via x-gpt-action-secret.
- Standardized envelope for all responses.
- Confluence space enforcement to {{CONFLUENCE_SPACE_KEY}}.
- Large page handling with truncation + retrievalPlan + chunk endpoint.
- Jira comments pagination aggregation.

## 3) Endpoint inventory

Must expose exactly these runtime endpoints:

- /api/health
- /api/confluence/search
- /api/confluence/search-advanced
- /api/confluence/evidence-bundle
- /api/confluence/page/{id}
- /api/confluence/page/{id}/chunk
- /api/confluence/children/{id}
- /api/jira/boards
- /api/jira/board/{boardId}/sprints
- /api/jira/sprint/{sprintId}/issues
- /api/jira/issue/{issueIdOrKey}
- /api/jira/issue/{issueIdOrKey}/comments
- /api/jira/fields

## 4) Confluence payload budget defaults

- page maxBodyChars default: 45000
- page maxBodyChars max: 120000
- chunkSize default: 30000
- chunkSize max: 50000
- bundle maxBodyChars default: 18000
- bundle maxBodyChars max: 50000
- bundle totalBodyChars default: 90000
- bundle totalBodyChars max: 180000

## 5) OpenAPI alignment requirements

- openapi/custom-gpt-action-for-confluence.yaml must match all routes and response fields.
- src/jira/custom-gpt-action-for-jira-sprint-report.yaml must match Jira route contracts.
- operationIds in docs/specs must map to implemented handlers.
- The OpenAPI docs must be detailed, not skeletal: required fields, defaults, examples, response descriptions, and reusable components must be present.

OpenAPI file-scope parity:

- `openapi/custom-gpt-action-for-confluence.yaml` must include Confluence routes plus `healthCheck` and `getJiraBoards`.
- `src/jira/custom-gpt-action-for-jira-sprint-report.yaml` must include `healthCheck`, `getJiraBoards`, `getBoardSprints`, `getSprintIssues`, `getIssueDetail`, `getIssueComments`, `getJiraFields`.
- If runtime behavior changes, update this mapping and both schemas in the same change set.

## 6) Verification checklist

1. npm test passes.
2. npm run -s typecheck passes.
3. docs/2_functional/API_CONTRACT.md is consistent with runtime defaults and errors.
4. docs/3_technical/FUNCTION_REFERENCE.md matches function signatures/behavior.
5. docs/2_functional/GPT_ACTION_BEHAVIOR.md includes retrievalPlan/chunk handling.
6. docs/6_reconstruction/SOURCE_OPENAPI_PARITY_MATRIX.md is fully satisfied.

## 7) Strict 1:1 documentation policy

- Every function in src must have behavior coverage in docs/3_technical/FUNCTION_REFERENCE.md.
- Every runtime route in src/index.ts must exist in docs/2_functional/API_CONTRACT.md.
- Every route parameter default/max/min in source must be documented exactly in docs (no approximation wording).
- Every payload-large rule (truncate, retrievalPlan, chunk) must be documented in:
	- docs/2_functional/GPT_ACTION_BEHAVIOR.md
	- docs/2_functional/API_CONTRACT.md
	- docs/6_reconstruction/SOURCE_OPENAPI_PARITY_MATRIX.md
- Every operationId in openapi specs must map to actual route behavior and be reflected in docs.
- Every environment variable required by runtime must be documented and bootstrapped in the reconstruction flow, including GPT_ACTION_SECRET.

## 8) Drift prevention workflow

When code in src or specs in openapi change, update docs in this order:

1. Update docs/3_technical/FUNCTION_REFERENCE.md for function-level behavior.
2. Update docs/2_functional/API_CONTRACT.md for endpoint-level contract.
3. Update docs/2_functional/GPT_ACTION_BEHAVIOR.md for GPT execution implications.
4. Update docs/3_technical/ATLASSIAN_MAPPING.md and OPENAPI_FOR_CUSTOM_GPT.md.
5. Update docs/6_reconstruction/SOURCE_OPENAPI_PARITY_MATRIX.md.
6. Re-run tests/typecheck and verify parity checklist.

## 9) Env bootstrap workflow

When reconstructing from docs, Copilot must:

1. Create the environment template files before validation begins.
2. Populate ATLASSIAN_BASE_URL, CONFLUENCE_SPACE_KEY, JIRA_PROJECT_KEY_OR_ID, ATLASSIAN_EMAIL, and ATLASSIAN_API_TOKEN from registry values into generated env files.
3. Generate GPT_ACTION_SECRET during the scaffold stage if it does not already exist.
4. Write the same secret value into the local env file and the deployment secret workflow.
5. Keep the env template, deployment guide, and reconstruction prompt aligned.

