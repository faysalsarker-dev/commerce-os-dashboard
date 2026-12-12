import { useMemo, useState } from "react"
import { useNavigate } from "react-router"
import {
  ArrowLeftRight,

  Plus,

} from "lucide-react"
import { DataTable } from "@/components/modules/table"
import { getDefaultValues } from "@/components/modules/filter"
import {
  FilterBar,
  PageContainer,
  PageHeader,
} from "@/components/shared/common"
import { Button } from "@/components/ui/button"
import { useFilter } from "@/hooks/useFilter"
import { useGetRefundsQuery } from "@/redux/features/refund/refund.api"
import type {
  Refund,
  RefundFilters,
} from "@/types/data-types/refund/refund.types"
import { getErrorMessage } from "@/utils/asyncHandler"
import {
  createRefundTableColumns,
  REFUND_FILTER_CONFIG,
  REFUND_PAGE_CONFIG,
  REFUND_SORT_OPTIONS,
} from "./refund-management.config"
import RefundDetailsDialog from "@/components/modules/refund/RefundDetailsDialog"


export default function RefundManagementPage() {
  const [selectedRefund, setSelectedRefund] = useState<Refund | null>(null)
  const navigate = useNavigate()
  const filter = useFilter({
    defaultValues: getDefaultValues(REFUND_FILTER_CONFIG),
    debounceMs: { searchTerm: 300 },
    syncToUrl: true,
  })
  const queryParams = useMemo<RefundFilters>(() => {
    const selectedSort = String(
      filter.values.sort || REFUND_SORT_OPTIONS[0].value,
    )
    const descending = selectedSort.startsWith("-")
    const params = { ...filter.queryParams }
    delete params.sort

    return {
      ...params,
      sortBy: descending ? selectedSort.slice(1) : selectedSort,
      sortOrder: descending ? ("desc" as const) : ("asc" as const),
    }
  }, [filter.queryParams, filter.values.sort])
  const {
    data: response,
    isLoading,
    isFetching,
    error,
  } = useGetRefundsQuery(queryParams)
  const refunds = response?.data ?? []

  const columns = useMemo(
    () =>
      createRefundTableColumns({
        onOpen: setSelectedRefund,
      }),
    []
  )

  return (
    <PageContainer>
      <PageHeader
        title={REFUND_PAGE_CONFIG.title}
        description={REFUND_PAGE_CONFIG.description}
        noAction
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-10 gap-2 rounded-xl"
              onClick={() => navigate("/app/refund/exchange")}
            >
              <ArrowLeftRight className="size-4" />
              Exchange product
            </Button>
            <Button
              type="button"
              className="h-10 gap-2 rounded-xl"
              onClick={() => navigate("/app/refund/process")}
            >
              <Plus className="size-4" />
              Process refund
            </Button>
          </div>
        }
      />

      <FilterBar filter={filter} filters={REFUND_FILTER_CONFIG} />

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm text-destructive"
        >
          Refunds could not be loaded:{" "}
          {getErrorMessage(error, "Please refresh the page and try again.")}
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={refunds}
          isLoading={isLoading || isFetching}
          getRowId={(refund) => refund.id}
          onRowClick={setSelectedRefund}
          pagination={filter.tableState}
          onPaginationChange={filter.onTableStateChange}
          meta={response?.meta}
        />
      )}

      <RefundDetailsDialog
        refund={selectedRefund}
        onOpenChange={(open) => {
          if (!open) setSelectedRefund(null)
        }}
      />
    </PageContainer>
  )
}




