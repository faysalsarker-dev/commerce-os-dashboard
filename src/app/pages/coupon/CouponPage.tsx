import { useMemo, useState } from "react";
import { DataTable } from "@/components/modules/table";
import { getDefaultValues, useFilter } from "@/components/modules/filter";
import {
  FilterBar,
  PageContainer,
  PageHeader,
} from "@/components/shared/common";
import { CouponDialog } from "@/components/modules/coupon";
import { BadgeDollarSign, CheckCircle2, Tag, TicketPercent } from "lucide-react";
import {
  useDeleteCouponMutation,
  useGetCouponsQuery,
  useGetCouponSummaryQuery,
} from "@/redux/hooks";
import { getErrorMessage, handleAsyncMutation } from "@/utils/asyncHandler";
import { formatCurrency } from "@/lib/formatCurrency";
import type { Coupon } from "@/types/data-types/coupon/coupon.types";
import {
  COUPON_FILTER_CONFIG,
  COUPON_PAGE_CONFIG,
  COUPON_SORT_OPTIONS,
  createCouponTableColumns,
} from "./coupon.config";
import StatCardSection from "@/components/shared/common/StatCardSection";

export default function CouponPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);

  const filter = useFilter({
    defaultValues: getDefaultValues(COUPON_FILTER_CONFIG),
    debounceMs: { searchTerm: 300 },
    syncToUrl: true,
  });

  const queryParams = useMemo(() => {
    const selectedSort = filter.values.sort ?? COUPON_SORT_OPTIONS[0].value;
    const isDescending = typeof selectedSort === "string" && selectedSort.startsWith("-");

    const params: Record<string, string | number | boolean | undefined> = {
      ...filter.queryParams,
      sortBy: isDescending ? selectedSort.slice(1) : selectedSort,
      sortOrder: isDescending ? "desc" : "asc",
    };

    if (filter.values.discountType) {
      params.discountType = filter.values.discountType;
    }
    if (filter.values.channel) {
      params.channel = filter.values.channel;
    }
    if (filter.values.isActive !== undefined && filter.values.isActive !== "") {
      params.isActive = filter.values.isActive === "true";
    }

    return params;
  }, [filter.queryParams, filter.values]);

  const { data: response, isLoading } = useGetCouponsQuery(queryParams);
  const {
    data: summaryResponse,
    isLoading: isSummaryLoading,
    error: summaryError,
  } = useGetCouponSummaryQuery();
  const [deleteCoupon] = useDeleteCouponMutation();

  const coupons = response?.data ?? [];
  const summary = summaryResponse?.summary;
  const summaryValue = (value?: number) =>
    isSummaryLoading ? "..." : value?.toLocaleString() ?? "—";
  const summaryCurrency = (value?: number) =>
    isSummaryLoading ? "..." : value === undefined ? "—" : formatCurrency(value);

  const openCreateDialog = () => {
    setEditingCoupon(null);
    setIsDialogOpen(true);
  };

  const openEditDialog = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setIsDialogOpen(true);
  };

  const handleDelete = (coupon: Coupon) => {
    handleAsyncMutation(() => deleteCoupon(coupon.id).unwrap(), {
      successMessage: `Coupon "${coupon.code}" deleted`,
      errorMessage: "Unable to delete coupon",
      errorDescription:
        "Coupons with previous sales redemptions cannot be deleted. Deactivate them instead.",
    });
  };

  const columns = useMemo(
    () =>
      createCouponTableColumns({
        onEdit: openEditDialog,
        onDelete: handleDelete,
      }),
    []
  );

  return (
    <PageContainer>
      <PageHeader
        title={COUPON_PAGE_CONFIG.title}
        description={COUPON_PAGE_CONFIG.description}
        onClick={openCreateDialog}

      />
      {Boolean(summaryError) && (
        <p role="alert" className="text-sm text-destructive">
          Coupon summary could not be loaded:{" "}
          {getErrorMessage(summaryError, "Please refresh the page and try again.")}
        </p>
      )}
      <StatCardSection
        stats={[
          {
            title: "Coupons",
            value: summaryValue(summary?.total),
            description: "Total coupons",
            icon: Tag,
            color: "blue",
          },
          {
            title: "Active",
            value: summaryValue(summary?.active),
            description: "Currently active coupons",
            icon: CheckCircle2,
            color: "green",
          },
          {
            title: "Redemptions",
            value: summaryValue(summary?.redemptions.current),
            description: `Previous period: ${summaryValue(summary?.redemptions.previous)}`,
            icon: TicketPercent,
            color: "green",
          },
          {
            title: "Discount given",
            value: summaryCurrency(summary?.discountGiven.current),
            description: `Previous period: ${summaryCurrency(summary?.discountGiven.previous)}`,
            icon: BadgeDollarSign,
            color: "blue",
          },
        ]}
      />

      {/* Filters */}
      <FilterBar filter={filter} filters={COUPON_FILTER_CONFIG} />

      {/* Create / Edit Dialog */}
      <CouponDialog
        coupon={editingCoupon}
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setEditingCoupon(null);
        }}
        trigger={null}
      />

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={coupons}
        isLoading={isLoading}
        pagination={filter.tableState}
        onPaginationChange={filter.onTableStateChange}
        meta={response?.meta}
      />
    </PageContainer>
  );
}

