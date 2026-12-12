// The one file that talks to Jira: it files a "Report a problem" as a request in Kyle's Jira
// Customer Service Management, through the Jira Service Management REST API.
//
// Where it goes: kylepace.atlassian.net, the Recipe Aha! service project (AHA, service desk 1),
// request type "Submit a request or incident" (1), whose fields are a summary and details.
// The account is the one whose API token is in the Worker secrets JIRA_EMAIL and
// JIRA_API_TOKEN (set in Cloudflare, never in Git or the app). Change the project or request
// type here only.
//
// With an email, the reporter is made a customer of the service desk and the request is
// raised for them, so Kyle's replies in CSM reach their inbox. If any of that fails (an
// address Jira won't take, a customer it can't find), the request is raised by Kyle's
// account instead, with the address in the details, so a report is never lost over it.

export const JIRA = {
  site: 'https://kylepace.atlassian.net',
  serviceDeskId: '1',
  requestTypeId: '1',
};

const TIMEOUT = 8000;

function auth(email, token) {
  return `Basic ${btoa(`${email}:${token}`)}`;
}

async function call(fetcher, path, { email, token, body, method = 'POST', experimental = false }) {
  const res = await fetcher(`${JIRA.site}${path}`, {
    method,
    headers: {
      authorization: auth(email, token),
      accept: 'application/json',
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(experimental ? { 'X-ExperimentalApi': 'opt-in' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(TIMEOUT),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {}
  return { ok: res.ok, status: res.status, data };
}

/** The reporter's Jira account id, making them a customer of the service desk if need be. */
async function customerFor(fetcher, address, creds) {
  const made = await call(fetcher, '/rest/servicedeskapi/customer', {
    ...creds,
    body: { email: address, displayName: address.split('@')[0] },
    experimental: true,
  });
  let id = made.ok ? made.data?.accountId : '';
  if (!id) {
    // Already a customer: find them on this service desk.
    const found = await call(fetcher, `/rest/servicedeskapi/servicedesk/${JIRA.serviceDeskId}/customer?query=${encodeURIComponent(address)}`, {
      ...creds,
      method: 'GET',
      experimental: true,
    });
    id = found.data?.values?.find((c) => (c.emailAddress || '').toLowerCase() === address)?.accountId || '';
    if (id) return id;
  }
  if (!id) return '';
  // Adding them to the service desk can fail harmlessly (already there); raising still works.
  await call(fetcher, `/rest/servicedeskapi/servicedesk/${JIRA.serviceDeskId}/customer`, {
    ...creds,
    body: { accountIds: [id] },
    experimental: true,
  }).catch(() => {});
  return id;
}

/**
 * File the request. Returns { ok: true, key } or { ok: false, reason } with a short reason
 * ("http_401", "timeout", "network"), never the report's words.
 */
export async function fileRequest({ summary, description, email: replyTo }, { email, token, fetcher = fetch }) {
  const creds = { email, token };
  const body = {
    serviceDeskId: JIRA.serviceDeskId,
    requestTypeId: JIRA.requestTypeId,
    requestFieldValues: { summary, description },
  };
  try {
    let onBehalf = '';
    if (replyTo) onBehalf = await customerFor(fetcher, replyTo, creds).catch(() => '');
    let res = await call(fetcher, '/rest/servicedeskapi/request', { ...creds, body: onBehalf ? { ...body, raiseOnBehalfOf: onBehalf } : body });
    // Raising it for the customer failed: raise it as ourselves, with the address in the details.
    if (!res.ok && onBehalf) res = await call(fetcher, '/rest/servicedeskapi/request', { ...creds, body });
    if (!res.ok) return { ok: false, reason: `http_${res.status}` };
    return { ok: true, key: res.data?.issueKey || '' };
  } catch (err) {
    return { ok: false, reason: err?.name === 'TimeoutError' || err?.name === 'AbortError' ? 'timeout' : 'network' };
  }
}
