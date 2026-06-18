# README FIRST - Copilot Context (Code-Aligned)

This repository is an MVP Cloudflare Worker wrapper for Custom GPT Actions.

Variable source of truth:

- docs/0_agent/PROJECT_VARIABLE_REGISTRY.md

## Variable substitution rule

Use registry tokens in all docs except the registry file itself.

Allowed tokens:

- {{ATLASSIAN_BASE_URL}}
- {{CONFLUENCE_SPACE_KEY}}
- {{JIRA_PROJECT_KEY_OR_ID}}
- {{ATLASSIAN_EMAIL}}
- {{ATLASSIAN_API_TOKEN}}

Change workflow:

1. Update canonical values in docs/0_agent/PROJECT_VARIABLE_REGISTRY.md.
2. Keep all other docs tokenized (no hardcoded environment defaults).
3. Regenerate any derived env/config artifacts after value changes.

Learner workflow:

1. Edit only docs/0_agent/PROJECT_VARIABLE_REGISTRY.md.
2. Run the reconstruction prompt in docs/6_reconstruction/MASTER_EXECUTION_PROMPT.md.

## Core intent

CustomGPT must call this Worker instead of calling Atlassian directly. The Worker provides:

- stable authentication and routing
- deterministic response envelopes
- normalized Confluence/Jira payloads
- payload-size controls for large Confluence pages

## Hard rules

1. Never hardcode Atlassian credentials.
2. Always validate x-gpt-action-secret before any upstream call.
3. Return envelopes only:
   - success: { success: true, data, meta? }
   - error: { success: false, error: { code, message, details? } }
4. Confluence search must always enforce space key {{CONFLUENCE_SPACE_KEY}}.
5. Keep Confluence evidence fields available for GPT: page id/title/body or chunk, space, version, ancestors.
6. If body is truncated, include retrieval guidance and support chunk endpoint.
7. Keep implementation dependency-light (native fetch + Worker APIs).

## Current exposed routes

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

