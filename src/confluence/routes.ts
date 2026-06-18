import { Env } from '../types';
import { atlassianGet, readJsonSafe } from '../utils/http';
import { jsonError, jsonOk } from '../utils/response';
import {
  DEFAULT_BUNDLE_MAX_BODY_CHARS,
  DEFAULT_BUNDLE_TOTAL_BODY_CHARS,
  DEFAULT_PAGE_CHUNK_SIZE,
  DEFAULT_PAGE_MAX_BODY_CHARS,
  MAX_PAGE_MAX_BODY_CHARS,
  MAX_BUNDLE_MAX_BODY_CHARS,
  MAX_BUNDLE_TOTAL_BODY_CHARS,
  MAX_PAGE_CHUNK_SIZE,
  normalizeConfluencePage,
  truncateText,
  buildConfluencePageChunkPlan,
  chunkText,
} from './normalize';
import { enforceConfluenceSpace, fetchNormalizedConfluenceSearch, parseBoolean, parsePositiveInt, searchConfluenceByKeyword } from './search';

const MAX_LIMIT = 100;
const MAX_START = 10000;
const MAX_BUNDLE_LIMIT = 10;

function toErrorResponse(error: any): Response {
  if (error?.code && error?.status) {
    return jsonError(error.code, 'Confluence upstream request failed', error.status, error.details);
  }

  return jsonError('INTERNAL_ERROR', 'Unexpected Confluence error', 500, { message: String(error?.message ?? 'Unknown') });
}

