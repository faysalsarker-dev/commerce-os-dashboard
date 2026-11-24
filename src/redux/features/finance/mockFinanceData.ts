import type {
  ChannelBreakdownReport,
  FinanceCategoryRankingData,
  FinanceChartPoint,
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
  SalesDispositionReport,
} from "@/types/data-types/finance/finance.types";
import type { ApiResponse } from "@/types/shared";

function formatISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateRange(filters?: { dateFrom?: string; dateTo?: string }) {
  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const dateFrom = filters?.dateFrom || formatISO(defaultFrom);
  const dateTo = filters?.dateTo || formatISO(now);

  const fromTime = new Date(dateFrom).getTime();
  const toTime = new Date(dateTo).getTime();
  const diffDays = Math.max(
    1,
    Math.round(Math.abs(toTime - fromTime) / (1000 * 60 * 60 * 24))
  );

  return { dateFrom, dateTo, diffDays };
}

// ─── 1. Main Finance Report ───────────────────────────────────────────────────
export function getMockFinanceReport(
  filters?: FinanceReportFilters | void
): ApiResponse<FinanceReport> {
  const { dateFrom, dateTo, diffDays } = parseDateRange(filters ?? undefined);
  const granularity = filters?.granularity || "DAILY";
  const type = filters?.type || "BOTH";
  const limit = filters?.limit || 10;
  const now = new Date();

  // Generate chart points according to requested date range
  const chartPoints: FinanceChartPoint[] = [];

  if (granularity === "MONTHLY" || diffDays > 120) {
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), i, 1);
      if (d > now && i > now.getMonth()) break;
      const monthStr = `${now.getFullYear()}-${String(i + 1).padStart(2, "0")}-01`;
      const baseIncome = 1200000 + i * 85000 + (i % 3) * 45000;
      const baseExpense = 450000 + i * 28000 + (i % 2) * 35000;
      const sales = Math.round(baseIncome * 1.08);
      const netFlow = baseIncome - baseExpense;
      const salesCount = Math.round(baseIncome / 1500);

      chartPoints.push({
        date: monthStr,
        income: baseIncome,
        expense: baseExpense,
        netFlow,
        salesCount,
        sales,
      });
    }
  } else {
    const count = Math.min(Math.max(diffDays + 1, 7), 60);
    const startPoint = new Date(dateTo);
    startPoint.setDate(startPoint.getDate() - (count - 1));

    for (let i = 0; i < count; i++) {
      const cur = new Date(startPoint);
      cur.setDate(cur.getDate() + i);
      const dayStr = formatISO(cur);

      const dayOfWeek = cur.getDay();
      const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;

      const waveA = Math.sin(i * 0.7) * 20000;
      const waveB = Math.cos(i * 0.35) * 12000;
      const waveC = Math.sin(i * 1.4) * 6000;
      const income = Math.round(
        Math.max(26000, 64000 + waveA + waveB + waveC + (isWeekend ? 16000 : 0))
      );

      const expWaveA = Math.sin(i * 0.55 + 1.2) * 8000;
      const expWaveB = Math.cos(i * 0.3 + 0.8) * 5000;
      const expense = Math.round(
        Math.max(12000, 24000 + expWaveA + expWaveB + (isWeekend ? 4000 : 0))
      );

      const sales = Math.round(income * 1.12);
      const netFlow = income - expense;
      const salesCount = Math.round(income / 1450);

      chartPoints.push({
        date: dayStr,
        income,
        expense,
        netFlow,
        salesCount,
        sales,
      });
    }
  }

  const totalIncome = chartPoints.reduce((sum, p) => sum + p.income, 0);
  const totalExpense = chartPoints.reduce((sum, p) => sum + p.expense, 0);
  const totalSales = chartPoints.reduce(
    (sum, p) => sum + (p.sales ?? p.income),
    0
  );
  const totalNetFlow = totalIncome - totalExpense;
  const totalSalesCount = chartPoints.reduce((sum, p) => sum + p.salesCount, 0);

  return {
    success: true,
    message: "Finance report retrieved successfully (Mock)",
    data: {
      filters: {
        dateFrom,
        dateTo,
        type,
        granularity,
        limit,
        channel: filters?.channel,
        soldById: filters?.soldById,
        categoryId: filters?.categoryId,
      },
      summary: {
        grossSales: totalSales,
        netSales: totalIncome,
        income: totalIncome,
        expenses: totalExpense,
        netCashFlow: totalNetFlow,
        refunds: Math.round(totalSales * 0.065),
        outstandingDues: Math.round(totalSales * 0.045),
        totalSalesCount,
        totalItemsSold: Math.round(totalSalesCount * 2.1),
        averageOrderValue:
          totalSalesCount > 0 ? Math.round(totalSales / totalSalesCount) : 1450,
        lowStockVariants: 12,
      },
      chart: chartPoints,
      salesByChannel: [
        {
          channel: "OFFLINE",
          salesCount: Math.round(totalSalesCount * 0.46),
          amount: Math.round(totalSales * 0.47),
          percentage: 47.5,
        },
        {
          channel: "ONLINE",
          salesCount: Math.round(totalSalesCount * 0.26),
          amount: Math.round(totalSales * 0.27),
          percentage: 27.0,
        },
        {
          channel: "FACEBOOK",
          salesCount: Math.round(totalSalesCount * 0.15),
          amount: Math.round(totalSales * 0.14),
          percentage: 14.2,
        },
        {
          channel: "WHATSAPP",
          salesCount: Math.round(totalSalesCount * 0.08),
          amount: Math.round(totalSales * 0.07),
          percentage: 7.2,
        },
        {
          channel: "INSTAGRAM",
          salesCount: Math.round(totalSalesCount * 0.05),
          amount: Math.round(totalSales * 0.04),
          percentage: 4.1,
        },
      ],
      salesByPaymentMethod: [
        {
          method: "BKASH",
          transactionCount: Math.round(totalSalesCount * 0.38),
          amount: Math.round(totalSales * 0.374),
          percentage: 37.4,
        },
        {
          method: "CASH",
          transactionCount: Math.round(totalSalesCount * 0.32),
          amount: Math.round(totalSales * 0.31),
          percentage: 31.0,
        },
        {
          method: "CARD",
          transactionCount: Math.round(totalSalesCount * 0.15),
          amount: Math.round(totalSales * 0.18),
          percentage: 18.0,
        },
        {
          method: "NAGAD",
          transactionCount: Math.round(totalSalesCount * 0.1),
          amount: Math.round(totalSales * 0.09),
          percentage: 9.0,
        },
        {
          method: "BANK_TRANSFER",
          transactionCount: Math.round(totalSalesCount * 0.05),
          amount: Math.round(totalSales * 0.046),
          percentage: 4.6,
        },
      ],
      expensesByCategory: [
        {
          categoryId: "exp-1",
          categoryName: "Inventory Procurement",
          expenseCount: 18,
          amount: Math.round(totalExpense * 0.528),
          percentage: 52.8,
        },
        {
          categoryId: "exp-2",
          categoryName: "Store Rent & Utilities",
          expenseCount: 5,
          amount: Math.round(totalExpense * 0.176),
          percentage: 17.6,
        },
        {
          categoryId: "exp-3",
          categoryName: "Staff Salaries & Overtime",
          expenseCount: 8,
          amount: Math.round(totalExpense * 0.145),
          percentage: 14.5,
        },
        {
          categoryId: "exp-4",
          categoryName: "Courier & Packaging",
          expenseCount: 34,
          amount: Math.round(totalExpense * 0.079),
          percentage: 7.9,
        },
        {
          categoryId: "exp-5",
          categoryName: "Digital Marketing & Ads",
          expenseCount: 11,
          amount: Math.round(totalExpense * 0.044),
          percentage: 4.4,
        },
        {
          categoryId: "exp-6",
          categoryName: "Office Supplies & Maintenance",
          expenseCount: 7,
          amount: Math.round(totalExpense * 0.028),
          percentage: 2.8,
        },
      ],
      topSellingProducts: [
        {
          rank: 1,
          variantId: "var-101",
          productId: "prod-01",
          productName: "Premium Cotton Oxford Shirt",
          sku: "OXF-BLU-L",
          size: "L",
          color: "Sky Blue",
          category: "Formal Shirts",
          quantitySold: 215,
          refundQuantity: 4,
          grossSales: 322500,
          refundAmount: 6000,
          netSales: 316500,
          currentStock: 48,
        },
        {
          rank: 2,
          variantId: "var-102",
          productId: "prod-02",
          productName: "Slim Fit Stretch Chino Pants",
          sku: "CHN-KHK-32",
          size: "32",
          color: "Khaki",
          category: "Trousers & Chinos",
          quantitySold: 184,
          refundQuantity: 3,
          grossSales: 276000,
          refundAmount: 4500,
          netSales: 271500,
          currentStock: 35,
        },
        {
          rank: 3,
          variantId: "var-103",
          productId: "prod-03",
          productName: "Breathable Knit Polo Shirt",
          sku: "POL-BLK-M",
          size: "M",
          color: "Jet Black",
          category: "Polo Shirts",
          quantitySold: 162,
          refundQuantity: 2,
          grossSales: 210600,
          refundAmount: 2600,
          netSales: 208000,
          currentStock: 18,
        },
        {
          rank: 4,
          variantId: "var-104",
          productId: "prod-04",
          productName: "Classic Crewneck Heavyweight Tee",
          sku: "TEE-WHT-XL",
          size: "XL",
          color: "Off White",
          category: "T-Shirts",
          quantitySold: 195,
          refundQuantity: 5,
          grossSales: 195000,
          refundAmount: 5000,
          netSales: 190000,
          currentStock: 62,
        },
        {
          rank: 5,
          variantId: "var-105",
          productId: "prod-05",
          productName: "Denim Trucker Jacket - Washed",
          sku: "JKT-DNM-L",
          size: "L",
          color: "Indigo Blue",
          category: "Outerwear",
          quantitySold: 78,
          refundQuantity: 1,
          grossSales: 187200,
          refundAmount: 2400,
          netSales: 184800,
          currentStock: 14,
        },
        {
          rank: 6,
          variantId: "var-106",
          productId: "prod-06",
          productName: "Tailored Linen Casual Blazer",
          sku: "BLZ-NVY-40",
          size: "40",
          color: "Navy",
          category: "Outerwear",
          quantitySold: 42,
          refundQuantity: 1,
          grossSales: 147000,
          refundAmount: 3500,
          netSales: 143500,
          currentStock: 9,
        },
        {
          rank: 7,
          variantId: "var-107",
          productId: "prod-07",
          productName: "Mandarin Collar Casual Kurta",
          sku: "KRT-WHT-M",
          size: "M",
          color: "Pure White",
          category: "Ethnic Wear",
          quantitySold: 88,
          refundQuantity: 2,
          grossSales: 132000,
          refundAmount: 3000,
          netSales: 129000,
          currentStock: 22,
        },
        {
          rank: 8,
          variantId: "var-108",
          productId: "prod-08",
          productName: "Everyday Relaxed Fit Denim Jeans",
          sku: "JNS-DRK-34",
          size: "34",
          color: "Dark Blue",
          category: "Jeans",
          quantitySold: 72,
          refundQuantity: 3,
          grossSales: 129600,
          refundAmount: 5400,
          netSales: 124200,
          currentStock: 4,
        },
        {
          rank: 9,
          variantId: "var-109",
          productId: "prod-09",
          productName: "Genuine Leather Bifold Wallet",
          sku: "ACC-WLT-BRN",
          size: "Standard",
          color: "Vintage Brown",
          category: "Accessories",
          quantitySold: 94,
          refundQuantity: 1,
          grossSales: 94000,
          refundAmount: 1000,
          netSales: 93000,
          currentStock: 30,
        },
        {
          rank: 10,
          variantId: "var-110",
          productId: "prod-10",
          productName: "Formal Full Grain Leather Belt",
          sku: "ACC-BLT-BLK",
          size: "36",
          color: "Black",
          category: "Accessories",
          quantitySold: 76,
          refundQuantity: 0,
          grossSales: 68400,
          refundAmount: 0,
          netSales: 68400,
          currentStock: 3,
        },
      ],
      refundSummary: {
        refundCount: Math.round(totalSalesCount * 0.024),
        refundAmount: Math.round(totalSales * 0.065),
        refundedQuantity: Math.round(totalSalesCount * 0.038),
      },
      dueSummary: {
        saleCount: Math.round(totalSalesCount * 0.02),
        outstandingAmount: Math.round(totalSales * 0.045),
      },
    },
  };
}

