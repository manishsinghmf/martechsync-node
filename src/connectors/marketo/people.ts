import type { HttpClient } from "../../core/http.js";
import type { MarketoLeadInput, MarketoResponse } from "./types.js";

export class MarketoPeopleApi {
  constructor(private readonly http: HttpClient) {}

  /**
   * Business Purpose:
   * Creates a person in Marketo.
   *
   * Suitable For:
   * - CRM Integrations
   * - Marketing Automation
   * - CDP Platforms
   *
   * Example:
   * await marketo.people.create({ email: "ada@example.com", firstName: "Ada" })
   */
  async create(person: MarketoLeadInput): Promise<MarketoResponse> {
    return this.syncLead(person, "createOnly");
  }

  /**
   * Business Purpose:
   * Updates an existing person in Marketo.
   *
   * Suitable For:
   * - CRM Integrations
   * - Marketing Automation
   * - CDP Platforms
   *
   * Example:
   * await marketo.people.update({ id: 123, firstName: "Ada" })
   */
  async update(person: MarketoLeadInput): Promise<MarketoResponse> {
    return this.syncLead(person, "updateOnly");
  }

  /**
   * Business Purpose:
   * Creates or updates a person in Marketo.
   *
   * Suitable For:
   * - CRM Integrations
   * - Marketing Automation
   * - CDP Platforms
   *
   * Example:
   * await marketo.people.upsert({ email: "ada@example.com", firstName: "Ada" })
   */
  async upsert(person: MarketoLeadInput | MarketoLeadInput[], lookupField = "email"): Promise<MarketoResponse> {
    const input = Array.isArray(person) ? person : [person];
    return this.http.request<MarketoResponse>({
      method: "POST",
      path: "/rest/v1/leads.json",
      body: { action: "createOrUpdate", lookupField, input }
    });
  }

  /**
   * Business Purpose:
   * Deletes a person from Marketo by ID.
   *
   * Suitable For:
   * - Data Hygiene
   * - Privacy Operations
   * - CRM Integrations
   *
   * Example:
   * await marketo.people.delete(123)
   */
  async delete(id: number | string): Promise<MarketoResponse> {
    return this.http.request<MarketoResponse>({
      method: "POST",
      path: "/rest/v1/leads/delete.json",
      body: { input: [{ id }] }
    });
  }

  /**
   * Business Purpose:
   * Finds a person in Marketo by email address.
   *
   * Suitable For:
   * - CRM Integrations
   * - Identity Resolution
   * - Support Workflows
   *
   * Example:
   * await marketo.people.findByEmail("ada@example.com")
   */
  async findByEmail(email: string, fields?: string[]): Promise<MarketoResponse> {
    return this.http.request<MarketoResponse>({
      path: "/rest/v1/leads.json",
      query: { filterType: "email", filterValues: email, fields: fields?.join(",") }
    });
  }

  /**
   * Business Purpose:
   * Finds a person in Marketo by numeric lead ID.
   *
   * Suitable For:
   * - CRM Integrations
   * - Audit Operations
   * - Support Workflows
   *
   * Example:
   * await marketo.people.findById(123)
   */
  async findById(id: number | string, fields?: string[]): Promise<MarketoResponse> {
    return this.http.request<MarketoResponse>({
      path: `/rest/v1/lead/${id}.json`,
      query: { fields: fields?.join(",") }
    });
  }

  private syncLead(person: MarketoLeadInput, action: "createOnly" | "updateOnly"): Promise<MarketoResponse> {
    return this.http.request<MarketoResponse>({
      method: "POST",
      path: "/rest/v1/leads.json",
      body: { action, input: [person] }
    });
  }
}
