import { useMemo } from "react";
import { EntityFormDialog } from "@/components/modules/form/EntityFormDialog";
import { createCourierAccountFormConfig } from "./courier-account-form.config";
import type {
  CourierAccount,
  CourierProvider,
  CreateCourierAccountPayload,
  PathaoConfig,
  PathaoCredentials,
  SteadfastCredentials,
  UpdateCourierAccountPayload,
} from "@/types/data-types/courier-integration/courier-integration.types";
import type { CourierAccountFormValues } from "@/types/validations/courier-integration/courier-integration.validation";
import { courierAccountFormSchema } from "@/types/validations/courier-integration/courier-integration.validation";
import {
  useCreateCourierAccountMutation,
  useUpdateCourierAccountMutation,
} from "@/redux/hooks";

interface CourierAccountFormDialogProps {
  account: CourierAccount | null;
  initialProvider?: CourierProvider;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSecretGenerated: (secret: string) => void;
}

function getPathaoCredentials(
  values: CourierAccountFormValues,
): PathaoCredentials {
  return {
    clientId: values.clientId?.trim() ?? "",
    clientSecret: values.clientSecret ?? "",
    username: values.username?.trim() ?? "",
    password: values.password ?? "",
  };
}

function getSteadfastCredentials(
  values: CourierAccountFormValues,
): SteadfastCredentials {
  return {
    apiKey: values.apiKey?.trim() ?? "",
    secretKey: values.secretKey ?? "",
  };
}

export function CourierAccountFormDialog({
  account,
  initialProvider = "PATHAO",
  open,
  onOpenChange,
  onSecretGenerated,
}: CourierAccountFormDialogProps) {
  const [createCourierAccount] = useCreateCourierAccountMutation();
  const [updateCourierAccount] = useUpdateCourierAccountMutation();

  const defaultValues = useMemo<CourierAccountFormValues>(() => {
    return {
      provider: account?.provider ?? initialProvider,
      label: account?.label ?? "",
      clientId: "",
      clientSecret: "",
      username: "",
      password: "",
      apiKey: "",
      secretKey: "",
      storeId: undefined,
      sandbox: true,
      webhookSecret: "",
      isDefault: account?.isDefault ?? false,
    };
  }, [account, initialProvider]);

  const formConfig = useMemo(
    () => createCourierAccountFormConfig(Boolean(account)),
    [account],
  );
  const schema = useMemo(
    () => courierAccountFormSchema(Boolean(account)),
    [account],
  );

  const onSubmit = async (values: CourierAccountFormValues) => {
    if (account) {
      const data: UpdateCourierAccountPayload = {
        label: values.label.trim(),
        isDefault: values.isDefault,
      };
      return updateCourierAccount({ id: account.id, data }).unwrap();
    }

    let payload: CreateCourierAccountPayload;

    if (values.provider === "PATHAO") {
      const credentials = getPathaoCredentials(values);
      const config: PathaoConfig = {
        storeId: values.storeId ?? 0,
        sandbox: values.sandbox,
      };
      payload = {
        provider: "PATHAO",
        label: values.label.trim(),
        credentials,
        config,
        isDefault: values.isDefault,
      };
    } else {
      const credentials = getSteadfastCredentials(values);
      payload = {
        provider: "STEADFAST",
        label: values.label.trim(),
        credentials,
        ...(values.webhookSecret?.trim() && {
          webhookSecret: values.webhookSecret.trim(),
        }),
        isDefault: values.isDefault,
      };
    }

    const response = await createCourierAccount(payload).unwrap();
    if (response.data.oneTimeWebhookSecret) {
      onSecretGenerated(response.data.oneTimeWebhookSecret);
    }
    return response;
  };

  return (
    <EntityFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={account ? "Edit courier account" : "Connect courier account"}
      description={
        account
          ? "Update the account name and default setting."
          : "Enter the provider credentials to connect a courier account."
      }
      schema={schema}
      config={formConfig}
      defaultValues={defaultValues}
      onSubmit={onSubmit}
      submitLabel={account ? "Save changes" : "Connect account"}
      contentClassName="sm:max-w-2xl"
    />
  );
}
