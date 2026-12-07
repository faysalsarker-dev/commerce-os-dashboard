import { useMemo, useState } from "react";
import {
  CheckCircle2,
  CirclePause,
  TriangleAlert,
  Star,
  Truck,
  Webhook,
} from "lucide-react";
import { DataTable } from "@/components/modules/table";
import { getDefaultValues } from "@/components/modules/filter";
import {
  FilterBar,
  PageContainer,
  PageHeader,
} from "@/components/shared/common";
import { useFilter } from "@/hooks/useFilter";
import type {
  CourierAccount,
  CourierAccountListQuery,
  CourierProvider,
} from "@/types/data-types/courier-integration/courier-integration.types";
import {
  useDeleteCourierAccountMutation,
  useGetCourierAccountsQuery,
  useGetCourierAccountSummaryQuery,
  useRegenerateCourierWebhookSecretMutation,
  useUpdateCourierAccountMutation,
} from "@/redux/hooks";
import { handleAsyncMutation } from "@/utils/asyncHandler";
import { toast } from "sonner";
import {
  CourierAccountDetailsDialog,
  CourierAccountFormDialog,
  OneTimeSecretDialog,
} from "@/components/modules/courier-integration";
import {
  COURIER_FILTER_CONFIG,
  COURIER_PAGE_CONFIG,
  createCourierTableColumns,
} from "./courier-integration.config";
import StatCardSection from "@/components/shared/common/StatCardSection";
import ProviderCard from "@/components/modules/courier-integration/ProviderCard";

interface CourierFilters {
  provider: CourierProvider | "";
  isActive: "" | "true" | "false";
}

