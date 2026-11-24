import { baseApi } from "@/redux/baseApi";
import type {
  FinanceCategoryRankingData,
  FinanceCollectionSummaryData,
  FinanceCustomerRankingData,
  FinanceDateRangeFilters,
  FinanceExpenseMonitoringData,
  FinanceExpenseMonitoringFilters,
  FinanceInventoryHealthData,
  FinanceInventoryHealthFilters,
  FinanceOrderOperationsData,
  FinanceProfitabilityData,
  FinanceRankingFilters,
  FinanceReport,
  FinanceReportFilters,
  FinanceSalesByChannelData,
  FinanceSalesDispositionData,
  FinanceStaffRankingData,
} from "@/types/data-types/finance/finance.types";
import type { ApiResponse } from "@/types/shared";
import {
  getMockFinanceCategoryRanking,
  getMockFinanceCollectionSummary,
  getMockFinanceCustomerRanking,
  getMockFinanceExpenseMonitoring,
  getMockFinanceInventoryHealth,
  getMockFinanceOrderOperations,
  getMockFinanceProfitability,
  getMockFinanceReport,
  getMockFinanceSalesByChannel,
  getMockFinanceSalesDisposition,
  getMockFinanceStaffRanking,
} from "./mockFinanceData";

const BASE_URL = "/finance";

/**
 * Toggle this flag to switch between rich mock data and live backend API.
 * Currently set to `true` to use realistic mock data for UI testing and dashboard development.
 */
export const USE_MOCK_DATA = true;

