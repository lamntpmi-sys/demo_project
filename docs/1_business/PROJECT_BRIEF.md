# Project Brief (Code-Aligned)

## Project Name

Generic CustomGPT Wrapper for Jira + Confluence

## Why this exists

CustomGPT answering from Confluence/Jira directly can be unstable and can produce partial retrieval. This Worker introduces a controlled API layer so GPT can answer from evidence with predictable contracts.

## Business value

- More stable GPT Action integrations.
- One place to manage Atlassian auth.
- Normalized payloads that are easier for GPT to consume.
- Better observability in Cloudflare.
- Lower implementation complexity for MVP.

## Primary data sources

Confluence Cloud:

- Domain: {{ATLASSIAN_BASE_URL}}
- Space key: {{CONFLUENCE_SPACE_KEY}}

Jira Cloud:

- Default project key: {{JIRA_PROJECT_KEY_OR_ID}}

Configuration note:

- This project is tenant-agnostic. Domain/project/space values are examples and must come from docs/0_agent/PROJECT_VARIABLE_REGISTRY.md.

## Main user journeys

### Documentation assistant (Confluence)

1. User asks a project question.
2. GPT calls search endpoints.
3. GPT reads candidate pages.
4. If page is too large, GPT follows retrievalPlan and calls chunk endpoint.
5. GPT answers with explicit evidence.

### Scrum assistant (Jira)

1. GPT finds boards.
2. GPT fetches active sprint.
3. GPT fetches sprint issues.
4. GPT optionally fetches issue detail/changelog and comments.
5. GPT reports progress, risks, and blockers from real Jira data.



