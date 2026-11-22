import { baseApi } from "@/redux/baseApi";
import type {
  FinanceReport,
  FinanceReportFilters,
} from "@/types/data-types/finance/finance.types";
import type { ApiResponse } from "@/types/shared";
import { getMockFinanceReport } from "./mockFinanceData";

export const financeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getFinanceReport: builder.query<
      ApiResponse<FinanceReport>,
      FinanceReportFilters | void
    >({
      async queryFn(filters) {
        // Return rich mock data to test the analytics charts and UI
        return { data: getMockFinanceReport(filters) };
      },
      providesTags: [{ type: "FINANCE", id: "REPORT" }],
      keepUnusedDataFor: 60 * 5,
    }),
  }),
});

export const {
  useGetFinanceReportQuery,
  useLazyGetFinanceReportQuery,
} = financeApi;
