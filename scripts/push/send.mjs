// Push notifications to the Recipe Aha! app (scripts/push/). Run by .github/workflows/push.yml.
//
//   node scripts/push/send.mjs weekly [--test] [--dry-run]
//       "New from your cooks", from the live index at recipeaha.com.
//   node scripts/push/send.mjs message --kind new-cooks --title "…" --body "…" [--open creators] [--test] [--dry-run]
//       A message Kyle writes: new-cooks, ideas or news.
//
// --test sends to the `test` topic, which only Debug and TestFlight builds join.
import { send, handMessage } from './fcm.mjs';
import { weeklyMessage } from './weekly.mjs';

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] ?? '' : '';
};

let message;
if (args[0] === 'weekly') {
  const res = await fetch('https://recipeaha.com/index.json', { headers: { 'user-agent': 'RecipeAhaPush (+https://recipeaha.com/bot/)' } });
  if (!res.ok) throw new Error(`recipeaha.com/index.json said ${res.status}`);
  message = weeklyMessage(await res.json(), { topic: flag('test') ? 'test' : 'weekly' });
  if (!message) {
    console.log('Nothing new this week; not sending.');
    process.exit(0);
  }
} else if (args[0] === 'message') {
  message = handMessage({ kind: opt('kind'), title: opt('title'), body: opt('body'), open: opt('open'), id: opt('id'), test: flag('test') });
} else {
  console.error('Usage: send.mjs weekly | message --kind … --title … --body …');
  process.exit(1);
}

console.log(`${message.data.message_id} to ${message.topic}: ${message.notification.title}. ${message.notification.body}`);
if (flag('dry-run')) {
  console.log(JSON.stringify(message, null, 2));
  process.exit(0);
}
console.log(`Sent: ${await send(message)}`);
