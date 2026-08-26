import { getProjectFinancialSnapshot } from "@/lib/project-financials";

type NumericProject = {
  id: string;
  title: string;
  clientName: string | null;
  status: string | null;
  createdAt: Date | string | null;
};

type ProjectWithFinancials = NumericProject & Parameters<typeof getProjectFinancialSnapshot>[0];

export type DashboardPeriod = "7d" | "30d" | "month" | "all" | "custom";

export function fmtBRL(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

export function fmtPct(value: number) {
  return `${value.toFixed(1)}%`;
}

export function getPeriodLabel(period: DashboardPeriod, from?: string, to?: string) {
  if (period === "7d") return "Ultimos 7 dias";
  if (period === "30d") return "Ultimos 30 dias";
  if (period === "month") return "Este mes";
  if (period === "all") return "Todo o historico";
  if (from || to) {
    const fromLabel = from || "...";
    const toLabel = to || "...";
    return `${fromLabel} ate ${toLabel}`;
  }
  return "Periodo personalizado";
}

export function resolveDateRange(period: DashboardPeriod, from?: string, to?: string) {
  const now = new Date();
  const endDate = to ? new Date(`${to}T23:59:59`) : now;
  let startDate: Date | null = null;

  if (period === "7d") {
    startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
  } else if (period === "30d") {
    startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 29);
    startDate.setHours(0, 0, 0, 0);
  } else if (period === "month") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (period === "custom") {
    startDate = from ? new Date(`${from}T00:00:00`) : null;
  }

  return { startDate, endDate };
}

export function filterProjectsByPeriod<T extends { createdAt: Date | string | null }>(
  projects: T[],
  period: DashboardPeriod,
  from?: string,
  to?: string,
) {
  if (period === "all" && !from && !to) return projects;

  const { startDate, endDate } = resolveDateRange(period, from, to);

  return projects.filter((project) => {
    if (!project.createdAt) return false;
    const createdAt = project.createdAt instanceof Date ? project.createdAt : new Date(project.createdAt);

    if (startDate && createdAt < startDate) return false;
    if (endDate && createdAt > endDate) return false;
    return true;
  });
}

export function buildDashboardReport(projects: ProjectWithFinancials[]) {
  const activeStatuses = new Set(["closed", "production", "delivered"]);
  const funnelCounts = { budget: 0, negotiation: 0, closed: 0, production: 0, delivered: 0 };

  let pipelineValue = 0;
  let revenueInExecution = 0;
  let materialCostTotal = 0;
  let totalCost = 0;
  let netProfit = 0;

  const rankedProjects = projects.map((project) => {
    const snapshot = getProjectFinancialSnapshot(project);
    const status = (project.status || "budget") as keyof typeof funnelCounts;

    pipelineValue += snapshot.finalPrice;
    if (status in funnelCounts) {
      funnelCounts[status] += 1;
    }

    if (activeStatuses.has(project.status || "")) {
      revenueInExecution += snapshot.finalPrice;
      materialCostTotal += snapshot.materialCost;
      totalCost += snapshot.totalCost;
      netProfit += snapshot.netProfit;
    }

    return {
      id: project.id,
      title: project.title,
      client: project.clientName || "Cliente em definicao",
      status: project.status || "budget",
      createdAt: project.createdAt,
      finalPrice: snapshot.finalPrice,
      totalCost: snapshot.totalCost,
      materialCost: snapshot.materialCost,
      netProfit: snapshot.netProfit,
      netMarginPercent: snapshot.netMarginPercent,
    };
  });

  const averageTicket = projects.length ? pipelineValue / projects.length : 0;
  const averageMargin = revenueInExecution > 0 ? (netProfit / revenueInExecution) * 100 : 0;
  const totalFunnel = Object.values(funnelCounts).reduce((sum, count) => sum + count, 0) || 1;
  const profitableProjects = [...rankedProjects].sort((a, b) => b.netProfit - a.netProfit).slice(0, 5);

  return {
    funnelCounts,
    pipelineValue,
    revenueInExecution,
    materialCostTotal,
    totalCost,
    netProfit,
    averageTicket,
    averageMargin,
    totalFunnel,
    rankedProjects,
    profitableProjects,
  };
}
