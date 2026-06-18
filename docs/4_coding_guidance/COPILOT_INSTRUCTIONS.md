# Copilot Coding Instructions (Source-Aligned)

## Goal

Implement a deterministic Cloudflare Worker wrapper for Confluence and Jira with strong evidence semantics for CustomGPT.

## Implementation standards

- TypeScript strict mode.
- Cloudflare Worker native APIs only.
- Small explicit functions, no hidden magic.
- Keep dependencies minimal.
- Prefer pure helpers for normalization/parsing/scoring.

## API design standards

Always use envelope helpers:

- jsonOk(data, meta)
- jsonError(code, message, status, details)

Do not return raw upstream payload directly except via normalized structures.

OpenAPI authoring must be detailed, not skeletal:

- include required fields, defaults, min/max limits, examples, and response descriptions
- reuse components for shared envelopes and entities
- keep operationIds aligned with runtime handlers

## Security standards

- Validate x-gpt-action-secret before upstream calls.
- Never hardcode tokens/emails/secrets.
- Never log Authorization or sensitive credentials.
- Preserve non-sensitive upstream error details in error.details.

## Confluence standards

- Enforce {{CONFLUENCE_SPACE_KEY}} space in search.
- Support:
  - basic search
  - advanced keyword expansion + ranking
  - evidence bundle
  - page read
  - children read
  - page chunk read
- For large content:
  - truncation metadata
  - retrieval guidance (retrievalPlan)
  - chunk endpoint with reconstruction metadata.

## Jira standards

- Support boards/sprints/issues/detail/comments/fields.
- Default project fallback to {{JIRA_PROJECT_KEY_OR_ID}}.
- Comments endpoint must aggregate pagination.

## Testing standards

Cover at minimum:

- auth validation and basic auth
- CQL space enforcement
- normalization functions
- router route matching
- advanced search behavior
- evidence bundle behavior
- oversized page guidance and chunk endpoint
- Jira route behavior

## Environment bootstrap standards

- Create env template files during scaffold time, not after deployment asks.
- Include GPT_ACTION_SECRET in the env bootstrap flow.
- Keep the generated env value synchronized with Wrangler secret storage and deployment docs.

## Docs consistency rule

Any code change that affects route behavior, params, defaults, or response fields must be reflected in docs/ and OpenAPI specs in the same change set.

Any scaffold that introduces a new required runtime variable must also update the env bootstrap docs and templates in the same change set.

