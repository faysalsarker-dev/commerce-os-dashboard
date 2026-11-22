import type {
  PaymentMethod,
  SaleChannel,
} from "@/types/data-types/sales/sales.types";

export type FinanceReportType = "INCOME" | "EXPENSE" | "BOTH";
export type FinanceGranularity = "DAILY" | "MONTHLY";

export interface FinanceReportFilters {
  dateFrom?: string;
  dateTo?: string;
  type?: FinanceReportType;
  granularity?: FinanceGranularity;
  limit?: number;
  channel?: SaleChannel;
  soldById?: string;
  categoryId?: string;
}

export interface FinanceChartPoint {
  date: string;
  income: number;
  expense: number;
  netFlow: number;
  salesCount: number;
  sales?: number;
}

export interface FinanceSummary {
  grossSales: number;
  netSales: number;
  income: number;
  expenses: number;
  netCashFlow: number;
  refunds: number;
  outstandingDues: number;
  totalSalesCount: number;
  totalItemsSold: number;
  averageOrderValue: number;
  lowStockVariants: number;
}

export interface TopSellingProduct {
  rank: number;
  variantId: string;
  productId: string;
  productName: string;
  sku: string;
  size: string;
  color: string;
  category: string | null;
  quantitySold: number;
  refundQuantity: number;
  grossSales: number;
  refundAmount: number;
  netSales: number;
  currentStock: number;
}

export interface SalesChannelSummary {
  channel: SaleChannel;
  salesCount: number;
  amount: number;
  percentage: number;
}

export interface PaymentMethodSummary {
  method: PaymentMethod;
  transactionCount: number;
  amount: number;
  percentage: number;
}

export interface ExpenseCategorySummary {
  categoryId: string;
  categoryName: string;
  expenseCount: number;
  amount: number;
  percentage: number;
}

export interface FinanceRefundSummary {
  refundCount: number;
  refundAmount: number;
  refundedQuantity: number;
}

export interface FinanceDueSummary {
  saleCount: number;
  outstandingAmount: number;
}

export interface AppliedFinanceReportFilters {
  dateFrom: string;
  dateTo: string;
  type: FinanceReportType;
  granularity: FinanceGranularity;
  limit: number;
  channel?: SaleChannel;
  soldById?: string;
  categoryId?: string;
}

export interface FinanceReport {
  filters: AppliedFinanceReportFilters;
  summary: FinanceSummary;
  chart: FinanceChartPoint[];
  topSellingProducts: TopSellingProduct[];
  salesByChannel: SalesChannelSummary[];
  salesByPaymentMethod: PaymentMethodSummary[];
  expensesByCategory: ExpenseCategorySummary[];
  refundSummary: FinanceRefundSummary;
  dueSummary: FinanceDueSummary;
}
