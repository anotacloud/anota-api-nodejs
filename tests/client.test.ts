import { test } from "node:test";
import assert from "node:assert/strict";
import { AnotaClient, AnotaApiError } from "../src/index.ts";

type FetchCall = { url: string; init: RequestInit };

/**
 * Install a fake global fetch that records the call and returns a canned response.
 * Returns the array of recorded calls.
 */
function stubFetch(response: { status?: number; body?: string }): FetchCall[] {
  const calls: FetchCall[] = [];
  const status = response.status ?? 200;
  globalThis.fetch = (async (url: any, init: any) => {
    calls.push({ url: url.toString(), init: init ?? {} });
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => response.body ?? "",
    } as Response;
  }) as typeof fetch;
  return calls;
}

test("listForms sends GET {base}/forms with the Bearer header", async () => {
  const calls = stubFetch({ body: "[]" });
  const client = new AnotaClient({ apiKey: "anota_sk_test" });
  await client.listForms();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://anota.cloud/api/v1/forms");
  assert.equal(calls[0].init.method, "GET");
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers.Authorization, "Bearer anota_sk_test");
});

test("createSubmission sends the JSON body {\"answers\":{\"f_1\":\"hola\"}}", async () => {
  const calls = stubFetch({ body: "{}" });
  const client = new AnotaClient({ apiKey: "anota_sk_test" });
  await client.createSubmission("form_1", { f_1: "hola" });
  assert.equal(calls[0].url, "https://anota.cloud/api/v1/forms/form_1/submissions");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.body, JSON.stringify({ answers: { f_1: "hola" } }));
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers["Content-Type"], "application/json");
});

test("a 400 problem-details response rejects with AnotaApiError carrying status and detail", async () => {
  stubFetch({ status: 400, body: JSON.stringify({ detail: "Error: bad" }) });
  const client = new AnotaClient({ apiKey: "anota_sk_test" });
  await assert.rejects(
    () => client.listForms(),
    (err: unknown) => {
      assert.ok(err instanceof AnotaApiError);
      assert.equal(err.status, 400);
      assert.equal(err.message, "Error: bad");
      return true;
    },
  );
});

test("listSubmissions(id, 2, 10, 'New') builds ?page=2&pageSize=10&status=New", async () => {
  const calls = stubFetch({ body: "{}" });
  const client = new AnotaClient({ apiKey: "anota_sk_test" });
  await client.listSubmissions("form_1", 2, 10, "New");
  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/api/v1/forms/form_1/submissions");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(url.searchParams.get("pageSize"), "10");
  assert.equal(url.searchParams.get("status"), "New");
});

test("listSubmissions omits status when it is undefined", async () => {
  const calls = stubFetch({ body: "{}" });
  const client = new AnotaClient({ apiKey: "anota_sk_test" });
  await client.listSubmissions("form_1");
  const url = new URL(calls[0].url);
  assert.equal(url.searchParams.get("status"), null);
  assert.equal(url.searchParams.get("page"), "1");
  assert.equal(url.searchParams.get("pageSize"), "25");
});
