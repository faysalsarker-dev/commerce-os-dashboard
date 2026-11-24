import type {
  PaymentMethod,
  SaleChannel,
} from "@/types/data-types/sales/sales.types";
import type {
  OrderStatus,
  ShipmentStatus,
} from "@/types/data-types/order/order.types";
import type { ExpenseFrequency } from "@/types/data-types/expense/expense.types";

export type FinanceReportType = "INCOME" | "EXPENSE" | "BOTH";
export type FinanceGranularity = "DAILY" | "MONTHLY";

// ─── Query Filter Interfaces ──────────────────────────────────────────────────
export interface FinanceDateRangeFilters {
  dateFrom?: string;
  dateTo?: string;
}

export interface FinanceReportFilters extends FinanceDateRangeFilters {
  type?: FinanceReportType;
  granularity?: FinanceGranularity;
  limit?: number;
  channel?: SaleChannel;
  soldById?: string;
  categoryId?: string;
}

export interface FinanceRankingFilters extends FinanceDateRangeFilters {
  limit?: number;
}

export interface FinanceInventoryHealthFilters extends FinanceDateRangeFilters {
  limit?: number;
  lowStockThreshold?: number;
}

export interface FinanceExpenseMonitoringFilters extends FinanceDateRangeFilters {
  limit?: number;
}

