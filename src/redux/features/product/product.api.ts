import { baseApi } from "@/redux/baseApi"

import type {
  CreateProductPayload,
  CreateProductVariantPayload,
  CreateStockMovementPayload,
  DeleteProductPayload,
  Product,
  ProductColor,
  ProductQueryParams,
  ProductSummaryResponse,
  ProductVariant,
  StockMovement,
  UpdateProductPayload,
  UpdateProductVariantPayload,
} from "@/types/data-types/product/product.types"

import type { ApiResponse } from "@/types/shared"

const PRODUCT_BASE = "/product"
const COLOR_BASE = "/product/color"
const VARIANT_BASE = "/product/variant"

export const productApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // =====================================================
    // Product
    // =====================================================

    createProduct: builder.mutation<ApiResponse<Product>, CreateProductPayload>(
      {
        query: (data) => ({
          url: PRODUCT_BASE,
          method: "POST",
          data,
        }),
        invalidatesTags: [
          { type: "PRODUCT", id: "LIST" },
          { type: "PRODUCT", id: "SUMMARY" },
        ],
      }
    ),

    getProducts: builder.query<
      ApiResponse<Product[]>,
      ProductQueryParams | void
    >({
      query: (params) => ({
        url: PRODUCT_BASE,
        method: "GET",
        params,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map((product) => ({
                type: "PRODUCT" as const,
                id: product.id,
              })),
              { type: "PRODUCT" as const, id: "LIST" },
            ]
          : [{ type: "PRODUCT" as const, id: "LIST" }],
      keepUnusedDataFor: 60 * 5,
    }),

    getProductSummary: builder.query<ProductSummaryResponse, void>({
      query: () => ({
        url: `${PRODUCT_BASE}/summary`,
        method: "GET",
      }),
      providesTags: [{ type: "PRODUCT", id: "SUMMARY" }],
      keepUnusedDataFor: 60 * 5,
    }),

    getProduct: builder.query<ApiResponse<Product>, string>({
      query: (id) => ({
        url: `${PRODUCT_BASE}/${id}`,
        method: "GET",
      }),
      providesTags: (_, __, id) => [{ type: "PRODUCT", id }],
      keepUnusedDataFor: 60 * 5,
    }),

    updateProduct: builder.mutation<
      ApiResponse<Product>,
      { id: string; data: UpdateProductPayload }
    >({
      query: ({ id, data }) => ({
        url: `${PRODUCT_BASE}/${id}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_, __, { id }) => [
        { type: "PRODUCT", id },
        { type: "PRODUCT", id: "LIST" },
        { type: "PRODUCT", id: "SUMMARY" },
      ],
    }),

    deleteProduct: builder.mutation<ApiResponse<null>, DeleteProductPayload>({
      query: ({ id }) => ({
        url: `${PRODUCT_BASE}/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_, __, { id }) => [
        { type: "PRODUCT", id },
        { type: "PRODUCT", id: "LIST" },
        { type: "PRODUCT", id: "SUMMARY" },
      ],
    }),

    // =====================================================
    // Product Color
    // =====================================================

    createProductColor: builder.mutation<
      ApiResponse<ProductColor>,
      {
        productId?: string
        data: FormData | Record<string, unknown>
      } | FormData | Record<string, unknown>
    >({
      query: (payload) => {
        const data = "data" in (payload as any) ? (payload as any).data : payload
        return {
          url: COLOR_BASE,
          method: "POST",
          data,
        }
      },
      invalidatesTags: (_, __, payload) => [
        { type: "PRODUCT", id: (payload as any)?.productId || "LIST" },
        { type: "PRODUCT", id: "LIST" },
        { type: "PRODUCT", id: "SUMMARY" },
      ],
    }),

    updateProductColor: builder.mutation<
      ApiResponse<ProductColor>,
      {
        id: string
        productId?: string
        data: FormData | Record<string, unknown>
      }
    >({
      query: ({ id, data }) => ({
        url: `${COLOR_BASE}/${id}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_, __, { productId }) => [
        { type: "PRODUCT", id: productId || "LIST" },
        { type: "PRODUCT", id: "LIST" },
        { type: "PRODUCT", id: "SUMMARY" },
      ],
    }),

    deleteProductColor: builder.mutation<
      ApiResponse<null>,
      { id: string; productId?: string }
    >({
      query: ({ id }) => ({
        url: `${COLOR_BASE}/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_, __, { productId }) => [
        { type: "PRODUCT", id: productId || "LIST" },
        { type: "PRODUCT", id: "LIST" },
        { type: "PRODUCT", id: "SUMMARY" },
      ],
    }),

    // =====================================================
    // Product Variant
    // =====================================================

    createProductVariant: builder.mutation<
      ApiResponse<ProductVariant>,
      {
        productColorId?: string
        productId?: string
        data: CreateProductVariantPayload
      } | CreateProductVariantPayload
    >({
      query: (payload) => {
        const data = "data" in (payload as any) ? (payload as any).data : payload
        return {
          url: VARIANT_BASE,
          method: "POST",
          data,
        }
      },
      invalidatesTags: (_, __, payload) => [
        { type: "PRODUCT", id: (payload as any)?.productId || "LIST" },
        { type: "PRODUCT", id: "LIST" },
        { type: "PRODUCT", id: "SUMMARY" },
      ],
    }),

    updateProductVariant: builder.mutation<
      ApiResponse<ProductVariant>,
      { id: string; productId: string; data: UpdateProductVariantPayload }
    >({
      query: ({ id, data }) => ({
        url: `${VARIANT_BASE}/${id}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_, __, { productId }) => [
        { type: "PRODUCT", id: productId },
        { type: "PRODUCT", id: "SUMMARY" },
      ],
    }),

    deleteProductVariant: builder.mutation<
      ApiResponse<null>,
      { id: string; productId: string }
    >({
      query: ({ id }) => ({
        url: `${VARIANT_BASE}/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_, __, { productId }) => [
        { type: "PRODUCT", id: productId },
        { type: "PRODUCT", id: "SUMMARY" },
      ],
    }),

    // =====================================================
    // Stock Movement
    // =====================================================

    createStockMovement: builder.mutation<
      ApiResponse<StockMovement>,
      {
        variantId: string
        productId: string
        data: CreateStockMovementPayload
      }
    >({
      query: ({ variantId, data }) => ({
        url: `${VARIANT_BASE}/${variantId}/stock-movements`,
        method: "POST",
        data,
      }),
      invalidatesTags: (_, __, { productId }) => [
        { type: "PRODUCT", id: productId },
        { type: "PRODUCT", id: "SUMMARY" },
      ],
    }),
  }),
})

export const {
  useCreateProductMutation,

  useGetProductsQuery,
  useLazyGetProductsQuery,
  useGetProductSummaryQuery,
  useLazyGetProductSummaryQuery,

  useGetProductQuery,
  useLazyGetProductQuery,

  useUpdateProductMutation,
  useDeleteProductMutation,

  useCreateProductColorMutation,
  useUpdateProductColorMutation,
  useDeleteProductColorMutation,

  useCreateProductVariantMutation,
  useUpdateProductVariantMutation,
  useDeleteProductVariantMutation,

  useCreateStockMovementMutation,
} = productApi
