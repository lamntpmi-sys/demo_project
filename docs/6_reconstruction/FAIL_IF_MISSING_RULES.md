# FAIL_IF_MISSING_RULES

These are hard fail conditions for learner reconstructions.

## Immediate fail conditions

1. Missing auth gate
- x-gpt-action-secret is not validated before upstream Atlassian calls.

2. Wrong envelope contract
- Any endpoint returns raw payload without `{ success, data/meta }` or `{ success:false, error }`.

3. Missing Confluence space enforcement
- Search does not force `CONFLUENCE_SPACE_KEY` ({{CONFLUENCE_SPACE_KEY}}).

4. Missing payload-large flow
- No truncation metadata (`bodyTruncated`, `bodyOriginalLength`), or
- No retrievalPlan for truncated pages, or
- No chunk endpoint.

5. Wrong chunk semantics
- chunkIndex is not 1-based, or
- INVALID_CHUNK_INDEX branch is missing.

6. Missing Jira comment aggregation
- `/api/jira/issue/{issueIdOrKey}/comments` does not aggregate pagination.

7. OpenAPI drift
- operationIds do not match runtime behavior.
- schema omits key fields for retrievalPlan/chunk.

8. Method policy drift
- Non-GET methods are accepted (except OPTIONS preflight).

9. Compile/test failure
- `npm run -s typecheck` fails, or
- tests fail.

10. Missing env bootstrap artifacts
- `.dev.vars.example` / `.env.example` are not created, or
- `GPT_ACTION_SECRET` is not present in the env bootstrap flow, or
- the generated secret is not synchronized with the deployment secret workflow.

11. Tenant-specific hardcoding drift
- Generated docs/config/source hardcode tenant-specific Atlassian domain, Jira project key/id, Confluence space key, email, or token placeholders outside registry policy.
- Generated env files do not copy non-generated defaults from registry values.

## Soft fail (must fix before acceptance)

- Default values or caps differ from parity docs.
- Error codes/messages differ from contract docs.
- Docs and source are inconsistent.
- OpenAPI docs are present but lack detailed parameter, response, or component coverage.
- Artifacts cannot be adapted to another tenant by editing only registry values.

## Enforcement order

When reviewing learner output, check in this order:
1. Runtime auth + method policy.
2. Envelope contract.
3. Confluence payload-large flow.
4. Jira aggregation flow.
5. OpenAPI parity.
6. Test/typecheck pass.

If any immediate fail condition is hit, mark submission as not accepted.
