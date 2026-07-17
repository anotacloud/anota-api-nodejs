/**
 * End-to-end example: create a form, add a field, publish it, create a
 * submission, and list submissions.
 *
 * Run it with an API key from your workspace (https://anota.cloud/api-keys):
 *
 *   ANOTA_API_KEY=anota_sk_... node --experimental-transform-types examples/end-to-end.ts
 *
 * or compile first with `npm run build` and run the emitted JavaScript.
 */
import { AnotaClient } from "../src/index.ts";

const apiKey = process.env.ANOTA_API_KEY;
if (!apiKey) {
  console.error("Set ANOTA_API_KEY to a key from https://anota.cloud/api-keys");
  process.exit(1);
}

const anota = new AnotaClient({ apiKey });

// 1. Create a form with a single text field.
const form = await anota.createForm(
  "Contact form (SDK demo)",
  [{ type: "text", label: "Your name", required: true }],
  "Created by the anota NodeJS SDK end-to-end example",
);
const formId = form.id as string;
console.log(`1. Created form ${formId}`);

// 2. Add an email field.
const withEmail = await anota.addFields(formId, [
  { type: "email", label: "Your email", required: true },
]);
console.log(`2. Added a field; form now has ${(withEmail.fields as unknown[]).length} fields`);

// 3. Publish the form so it can receive submissions.
await anota.publishForm(formId);
console.log("3. Published the form");

// 4. Create a submission. Answers are keyed by field id.
const fields = withEmail.fields as Array<{ id: string }>;
const submission = await anota.createSubmission(formId, {
  [fields[0].id]: "Ada Lovelace",
  [fields[1].id]: "ada@example.com",
});
console.log(`4. Created submission ${submission.id as string}`);

// 5. List submissions for the form.
const submissions = await anota.listSubmissions(formId);
console.log(`5. Listed submissions:`, submissions);
