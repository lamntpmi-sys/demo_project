# Deployment Guide (Code-Aligned)

## 1) Install dependencies

```bash
npm install
```

## 2) Authenticate Wrangler

```bash
npx wrangler login
```

## 3) Configure secrets

```bash
npx wrangler secret put ATLASSIAN_EMAIL
npx wrangler secret put ATLASSIAN_API_TOKEN
npx wrangler secret put GPT_ACTION_SECRET
```

## 3.1) Prepare environment template files

Before the first local run or reconstruction pass, create the environment template files so the project is ready to configure without extra prompting.

Required artifacts:

- .dev.vars.example
- .env.example

If local development uses a checked-out env file, also create:

- .dev.vars

These files must include GPT_ACTION_SECRET and the other required variables listed below.

Template values:

- ATLASSIAN_BASE_URL={{ATLASSIAN_BASE_URL}}
- CONFLUENCE_SPACE_KEY={{CONFLUENCE_SPACE_KEY}}
- JIRA_PROJECT_KEY_OR_ID={{JIRA_PROJECT_KEY_OR_ID}}
- ATLASSIAN_EMAIL
- ATLASSIAN_API_TOKEN
- GPT_ACTION_SECRET

If GPT_ACTION_SECRET does not exist yet, generate it first, write it into the template file, then use the same value for wrangler secret storage.

## 4) Local run

```bash
npm run dev
```

Optional local env vars can be supplied via `.dev.vars`.

Expected vars/secrets:

- ATLASSIAN_BASE_URL={{ATLASSIAN_BASE_URL}}
- CONFLUENCE_SPACE_KEY={{CONFLUENCE_SPACE_KEY}}
- JIRA_PROJECT_KEY_OR_ID={{JIRA_PROJECT_KEY_OR_ID}}
- ATLASSIAN_EMAIL
- ATLASSIAN_API_TOKEN
- GPT_ACTION_SECRET

The reconstruction flow must not wait until deployment time to discover GPT_ACTION_SECRET. The env template should already exist by this stage.

## 5) Smoke checks

```bash
curl -H "x-gpt-action-secret: <secret>" "http://localhost:8787/api/health"
curl -H "x-gpt-action-secret: <secret>" "http://localhost:8787/api/confluence/search?cql=type%20%3D%20page&limit=3"
curl -H "x-gpt-action-secret: <secret>" "http://localhost:8787/api/confluence/page/<id>?maxBodyChars=5000"
```

## 6) Deploy

```bash
npm run deploy
```

## 7) Configure Custom GPT Actions

- Use schema: openapi/custom-gpt-action-for-confluence.yaml
- Auth type: API Key (custom header)
- Header: x-gpt-action-secret
- Value: same as GPT_ACTION_SECRET

Keep the Custom GPT auth value synchronized with the local env template and Wrangler secret value.

## 8) Post-deploy checks

Run health + one Confluence + one Jira route against deployed URL.



