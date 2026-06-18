# ACCEPTANCE_CHECKLIST

Use this checklist to validate learner output.

## A) Structure

- [ ] Project has all required runtime source modules listed in RECONSTRUCTION_SPEC.
- [ ] Project includes environment bootstrap artifacts:
  - [ ] .dev.vars.example
  - [ ] .env.example
  - [ ] .dev.vars when local runtime needs it.
- [ ] Project includes both OpenAPI files:
  - [ ] openapi/custom-gpt-action-for-confluence.yaml
  - [ ] src/jira/custom-gpt-action-for-jira-sprint-report.yaml
- [ ] Project includes guideline files for Confluence and Jira assistants.
- [ ] OpenAPI files include required fields, defaults, examples, and reusable components.
- [ ] No tenant-specific hardcoded values in docs-derived configuration (domain/project/space/email/token must come from registry values).

## B) Runtime behavior

- [ ] GET-only policy is enforced.
- [ ] OPTIONS returns 204.
- [ ] x-gpt-action-secret is validated before upstream calls.
- [ ] Response envelope format is consistent for success and error.
- [ ] Confluence search enforces {{CONFLUENCE_SPACE_KEY}} space.

## C) Confluence payload-large logic

- [ ] bodyTruncated/bodyOriginalLength exists in normalized page outputs.
- [ ] retrievalMessage + retrievalPlan is returned for truncated pages.
- [ ] Chunk endpoint exists and returns reconstruction metadata.
- [ ] chunkIndex behavior is 1-based.
- [ ] Invalid out-of-range chunkIndex returns INVALID_CHUNK_INDEX.

## D) Jira behavior

- [ ] Boards endpoint supports fallback to {{JIRA_PROJECT_KEY_OR_ID}}.
- [ ] Sprint issues endpoint supports fields and pagination.
- [ ] Issue comments endpoint aggregates multiple upstream pages.
- [ ] Fields endpoint exists and returns metadata.

## E) OpenAPI parity

- [ ] OperationIds match documented runtime behaviors.
- [ ] All route params/defaults/caps are reflected in schema.
- [ ] Confluence schema includes retrievalPlan and chunk fields.
- [ ] Confluence schema operation scope includes: healthCheck, Confluence operations, and getJiraBoards.
- [ ] Jira schema operation scope includes: healthCheck, getJiraBoards, getBoardSprints, getSprintIssues, getIssueDetail, getIssueComments, getJiraFields.
- [ ] Both schema files include tags, security scheme, reusable components, and examples for key entities.

## F) Test and compile

- [ ] npm test passes.
- [ ] npm run -s typecheck passes.
- [ ] GPT_ACTION_SECRET is present in env bootstrap artifacts and aligned with deployment secret workflow.
- [ ] Generated env files copy ATLASSIAN_BASE_URL, CONFLUENCE_SPACE_KEY, JIRA_PROJECT_KEY_OR_ID, ATLASSIAN_EMAIL, and ATLASSIAN_API_TOKEN from registry.

## G) Doc parity

- [ ] Learner output is compliant with docs/6_reconstruction/SOURCE_OPENAPI_PARITY_MATRIX.md.
- [ ] No contradictions between source and docs.

## Scoring suggestion

- 90-100: Full parity + all tests pass + no behavioral drift.
- 70-89: Mostly correct, minor parity drift but runnable.
- <70: Missing core behaviors (auth, envelope, payload-large, parity).
