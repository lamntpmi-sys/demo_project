export type Env = {
  ATLASSIAN_BASE_URL: string;
  CONFLUENCE_SPACE_KEY: string;
  JIRA_PROJECT_KEY_OR_ID: string;
  ATLASSIAN_EMAIL: string;
  ATLASSIAN_API_TOKEN: string;
  GPT_ACTION_SECRET: string;
};

export type ApiError = {
  code: string;
  message: string;
  details?: Record<string, unknown>;
};

export type ResponseEnvelope<T = unknown> = {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
};

export type ErrorEnvelope = {
  success: false;
  error: ApiError;
};