// ─── 2. Sales by Channel ──────────────────────────────────────────────────────
export function getMockFinanceSalesByChannel(
  filters?: FinanceDateRangeFilters | void
): ApiResponse<FinanceSalesByChannelData> {
  const { dateFrom, dateTo, diffDays } = parseDateRange(filters ?? undefined);
  const scale = diffDays / 23;

  const totalSalesAmount = Math.round(1850000 * Math.max(0.2, scale));
  const totalSalesCount = Math.round(1240 * Math.max(0.2, scale));

  return {
    success: true,
    message: "Sales by channel retrieved successfully (Mock)",
    data: {
      filters: { dateFrom, dateTo },
      totalSalesAmount,
      totalSalesCount,
      channels: [
        {
          channel: "OFFLINE",
          salesCount: Math.round(totalSalesCount * 0.46),
          amount: Math.round(totalSalesAmount * 0.475),
          percentage: 47.5,
        },
        {
          channel: "ONLINE",
          salesCount: Math.round(totalSalesCount * 0.26),
          amount: Math.round(totalSalesAmount * 0.27),
          percentage: 27.0,
        },
        {
          channel: "FACEBOOK",
          salesCount: Math.round(totalSalesCount * 0.15),
          amount: Math.round(totalSalesAmount * 0.142),
          percentage: 14.2,
        },
        {
          channel: "WHATSAPP",
          salesCount: Math.round(totalSalesCount * 0.08),
          amount: Math.round(totalSalesAmount * 0.072),
          percentage: 7.2,
        },
        {
          channel: "INSTAGRAM",
          salesCount: Math.round(totalSalesCount * 0.05),
          amount: Math.round(totalSalesAmount * 0.041),
          percentage: 4.1,
        },
      ],
    },
  };
}

