import { Env } from '../types';
import { atlassianGet, readJsonSafe } from '../utils/http';
import { jsonError, jsonOk } from '../utils/response';

const MAX_BOARD_SPRINT_RESULTS = 50;
const MAX_ISSUE_RESULTS = 100;
const MAX_COMMENT_PAGE_SIZE = 100;
const MAX_COMMENTS = 2000;

function intParam(value: string | null, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min) {
    return fallback;
  }
  return Math.min(parsed, max);
}

function getDefaultProjectKeyOrId(env: Env, queryValue: string | null): string {
  return queryValue?.trim() || env.JIRA_PROJECT_KEY_OR_ID;
}

function toJiraError(error: any, fallbackCode: string): Response {
  if (error?.code && error?.status) {
    return jsonError(error.code, 'Jira upstream request failed', error.status, error.details);
  }

  return jsonError(fallbackCode, 'Unexpected Jira error', 500, { message: String(error?.message ?? 'Unknown') });
}

export async function handleJiraBoards(request: Request, env: Env): Promise<Response> {
  try {
    const url = new URL(request.url);
    const projectKeyOrId = getDefaultProjectKeyOrId(env, url.searchParams.get('projectKeyOrId'));
    const response = await atlassianGet(env, '/rest/agile/1.0/board', new URLSearchParams({ projectKeyOrId }));
    const raw = await readJsonSafe(response);

    if (!response.ok) {
      throw { code: 'JIRA_BOARDS_FAILED', status: response.status, details: raw };
    }

    return jsonOk({ boards: raw.values ?? [], projectKeyOrId });
  } catch (error) {
    return toJiraError(error, 'JIRA_BOARDS_FAILED');
  }
}

export async function handleBoardSprints(request: Request, env: Env, boardId: string): Promise<Response> {
  try {
    if (!boardId) {
      return jsonError('MISSING_BOARD_ID', 'Board id is required', 400);
    }

    const url = new URL(request.url);
    const state = url.searchParams.get('state') ?? 'active';
    const startAt = intParam(url.searchParams.get('startAt'), 0, 0, Number.MAX_SAFE_INTEGER);
    const maxResults = intParam(url.searchParams.get('maxResults'), 50, 1, MAX_BOARD_SPRINT_RESULTS);

    const response = await atlassianGet(
      env,
      `/rest/agile/1.0/board/${boardId}/sprint`,
      new URLSearchParams({ state, startAt: String(startAt), maxResults: String(maxResults) })
    );
    const raw = await readJsonSafe(response);

    if (!response.ok) {
      throw { code: 'JIRA_SPRINTS_FAILED', status: response.status, details: raw };
    }

    return jsonOk({ sprints: raw.values ?? [], startAt, maxResults, state });
  } catch (error) {
    return toJiraError(error, 'JIRA_SPRINTS_FAILED');
  }
}

export async function handleSprintIssues(request: Request, env: Env, sprintId: string): Promise<Response> {
  try {
    if (!sprintId) {
      return jsonError('MISSING_SPRINT_ID', 'Sprint id is required', 400);
    }

    const url = new URL(request.url);
    const startAt = intParam(url.searchParams.get('startAt'), 0, 0, Number.MAX_SAFE_INTEGER);
    const maxResults = intParam(url.searchParams.get('maxResults'), 100, 1, MAX_ISSUE_RESULTS);
    const fields = url.searchParams.get('fields') ?? 'summary,status,assignee,issuetype,priority,customfield_10016,created,updated,resolutiondate';

    const response = await atlassianGet(
      env,
      `/rest/agile/1.0/sprint/${sprintId}/issue`,
      new URLSearchParams({ startAt: String(startAt), maxResults: String(maxResults), fields })
    );
    const raw = await readJsonSafe(response);

    if (!response.ok) {
      throw { code: 'JIRA_SPRINT_ISSUES_FAILED', status: response.status, details: raw };
    }

    return jsonOk({ issues: raw.issues ?? [], startAt, maxResults, fields });
  } catch (error) {
    return toJiraError(error, 'JIRA_SPRINT_ISSUES_FAILED');
  }
}

export async function handleIssueDetail(request: Request, env: Env, issueIdOrKey: string): Promise<Response> {
  try {
    if (!issueIdOrKey) {
      return jsonError('MISSING_ISSUE_ID', 'Issue id or key is required', 400);
    }

    const url = new URL(request.url);
    const expand = url.searchParams.get('expand') ?? 'changelog';
    const response = await atlassianGet(env, `/rest/api/3/issue/${issueIdOrKey}`, new URLSearchParams({ expand }));
    const raw = await readJsonSafe(response);

    if (!response.ok) {
      throw { code: 'JIRA_ISSUE_DETAIL_FAILED', status: response.status, details: raw };
    }

    return jsonOk({ issue: raw, expand });
  } catch (error) {
    return toJiraError(error, 'JIRA_ISSUE_DETAIL_FAILED');
  }
}

export async function handleIssueComments(request: Request, env: Env, issueIdOrKey: string): Promise<Response> {
  try {
    if (!issueIdOrKey) {
      return jsonError('MISSING_ISSUE_ID', 'Issue id or key is required', 400);
    }

    const url = new URL(request.url);
    let startAt = intParam(url.searchParams.get('startAt'), 0, 0, Number.MAX_SAFE_INTEGER);
    const requestedPageSize = intParam(url.searchParams.get('pageSize'), 100, 1, MAX_COMMENT_PAGE_SIZE);
    const maxComments = intParam(url.searchParams.get('maxComments'), 500, 1, MAX_COMMENTS);
    const expand = url.searchParams.get('expand') ?? 'renderedBody';

    const comments = [] as any[];
    let total = 0;
    let returned = 0;
    let truncated = false;

    while (returned < maxComments) {
      const response = await atlassianGet(
        env,
        `/rest/api/3/issue/${issueIdOrKey}/comment`,
        new URLSearchParams({ startAt: String(startAt), maxResults: String(requestedPageSize), expand })
      );
      const raw = await readJsonSafe(response);

      if (!response.ok) {
        throw { code: 'JIRA_ISSUE_COMMENTS_FAILED', status: response.status, details: raw };
      }

      const pageComments = Array.isArray(raw.comments) ? raw.comments : [];
      comments.push(...pageComments);
      returned = comments.length;
      total = Number(raw.total ?? returned);
      startAt += pageComments.length;

      if (pageComments.length === 0 || returned >= total || returned >= maxComments) {
        break;
      }
    }

    if (returned > maxComments) {
      comments.splice(maxComments);
      truncated = true;
      returned = maxComments;
    }

    return jsonOk({ issueIdOrKey, total, returned, truncated, comments });
  } catch (error) {
    return toJiraError(error, 'JIRA_ISSUE_COMMENTS_FAILED');
  }
}

export async function handleJiraFields(request: Request, env: Env): Promise<Response> {
  try {
    const response = await atlassianGet(env, '/rest/api/3/field');
    const raw = await readJsonSafe(response);

    if (!response.ok) {
      throw { code: 'JIRA_FIELDS_FAILED', status: response.status, details: raw };
    }

    return jsonOk({ fields: raw });
  } catch (error) {
    return toJiraError(error, 'JIRA_FIELDS_FAILED');
  }
}
