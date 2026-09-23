# anota-api-nodejs · Cliente oficial de NodeJS/TypeScript para la API de [anota](https://anota.cloud)

**[Read me in English](README.md)** · [Referencia interactiva de la API](https://anota.cloud/developers) · [Todos los SDK](https://github.com/anotacloud/anota-api)

![CI](https://github.com/anotacloud/anota-api-nodejs/actions/workflows/ci.yml/badge.svg)

Crea y publica formularios, edita campos y lógica condicional, lee y escribe
respuestas, y conecta webhooks — todo lo que la API REST de anota puede hacer,
desde NodeJS y TypeScript.

El cliente no tiene dependencias: usa el `fetch` integrado, incluye tipos
completos de TypeScript y funciona en cualquier entorno de JavaScript moderno
(Node 18+, Deno, Bun, funciones edge).

## Instalación

```bash
npm install github:anotacloud/anota-api-nodejs
```

El paquete de npm (`@anotacloud/anota-api`) llegará pronto. Mientras tanto,
instala directamente desde GitHub como se muestra arriba, o descarga el
[ZIP](https://github.com/anotacloud/anota-api-nodejs/archive/refs/heads/main.zip)
/ [Tarball](https://github.com/anotacloud/anota-api-nodejs/archive/refs/heads/main.tar.gz).

## Inicio rápido

```typescript
import { AnotaClient } from "@anotacloud/anota-api";

const anota = new AnotaClient({ apiKey: process.env.ANOTA_API_KEY! });

// Crea un formulario con un campo de texto y publícalo.
const form = await anota.createForm("Contacto", [
  { type: "text", label: "Tu nombre", required: true },
]);
await anota.publishForm(form.id);

// Registra una respuesta y vuelve a leer las respuestas.
await anota.createSubmission(form.id, { [form.fields[0].id]: "Ada" });
const submissions = await anota.listSubmissions(form.id);
console.log(submissions);
```

Un script completo (crear → agregar campo → publicar → responder → listar) está
en [`examples/end-to-end.ts`](examples/end-to-end.ts).

## Autenticación

Crea una clave de API en tu workspace en https://anota.cloud/api-keys y pásala
al cliente. Las claves se ven como `anota_sk_…` y también habilitan el conector
MCP de Claude.

```typescript
const anota = new AnotaClient({ apiKey: "anota_sk_…" });
// Apunta a otro entorno con una URL base opcional:
const staging = new AnotaClient({ apiKey: "…", baseUrl: "https://staging.anota.cloud/api/v1" });
```

## Todos los métodos

Cada método devuelve una `Promise` con el JSON de la API convertido en un objeto
plano (o `null` para respuestas vacías). `fields`/`field` son objetos planos
(`{type, label, required?, options?, rows?, columns?}`); `rules`/`rule` son
objetos `{match, if, then}`; `answers` está indexado por id de campo con valores
de tipo string o arreglo de strings.

| # | Método | HTTP |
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

**El secreto de firma del webhook se muestra una sola vez.** `addWebhook(formId, url)` devuelve el `secret` completo (`whsec_…`) en su respuesta (`id`, `formId`, `url`, `secret`, `note`): guárdalo en ese momento. `listWebhooks(formId)` nunca lo devuelve: cada fila trae `secretHint` (`whsec_…` más los últimos 4 caracteres, o solo `whsec_…` si el secreto es corto) y `secretNote` en lugar de `secret`. Si lo pierdes, elimina el webhook y vuelve a agregarlo para obtener un secreto nuevo. Consulta [CHANGELOG.md](CHANGELOG.md).

## Errores

Las respuestas que no sean 2xx lanzan `AnotaApiError` con el código de estado
HTTP y el mensaje del servidor:

```typescript
import { AnotaClient, AnotaApiError } from "@anotacloud/anota-api";

try {
  await anota.getForm("no-existe");
} catch (err) {
  if (err instanceof AnotaApiError) {
    console.error(err.status, err.message); // p. ej. 404 "Form not found"
  }
}
```

Nota: una vez que un formulario ha sido publicado, sus campos existentes quedan
bloqueados (`editField`/`deleteField` devuelven 400); siempre puedes usar
`addFields`.

## Licencia

MIT
