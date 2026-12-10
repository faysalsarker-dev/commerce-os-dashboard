import { baseApi } from "@/redux/baseApi"
import type {
  CheckoutPayload,
  CheckoutResponse,
  SalesHistoryParams,
  SaleByInvoice,
  SalesHistoryItem,
  ScannedProduct,
  ScanProductPayload,
  RehydrateCartPayload,
  RehydrateCartData,
  CollectSalePaymentPayload,
  CollectSalePaymentResult,
} from "@/types/data-types/sales/sales.types"
import type { ApiResponse } from "@/types/shared"

const BASE_URL = "/sales"

export const salesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /**
     * Scan Product
     * Look up item details during checkout by product code/barcode
     */
    scanProduct: builder.mutation<
      ApiResponse<ScannedProduct>,
      ScanProductPayload
    >({
      query: (data) => ({
        url: `${BASE_URL}/scan`,
        method: "POST",
        data,
      }),
    }),

    rehydrateCart: builder.mutation<
      ApiResponse<RehydrateCartData>,
      RehydrateCartPayload
    >({
      query: (data) => ({
        url: `${BASE_URL}/rehydrate`,
        method: "POST",
        data,
      }),
    }),

    /**
     * Complete Checkout
     * Complete a sale transaction
     */
    checkout: builder.mutation<ApiResponse<CheckoutResponse>, CheckoutPayload>({
      query: (data) => ({
        url: `${BASE_URL}/checkout`,
        method: "POST",
        data,
      }),
      invalidatesTags: [
        { type: "SALES", id: "LIST" },
        { type: "PRODUCT", id: "LIST" },
        { type: "CAMPAIGN", id: "REPORT" },
        { type: "FINANCE", id: "REPORT" },
      ],
    }),

    collectSalePayment: builder.mutation<
      ApiResponse<CollectSalePaymentResult>,
      CollectSalePaymentPayload
    >({
      query: ({ invoiceNo, ...data }) => ({
        url: `${BASE_URL}/invoice/${encodeURIComponent(invoiceNo)}/payments`,
        method: "POST",
        data,
      }),
      invalidatesTags: (result, error, { invoiceNo }) =>
        error
          ? []
          : [
              { type: "SALES", id: invoiceNo },
              { type: "SALES", id: "LIST" },
              { type: "CUSTOMER", id: "LIST" },
              ...(result?.data.customer
                ? [{ type: "CUSTOMER" as const, id: result.data.customer.id }]
                : []),
              { type: "CAMPAIGN", id: "REPORT" },
              { type: "FINANCE", id: "REPORT" },
            ],
    }),

    getSaleByInvoice: builder.query<ApiResponse<SaleByInvoice>, string>({
      query: (invoiceNumber) => ({
        url: `${BASE_URL}/invoice/${encodeURIComponent(invoiceNumber)}`,
        method: "GET",
      }),
      providesTags: (_result, _error, invoiceNumber) => [
        { type: "SALES", id: invoiceNumber },
        { type: "SALES", id: "LIST" },
      ],
    }),
    /**
     * Sales History
     * View sales history for reporting or reconciliation
     */
    getSalesHistory: builder.query<
      ApiResponse<SalesHistoryItem[]>,
      SalesHistoryParams | void
    >({
      query: (params) => ({
        url: `${BASE_URL}/history`,
        method: "GET",
        params,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map((sale) => ({
                type: "SALES" as const,
                id: sale.saleId,
              })),
              { type: "SALES" as const, id: "LIST" },
            ]
          : [{ type: "SALES" as const, id: "LIST" }],
      keepUnusedDataFor: 60 * 5,
    }),
  }),
})

export const {
  useScanProductMutation,
  useRehydrateCartMutation,
  useCheckoutMutation,
  useCollectSalePaymentMutation,
  useGetSalesHistoryQuery,
  useLazyGetSalesHistoryQuery,
  useGetSaleByInvoiceQuery,
  useLazyGetSaleByInvoiceQuery,
} = salesApi
