# OpenAPI for Custom GPT

Use these files as the source of truth for the Custom GPT Action schemas:

- openapi/custom-gpt-action-for-confluence.yaml
- src/jira/custom-gpt-action-for-jira-sprint-report.yaml

## Current scope by schema file

Confluence schema (`openapi/custom-gpt-action-for-confluence.yaml`) currently covers:

- healthCheck
- searchConfluence
- searchConfluenceAdvanced
- getConfluenceEvidenceBundle
- getConfluencePage
- getConfluencePageChunk
- getConfluenceChildPages
- getJiraBoards

Jira schema (`src/jira/custom-gpt-action-for-jira-sprint-report.yaml`) currently covers:

- healthCheck
- getJiraBoards
- getBoardSprints
- getSprintIssues
- getIssueDetail
- getIssueComments
- getJiraFields

## Authentication setup in Custom GPT

- Type: API Key
- Auth type: Custom
- Header name: x-gpt-action-secret
- Value: same as Cloudflare secret GPT_ACTION_SECRET

## Mandatory schema quality bar

The generated OpenAPI documents must not be minimal stubs. They must include:

- OpenAPI 3.1.x structure
- info block with title, version, and description
- servers block pointing to the deployed worker URL
- tags for health, Confluence, Jira, and security-related routes
- securitySchemes for the x-gpt-action-secret header
- path-level and operation-level descriptions
- every parameter documented with:
	- name
	- in
	- required
	- description
	- schema type
	- default when applicable
	- example when useful
- explicit response sections for success and error cases
- reusable components for:
	- response envelopes
	- page/search entities
	- chunk metadata
	- retrievalPlan
	- error payloads

## Must-match rule

OpenAPI operationIds must match route behavior in source code.

If an operation exists in runtime but is intentionally not present in one schema file, that absence must be explicit and covered by the other schema file.

## Payload-size handling in schema

OpenAPI schema must document:

- bodyTruncated
- bodyOriginalLength
- retrievalMessage
- retrievalPlan
- chunk endpoint data:
	- chunkIndex
	- chunkSize
	- totalChunks
	- bodyChunk

## Response-model expectations

For every path, the schema must describe the actual envelope returned by the Worker.

- Success responses use `{ success: true, data, meta? }`.
- Error responses use `{ success: false, error }`.
- Nested objects must be fully described, not only named.
- Array items must be reusable components when they appear in more than one response.

## Required component quality

Both schema files must define and use:

- `securitySchemes.gptActionSecret`
- `ApiError` envelope schema
- health success envelope schema
- route-specific reusable entity schemas (page/search/chunk for Confluence, board/sprint/issue/comment/field for Jira)

For all major entities, include representative examples to reduce action misuse.

## Authoring checklist for a new schema file

When generating or revising an OpenAPI file, Copilot must:

1. Start from the runtime route inventory in docs/6_reconstruction/RECONSTRUCTION_SPEC.md.
2. Add all path parameters, query parameters, defaults, and max/min constraints.
3. Add examples for representative parameters and response payloads.
4. Add required fields for every request and response object.
5. Add detailed component schemas for envelopes and domain entities.
6. Include retrievalPlan and chunk metadata for oversized Confluence pages.
7. Keep operationIds aligned with the actual handler names.
8. Keep the Jira spec consistent with the Jira route contract, not copied loosely from Confluence.

## Server URL

Set server URL to deployed worker URL, for example:

- https://your-wrapper.your-wrapper.workers.dev