export default function CourierIntegrationPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<CourierAccount | null>(
    null,
  );
  const [initialProvider, setInitialProvider] =
    useState<CourierProvider>("PATHAO");
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [oneTimeSecret, setOneTimeSecret] = useState<string | null>(null);

  const filter = useFilter<CourierFilters>({
    defaultValues: getDefaultValues(COURIER_FILTER_CONFIG) as CourierFilters,
    syncToUrl: true,
  });

  const queryParams = useMemo<CourierAccountListQuery>(
    () => ({
      page: filter.page,
      limit: filter.pageSize,
      ...(filter.values.provider && {
        provider: filter.values.provider,
      }),
      ...(filter.values.isActive !== "" && {
        isActive: filter.values.isActive === "true",
      }),
    }),
    [filter.page, filter.pageSize, filter.values],
  );

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
  } = useGetCourierAccountsQuery(queryParams);

  const {
    data: overviewResponse,
    isLoading: isOverviewLoading,
    isError: isOverviewError,
  } = useGetCourierAccountSummaryQuery();
  const overview = overviewResponse?.summary;
  const [deleteCourierAccount] = useDeleteCourierAccountMutation();
  const [updateCourierAccount] = useUpdateCourierAccountMutation();
  const [regenerateWebhookSecret] =
    useRegenerateCourierWebhookSecretMutation();

  const columns = useMemo(
    () =>
      createCourierTableColumns({
        onView: (account) => setDetailsId(account.id),
        onEdit: (account) => {
          setEditingAccount(account);
          setDialogOpen(true);
        },
        onDelete: (account) =>
          handleAsyncMutation(
            () => deleteCourierAccount(account.id).unwrap(),
            {
              successMessage: "Courier account disconnected",
              successDescription: `"${account.label}" has been removed.`,
              errorMessage: "Unable to disconnect courier account",
            },
          ),
        onSetDefault: (account) =>
          handleAsyncMutation(
            () =>
              updateCourierAccount({
                id: account.id,
                data: { isDefault: true },
              }).unwrap(),
            {
              successMessage: "Default courier updated",
              errorMessage: "Unable to update courier account",
            },
          ),
        onPause: (account) =>
          handleAsyncMutation(
            () =>
              updateCourierAccount({
                id: account.id,
                data: { isActive: false },
              }).unwrap(),
            {
              successMessage: "Courier account paused",
              errorMessage: "Unable to pause courier account",
            },
          ),
        onActivate: (account) =>
          handleAsyncMutation(
            () =>
              updateCourierAccount({
                id: account.id,
                data: { isActive: true },
              }).unwrap(),
            {
              successMessage: "Courier account activated",
              errorMessage: "Unable to activate courier account",
            },
          ),
        onRegenerateSecret: (account) =>
          handleAsyncMutation(
            () => regenerateWebhookSecret(account.id).unwrap(),
            {
              successMessage: "Webhook secret regenerated",
              successDescription: "Save the replacement; it will only be shown once.",
              errorMessage: "Unable to regenerate webhook secret",
              onSuccess: (result) => {
                if (!result.data.oneTimeWebhookSecret) {
                  toast.error("The server did not return a webhook secret.");
                  return;
                }
                setOneTimeSecret(result.data.oneTimeWebhookSecret);
              },
            },
          ),
      }),
    [
      deleteCourierAccount,
      regenerateWebhookSecret,
      updateCourierAccount,
    ],
  );

  const totalPages = response?.meta
    ? Math.max(1, Math.ceil(response.meta.total / response.meta.limit))
    : 1;
  const tableMeta = response?.meta
    ? {
        ...response.meta,
        totalPages,
        hasNextPage: response.meta.page < totalPages,
        hasPrevPage: response.meta.page > 1,
      }
    : undefined;
  const openCreateDialog = (provider: CourierProvider = "PATHAO") => {
    setEditingAccount(null);
    setInitialProvider(provider);
    setDialogOpen(true);
  };

  return (
    <PageContainer>
      <PageHeader
        title={COURIER_PAGE_CONFIG.title}
        description={COURIER_PAGE_CONFIG.description}
        onClick={() => openCreateDialog()}
      
      />

      {!isOverviewLoading &&
        !isOverviewError &&
        overview?.defaultConnections === 0 && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm text-warning-foreground"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>
              <span className="font-semibold">
                No default courier account is set.
              </span>{" "}
              Open an account’s actions menu and choose “Set as default” before
              creating shipments.
            </p>
          </div>
        )}

      <StatCardSection
        stats={[
          {
            title: "Connections",
            value: isOverviewLoading
              ? "..."
              : overview?.totalConnections ?? "—",
            description: "Courier accounts configured",
            icon: Truck,
            color: "blue",
          },
          {
            title: "Active",
            value: isOverviewLoading
              ? "..."
              : overview?.activeConnections ?? "—",
            description: "Ready for new shipments",
            icon: CheckCircle2,
            color: "green",
          },
          {
            title: "Paused",
            value: isOverviewLoading
              ? "..."
              : overview?.pausedConnections ?? "—",
            description: "Not used for new shipments",
            icon: CirclePause,
            color: "yellow",
          },
          {
            title: "Default routes",
            value: isOverviewLoading
              ? "..."
              : overview?.defaultConnections ?? "—",
            description: "Preferred account by courier",
            icon: Star,
            color: "blue",
          },
        ]}
      />

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            Supported couriers
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Connect the delivery providers your team uses most.
          </p>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <ProviderCard
            name="Pathao"
            description="Manage Pathao credentials, sandbox settings, and webhook secrets."
            icon={Truck}
            onConnect={() => openCreateDialog("PATHAO")}
          />
          <ProviderCard
            name="Steadfast"
            description="Connect your merchant API and webhook configuration."
            icon={Webhook}
            onConnect={() => openCreateDialog("STEADFAST")}
          />
        </div>
      </section>

      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          Connected accounts
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Review connection health and manage account settings.
        </p>
      </div>

      <FilterBar filter={filter} filters={COURIER_FILTER_CONFIG} />

      {(isError || isOverviewError) && (
        <p role="alert" className="text-sm text-destructive">
          Unable to load courier account data. Please try again.
        </p>
      )}

      <DataTable
        columns={columns}
        data={response?.data ?? []}
        isLoading={isLoading || isFetching}
        pagination={filter.tableState}
        onPaginationChange={filter.onTableStateChange}
        meta={tableMeta}
      />

      <CourierAccountFormDialog
        account={editingAccount}
        initialProvider={initialProvider}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingAccount(null);
        }}
        onSecretGenerated={setOneTimeSecret}
      />
      <CourierAccountDetailsDialog
        id={detailsId}
        onOpenChange={(open) => {
          if (!open) setDetailsId(null);
        }}
      />
      <OneTimeSecretDialog
        secret={oneTimeSecret}
        onOpenChange={(open) => {
          if (!open) setOneTimeSecret(null);
        }}
      />
    </PageContainer>
  );
}
