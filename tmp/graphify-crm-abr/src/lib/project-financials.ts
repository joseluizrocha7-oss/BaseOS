type NumericLike = string | number | null | undefined;

export function toNumber(value: NumericLike) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

export function daysSince(value: Date | string | null | undefined) {
  if (!value) {
    return 0;
  }

  const date = typeof value === "string" ? new Date(value) : value;
  const diff = Date.now() - date.getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export type ProjectFinancialInput = {
  materialCost?: NumericLike;
  factoryCost?: NumericLike;
  lossMargin?: NumericLike;
  invisibleCosts?: NumericLike;
  rtMargin?: NumericLike;
  hourlyRate?: NumericLike;
  estimatedHours?: NumericLike;
  installerPercent?: NumericLike;
  taxRate?: NumericLike;
  taxGovRate?: NumericLike;
  anticipationRate?: NumericLike;
  lossCost?: NumericLike;
  invisibleCostValue?: NumericLike;
  hourlyCostValue?: NumericLike;
  installerCost?: NumericLike;
  taxCost?: NumericLike;
  taxGovCost?: NumericLike;
  rtCost?: NumericLike;
  totalCost?: NumericLike;
  desiredProfit?: NumericLike;
  finalPrice?: NumericLike;
  netProfit?: NumericLike;
  netMarginPercent?: NumericLike;
  markupApplied?: NumericLike;
};

export function getProjectFinancialSnapshot(project: ProjectFinancialInput) {
  const materialCost = toNumber(project.materialCost);
  const lossMargin = toNumber(project.lossMargin);
  const invisibleCosts = toNumber(project.invisibleCosts);
  const rtMargin = toNumber(project.rtMargin);
  const hourlyRate = toNumber(project.hourlyRate);
  const estimatedHours = toNumber(project.estimatedHours);
  const installerPercent = toNumber(project.installerPercent);
  const taxRate = toNumber(project.taxRate);
  const taxGovRate = toNumber(project.taxGovRate);
  const anticipationRate = toNumber(project.anticipationRate);

  const computedLossCost = materialCost * (lossMargin / 100);
  const computedInvisibleCostValue = materialCost * (invisibleCosts / 100);
  const computedHourlyCostValue = hourlyRate * estimatedHours;

  const lossCost = toNumber(project.lossCost) || computedLossCost;
  const invisibleCostValue = toNumber(project.invisibleCostValue) || computedInvisibleCostValue;
  const hourlyCostValue = toNumber(project.hourlyCostValue) || computedHourlyCostValue;
  const factoryCost =
    toNumber(project.factoryCost) || materialCost + lossCost + invisibleCostValue + hourlyCostValue;

  const finalPrice = toNumber(project.finalPrice);
  const installerCost = toNumber(project.installerCost) || finalPrice * (installerPercent / 100);
  
  // Lógica corrigida: Taxas se somam no percentual de desconto
  const taxCost = toNumber(project.taxCost) || finalPrice * (taxRate / 100 + anticipationRate / 100);
  const taxGovCost = toNumber(project.taxGovCost) || finalPrice * (taxGovRate / 100);
  const rtCost = toNumber(project.rtCost) || finalPrice * (rtMargin / 100);
  const totalCost = toNumber(project.totalCost) || factoryCost + installerCost + taxCost + taxGovCost + rtCost;
  const netProfit = toNumber(project.netProfit) || finalPrice - totalCost || toNumber(project.desiredProfit);
  const netMarginPercent =
    toNumber(project.netMarginPercent) || (finalPrice > 0 ? (netProfit / finalPrice) * 100 : 0);
  const markupApplied = toNumber(project.markupApplied) || (factoryCost > 0 ? finalPrice / factoryCost : 0);

  return {
    materialCost,
    lossCost,
    invisibleCostValue,
    hourlyCostValue,
    factoryCost,
    installerCost,
    taxCost,
    taxGovCost,
    rtCost,
    totalCost,
    finalPrice,
    netProfit,
    netMarginPercent,
    markupApplied,
  };
}