// ─── 3. Sales Disposition ─────────────────────────────────────────────────────
export function getMockFinanceSalesDisposition(
  filters?: FinanceDateRangeFilters | void
): ApiResponse<FinanceSalesDispositionData> {
  const { dateFrom, dateTo, diffDays } = parseDateRange(filters ?? undefined);
  const scale = diffDays / 23;

  const soldUnits = Math.max(10, Math.round(120 * scale));
  const retainedUnits = Math.round(soldUnits * 0.875);
  const returnedUnits = Math.round(soldUnits * 0.0833);
  const exchangedUnits = Math.max(1, soldUnits - retainedUnits - returnedUnits);

  const retainedUnitRate = Number(((retainedUnits / soldUnits) * 100).toFixed(2));
  const returnedUnitRate = Number(((returnedUnits / soldUnits) * 100).toFixed(2));
  const exchangedUnitRate = Number(((exchangedUnits / soldUnits) * 100).toFixed(2));

  const salesCount = Math.max(5, Math.round(42 * scale));
  const grossSalesAmount = Math.round(1250000 * scale);
  const refundAmount = Math.round(90000 * scale);
  const netSalesAfterRefunds = grossSalesAmount - refundAmount;
  const refundCount = Math.max(1, Math.round(8 * scale));
  const exchangeCount = Math.max(1, Math.round(4 * scale));

  return {
    success: true,
    message: "Sales disposition retrieved successfully (Mock)",
    data: {
      filters: {
        dateFrom,
        dateTo,
        basis: "SALE_DATE",
      },
      summary: {
        salesCount,
        soldUnits,
        retainedUnits,
        returnedUnits,
        exchangedUnits,
        retainedUnitRate,
        returnedUnitRate,
        exchangedUnitRate,
        grossSalesAmount,
        refundAmount,
        netSalesAfterRefunds,
        refundCount,
        exchangeCount,
      },
      disposition: [
        { type: "RETAINED", units: retainedUnits, percentage: retainedUnitRate },
        { type: "RETURNED", units: returnedUnits, percentage: returnedUnitRate },
        { type: "EXCHANGED", units: exchangedUnits, percentage: exchangedUnitRate },
      ],
    },
  };
}

