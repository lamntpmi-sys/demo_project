# Project Variable Registry

This is the single source of truth for environment-bound project defaults used across docs.

## Canonical values

- ATLASSIAN_BASE_URL=https://fotu.atlassian.net
- CONFLUENCE_SPACE_KEY=HC
- JIRA_PROJECT_KEY_OR_ID=PVD
- ATLASSIAN_EMAIL=hoainam141188@gmail.com
- ATLASSIAN_API_TOKEN=ATATT3xFfGF0LumRG0MCiU5WtK8hYhj8DDCR-g_YMdgrRehPD7qhxklx-rdvJmQ_H-Lna4fWPqkYPtBLdbFrLfCwy9V6GPWkX-0C4PUrHPCZYc1zp1C1rNfWDz2rQkJ-sTdUsvv2mTknt_RRjp2fPtassoVkYf9MUGtdDX52Veze0il4xDPTSlw=5543D84F

## Reference tokens for all other docs

- {{ATLASSIAN_BASE_URL}}
- {{CONFLUENCE_SPACE_KEY}}
- {{JIRA_PROJECT_KEY_OR_ID}}
- {{ATLASSIAN_EMAIL}}
- {{ATLASSIAN_API_TOKEN}}

## Policy

- Canonical values above are examples only and must be customized per target Jira/Confluence workspace.
- Do not hardcode any tenant-specific domain, project key/id, or space key in other docs.
- Do not hardcode `your.email@example.com` or `replace-with-token` in other docs.
- Other docs must use the reference tokens above.
- When onboarding any new Jira/Confluence workspace, update only this file first.

## Update flow

1. Update the canonical values in this file.
2. Regenerate or review any runtime config artifacts derived from docs.
3. Keep OpenAPI/runtime defaults aligned with the same intent.


