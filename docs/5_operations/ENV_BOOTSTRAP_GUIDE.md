# Environment Bootstrap Guide

This guide defines how Copilot must create and synchronize environment files during project reconstruction.

## 1) Required environment artifacts

The generated project must include a ready-to-edit environment template at minimum:

- .dev.vars.example
- .env.example

If the reconstruction flow creates a local runtime file, it must also create:

- .dev.vars

Any of these files must list the variables required by the Worker, including:

- ATLASSIAN_BASE_URL
- CONFLUENCE_SPACE_KEY
- JIRA_PROJECT_KEY_OR_ID
- ATLASSIAN_EMAIL
- ATLASSIAN_API_TOKEN
- GPT_ACTION_SECRET

## 2) Generation rule for GPT_ACTION_SECRET

During scaffold time, Copilot must not wait for a later manual deploy prompt to discover the secret.

It must:

1. Generate GPT_ACTION_SECRET early in the reconstruction flow.
2. Write the same value into the local env file(s) it creates.
3. Keep the value consistent across all environment artifacts.
4. Document where the secret is stored and how it is reused.

Recommended behavior:

- If a secret value already exists in a project env file, reuse it.
- If no secret exists, generate a new strong secret and write it to the env file immediately.
- When the project uses Wrangler secrets, sync the same value into wrangler secret storage as part of the setup flow.

## 3) Required file content pattern

Environment template files must show clear placeholders or example values for all variables, and must not omit GPT_ACTION_SECRET.

All non-generated environment defaults must come from docs/0_agent/PROJECT_VARIABLE_REGISTRY.md.

Suggested pattern:

```dotenv
ATLASSIAN_BASE_URL={{ATLASSIAN_BASE_URL}}
CONFLUENCE_SPACE_KEY={{CONFLUENCE_SPACE_KEY}}
JIRA_PROJECT_KEY_OR_ID={{JIRA_PROJECT_KEY_OR_ID}}
ATLASSIAN_EMAIL={{ATLASSIAN_EMAIL}}
ATLASSIAN_API_TOKEN={{ATLASSIAN_API_TOKEN}}
GPT_ACTION_SECRET=replace-with-generated-secret
```

Rules for generated source code:

- The generated `.env.example`, `.dev.vars.example`, and `.dev.vars` (if created) must copy ATLASSIAN_BASE_URL, CONFLUENCE_SPACE_KEY, JIRA_PROJECT_KEY_OR_ID, ATLASSIAN_EMAIL, and ATLASSIAN_API_TOKEN from registry tokens.
- GPT_ACTION_SECRET must be generated during scaffold and written into the env file used for local runtime.
- The generated GPT_ACTION_SECRET must be synchronized with the deployment secret workflow.

## 4) Sync rule between files and runtime

Copilot must keep these values aligned:

- environment file used for local development
- Wrangler secret value
- Custom GPT API key value in docs

If one value changes, the docs and templates must be updated in the same reconstruction pass.

## 5) Required reconstruction behavior

When rebuilding the project from docs, Copilot must:

1. Create the environment template before running tests.
2. Fill in defaults that are safe to expose in a template.
3. Preserve secret-bearing values only in the local env file or secret store, not in public documentation.
4. Mention the required env files in the deployment guide and in the reconstruction prompt.

## 6) Verification checklist

- Env template file exists.
- GPT_ACTION_SECRET is present in the template.
- Secret value is synchronized into the runtime secret path.
- Deployment docs mention how to populate and keep the values in sync.