// ─── 4. Collection Summary ────────────────────────────────────────────────────
export function getMockFinanceCollectionSummary(
  filters?: FinanceDateRangeFilters | void
): ApiResponse<FinanceCollectionSummaryData> {
  const { dateFrom, dateTo, diffDays } = parseDateRange(filters ?? undefined);
  const scale = diffDays / 23;

  const totalCollected = Math.round(1680000 * scale);
  const cashCollected = Math.round(totalCollected * 0.42);
  const onlineCollected = Math.round(totalCollected * 0.46);
  const mixedCollected = totalCollected - cashCollected - onlineCollected;

  return {
    success: true,
    message: "Collection summary retrieved successfully (Mock)",
    data: {
      filters: {
        dateFrom,
        dateTo,
        basis: "PAYMENT_DATE",
      },
      totalCollected,
      cashCollected,
      onlineCollected,
      mixedCollected,
      collectionTypes: [
        {
          type: "ONLINE",
          amount: onlineCollected,
          transactionCount: Math.round(520 * scale),
          percentage: 46.0,
        },
        {
          type: "CASH",
          amount: cashCollected,
          transactionCount: Math.round(480 * scale),
          percentage: 42.0,
        },
        {
          type: "MIXED",
          amount: mixedCollected,
          transactionCount: Math.round(110 * scale),
          percentage: 12.0,
        },
      ],
    },
  };
}

