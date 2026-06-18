# Instructor Runbook (90 Minutes)

This runbook helps instructors run a docs-only reconstruction workshop with deterministic outcomes.

## 0) Materials to prepare (before class)

Required docs:
- docs/6_reconstruction/MASTER_EXECUTION_PROMPT.md
- docs/6_reconstruction/RECONSTRUCTION_SPEC.md
- docs/6_reconstruction/SOURCE_OPENAPI_PARITY_MATRIX.md
- docs/6_reconstruction/ACCEPTANCE_CHECKLIST.md
- docs/6_reconstruction/FAIL_IF_MISSING_RULES.md

Required learner tooling:
- Node.js + npm
- VS Code with GitHub Copilot Chat enabled

## 1) 90-minute timeline

0-10 min: Context and constraints
- Explain objective: rebuild runtime from docs only.
- Explain hard constraints: no placeholder, no TODO, parity required.
- Explain acceptance gate: tests + typecheck + fail rules.

10-15 min: Setup check
- Learners open project workspace.
- Verify npm works:

```bash
npm -v
node -v
```

15-35 min: First generation pass
- Learners copy prompt from MASTER_EXECUTION_PROMPT.md into Copilot Chat.
- Learners let Copilot generate full project artifacts.

35-50 min: Mandatory validation loop
- Learners run:

```bash
npm install
npm test
npm run -s typecheck
```

- If any failure appears, learners must iteratively fix until both pass.

50-70 min: Parity review (instructor-led)
- Review with ACCEPTANCE_CHECKLIST.md section by section.
- Apply FAIL_IF_MISSING_RULES.md immediately for hard fail conditions.

70-85 min: Recovery and hardening
- Focus on common drift categories:
  - missing x-gpt-action-secret enforcement
  - missing response envelope consistency
  - payload-large behavior missing retrievalPlan or chunk logic
  - OpenAPI operationId/field drift

85-90 min: Submission and scoring
- Learners submit:
  1) folder tree
  2) runtime endpoint list
  3) test and typecheck results
  4) list of docs used as source of truth

## 2) Instructor command sheet

Use these checks quickly on learner machines:

```bash
npm test
npm run -s typecheck
```

Optional manual smoke checks:

```bash
curl -H "x-gpt-action-secret: <secret>" "https://<worker>/api/health"
curl -H "x-gpt-action-secret: <secret>" "https://<worker>/api/confluence/search-advanced?keyword=appointment&limit=3"
curl -H "x-gpt-action-secret: <secret>" "https://<worker>/api/confluence/evidence-bundle?keyword=manager&limit=2"
curl -H "x-gpt-action-secret: <secret>" "https://<worker>/api/jira/boards"
```

## 3) Fast triage map (what to check first)

1. Auth + method policy
- Enforce secret header before upstream calls.
- GET-only policy; OPTIONS 204 allowed.

2. Envelope contract
- All responses follow success/error envelope contract.

3. Confluence payload-large flow
- bodyTruncated and bodyOriginalLength are present.
- retrievalMessage and retrievalPlan exist for truncated page.
- chunk endpoint exists with 1-based chunkIndex and INVALID_CHUNK_INDEX handling.

4. Jira aggregation flow
- issue comments endpoint aggregates pagination.

5. OpenAPI parity
- operationIds, defaults, caps, and retrieval fields match runtime.

6. Build health
- tests pass
- typecheck passes

## 4) Scoring rubric (quick)

- 90-100: Full parity, tests pass, no hard-fail issues.
- 70-89: Runnable with minor drift, no critical security/contract gaps.
- <70: Any hard fail condition or compile/test failure.

## 5) Classroom operating rules

- If hard fail appears: stop feature additions, fix hard fail first.
- If tests/typecheck fail: no submission accepted.
- If docs conflict is suspected: SOURCE_OPENAPI_PARITY_MATRIX.md is highest priority, then FUNCTION_REFERENCE.md.

## 6) Deliverables format for learners

Learners should submit exactly:
1. Created project tree
2. Runtime endpoints implemented
3. npm test and npm run -s typecheck outcomes
4. Source docs used for reconstruction decisions
