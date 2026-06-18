import { describe, expect, it } from 'vitest';
import { truncateText, chunkText, buildConfluencePageChunkPlan } from '../src/confluence/normalize';

describe('confluence normalization', () => {
  it('truncates text when exceeding max chars', () => {
    const input = 'a'.repeat(10);
    const result = truncateText(input, 5);
    expect(result.truncated).toBe(true);
    expect(result.originalLength).toBe(10);
    expect(result.text).toContain('...[truncated]');
  });

  it('keeps text when within limit', () => {
    const input = 'hello';
    const result = truncateText(input, 10);
    expect(result.truncated).toBe(false);
    expect(result.text).toBe(input);
  });

  it('generates chunk plan with 1-based indexes', () => {
    const plan = buildConfluencePageChunkPlan('123', 65000, 30000);
    expect(plan.calls[0].chunkIndex).toBe(1);
    expect(plan.calls.length).toBe(3);
  });

  it('computes chunk metadata correctly', () => {
    const chunk = chunkText('a'.repeat(65000), 2, 30000);
    expect(chunk.chunkIndex).toBe(2);
    expect(chunk.totalChunks).toBe(3);
    expect(chunk.bodyChunk.length).toBe(30000);
  });
});
