import { useMemo } from "react"
import { useNavigate } from "react-router"
import { DataTable } from "@/components/modules/table"
import { getDefaultValues } from "@/components/modules/filter"
import {
  FilterBar,
  PageContainer,
  PageHeader,
} from "@/components/shared/common"
import { useFilter } from "@/hooks/useFilter"
import {
  useGetSalesHistoryQuery,
} from "@/redux/features/sales/sales.api"
import type { SalesHistoryParams } from "@/types/data-types/sales/sales.types"
import { getErrorMessage } from "@/utils/asyncHandler"
import {
  createSalesTableColumns,
  SALES_FILTER_CONFIG,
  SALES_PAGE_CONFIG,
} from "./sales-management.config"

export default function SalesManagementPage() {
  const navigate = useNavigate()
  const filter = useFilter({
    defaultValues: getDefaultValues(SALES_FILTER_CONFIG),
    debounceMs: { search: 300 },
    pageSize: 10,
  })
  const { dateFrom, dateTo, ...baseParams } = filter.queryParams
  const queryParams: SalesHistoryParams = {
    ...baseParams,
    ...(dateFrom ? { startDate: dateFrom } : {}),
    ...(dateTo ? { endDate: dateTo } : {}),
  }
  const {
    data: response,
    isLoading,
    isFetching,
    error,
  } = useGetSalesHistoryQuery(queryParams)
  const sales = response?.data ?? []
  const columns = useMemo(
    () =>
      createSalesTableColumns({
        onView: (sale) =>
          navigate(`/app/sell/${encodeURIComponent(sale.invoiceNo)}`),
      }),
    [navigate]
  )

  return (
    <PageContainer>
      <PageHeader
        title={SALES_PAGE_CONFIG.title}
        description={SALES_PAGE_CONFIG.description}
     noAction
      />

      <FilterBar filter={filter} filters={SALES_FILTER_CONFIG} />

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm text-destructive"
        >
          Sales could not be loaded:{" "}
          {getErrorMessage(error, "Please refresh the page and try again.")}
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={sales}
          isLoading={isLoading || isFetching}
          getRowId={(sale) => sale.saleId}
          onRowClick={(sale) =>
            navigate(`/app/sell/${encodeURIComponent(sale.invoiceNo)}`)
          }
          pagination={filter.tableState}
          onPaginationChange={filter.onTableStateChange}
          meta={response?.meta}
        />
      )}
    </PageContainer>
  )
}
