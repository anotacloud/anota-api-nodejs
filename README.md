# anota-api-nodejs · Official NodeJS/TypeScript client for the [anota](https://anota.cloud) API

**[Léeme en español](README.es.md)** · [Interactive API reference](https://anota.cloud/developers) · [All SDKs](https://github.com/anotacloud/anota-api)

![CI](https://github.com/anotacloud/anota-api-nodejs/actions/workflows/ci.yml/badge.svg)

Create and publish forms, edit fields and conditional logic, read and write
submissions, and wire webhooks — everything the anota REST API can do, from
NodeJS and TypeScript.

The client is dependency-free: it uses the built-in `fetch`, ships full
TypeScript types, and works in any modern JavaScript runtime (Node 18+, Deno,
Bun, edge functions).

## Install

```bash
npm install github:anotacloud/anota-api-nodejs
```

The npm package (`@anotacloud/anota-api`) is coming soon. Until then, install
straight from GitHub as above, or download the
[ZIP](https://github.com/anotacloud/anota-api-nodejs/archive/refs/heads/main.zip)
/ [Tarball](https://github.com/anotacloud/anota-api-nodejs/archive/refs/heads/main.tar.gz).

## Publish to npm

Once the package is published to the npm registry, the standard install is:

```bash
npm install @anotacloud/anota-api
```

This becomes available after the first release is published. Publishing is
automated: the [`publish`](.github/workflows/publish.yml) workflow runs whenever
a GitHub Release is published (and can be re-run manually from the Actions tab).
It requires a repository secret named `NPM_TOKEN` — until that secret is added
the workflow logs a skip message and exits successfully, so the GitHub install
above remains the way to get the client in the meantime.

## Quickstart

```typescript
import { AnotaClient } from "@anotacloud/anota-api";

const anota = new AnotaClient({ apiKey: process.env.ANOTA_API_KEY! });

// Create a form with one text field, then publish it.
const form = await anota.createForm("Contact", [
  { type: "text", label: "Your name", required: true },
]);
await anota.publishForm(form.id);

// Record an answer and read the submissions back.
await anota.createSubmission(form.id, { [form.fields[0].id]: "Ada" });
const submissions = await anota.listSubmissions(form.id);
console.log(submissions);
```

A complete script (create → add field → publish → submit → list) lives in
[`examples/end-to-end.ts`](examples/end-to-end.ts).

## Authentication

Create an API key in your workspace at https://anota.cloud/api-keys and pass it
to the client. Keys look like `anota_sk_…` and also power the Claude MCP
connector.

```typescript
const anota = new AnotaClient({ apiKey: "anota_sk_…" });
// Point at a different environment with an optional base URL:
const staging = new AnotaClient({ apiKey: "…", baseUrl: "https://staging.anota.cloud/api/v1" });
```

## All methods

Every method returns a `Promise` of the API's JSON parsed into a plain object
(or `null` for empty responses). `fields`/`field` are plain objects
(`{type, label, required?, options?, rows?, columns?}`); `rules`/`rule` are
`{match, if, then}` objects; `answers` is keyed by field id with string or
string-array values.

| # | Method | HTTP |
|---|---|---|
| 1 | `listForms()` | `GET /forms` |
| 2 | `createForm(title, fields, description?)` | `POST /forms` |
| 3 | `getForm(formId)` | `GET /forms/{formId}` |
| 4 | `addFields(formId, fields)` | `POST /forms/{formId}/fields` |
| 5 | `editField(formId, fieldId, field)` | `PATCH /forms/{formId}/fields/{fieldId}` |
| 6 | `deleteField(formId, fieldId)` | `DELETE /forms/{formId}/fields/{fieldId}` |
| 7 | `publishForm(formId)` | `POST /forms/{formId}/publish` |
| 8 | `renameForm(formId, title)` | `PATCH /forms/{formId}` |
| 9 | `setPdfTemplate(formId, key)` | `PUT /forms/{formId}/pdf-template` |
| 10 | `deleteForm(formId)` | `DELETE /forms/{formId}` |
| 11 | `cloneForm(formId)` | `POST /forms/{formId}/clone` |
| 12 | `addLogicRules(formId, rules)` | `POST /forms/{formId}/logic-rules` |
| 13 | `editLogicRule(formId, ruleId, rule)` | `PUT /forms/{formId}/logic-rules/{ruleId}` |
| 14 | `deleteLogicRule(formId, ruleId)` | `DELETE /forms/{formId}/logic-rules/{ruleId}` |
| 15 | `listSubmissions(formId, page?, pageSize?, status?)` | `GET /forms/{formId}/submissions` |
| 16 | `getSubmission(submissionId)` | `GET /submissions/{submissionId}` |
| 17 | `createSubmission(formId, answers)` | `POST /forms/{formId}/submissions` |
| 18 | `setSubmissionStatus(submissionId, status)` | `PATCH /submissions/{submissionId}/status` |
| 19 | `deleteSubmission(submissionId)` | `DELETE /submissions/{submissionId}` |
| 20 | `submissionStats(formId)` | `GET /forms/{formId}/stats` |
| 21 | `listTemplates(language?)` | `GET /templates` |
| 22 | `createFormFromTemplate(templateId)` | `POST /forms/from-template/{templateId}` |
| 23 | `listWebhooks(formId)` | `GET /forms/{formId}/webhooks` |
| 24 | `addWebhook(formId, url)` | `POST /forms/{formId}/webhooks` |
| 25 | `deleteWebhook(formId, webhookId)` | `DELETE /forms/{formId}/webhooks/{webhookId}` |

**Webhook signing secrets are shown once.** `addWebhook(formId, url)` returns the full signing `secret` (`whsec_…`) in its response (`id`, `formId`, `url`, `secret`, `note`); store it then. `listWebhooks(formId)` never returns it: each row carries `secretHint` (`whsec_…` plus the last 4 characters, or just `whsec_…` for short secrets) and `secretNote` instead of `secret`. To replace a lost secret, delete the webhook and add it again. See [CHANGELOG.md](CHANGELOG.md).

## Errors

Non-2xx responses raise `AnotaApiError` with the HTTP status and the server's
message:

```typescript
import { AnotaClient, AnotaApiError } from "@anotacloud/anota-api";

try {
  await anota.getForm("does-not-exist");
} catch (err) {
  if (err instanceof AnotaApiError) {
    console.error(err.status, err.message); // e.g. 404 "Form not found"
  }
}
```

Note: once a form has been published, its existing fields are locked
(`editField`/`deleteField` return 400); you can always `addFields`.

## License

MIT
