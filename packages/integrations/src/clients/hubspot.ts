import { DecryptedTenantCrmConfig } from "@boost/db";
import { ApiError, HttpErrorStatus } from "@boost/error";
import getValidAccessToken from "../getValidAccessToken";

class HubspotClient {
  constructor(private readonly connection: DecryptedTenantCrmConfig) {}

  async createContact(contact: Record<string, any>) {
    try {
      const token = await getValidAccessToken(this.connection);
      const body = {
        associations: [],
        properties: contact,
      };

      const response = await fetch("https://api.hubapi.com/crm/v3/objects/contacts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        if (response.status === 409) {
          const { email, ...rest } = contact;
          if (!email || typeof email !== "string") {
            throw new Error("Email is required to update existing contact");
          }
          return this.updateContact(email, rest);
        }
        throw new Error(response.statusText);
      }

      const json = await response.json();

      return {
        externalId: json.id,
        externalSystemUrl: json.url,
        message: `Contact created successfully: ${json.url}`,
      };
    } catch (error) {
      return ApiError.from(error, {
        titleForLogs: "Create Contact in Hubspot",
        defaultStatus: HttpErrorStatus.INTERNAL_SERVER_ERROR,
        instance: "https://api.hubapi.com/crm/v3/objects/contacts",
      });
    }
  }

  async updateContact(email: string, contact: Record<string, any>) {
    try {
      const token = await getValidAccessToken(this.connection);
      const body = {
        properties: contact,
      };

      const response = await fetch(
        `https://api.hubapi.com/crm/v3/objects/contacts/${encodeURIComponent(
          email
        )}?idProperty=email`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      if (!response.ok) {
        const errorText = await response.text().catch(() => "Unknown error");
        throw new Error(
          `Failed to update HubSpot contact: ${response.status} ${response.statusText}. ${errorText}`
        );
      }

      const json = await response.json();

      return {
        externalId: json.id,
        externalSystemUrl: json.url,
        message: `Contact updated successfully: ${json.url}`,
      };
    } catch (error) {
      return ApiError.from(error, {
        titleForLogs: "Update Contact in Hubspot",
        defaultStatus: HttpErrorStatus.INTERNAL_SERVER_ERROR,
        instance: `https://api.hubapi.com/crm/v3/objects/contacts/${encodeURIComponent(
          email
        )}?idProperty=email`,
      });
    }
  }
}

export default HubspotClient;