// ─── 5. Profitability ─────────────────────────────────────────────────────────
export function getMockFinanceProfitability(
  filters?: FinanceDateRangeFilters | void
): ApiResponse<FinanceProfitabilityData> {
  const { dateFrom, dateTo, diffDays } = parseDateRange(filters ?? undefined);
  const scale = diffDays / 23;

  const salesCount = Math.round(1240 * scale);
  const grossMerchandiseSales = Math.round(1850000 * scale);
  const refunds = Math.round(grossMerchandiseSales * 0.055);
  const netMerchandiseSales = grossMerchandiseSales - refunds;
  const costOfGoodsSold = Math.round(netMerchandiseSales * 0.58);
  const grossProfit = netMerchandiseSales - costOfGoodsSold;
  const expenses = Math.round(netMerchandiseSales * 0.22);
  const operatingProfit = grossProfit - expenses;
  const soldUnits = Math.round(salesCount * 2.1);

  return {
    success: true,
    message: "Profitability report retrieved successfully (Mock)",
    data: {
      filters: {
        dateFrom,
        dateTo,
        basis: "SALE_DATE",
      },
      summary: {
        salesCount,
        grossMerchandiseSales,
        refunds,
        netMerchandiseSales,
        costOfGoodsSold,
        grossProfit,
        expenses,
        operatingProfit,
        refundCount: Math.round(salesCount * 0.035),
        exchangeCount: Math.round(salesCount * 0.02),
        costCoverage: {
          soldUnits,
          unitsWithCost: Math.round(soldUnits * 0.96),
          unitsMissingCost: Math.round(soldUnits * 0.04),
          exchangeUnitsMissingCost: Math.round(soldUnits * 0.005),
          percentage: 96.0,
        },
      },
    },
  };
}

// ─── 6. Category Ranking ──────────────────────────────────────────────────────
export function getMockFinanceCategoryRanking(
  filters?: FinanceRankingFilters | void
): ApiResponse<FinanceCategoryRankingData> {
  const { dateFrom, dateTo, diffDays } = parseDateRange(filters ?? undefined);
  const limit = filters?.limit ?? 10;
  const scale = diffDays / 23;

  const allCategories = [
    { name: "Formal Shirts", orders: 280, units: 420, sales: 630000 },
    { name: "Trousers & Chinos", orders: 240, units: 360, sales: 540000 },
    { name: "Polo Shirts", orders: 210, units: 310, sales: 403000 },
    { name: "T-Shirts", orders: 260, units: 520, sales: 390000 },
    { name: "Outerwear & Jackets", orders: 95, units: 110, sales: 297000 },
    { name: "Ethnic Wear", orders: 110, units: 140, sales: 210000 },
    { name: "Denim Jeans", orders: 120, units: 150, sales: 270000 },
    { name: "Leather Accessories", orders: 180, units: 210, sales: 168000 },
    { name: "Footwear", orders: 75, units: 85, sales: 153000 },
    { name: "Activewear", orders: 90, units: 130, sales: 117000 },
  ];

  const categories = allCategories.slice(0, limit).map((cat, idx) => ({
    rank: idx + 1,
    categoryId: `cat-${idx + 1}`,
    categoryName: cat.name,
    orderCount: Math.round(cat.orders * scale),
    unitsSold: Math.round(cat.units * scale),
    grossItemSales: Math.round(cat.sales * scale),
  }));

  return {
    success: true,
    message: "Category ranking retrieved successfully (Mock)",
    data: {
      filters: { dateFrom, dateTo },
      categories,
    },
  };
}

