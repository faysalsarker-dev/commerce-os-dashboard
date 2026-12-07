import { createForm } from "@/components/modules/form/createForm";
import type { CourierAccountFormValues } from "@/types/validations/courier-integration/courier-integration.validation";

const PROVIDER_OPTIONS = [
  { label: "Pathao", value: "PATHAO" },
  { label: "Steadfast", value: "STEADFAST" },
];

export function createCourierAccountFormConfig(isEditing: boolean) {
  return createForm<CourierAccountFormValues>()
    .field("provider", {
      kind: "select",
      label: "Courier provider",
      options: PROVIDER_OPTIONS,
      colSpan: 2,
      condition: () => !isEditing,
    })
    .field("label", {
      kind: "text",
      label: "Account name",
      placeholder: "e.g. Dhaka warehouse",
      colSpan: 2,
    })
    .field("clientId", {
      kind: "text",
      label: "Pathao client ID",
      condition: (values) => !isEditing && values.provider === "PATHAO",
    })
    .field("clientSecret", {
      kind: "password",
      label: "Pathao client secret",
      condition: (values) => !isEditing && values.provider === "PATHAO",
    })
    .field("username", {
      kind: "text",
      label: "Pathao account email",
      condition: (values) => !isEditing && values.provider === "PATHAO",
    })
    .field("password", {
      kind: "password",
      label: "Pathao account password",
      condition: (values) => !isEditing && values.provider === "PATHAO",
    })
    .field("storeId", {
      kind: "number",
      label: "Pathao store ID",
      min: 1,
      step: 1,
      condition: (values) => !isEditing && values.provider === "PATHAO",
    })
    .field("sandbox", {
      kind: "switch",
      label: "Use Pathao sandbox",
      description: "Use the test environment instead of production.",
      condition: (values) => !isEditing && values.provider === "PATHAO",
    })
    .field("apiKey", {
      kind: "text",
      label: "Steadfast API key",
      condition: (values) => !isEditing && values.provider === "STEADFAST",
    })
    .field("secretKey", {
      kind: "password",
      label: "Steadfast secret key",
      condition: (values) => !isEditing && values.provider === "STEADFAST",
    })
    .field("webhookSecret", {
      kind: "password",
      label: "Steadfast webhook secret",
      description: "Optional secret used to validate Steadfast webhooks.",
      condition: (values) => !isEditing && values.provider === "STEADFAST",
    })
    .field("isDefault", {
      kind: "switch",
      label: "Set as default account for this courier",
      colSpan: 2,
    })
    .build();
}
