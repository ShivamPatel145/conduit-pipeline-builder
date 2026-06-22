// Thin client for the FastAPI backend. One place for the base URL, headers and
// error shape so components don't deal with transport details.

// CRA inlines REACT_APP_* at build time; defaults to the local dev server.
export const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000';

// Thrown for any non-2xx response or transport failure, with a readable message.
export class ApiError extends Error {
  constructor(message, { status, cause } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.cause = cause;
  }
}

// POST the pipeline to /pipelines/parse and return { num_nodes, num_edges, is_dag }.
export async function parsePipeline(pipeline, opts = {}) {
  const url = `${API_BASE_URL}/pipelines/parse`;

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pipeline),
      signal: opts.signal,
    });
  } catch (err) {
    // Network-level failure: backend down, CORS, offline, etc.
    throw new ApiError(
      `Could not reach the pipeline service at ${API_BASE_URL}. Is the backend running?`,
      { cause: err },
    );
  }

  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      detail = body?.detail ? ` — ${body.detail}` : '';
    } catch {
      /* response had no JSON body */
    }
    throw new ApiError(`The pipeline service responded with ${response.status}${detail}.`, {
      status: response.status,
    });
  }

  // A 2xx with a non-JSON body (empty response, an HTML proxy/CORS page) would
  // otherwise throw a raw SyntaxError that callers can't distinguish from a
  // network failure — wrap it as an ApiError so the message stays meaningful.
  try {
    return await response.json();
  } catch (err) {
    throw new ApiError('The pipeline service returned a malformed response.', {
      status: response.status,
      cause: err,
    });
  }
}