// ─── 7. Staff Ranking ─────────────────────────────────────────────────────────
export function getMockFinanceStaffRanking(
  filters?: FinanceRankingFilters | void
): ApiResponse<FinanceStaffRankingData> {
  const { dateFrom, dateTo, diffDays } = parseDateRange(filters ?? undefined);
  const limit = filters?.limit ?? 10;
  const scale = diffDays / 23;

  const allStaff = [
    { id: "staff-1", name: "Rahim Ahmed", count: 245, amount: 416500 },
    { id: "staff-2", name: "Fatima Begum", count: 210, amount: 378000 },
    { id: "staff-3", name: "Tanvir Hasan", count: 185, amount: 314500 },
    { id: "staff-4", name: "Nusrat Jahan", count: 160, amount: 256000 },
    { id: "staff-5", name: "Shakil Mahmud", count: 135, amount: 202500 },
    { id: "staff-6", name: "Mehedi Hasan", count: 115, amount: 161000 },
    { id: "staff-7", name: "Sadia Islam", count: 95, amount: 133000 },
    { id: "staff-8", name: "Kamrul Islam", count: 80, amount: 104000 },
  ];

  const staff = allStaff.slice(0, limit).map((s, idx) => {
    const salesCount = Math.round(s.count * scale);
    const salesAmount = Math.round(s.amount * scale);
    return {
      rank: idx + 1,
      staffId: s.id,
      staffName: s.name,
      salesCount,
      salesAmount,
      averageOrderValue: salesCount > 0 ? Math.round(salesAmount / salesCount) : 1500,
    };
  });

  return {
    success: true,
    message: "Staff ranking retrieved successfully (Mock)",
    data: {
      filters: { dateFrom, dateTo },
      staff,
    },
  };
}

// ─── 8. Customer Ranking ──────────────────────────────────────────────────────
export function getMockFinanceCustomerRanking(
  filters?: FinanceRankingFilters | void
): ApiResponse<FinanceCustomerRankingData> {
  const { dateFrom, dateTo, diffDays } = parseDateRange(filters ?? undefined);
  const limit = filters?.limit ?? 10;
  const scale = diffDays / 23;

  const allCustomers = [
    { id: "cust-1", name: "Zubair Rahman", phone: "01711234567", count: 14, amount: 84000, last: "2026-11-22" },
    { id: "cust-2", name: "Anika Tabassum", phone: "01819876543", count: 11, amount: 68500, last: "2026-11-20" },
    { id: "cust-3", name: "Mahmudul Haque", phone: "01912348901", count: 9, amount: 56000, last: "2026-11-19" },
    { id: "cust-4", name: "Ishrat Zahan", phone: "01678123456", count: 8, amount: 48200, last: "2026-11-18" },
    { id: "cust-5", name: "Sajid Karim", phone: "01555678912", count: 7, amount: 42000, last: "2026-11-16" },
    { id: "cust-6", name: "Farhana Chowdhury", phone: "01789456123", count: 6, amount: 37500, last: "2026-11-15" },
    { id: "cust-7", name: "Asif Iqbal", phone: "01987654321", count: 6, amount: 33000, last: "2026-11-12" },
    { id: "cust-8", name: "Tahmina Akter", phone: "01823456789", count: 5, amount: 29500, last: "2026-11-10" },
  ];

  const customers = allCustomers.slice(0, limit).map((c, idx) => {
    const salesCount = Math.max(1, Math.round(c.count * scale));
    const salesAmount = Math.round(c.amount * scale);
    return {
      rank: idx + 1,
      customerId: c.id,
      customerName: c.name,
      phone: c.phone,
      salesCount,
      salesAmount,
      averageOrderValue: Math.round(salesAmount / salesCount),
      lastPurchaseAt: c.last,
    };
  });

  return {
    success: true,
    message: "Customer ranking retrieved successfully (Mock)",
    data: {
      filters: { dateFrom, dateTo },
      customers,
    },
  };
}

