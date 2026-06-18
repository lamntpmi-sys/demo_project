# Atlassian API Mapping (Code-Aligned)

## Confluence

### Worker: GET /api/confluence/search
Upstream: GET /wiki/rest/api/search
Notes:
- Applies enforced space filter {{CONFLUENCE_SPACE_KEY}}.

### Worker: GET /api/confluence/search-advanced
Upstream: multiple calls to /wiki/rest/api/search (expanded queries)
Notes:
- Query expansion + merge + ranking.

### Worker: GET /api/confluence/page/{id}
Upstream: GET /wiki/rest/api/content/{id}?expand=body.storage,version,space,ancestors
Notes:
- Supports includeBody and maxBodyChars.
- Returns retrievalPlan when truncated.

### Worker: GET /api/confluence/page/{id}/chunk
Upstream: same content endpoint as above
Notes:
- Server slices body into 1-based chunk windows.

### Worker: GET /api/confluence/children/{id}
Upstream: GET /wiki/rest/api/content/{id}/child/page

### Worker: GET /api/confluence/evidence-bundle
Upstream:
- search calls via advanced search logic
- page fetches via content endpoint per ranked page
Notes:
- Supports includeBody/maxBodyChars/totalBodyChars budgets.

## Jira

### Worker: GET /api/jira/boards
Upstream: GET /rest/agile/1.0/board

### Worker: GET /api/jira/board/{boardId}/sprints
Upstream: GET /rest/agile/1.0/board/{boardId}/sprint

### Worker: GET /api/jira/sprint/{sprintId}/issues
Upstream: GET /rest/agile/1.0/sprint/{sprintId}/issue

### Worker: GET /api/jira/issue/{issueIdOrKey}
Upstream: GET /rest/api/3/issue/{issueIdOrKey}

### Worker: GET /api/jira/issue/{issueIdOrKey}/comments
Upstream: GET /rest/api/3/issue/{issueIdOrKey}/comment (paged)
Notes:
- Worker aggregates pages until total/maxComments.

### Worker: GET /api/jira/fields
Upstream: GET /rest/api/3/field

