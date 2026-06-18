import { Env } from './types';
import { assertGptActionSecret, buildAtlassianBasicAuth } from './security/auth';
import { handleConfluenceChildren, handleConfluenceEvidenceBundle, handleConfluencePage, handleConfluencePageChunk, handleConfluenceSearch, handleConfluenceSearchAdvanced } from './confluence/routes';
import { handleBoardSprints, handleIssueComments, handleIssueDetail, handleJiraBoards, handleJiraFields, handleSprintIssues } from './jira/routes';
import { jsonError, jsonOk } from './utils/response';

function withDefaultHeaders(response: Response): Response {
  response.headers.set('content-type', 'application/json');
  return response;
}

function methodNotAllowed(): Response {
  return jsonError('METHOD_NOT_ALLOWED', 'Only GET and OPTIONS methods are allowed', 405);
}

function notFound(): Response {
  return jsonError('NOT_FOUND', 'Route not found', 404);
}

function internalError(): Response {
  return jsonError('INTERNAL_ERROR', 'Internal server error', 500);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204 });
      }

      if (request.method !== 'GET') {
        return methodNotAllowed();
      }

      const authResponse = assertGptActionSecret(request, env);
      if (authResponse) {
        return authResponse;
      }

      const url = new URL(request.url);
      const path = url.pathname;

      if (path === '/api/health') {
        return jsonOk({ status: 'ok', service: 'gpt-wrapper-service' });
      }

      if (path === '/api/confluence/search') {
        return handleConfluenceSearch(request, env);
      }

      if (path === '/api/confluence/search-advanced') {
        return handleConfluenceSearchAdvanced(request, env);
      }

      if (path === '/api/confluence/evidence-bundle') {
        return handleConfluenceEvidenceBundle(request, env);
      }

      const confluencePageChunkMatch = path.match(/^\/api\/confluence\/page\/([^/]+)\/chunk$/);
      if (confluencePageChunkMatch) {
        return handleConfluencePageChunk(request, env, confluencePageChunkMatch[1]);
      }

      const confluencePageMatch = path.match(/^\/api\/confluence\/page\/([^/]+)$/);
      if (confluencePageMatch) {
        return handleConfluencePage(request, env, confluencePageMatch[1]);
      }

      const confluenceChildrenMatch = path.match(/^\/api\/confluence\/children\/([^/]+)$/);
      if (confluenceChildrenMatch) {
        return handleConfluenceChildren(request, env, confluenceChildrenMatch[1]);
      }

      if (path === '/api/jira/boards') {
        return handleJiraBoards(request, env);
      }

      const boardSprintsMatch = path.match(/^\/api\/jira\/board\/([^/]+)\/sprints$/);
      if (boardSprintsMatch) {
        return handleBoardSprints(request, env, boardSprintsMatch[1]);
      }

      const sprintIssuesMatch = path.match(/^\/api\/jira\/sprint\/([^/]+)\/issues$/);
      if (sprintIssuesMatch) {
        return handleSprintIssues(request, env, sprintIssuesMatch[1]);
      }

      const issueCommentsMatch = path.match(/^\/api\/jira\/issue\/([^/]+)\/comments$/);
      if (issueCommentsMatch) {
        return handleIssueComments(request, env, issueCommentsMatch[1]);
      }

      const issueDetailMatch = path.match(/^\/api\/jira\/issue\/([^/]+)$/);
      if (issueDetailMatch) {
        return handleIssueDetail(request, env, issueDetailMatch[1]);
      }

      if (path === '/api/jira/fields') {
        return handleJiraFields(request, env);
      }

      return notFound();
    } catch (error) {
      return internalError();
    }
  },
};