// ─── 9. Inventory Health ──────────────────────────────────────────────────────
export function getMockFinanceInventoryHealth(
  filters?: FinanceInventoryHealthFilters | void
): ApiResponse<FinanceInventoryHealthData> {
  const { dateFrom, dateTo } = parseDateRange(filters ?? undefined);
  const lowStockThreshold = filters?.lowStockThreshold ?? 10;
  const limit = filters?.limit ?? 20;

  const mockItems = [
    { variantId: "var-1", name: "Formal Full Grain Leather Belt", sku: "ACC-BLT-BLK", color: "Black", size: "36", stock: 3, sold: 76, cost: 450 },
    { variantId: "var-2", name: "Everyday Relaxed Fit Denim Jeans", sku: "JNS-DRK-34", color: "Dark Blue", size: "34", stock: 4, sold: 72, cost: 950 },
    { variantId: "var-3", name: "Tailored Linen Casual Blazer", sku: "BLZ-NVY-40", color: "Navy", size: "40", stock: 9, sold: 42, cost: 1850 },
    { variantId: "var-4", name: "Breathable Knit Polo Shirt", sku: "POL-BLK-S", color: "Jet Black", size: "S", stock: 0, sold: 98, cost: 650 },
    { variantId: "var-5", name: "Denim Trucker Jacket - Washed", sku: "JKT-DNM-M", color: "Indigo", size: "M", stock: 2, sold: 54, cost: 1350 },
    { variantId: "var-6", name: "Slim Fit Stretch Chino Pants", sku: "CHN-OLV-30", color: "Olive", size: "30", stock: 5, sold: 65, cost: 820 },
    { variantId: "var-7", name: "Premium Cotton Oxford Shirt", sku: "OXF-WHT-XL", color: "White", size: "XL", stock: 0, sold: 110, cost: 780 },
    { variantId: "var-8", name: "Mandarin Collar Casual Kurta", sku: "KRT-NVY-L", color: "Navy", size: "L", stock: 6, sold: 45, cost: 720 },
  ];

  const items = mockItems.slice(0, limit).map((item) => {
    const daily = Number((item.sold / 30).toFixed(1));
    const status: "OUT_OF_STOCK" | "LOW_STOCK" = item.stock === 0 ? "OUT_OF_STOCK" : "LOW_STOCK";
    return {
      variantId: item.variantId,
      productName: item.name,
      sku: item.sku,
      color: item.color,
      size: item.size,
      stockQty: item.stock,
      unitsSold: item.sold,
      averageDailySales: daily,
      daysOfStockRemaining: item.stock > 0 && daily > 0 ? Math.round(item.stock / daily) : 0,
      unitCost: item.cost,
      stockValue: item.stock * item.cost,
      status,
    };
  });

  const outOfStockCount = items.filter((i) => i.stockQty === 0).length;
  const lowStockCount = items.filter((i) => i.stockQty > 0 && i.stockQty <= lowStockThreshold).length;
  const totalValue = items.reduce((sum, i) => sum + i.stockValue, 0);

  return {
    success: true,
    message: "Inventory health retrieved successfully (Mock)",
    data: {
      filters: {
        dateFrom,
        dateTo,
        lowStockThreshold,
      },
      summary: {
        totalVariants: 480,
        outOfStockVariants: outOfStockCount,
        lowStockVariants: lowStockCount,
        inventoryValueAtCurrentCost: totalValue + 2450000,
      },
      items,
    },
  };
}

// ─── 10. Order Operations ─────────────────────────────────────────────────────
export function getMockFinanceOrderOperations(
  filters?: FinanceDateRangeFilters | void
): ApiResponse<FinanceOrderOperationsData> {
  const { dateFrom, dateTo, diffDays } = parseDateRange(filters ?? undefined);
  const scale = diffDays / 23;

  const totalOrders = Math.round(1450 * scale);
  const cancelledOrders = Math.round(totalOrders * 0.042);
  const cancellationRate = Number(((cancelledOrders / totalOrders) * 100).toFixed(2));

  return {
    success: true,
    message: "Order operations report retrieved successfully (Mock)",
    data: {
      filters: { dateFrom, dateTo },
      summary: {
        totalOrders,
        cancelledOrders,
        cancellationRate,
      },
      ordersByStatus: [
        { status: "COMPLETED", count: Math.round(totalOrders * 0.72), percentage: 72.0 },
        { status: "CONFIRMED", count: Math.round(totalOrders * 0.12), percentage: 12.0 },
        { status: "SHIPPED", count: Math.round(totalOrders * 0.08), percentage: 8.0 },
        { status: "CANCELLED", count: cancelledOrders, percentage: cancellationRate },
        { status: "PENDING", count: Math.round(totalOrders * 0.038), percentage: 3.8 },
      ],
      shipmentsByStatus: [
        { status: "DELIVERED", count: Math.round(totalOrders * 0.72) },
        { status: "IN_TRANSIT", count: Math.round(totalOrders * 0.09) },
        { status: "PICKED_UP", count: Math.round(totalOrders * 0.04) },
        { status: "RETURNED", count: Math.round(totalOrders * 0.03) },
      ],
    },
  };
}