export const financeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /**
     * 1. Finance Report Overview
     * Full financial report with totals, cash flow chart points, payment methods,
     * expense categories, top products, and dues.
     */
    getFinanceReport: builder.query<
      ApiResponse<FinanceReport>,
      FinanceReportFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceReport(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceReport> };
      },
      providesTags: [{ type: "FINANCE", id: "REPORT" }],
      keepUnusedDataFor: 60 * 5,
    }),

    /**
     * 2. Sales by Channel
     * Breakdown of sales transactions and revenue by channel (Offline, Online, Facebook, etc.).
     */
    getFinanceSalesByChannel: builder.query<
      ApiResponse<FinanceSalesByChannelData>,
      FinanceDateRangeFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceSalesByChannel(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}/sales-by-channel`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceSalesByChannelData> };
      },
      providesTags: [{ type: "FINANCE", id: "SALES_BY_CHANNEL" }],
      keepUnusedDataFor: 60 * 5,
    }),

    /**
     * 3. Sales Disposition
     * Units and sales retainment, return rates, and exchange rates.
     */
    getFinanceSalesDisposition: builder.query<
      ApiResponse<FinanceSalesDispositionData>,
      FinanceDateRangeFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceSalesDisposition(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}/sales-disposition`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceSalesDispositionData> };
      },
      providesTags: [{ type: "FINANCE", id: "SALES_DISPOSITION" }],
      keepUnusedDataFor: 60 * 5,
    }),

    /**
     * 4. Collection Summary
     * Inflow collections by payment modality (Cash, Online, Mixed).
     */
    getFinanceCollectionSummary: builder.query<
      ApiResponse<FinanceCollectionSummaryData>,
      FinanceDateRangeFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceCollectionSummary(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}/collection-summary`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceCollectionSummaryData> };
      },
      providesTags: [{ type: "FINANCE", id: "COLLECTION_SUMMARY" }],
      keepUnusedDataFor: 60 * 5,
    }),

    /**
     * 5. Profitability Report
     * Gross sales, net sales, COGS, gross margin, operating expenses, and net profit.
     */
    getFinanceProfitability: builder.query<
      ApiResponse<FinanceProfitabilityData>,
      FinanceDateRangeFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceProfitability(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}/profitability`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceProfitabilityData> };
      },
      providesTags: [{ type: "FINANCE", id: "PROFITABILITY" }],
      keepUnusedDataFor: 60 * 5,
    }),

    /**
     * 6. Category Rankings
     * Top product categories by unit volume, order count, and gross item revenue.
     */
    getFinanceCategoryRanking: builder.query<
      ApiResponse<FinanceCategoryRankingData>,
      FinanceRankingFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceCategoryRanking(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}/rankings/categories`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceCategoryRankingData> };
      },
      providesTags: [{ type: "FINANCE", id: "RANKING_CATEGORIES" }],
      keepUnusedDataFor: 60 * 5,
    }),

    /**
     * 7. Staff Rankings
     * Staff sales performance, total orders handled, and average ticket size.
     */
    getFinanceStaffRanking: builder.query<
      ApiResponse<FinanceStaffRankingData>,
      FinanceRankingFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceStaffRanking(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}/rankings/staff`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceStaffRankingData> };
      },
      providesTags: [{ type: "FINANCE", id: "RANKING_STAFF" }],
      keepUnusedDataFor: 60 * 5,
    }),

    /**
     * 8. Customer Rankings
     * Top spending customers, lifetime volume, and recency of purchase.
     */
    getFinanceCustomerRanking: builder.query<
      ApiResponse<FinanceCustomerRankingData>,
      FinanceRankingFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceCustomerRanking(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}/rankings/customers`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceCustomerRankingData> };
      },
      providesTags: [{ type: "FINANCE", id: "RANKING_CUSTOMERS" }],
      keepUnusedDataFor: 60 * 5,
    }),

    /**
     * 9. Inventory Health
     * Stock valuation at cost, out-of-stock items, low-stock warnings, and velocity runout.
     */
    getFinanceInventoryHealth: builder.query<
      ApiResponse<FinanceInventoryHealthData>,
      FinanceInventoryHealthFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceInventoryHealth(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}/inventory-health`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceInventoryHealthData> };
      },
      providesTags: [{ type: "FINANCE", id: "INVENTORY_HEALTH" }],
      keepUnusedDataFor: 60 * 5,
    }),

    /**
     * 10. Order Operations
     * Order lifecycle breakdown, fulfillment rates, and delivery statuses.
     */
    getFinanceOrderOperations: builder.query<
      ApiResponse<FinanceOrderOperationsData>,
      FinanceDateRangeFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceOrderOperations(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}/order-operations`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceOrderOperationsData> };
      },
      providesTags: [{ type: "FINANCE", id: "ORDER_OPERATIONS" }],
      keepUnusedDataFor: 60 * 5,
    }),

    /**
     * 11. Expense Monitoring
     * Detailed expense records, recurring budget commitments, and categorized burn rates.
     */
    getFinanceExpenseMonitoring: builder.query<
      ApiResponse<FinanceExpenseMonitoringData>,
      FinanceExpenseMonitoringFilters | void
    >({
      async queryFn(filters, _queryApi, _extraOptions, baseQuery) {
        if (USE_MOCK_DATA) {
          return { data: getMockFinanceExpenseMonitoring(filters) };
        }
        const result = await baseQuery({
          url: `${BASE_URL}/expense-monitoring`,
          method: "GET",
          params: filters ?? undefined,
        });
        return result as { data: ApiResponse<FinanceExpenseMonitoringData> };
      },
      providesTags: [{ type: "FINANCE", id: "EXPENSE_MONITORING" }],
      keepUnusedDataFor: 60 * 5,
    }),
  }),
});

export const {
  useGetFinanceReportQuery,
  useLazyGetFinanceReportQuery,
  useGetFinanceSalesByChannelQuery,
  useLazyGetFinanceSalesByChannelQuery,
  useGetFinanceSalesDispositionQuery,
  useLazyGetFinanceSalesDispositionQuery,
  useGetFinanceCollectionSummaryQuery,
  useLazyGetFinanceCollectionSummaryQuery,
  useGetFinanceProfitabilityQuery,
  useLazyGetFinanceProfitabilityQuery,
  useGetFinanceCategoryRankingQuery,
  useLazyGetFinanceCategoryRankingQuery,
  useGetFinanceStaffRankingQuery,
  useLazyGetFinanceStaffRankingQuery,
  useGetFinanceCustomerRankingQuery,
  useLazyGetFinanceCustomerRankingQuery,
  useGetFinanceInventoryHealthQuery,
  useLazyGetFinanceInventoryHealthQuery,
  useGetFinanceOrderOperationsQuery,
  useLazyGetFinanceOrderOperationsQuery,
  useGetFinanceExpenseMonitoringQuery,
  useLazyGetFinanceExpenseMonitoringQuery,
} = financeApi;