// ─── Shared Base Data Types ───────────────────────────────────────────────────
export interface FinanceChartPoint {
  date: string;
  income: number;
  expense: number;
  netFlow: number;
  salesCount: number;
  sales?: number;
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

// ─── 1. Main Finance Report ───────────────────────────────────────────────────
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

export interface FinanceReportData {
  filters: AppliedFinanceReportFilters;
  summary: FinanceSummary;
  chart: FinanceChartPoint[];
  topSellingProducts: TopSellingProduct[];
  salesByPaymentMethod: PaymentMethodSummary[];
  expensesByCategory: ExpenseCategorySummary[];
  dueSummary: FinanceDueSummary;
}

export interface FinanceReport extends FinanceReportData {
  salesByChannel: SalesChannelSummary[];
  refundSummary: FinanceRefundSummary;
}

// ─── 2. Sales by Channel ──────────────────────────────────────────────────────
export interface FinanceSalesByChannelData {
  filters: {
    dateFrom: string;
    dateTo: string;
  };
  totalSalesAmount: number;
  totalSalesCount: number;
  channels: Array<{
    channel: SaleChannel;
    salesCount: number;
    amount: number;
    percentage: number;
  }>;
}

// ─── 3. Sales Disposition ─────────────────────────────────────────────────────
export type DispositionType = "RETAINED" | "RETURNED" | "EXCHANGED";

export interface DispositionItem {
  type: DispositionType;
  units: number;
  percentage: number;
}

export interface DispositionSummary {
  salesCount: number;
  soldUnits: number;
  retainedUnits: number;
  returnedUnits: number;
  exchangedUnits: number;
  retainedUnitRate: number;
  returnedUnitRate: number;
  exchangedUnitRate: number;
  grossSalesAmount: number;
  refundAmount: number;
  netSalesAfterRefunds: number;
  refundCount: number;
  exchangeCount: number;
}

export interface FinanceSalesDispositionData {
  filters: {
    dateFrom: string;
    dateTo: string;
    basis: "SALE_DATE";
  };
  summary: DispositionSummary;
  disposition: DispositionItem[];
}

// Backward compatibility alias for UI
export interface SalesDispositionReport {
  filters: {
    dateFrom: string;
    dateTo: string;
    basis?: string;
  };
  summary: DispositionSummary;
  disposition: DispositionItem[];
}

export interface ChannelBreakdownItem {
  channel: string;
  salesCount: number;
  amount: number;
  percentage: number;
}

export interface ChannelBreakdownReport {
  filters: {
    dateFrom: string;
    dateTo: string;
  };
  totalSalesAmount: number;
  totalSalesCount: number;
  channels: ChannelBreakdownItem[];
}

// ─── 4. Collection Summary ────────────────────────────────────────────────────
export interface FinanceCollectionSummaryData {
  filters: {
    dateFrom: string;
    dateTo: string;
    basis: "PAYMENT_DATE";
  };
  totalCollected: number;
  cashCollected: number;
  onlineCollected: number;
  mixedCollected: number;
  collectionTypes: Array<{
    type: "CASH" | "ONLINE" | "MIXED";
    amount: number;
    transactionCount: number;
    percentage: number;
  }>;
}

// ─── 5. Profitability ─────────────────────────────────────────────────────────
export interface FinanceProfitabilityData {
  filters: {
    dateFrom: string;
    dateTo: string;
    basis: "SALE_DATE";
  };
  summary: {
    salesCount: number;
    grossMerchandiseSales: number;
    refunds: number;
    netMerchandiseSales: number;
    costOfGoodsSold: number | null;
    grossProfit: number | null;
    expenses: number;
    operatingProfit: number | null;
    refundCount: number;
    exchangeCount: number;
    costCoverage: {
      soldUnits: number;
      unitsWithCost: number;
      unitsMissingCost: number;
      exchangeUnitsMissingCost: number;
      percentage: number;
    };
  };
}

// ─── 6. Category Ranking ──────────────────────────────────────────────────────
export interface FinanceCategoryRankingItem {
  rank: number;
  categoryId: string | null;
  categoryName: string;
  orderCount: number;
  unitsSold: number;
  grossItemSales: number;
}

export interface FinanceCategoryRankingData {
  filters: {
    dateFrom: string;
    dateTo: string;
  };
  categories: FinanceCategoryRankingItem[];
}

// ─── 7. Staff Ranking ─────────────────────────────────────────────────────────
export interface FinanceStaffRankingItem {
  rank: number;
  staffId: string | null;
  staffName: string;
  salesCount: number;
  salesAmount: number;
  averageOrderValue: number;
}

export interface FinanceStaffRankingData {
  filters: {
    dateFrom: string;
    dateTo: string;
  };
  staff: FinanceStaffRankingItem[];
}

// ─── 8. Customer Ranking ──────────────────────────────────────────────────────
export interface FinanceCustomerRankingItem {
  rank: number;
  customerId: string | null;
  customerName: string;
  phone: string | null;
  salesCount: number;
  salesAmount: number;
  averageOrderValue: number;
  lastPurchaseAt: string | null;
}

export interface FinanceCustomerRankingData {
  filters: {
    dateFrom: string;
    dateTo: string;
  };
  customers: FinanceCustomerRankingItem[];
}

// ─── 9. Inventory Health ──────────────────────────────────────────────────────
export interface FinanceInventoryHealthItem {
  variantId: string;
  productName: string;
  sku: string;
  color: string;
  size: string;
  stockQty: number;
  unitsSold: number;
  averageDailySales: number;
  daysOfStockRemaining: number | null;
  unitCost: number;
  stockValue: number;
  status: "OUT_OF_STOCK" | "LOW_STOCK";
}

export interface FinanceInventoryHealthData {
  filters: {
    dateFrom: string;
    dateTo: string;
    lowStockThreshold: number;
  };
  summary: {
    totalVariants: number;
    outOfStockVariants: number;
    lowStockVariants: number;
    inventoryValueAtCurrentCost: number;
  };
  items: FinanceInventoryHealthItem[];
}

// ─── 10. Order Operations ─────────────────────────────────────────────────────
export interface FinanceOrderOperationsData {
  filters: {
    dateFrom: string;
    dateTo: string;
  };
  summary: {
    totalOrders: number;
    cancelledOrders: number;
    cancellationRate: number;
  };
  ordersByStatus: Array<{
    status: OrderStatus;
    count: number;
    percentage: number;
  }>;
  shipmentsByStatus: Array<{
    status: ShipmentStatus;
    count: number;
  }>;
}

// ─── 11. Expense Monitoring ───────────────────────────────────────────────────
export interface FinanceExpenseMonitoringData {
  filters: {
    dateFrom: string;
    dateTo: string;
  };
  summary: {
    expenseCount: number;
    totalExpenses: number;
  };
  expensesByCategory: Array<{
    categoryId: string;
    categoryName: string;
    expenseCount: number;
    amount: number;
  }>;
  highestExpenses: Array<{
    id: string;
    categoryName: string;
    amount: number;
    expenseDate: string;
    description: string | null;
  }>;
  recurringSchedules: Array<{
    categoryId: string;
    categoryName: string;
    frequency: ExpenseFrequency;
    interval: number;
    expectedAmountPerOccurrence: number | null;
    startDate: string;
    endDate: string | null;
  }>;
}