export async function handleConfluenceSearch(request: Request, env: Env): Promise<Response> {
  try {
    const url = new URL(request.url);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 10, MAX_LIMIT);
    const start = parsePositiveInt(url.searchParams.get('start'), 0, MAX_START);
    const cql = url.searchParams.get('cql') ?? '';
    const { pages, rawSize } = await fetchNormalizedConfluenceSearch(env, cql, limit, start);

    return jsonOk({ pages, rawSize, start, limit });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleConfluenceSearchAdvanced(request: Request, env: Env): Promise<Response> {
  try {
    const url = new URL(request.url);
    const keyword = url.searchParams.get('keyword') ?? '';
    if (!keyword.trim()) {
      return jsonError('MISSING_KEYWORD', 'Query parameter keyword is required', 400);
    }
    const limit = parsePositiveInt(url.searchParams.get('limit'), 10, 25);
    const start = parsePositiveInt(url.searchParams.get('start'), 0, MAX_START);
    const result = await searchConfluenceByKeyword(env, keyword, limit, start);
    return jsonOk(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}

function parseBundleLimits(url: URL) {
  const maxBodyChars = parsePositiveInt(url.searchParams.get('maxBodyChars'), DEFAULT_BUNDLE_MAX_BODY_CHARS, MAX_BUNDLE_MAX_BODY_CHARS);
  const totalBodyChars = parsePositiveInt(url.searchParams.get('totalBodyChars'), DEFAULT_BUNDLE_TOTAL_BODY_CHARS, MAX_BUNDLE_TOTAL_BODY_CHARS);
  const limit = parsePositiveInt(url.searchParams.get('limit'), 5, MAX_BUNDLE_LIMIT);
  return { maxBodyChars, totalBodyChars, limit };
}

async function fetchPageById(env: Env, pageId: string) {
  const result = await atlassianGet(
    env,
    `/wiki/rest/api/content/${pageId}`,
    new URLSearchParams({ expand: 'body.storage,version,space,ancestors' })
  );

  const raw = await readJsonSafe(result);
  if (!result.ok) {
    throw { code: 'CONFLUENCE_PAGE_FAILED', status: result.status, details: raw };
  }

  return raw;
}

export async function handleConfluenceEvidenceBundle(request: Request, env: Env): Promise<Response> {
  try {
    const url = new URL(request.url);
    const keyword = url.searchParams.get('keyword') ?? '';
    if (!keyword.trim()) {
      return jsonError('MISSING_KEYWORD', 'Query parameter keyword is required', 400);
    }

    const limit = parsePositiveInt(url.searchParams.get('limit'), 5, 10);
    const includeBody = parseBoolean(url.searchParams.get('includeBody'), true);
    const { maxBodyChars, totalBodyChars } = parseBundleLimits(url);

    const { pages: searchPages, queries } = await searchConfluenceByKeyword(env, keyword, limit);
    const pages = [];
    let remainingBudget = totalBodyChars;

    for (const page of searchPages) {
      try {
        const rawPage = await fetchPageById(env, page.id);
        const normalized = normalizeConfluencePage(rawPage, {
          includeBody,
          maxBodyChars: Math.min(maxBodyChars, remainingBudget),
        });

        if (normalized.bodyTruncated && normalized.bodyStorage) {
          normalized.retrievalMessage = 'Page body exceeded the per-page budget and was truncated. Fetch chunks via getConfluencePageChunk to reconstruct the full text.';
          normalized.retrievalPlan = buildConfluencePageChunkPlan(page.id, normalized.bodyOriginalLength, DEFAULT_PAGE_CHUNK_SIZE);
        }

        pages.push({
          ...normalized,
          score: page.score,
          matchedQueries: page.matchedQueries,
        });

        remainingBudget -= Math.min(maxBodyChars, normalized.bodyOriginalLength);
        if (remainingBudget <= 0) {
          break;
        }
      } catch (err) {
        pages.push({ id: page.id, error: { status: (err as any).status ?? 500, details: (err as any).details ?? err } });
      }
    }

    return jsonOk({ keyword, queries, pages, totalBodyChars, maxBodyChars });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleConfluencePage(request: Request, env: Env, pageId: string): Promise<Response> {
  try {
    if (!pageId) {
      return jsonError('MISSING_PAGE_ID', 'Page id is required', 400);
    }

    const url = new URL(request.url);
    const includeBody = parseBoolean(url.searchParams.get('includeBody'), true);
    const maxBodyChars = parsePositiveInt(url.searchParams.get('maxBodyChars'), DEFAULT_PAGE_MAX_BODY_CHARS, MAX_PAGE_MAX_BODY_CHARS);
    const rawPage = await fetchPageById(env, pageId);
    const normalized = normalizeConfluencePage(rawPage, { includeBody, maxBodyChars });

    if (normalized.bodyTruncated && normalized.bodyStorage) {
      normalized.retrievalMessage = 'Page body exceeded the maxBodyChars budget and was truncated. Fetch chunks via getConfluencePageChunk to reconstruct the full text.';
      normalized.retrievalPlan = buildConfluencePageChunkPlan(pageId, normalized.bodyOriginalLength, DEFAULT_PAGE_CHUNK_SIZE);
    }

    return jsonOk(normalized);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleConfluencePageChunk(request: Request, env: Env, pageId: string): Promise<Response> {
  try {
    if (!pageId) {
      return jsonError('MISSING_PAGE_ID', 'Page id is required', 400);
    }

    const url = new URL(request.url);
    const requestedChunkIndex = parsePositiveInt(url.searchParams.get('chunkIndex'), 1, 1000);
    const chunkSize = parsePositiveInt(url.searchParams.get('chunkSize'), DEFAULT_PAGE_CHUNK_SIZE, MAX_PAGE_CHUNK_SIZE);
    const rawPage = await fetchPageById(env, pageId);
    const body = String(rawPage?.body?.storage?.value ?? '');
    const totalChunks = Math.max(1, Math.ceil(body.length / Math.max(1, chunkSize)));

    if (requestedChunkIndex > totalChunks) {
      return jsonError('INVALID_CHUNK_INDEX', 'chunkIndex is out of range', 400, {
        requested: requestedChunkIndex,
        totalChunks,
      });
    }

    const chunk = chunkText(body, requestedChunkIndex, chunkSize);

    return jsonOk({
      pageId,
      pageTitle: String(rawPage.title ?? ''),
      spaceKey: String(rawPage.space?.key ?? ''),
      spaceName: String(rawPage.space?.name ?? ''),
      totalChars: chunk.totalChars,
      chunkIndex: chunk.chunkIndex,
      chunkSize: chunk.chunkSize,
      totalChunks: chunk.totalChunks,
      startChar: chunk.startChar,
      endChar: chunk.endChar,
      hasNextChunk: chunk.hasNextChunk,
      bodyChunk: chunk.bodyChunk,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleConfluenceChildren(request: Request, env: Env, pageId: string): Promise<Response> {
  try {
    if (!pageId) {
      return jsonError('MISSING_PAGE_ID', 'Page id is required', 400);
    }

    const url = new URL(request.url);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 25, MAX_LIMIT);
    const start = parsePositiveInt(url.searchParams.get('start'), 0, MAX_START);
    const expand = url.searchParams.get('expand') ?? 'space,version';

    const response = await atlassianGet(
      env,
      `/wiki/rest/api/content/${pageId}/child/page`,
      new URLSearchParams({ limit: String(limit), start: String(start), expand })
    );

    const raw = await readJsonSafe(response);
    if (!response.ok) {
      throw { code: 'CONFLUENCE_CHILDREN_FAILED', status: response.status, details: raw };
    }

    const pages = Array.isArray(raw.results)
      ? raw.results.map((item: any) => ({
          id: String(item.id ?? ''),
          title: String(item.title ?? ''),
          type: String(item.type ?? ''),
          status: String(item.status ?? ''),
          spaceKey: String(item.space?.key ?? ''),
          spaceName: String(item.space?.name ?? ''),
          webUrl: String(item._links?.webui ?? ''),
        }))
      : [];

    return jsonOk({ pages, start, limit, expand });
  } catch (error) {
    return toErrorResponse(error);
  }
}
