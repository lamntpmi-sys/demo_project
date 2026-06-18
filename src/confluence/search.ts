import { Env } from '../types';
import { atlassianGet, readJsonSafe } from '../utils/http';
import { normalizeConfluenceSearch } from './normalize';

const TRUE_VALUES = ['1', 'true', 'yes', 'y', 'on'];
const FALSE_VALUES = ['0', 'false', 'no', 'n', 'off'];
const MAX_SEARCH_LIMIT = 100;
const MAX_START = 10000;

export function parsePositiveInt(value: string | null, fallback: number, max = Infinity): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return Math.min(parsed, max);
}

export function parseBoolean(value: string | null, fallback: boolean): boolean {
  if (value === null) {
    return fallback;
  }

  const normalized = value.toLowerCase();
  if (TRUE_VALUES.includes(normalized)) {
    return true;
  }

  if (FALSE_VALUES.includes(normalized)) {
    return false;
  }

  return fallback;
}

export function hasCqlSpaceFilter(cql: string): boolean {
  return /\bspace\s*=\s*[^\s]+/i.test(cql);
}

export function enforceConfluenceSpace(cql: string, spaceKey: string): string {
  const normalizedSpaceKey = String(spaceKey).trim();
  if (!normalizedSpaceKey) {
    return cql;
  }

  const baseClause = `space = "${normalizedSpaceKey}"`;
  if (!cql.trim()) {
    return `${baseClause} and type = page`;
  }

  if (hasCqlSpaceFilter(cql)) {
    return cql.replace(/\bspace\s*=\s*[^\s]+/gi, baseClause);
  }

  return `${cql} and ${baseClause}`;
}

export function buildSearchQueries(keyword: string): string[] {
  const trimmed = String(keyword).trim();
  if (!trimmed) {
    return [];
  }

  const groups = [
    ['lịch hẹn', 'appointment', 'booking', 'visit', 'consultation'],
    ['trạng thái', 'status', 'state'],
    ['khách hàng', 'bệnh nhân', 'customer', 'patient'],
    ['bác sĩ', 'doctor', 'clinician'],
    ['thanh toán', 'payment', 'billing'],
    ['đơn thuốc', 'prescription', 'medication'],
    ['hồ sơ', 'record', 'profile'],
    ['quy trình', 'workflow', 'process'],
  ];

  const terms = new Set<string>();
  for (const group of groups) {
    if (group.some((term) => term.toLowerCase() === trimmed.toLowerCase())) {
      group.forEach((term) => terms.add(term));
    }
  }

  if (terms.size === 0) {
    terms.add(trimmed);
  }

  const queries = Array.from(terms).flatMap((term) => [
    `text ~ "${term}"`,
    `title ~ "${term}"`,
  ]);

  return Array.from(new Set(queries));
}

export async function fetchNormalizedConfluenceSearch(env: Env, cql: string, limit: number, start: number) {
  const q = new URLSearchParams({
    cql: enforceConfluenceSpace(cql, env.CONFLUENCE_SPACE_KEY),
    limit: String(limit),
    start: String(start),
  });

  const response = await atlassianGet(env, '/wiki/rest/api/search', q);
  const raw = await readJsonSafe(response);

  if (!response.ok) {
    const error = raw as any;
    throw {
      code: 'CONFLUENCE_SEARCH_FAILED',
      status: response.status,
      details: error,
    };
  }

  return { ...normalizeConfluenceSearch(raw), raw };
}

export async function searchConfluenceByKeyword(env: Env, keyword: string, limit: number, start = 0) {
  const queries = buildSearchQueries(keyword);
  const records = new Map<string, { page: any; score: number; matchedQueries: string[] }>();
  let rawSize = 0;

  await Promise.all(
    queries.map(async (query) => {
      const { pages, raw } = await fetchNormalizedConfluenceSearch(env, query, Math.max(limit, 10), start);
      rawSize += pages.length;
      pages.forEach((page) => {
        const existing = records.get(page.id);
        if (!existing) {
          records.set(page.id, { page, score: 1, matchedQueries: [query] });
          return;
        }

        existing.score += 1;
        if (!existing.matchedQueries.includes(query)) {
          existing.matchedQueries.push(query);
        }
      });
    })
  );

  const pages = Array.from(records.values())
    .map((entry) => ({ ...entry.page, score: entry.score, matchedQueries: entry.matchedQueries }))
    .sort((a, b) => {
      if (a.score !== b.score) {
        return b.score - a.score;
      }
      return a.title.localeCompare(b.title);
    })
    .slice(0, limit);

  return { keyword, queries, pages, rawSize };
}
