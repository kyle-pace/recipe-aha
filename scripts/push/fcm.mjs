// Sends one message through Firebase Cloud Messaging (HTTP v1), as Grocery Deals and Henwood do.
// Signs in with FCM_ACCESS_TOKEN (GitHub Actions gets a short-lived one through Workload Identity
// Federation, so no key is stored) and FIREBASE_PROJECT_ID.

export const TOPICS = ['weekly', 'new-cooks', 'ideas', 'news', 'test'];

export async function send(message, { token = process.env.FCM_ACCESS_TOKEN, project = process.env.FIREBASE_PROJECT_ID, fetchImpl = fetch } = {}) {
  if (!token || !project) throw new Error('Set FCM_ACCESS_TOKEN and FIREBASE_PROJECT_ID.');
  if (!TOPICS.includes(message.topic)) throw new Error(`Not one of the app's topics: ${message.topic}`);
  const res = await fetchImpl(`https://fcm.googleapis.com/v1/projects/${project}/messages:send`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`FCM said ${res.status}: ${text}`);
  return JSON.parse(text).name;
}

/** A message Kyle writes in the "Send a message" workflow. */
export function handMessage({ kind, title, body, open = '', id = '', test = false, today = new Date() }) {
  const topics = { 'new-cooks': 'new-cooks', ideas: 'ideas', news: 'news' };
  if (!topics[kind]) throw new Error(`Kind must be new-cooks, ideas or news, not ${kind}`);
  if (!title?.trim() || !body?.trim()) throw new Error('A message needs a title and a body.');
  if (open && !/^(creators|browse|watch|new|creator:[a-z0-9-]+|search:.{1,80})$/.test(open)) {
    throw new Error(`What a tap opens must be creators, browse, watch, new, creator:<id> or search:<words>, not ${open}`);
  }
  const day = today.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return {
    topic: test ? 'test' : topics[kind],
    notification: { title: title.trim(), body: body.trim() },
    data: { kind, message_id: id || `${day}-${slug}`, ...(open ? { open } : {}) },
    apns: { payload: { aps: { sound: 'default' } } },
  };
}
