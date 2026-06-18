import { Env } from '../types';

export const DEFAULT_PAGE_MAX_BODY_CHARS = 45000;
export const MAX_PAGE_MAX_BODY_CHARS = 120000;
export const DEFAULT_PAGE_CHUNK_SIZE = 30000;
export const MAX_PAGE_CHUNK_SIZE = 50000;
export const DEFAULT_BUNDLE_MAX_BODY_CHARS = 18000;
export const MAX_BUNDLE_MAX_BODY_CHARS = 50000;
export const DEFAULT_BUNDLE_TOTAL_BODY_CHARS = 90000;
export const MAX_BUNDLE_TOTAL_BODY_CHARS = 180000;

export type ConfluencePage = {
  id: string;
  title: string;
  type: string;
  status: string;
  space: { key: string; name: string };
  version: { number: number };
  ancestors: Array<{ id: string; title: string }>;
  bodyStorage?: string;
  bodyRepresentation?: string;
  bodyTruncated: boolean;
  bodyOriginalLength: number;
  webUrl: string;
  retrievalMessage?: string;
  retrievalPlan?: RetrievalPlan;
};

export type RetrievalPlanCall = {
  chunkIndex: number;
  endpoint: string;
  requiredParams: Record<string, unknown>;
};

export type RetrievalPlan = {
  operationId: 'getConfluencePageChunk';
  endpoint: string;
  instructions: string;
  calls: RetrievalPlanCall[];
};

export type ChunkResult = {
  pageId: string;
  pageTitle: string;
  totalChars: number;
  chunkIndex: number;
  chunkSize: number;
  totalChunks: number;
  startChar: number;
  endChar: number;
  hasNextChunk: boolean;
  bodyChunk: string;
};

export type NormalizedSearchPage = {
  id: string;
  title: string;
  type: string;
  status: string;
  spaceKey: string;
  spaceName: string;
  webUrl: string;
  score?: number;
  matchedQueries?: string[];
};

export function truncateText(value: string, maxChars: number): {
  text: string;
  truncated: boolean;
  originalLength: number;
} {
  const originalLength = value.length;
  if (maxChars <= 0 || value.length <= maxChars) {
    return { text: value, truncated: false, originalLength };
  }

  const truncatedText = `${value.slice(0, maxChars)}\n...[truncated]`;
  return { text: truncatedText, truncated: true, originalLength };
}

export function getConfluenceBodyStorage(raw: any): string {
  return raw?.body?.storage?.value ?? '';
}

export function chunkText(value: string, chunkIndex: number, chunkSize: number): ChunkResult {
  const normalizedSize = Math.max(1, chunkSize);
  const totalChars = value.length;
  const totalChunks = Math.max(1, Math.ceil(totalChars / normalizedSize));
  const index = Math.max(1, Math.min(chunkIndex, totalChunks));
  const startChar = (index - 1) * normalizedSize;
  const endChar = Math.min(totalChars, index * normalizedSize);
  const bodyChunk = value.slice(startChar, endChar);

  return {
    pageId: '',
    pageTitle: '',
    totalChars,
    chunkIndex: index,
    chunkSize: normalizedSize,
    totalChunks,
    startChar,
    endChar,
    hasNextChunk: index < totalChunks,
    bodyChunk,
  };
}

export function buildConfluencePageChunkPlan(pageId: string, totalBodyChars: number, chunkSize: number): RetrievalPlan {
  const totalChunks = Math.max(1, Math.ceil(totalBodyChars / Math.max(1, chunkSize)));
  const calls = Array.from({ length: totalChunks }, (_, index) => ({
    chunkIndex: index + 1,
    endpoint: `/api/confluence/page/${pageId}/chunk`,
    requiredParams: {
      id: pageId,
      chunkIndex: index + 1,
      chunkSize,
    },
  }));

  return {
    operationId: 'getConfluencePageChunk',
    endpoint: `/api/confluence/page/${pageId}/chunk`,
    instructions:
      'Read each chunk in order using getConfluencePageChunk. Use the chunkIndex values to reconstruct the full page body before answering.',
    calls,
  };
}

export function normalizeConfluenceSearch(raw: any): { pages: NormalizedSearchPage[]; rawSize: number; start: number; limit: number } {
  const results = Array.isArray(raw.results) ? raw.results : [];
  const pages = results.map((item: any) => ({
    id: String(item.id ?? ''),
    title: String(item.title ?? ''),
    type: String(item.type ?? ''),
    status: String(item.status ?? ''),
    spaceKey: String(item.space?.key ?? ''),
    spaceName: String(item.space?.name ?? ''),
    webUrl: String(item._links?.webui ?? ''),
  }));

  return {
    pages,
    rawSize: Number(raw.size ?? pages.length),
    start: Number(raw.start ?? 0),
    limit: Number(raw.limit ?? pages.length),
  };
}

export function normalizeConfluencePage(raw: any, options?: { includeBody?: boolean; maxBodyChars?: number }): ConfluencePage {
  const includeBody = options?.includeBody ?? true;
  const maxBodyChars = Math.min(
    MAX_PAGE_MAX_BODY_CHARS,
    options?.maxBodyChars && options.maxBodyChars > 0 ? options.maxBodyChars : DEFAULT_PAGE_MAX_BODY_CHARS
  );
  const bodyStorage = includeBody ? getConfluenceBodyStorage(raw) : '';
  const truncatedInfo = truncateText(bodyStorage, maxBodyChars);

  return {
    id: String(raw.id ?? ''),
    title: String(raw.title ?? ''),
    type: String(raw.type ?? ''),
    status: String(raw.status ?? ''),
    space: {
      key: String(raw.space?.key ?? ''),
      name: String(raw.space?.name ?? ''),
    },
    version: { number: Number(raw.version?.number ?? 0) },
    ancestors: Array.isArray(raw.ancestors)
      ? raw.ancestors.map((ancestor: any) => ({ id: String(ancestor.id ?? ''), title: String(ancestor.title ?? '') }))
      : [],
    bodyStorage: includeBody ? truncatedInfo.text : undefined,
    bodyRepresentation: includeBody ? 'storage' : undefined,
    bodyTruncated: truncatedInfo.truncated,
    bodyOriginalLength: truncatedInfo.originalLength,
    webUrl: String(raw._links?.webui ?? ''),
  };
}
