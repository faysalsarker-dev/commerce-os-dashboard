import type {
  FinanceChartPoint,
  FinanceReport,
  FinanceReportFilters,
} from "@/types/data-types/finance/finance.types";
import type { ApiResponse } from "@/types/shared";

function formatISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getMockFinanceReport(
  filters?: FinanceReportFilters | void
): ApiResponse<FinanceReport> {
  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const dateFrom = filters?.dateFrom || formatISO(defaultFrom);
  const dateTo = filters?.dateTo || formatISO(now);
  const granularity = filters?.granularity || "DAILY";
  const type = filters?.type || "BOTH";
  const limit = filters?.limit || 10;

  // Generate chart points according to requested date range
  const chartPoints: FinanceChartPoint[] = [];

  const fromDate = new Date(`${dateFrom}T00:00:00`);
  const toDate = new Date(`${dateTo}T00:00:00`);
  const diffDays = Math.max(
    1,
    Math.round((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24))
  );

  if (granularity === "MONTHLY" || diffDays > 120) {
    // Generate monthly points (last 12 months)
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), i, 1);
      if (d > now && i > now.getMonth()) break;
      const monthStr = `${now.getFullYear()}-${String(i + 1).padStart(2, "0")}-01`;
      const baseIncome = 1200000 + (i * 85000) + ((i % 3) * 45000);
      const baseExpense = 450000 + (i * 28000) + ((i % 2) * 35000);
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
    // Daily points
    const count = Math.min(Math.max(diffDays + 1, 7), 60);
    const startPoint = new Date(toDate);
    startPoint.setDate(startPoint.getDate() - (count - 1));

    for (let i = 0; i < count; i++) {
      const cur = new Date(startPoint);
      cur.setDate(cur.getDate() + i);
      const dayStr = formatISO(cur);

      const dayOfWeek = cur.getDay(); // 0 is Sun, 5 is Fri, 6 is Sat
      const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
      const multiplier = isWeekend ? 1.35 : 1.0;

      const income = Math.round((55000 + (i * 1200) + ((i % 5) * 6000)) * multiplier);
      const expense = Math.round((18000 + (i * 450) + ((i % 4) * 3500)) * (isWeekend ? 1.15 : 1.0));
      const sales = Math.round(income * 1.07);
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

  // Calculate totals from points
  const totalIncome = chartPoints.reduce((sum, p) => sum + p.income, 0);
  const totalExpense = chartPoints.reduce((sum, p) => sum + p.expense, 0);
  const totalSales = chartPoints.reduce((sum, p) => sum + (p.sales ?? p.income), 0);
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
        averageOrderValue: totalSalesCount > 0 ? Math.round(totalSales / totalSalesCount) : 1450,
        lowStockVariants: 12,
      },
      chart: chartPoints,
      salesByChannel: [
        { channel: "OFFLINE", salesCount: Math.round(totalSalesCount * 0.46), amount: Math.round(totalSales * 0.47), percentage: 47.5 },
        { channel: "ONLINE", salesCount: Math.round(totalSalesCount * 0.26), amount: Math.round(totalSales * 0.27), percentage: 27.0 },
        { channel: "FACEBOOK", salesCount: Math.round(totalSalesCount * 0.15), amount: Math.round(totalSales * 0.14), percentage: 14.2 },
        { channel: "WHATSAPP", salesCount: Math.round(totalSalesCount * 0.08), amount: Math.round(totalSales * 0.07), percentage: 7.2 },
        { channel: "INSTAGRAM", salesCount: Math.round(totalSalesCount * 0.05), amount: Math.round(totalSales * 0.04), percentage: 4.1 },
      ],
      salesByPaymentMethod: [
        { method: "BKASH", transactionCount: Math.round(totalSalesCount * 0.38), amount: Math.round(totalSales * 0.374), percentage: 37.4 },
        { method: "CASH", transactionCount: Math.round(totalSalesCount * 0.32), amount: Math.round(totalSales * 0.31), percentage: 31.0 },
        { method: "CARD", transactionCount: Math.round(totalSalesCount * 0.15), amount: Math.round(totalSales * 0.18), percentage: 18.0 },
        { method: "NAGAD", transactionCount: Math.round(totalSalesCount * 0.10), amount: Math.round(totalSales * 0.09), percentage: 9.0 },
        { method: "BANK_TRANSFER", transactionCount: Math.round(totalSalesCount * 0.05), amount: Math.round(totalSales * 0.046), percentage: 4.6 },
      ],
      expensesByCategory: [
        { categoryId: "exp-1", categoryName: "Inventory Procurement", expenseCount: 18, amount: Math.round(totalExpense * 0.528), percentage: 52.8 },
        { categoryId: "exp-2", categoryName: "Store Rent & Utilities", expenseCount: 5, amount: Math.round(totalExpense * 0.176), percentage: 17.6 },
        { categoryId: "exp-3", categoryName: "Staff Salaries & Overtime", expenseCount: 8, amount: Math.round(totalExpense * 0.145), percentage: 14.5 },
        { categoryId: "exp-4", categoryName: "Courier & Packaging", expenseCount: 34, amount: Math.round(totalExpense * 0.079), percentage: 7.9 },
        { categoryId: "exp-5", categoryName: "Digital Marketing & Ads", expenseCount: 11, amount: Math.round(totalExpense * 0.044), percentage: 4.4 },
        { categoryId: "exp-6", categoryName: "Office Supplies & Maintenance", expenseCount: 7, amount: Math.round(totalExpense * 0.028), percentage: 2.8 },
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
