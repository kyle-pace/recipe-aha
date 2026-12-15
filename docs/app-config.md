# app-config.json: the app's home ideas, tips and search words

`public/app-config.json` is served at https://recipeaha.com/app-config.json. The iPhone and iPad app reads it at launch and whenever it comes back to the foreground, so the home screen's quick ideas, the "You can search for" tips and the words the search sets aside can change without an app release (Kyle, 2026-12-14). The website itself doesn't use it.

The app ships its own copy (`App/Resources/app-config.json` in kyle-pace/recipe-aha-app) and keeps the last good download, so a bad file here changes nothing on anyone's phone: the app ignores a file it can't read, and any one field that's wrong falls back to its own copy's. The full schema and the app's rules are in that repo's `docs/app-config.md`.

## Editing it

1. Change `public/app-config.json`. Keep `"schema": 1`. Data only: nothing here runs.
2. Run `node --test scripts/app-config.test.mjs` (also part of `npm test`). It checks the shape the app expects.
3. Merge. The deploy publishes it; phones pick it up the next time the app opens.
4. Copy the same file into the app repo's `App/Resources/app-config.json` with its next change, so new installs start with it.

What you can change:

- `homeIdeas`: at least 5. Each has a `label` (up to 40 characters), an optional `asked` (what the results say was asked) and a `query` using only `text`, `vegetarian`, `maxMinutes` (0 to 600), `course` (a course id from the index, like `breakfast`) and `fresh` (new this week). The app shows five each launch, at most one with a label of 12 characters or more, so keep most labels short.
- `tips`: `symbol` (an SF Symbol name; one the phone doesn't have becomes a magnifying glass), `lead` and `text`.
- `words`: `vague` (feelings always set aside: "light"), `vagueAlone` (feelings only when typed alone: "sweet"), `filler` ("something", "food") and `tools` (kitchen tools after "no" or "without": "air fryer").
- `features`: `showLastOpened`, `showNewThisWeek`, `showTips`, each true or false.

A new kind of field needs an app update that reads it first; older apps ignore fields they don't know.

It's served like `index.json`: from `public/`, with no long cache rule in `public/_headers`, so Cloudflare answers with an ETag and the app's check costs nothing when the file hasn't changed.