// ─── 11. Expense Monitoring ───────────────────────────────────────────────────
export function getMockFinanceExpenseMonitoring(
  filters?: FinanceExpenseMonitoringFilters | void
): ApiResponse<FinanceExpenseMonitoringData> {
  const { dateFrom, dateTo, diffDays } = parseDateRange(filters ?? undefined);
  const limit = filters?.limit ?? 10;
  const scale = diffDays / 23;

  const totalExpenses = Math.round(620000 * scale);
  const expenseCount = Math.round(85 * scale);

  const highestExpenses = [
    {
      id: "exp-rec-1",
      categoryName: "Store Rent & Utilities",
      amount: 110000,
      expenseDate: "2026-11-01",
      description: "Monthly Dhanmondi Flagship Outlet Rent",
    },
    {
      id: "exp-rec-2",
      categoryName: "Inventory Procurement",
      amount: 85000,
      expenseDate: "2026-11-08",
      description: "Winter Collection Fabric & Stitching Batch #4",
    },
    {
      id: "exp-rec-3",
      categoryName: "Staff Salaries & Overtime",
      amount: 65000,
      expenseDate: "2026-11-05",
      description: "Sales Associate Incentives & Overtime",
    },
    {
      id: "exp-rec-4",
      categoryName: "Digital Marketing & Ads",
      amount: 45000,
      expenseDate: "2026-11-12",
      description: "Meta Ads Winter Flash Sale Campaign",
    },
    {
      id: "exp-rec-5",
      categoryName: "Courier & Packaging",
      amount: 32000,
      expenseDate: "2026-11-15",
      description: "Custom Branded Poly Bags & Cartons",
    },
  ].slice(0, limit);

  return {
    success: true,
    message: "Expense monitoring report retrieved successfully (Mock)",
    data: {
      filters: { dateFrom, dateTo },
      summary: {
        expenseCount,
        totalExpenses,
      },
      expensesByCategory: [
        { categoryId: "cat-proc", categoryName: "Inventory Procurement", expenseCount: 22, amount: Math.round(totalExpenses * 0.52) },
        { categoryId: "cat-rent", categoryName: "Store Rent & Utilities", expenseCount: 4, amount: Math.round(totalExpenses * 0.18) },
        { categoryId: "cat-sal", categoryName: "Staff Salaries & Overtime", expenseCount: 8, amount: Math.round(totalExpenses * 0.14) },
        { categoryId: "cat-cour", categoryName: "Courier & Packaging", expenseCount: 38, amount: Math.round(totalExpenses * 0.08) },
        { categoryId: "cat-mkt", categoryName: "Digital Marketing & Ads", expenseCount: 8, amount: Math.round(totalExpenses * 0.05) },
        { categoryId: "cat-off", categoryName: "Office Supplies & Maintenance", expenseCount: 5, amount: Math.round(totalExpenses * 0.03) },
      ],
      highestExpenses,
      recurringSchedules: [
        {
          categoryId: "cat-rent",
          categoryName: "Store Rent & Utilities",
          frequency: "MONTHLY",
          interval: 1,
          expectedAmountPerOccurrence: 110000,
          startDate: "2026-01-01",
          endDate: null,
        },
        {
          categoryId: "cat-sal",
          categoryName: "Staff Salaries & Overtime",
          frequency: "MONTHLY",
          interval: 1,
          expectedAmountPerOccurrence: 85000,
          startDate: "2026-01-01",
          endDate: null,
        },
        {
          categoryId: "cat-mkt",
          categoryName: "Digital Marketing & Ads",
          frequency: "WEEKLY",
          interval: 1,
          expectedAmountPerOccurrence: 12000,
          startDate: "2026-09-01",
          endDate: "2026-12-31",
        },
      ],
    },
  };
}

// ─── Legacy helper functions for UI components ────────────────────────────────
export function getMockDispositionReport(filters?: {
  dateFrom?: string;
  dateTo?: string;
  basis?: string;
}): SalesDispositionReport {
  return getMockFinanceSalesDisposition(filters).data;
}

export function getMockChannelBreakdownReport(filters?: {
  dateFrom?: string;
  dateTo?: string;
}): ChannelBreakdownReport {
  const channelData = getMockFinanceSalesByChannel(filters).data;
  return {
    filters: channelData.filters,
    totalSalesAmount: channelData.totalSalesAmount,
    totalSalesCount: channelData.totalSalesCount,
    channels: channelData.channels.map((c) => ({
      channel: c.channel,
      salesCount: c.salesCount,
      amount: c.amount,
      percentage: c.percentage,
    })),
  };
}
