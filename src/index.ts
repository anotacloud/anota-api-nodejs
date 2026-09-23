export interface AnotaClientOptions {
  apiKey: string;
  baseUrl?: string;
}

export class AnotaApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "AnotaApiError";
  }
}

type Json = Record<string, unknown>;

export class AnotaClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(options: AnotaClientOptions) {
    if (!options.apiKey) throw new Error("apiKey is required (create one at https://anota.cloud/api-keys)");
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? "https://anota.cloud/api/v1").replace(/\/+$/, "");
  }

  private async request(method: string, path: string, body?: unknown, query?: Record<string, string | number | undefined>): Promise<any> {
    const url = new URL(this.baseUrl + path);
    for (const [k, v] of Object.entries(query ?? {}))
      if (v !== undefined) url.searchParams.set(k, String(v));
    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    if (!response.ok) {
      let message = text;
      try {
        const problem = JSON.parse(text);
        message = problem.detail ?? problem.title ?? text;
      } catch { /* non-JSON body: keep raw text */ }
      throw new AnotaApiError(response.status, message);
    }
    return text ? JSON.parse(text) : null;
  }

  // ----- forms -----
  listForms() { return this.request("GET", "/forms"); }
  createForm(title: string, fields: Json[], description?: string) {
    return this.request("POST", "/forms", { title, fields, description });
  }
  getForm(formId: string) { return this.request("GET", `/forms/${formId}`); }
  addFields(formId: string, fields: Json[]) {
    return this.request("POST", `/forms/${formId}/fields`, { fields });
  }
  editField(formId: string, fieldId: string, field: Json) {
    return this.request("PATCH", `/forms/${formId}/fields/${encodeURIComponent(fieldId)}`, { field });
  }
  deleteField(formId: string, fieldId: string) {
    return this.request("DELETE", `/forms/${formId}/fields/${encodeURIComponent(fieldId)}`);
  }
  publishForm(formId: string) { return this.request("POST", `/forms/${formId}/publish`); }
  renameForm(formId: string, title: string) { return this.request("PATCH", `/forms/${formId}`, { title }); }
  setPdfTemplate(formId: string, key: string) {
    return this.request("PUT", `/forms/${formId}/pdf-template`, { key });
  }
  deleteForm(formId: string) { return this.request("DELETE", `/forms/${formId}`); }
  cloneForm(formId: string) { return this.request("POST", `/forms/${formId}/clone`); }

  // ----- logic rules -----
  addLogicRules(formId: string, rules: Json[]) {
    return this.request("POST", `/forms/${formId}/logic-rules`, { rules });
  }
  editLogicRule(formId: string, ruleId: string, rule: Json) {
    return this.request("PUT", `/forms/${formId}/logic-rules/${encodeURIComponent(ruleId)}`, { rule });
  }
  deleteLogicRule(formId: string, ruleId: string) {
    return this.request("DELETE", `/forms/${formId}/logic-rules/${encodeURIComponent(ruleId)}`);
  }

  // ----- submissions -----
  listSubmissions(formId: string, page = 1, pageSize = 25, status?: string) {
    return this.request("GET", `/forms/${formId}/submissions`, undefined, { page, pageSize, status });
  }
  getSubmission(submissionId: string) { return this.request("GET", `/submissions/${submissionId}`); }
  createSubmission(formId: string, answers: Record<string, string | string[]>) {
    return this.request("POST", `/forms/${formId}/submissions`, { answers });
  }
  setSubmissionStatus(submissionId: string, status: "New" | "Read" | "Flagged" | "Spam") {
    return this.request("PATCH", `/submissions/${submissionId}/status`, { status });
  }
  deleteSubmission(submissionId: string) { return this.request("DELETE", `/submissions/${submissionId}`); }
  submissionStats(formId: string) { return this.request("GET", `/forms/${formId}/stats`); }

  // ----- templates -----
  listTemplates(language: "es" | "en" | "pt" = "es") {
    return this.request("GET", "/templates", undefined, { language });
  }
  createFormFromTemplate(templateId: string) {
    return this.request("POST", `/forms/from-template/${templateId}`);
  }

  // ----- webhooks -----
  /**
   * Lists a form's webhooks. Each row has id, url, events, enabled, secretHint and secretNote.
   * The full signing secret is never returned here: secretHint is a masked form
   * ("whsec_…" + last 4 characters, or just "whsec_…" for short secrets) that identifies
   * which secret a receiver holds, and secretNote explains the show-once rule. To replace a
   * lost secret, delete the webhook and add it again.
   */
  listWebhooks(formId: string) { return this.request("GET", `/forms/${formId}/webhooks`); }
  /**
   * Registers a webhook URL that receives submission.created events. The response
   * (id, formId, url, secret, note) is the ONLY place the full signing secret appears:
   * store it now, it cannot be read back later (listWebhooks shows only secretHint).
   */
  addWebhook(formId: string, url: string) { return this.request("POST", `/forms/${formId}/webhooks`, { url }); }
  deleteWebhook(formId: string, webhookId: string) {
    return this.request("DELETE", `/forms/${formId}/webhooks/${webhookId}`);
  }
}
