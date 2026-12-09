import { averageEvidenceScore } from "./evidenceEngine.ts";
import {
  DesignRating,
  EvidenceDimensionKey,
  OperatingConclusion,
  SampleResult,
  WorkbenchState,
} from "../types/assurance.ts";

export interface DashboardMetrics {
  totalControls: number;
  keyControls: number;
  controlsDesignAssessed: number;
  controlsOperatingTested: number;
  controlsFullyAssessed: number;
  testingProgressPct: number;
  designOutcomes: Record<DesignRating, number>;
  operatingOutcomes: Record<OperatingConclusion, number>;
  samplesTotal: number;
  sampleOutcomes: Record<SampleResult, number>;
  samplePassRatePct: number;
  evidenceTotal: number;
  evidenceExceptionsCount: number;
  avgEvidenceDimensionScores: Record<EvidenceDimensionKey, number>;
  overallEvidenceAvg: number;
  openExceptions: number;
  systemicExceptions: number;
  openDeficiencies: number;
  remediationsTotal: number;
  remediationsClosed: number;
  remediationsOverdue: number;
  remediationAgeing: {
    "0-30d": number;
    "31-60d": number;
    "61-90d": number;
    "90+d": number;
  };
  exceptionByRiskCategory: { category: string; count: number }[];
  designVsOperatingMatrix: {
    controlId: string;
    controlName: string;
    design: DesignRating;
    operating: OperatingConclusion;
    openExceptions: number;
  }[];
}

export function computeDashboardMetrics(state: WorkbenchState): DashboardMetrics {
  const totalControls = state.controls.length;
  const keyControls = state.controls.filter((c) => c.isKeyControl).length;

  const designOutcomes: Record<DesignRating, number> = {
    Effective: 0,
    "Partially Effective": 0,
    Ineffective: 0,
    "Insufficient Evidence": 0,
    "Not Assessed": 0,
  };

  const operatingOutcomes: Record<OperatingConclusion, number> = {
    Effective: 0,
    "Effective with Observations": 0,
    Ineffective: 0,
    "Unable to Conclude": 0,
    "Not Tested": 0,
  };

  let controlsDesignAssessed = 0;
  let controlsOperatingTested = 0;
  let controlsFullyAssessed = 0;

  const designVsOperatingMatrix = state.controls.map((ctrl) => {
    const da = state.designAssessments.find((d) => d.controlId === ctrl.id);
    const tp = state.testingPlans.find((t) => t.controlId === ctrl.id);
    const design = da?.overallDesignConclusion ?? "Not Assessed";
    const operating = tp?.overallOperatingConclusion ?? "Not Tested";

    designOutcomes[design] += 1;
    operatingOutcomes[operating] += 1;

    const hasDesign = design !== "Not Assessed";
    const hasOperating = operating !== "Not Tested";
    if (hasDesign) controlsDesignAssessed += 1;
    if (hasOperating) controlsOperatingTested += 1;
    if (hasDesign && hasOperating) controlsFullyAssessed += 1;

    const openExceptions = state.exceptions.filter(
      (e) => e.controlId === ctrl.id && e.status !== "Closed"
    ).length;

    return {
      controlId: ctrl.id,
      controlName: ctrl.name,
      design,
      operating,
      openExceptions,
    };
  });

  const testingProgressPct =
    totalControls === 0
      ? 0
      : Math.round(
          ((controlsDesignAssessed + controlsOperatingTested) / (totalControls * 2)) * 100
        );

  const sampleOutcomes: Record<SampleResult, number> = {
    Pass: 0,
    Fail: 0,
    Partial: 0,
    "Unable to conclude": 0,
    "Not applicable": 0,
  };
  for (const s of state.samples) {
    sampleOutcomes[s.result] += 1;
  }
  const applicableSamples = state.samples.filter((s) => s.result !== "Not applicable").length;
  const samplePassRatePct =
    applicableSamples === 0
      ? 0
      : Math.round((sampleOutcomes.Pass / applicableSamples) * 100);

  const evidenceExceptionsCount = state.evidenceAssessments.filter(
    (ea) =>
      ea.classification === "Insufficient" ||
      ea.classification === "Inconsistent" ||
      ea.classification === "Missing" ||
      ea.classification === "Requires further validation"
  ).length;

  const dimSums: Record<EvidenceDimensionKey, number> = {
    completeness: 0,
    accuracy: 0,
    consistency: 0,
    traceability: 0,
    relevance: 0,
    timeliness: 0,
    sufficiency: 0,
  };

  for (const ea of state.evidenceAssessments) {
    (Object.keys(dimSums) as EvidenceDimensionKey[]).forEach((k) => {
      dimSums[k] += ea.dimensions[k].score;
    });
  }

  const eaCount = state.evidenceAssessments.length;
  const avgEvidenceDimensionScores = (Object.keys(dimSums) as EvidenceDimensionKey[]).reduce(
    (acc, k) => {
      acc[k] = eaCount === 0 ? 0 : Number((dimSums[k] / eaCount).toFixed(2));
      return acc;
    },
    {} as Record<EvidenceDimensionKey, number>
  );

  const overallEvidenceAvg =
    eaCount === 0
      ? 0
      : Number(
          (
            state.evidenceAssessments.reduce((sum, ea) => sum + averageEvidenceScore(ea), 0) /
            eaCount
          ).toFixed(2)
        );

  const openExceptions = state.exceptions.filter((e) => e.status !== "Closed").length;
  const systemicExceptions = state.exceptions.filter(
    (e) => e.exceptionNature === "Systemic Control Weakness" && e.status !== "Closed"
  ).length;
  const openDeficiencies = state.deficiencies.filter((d) => d.status !== "Closed").length;

  const now = Date.now();
  const remediationAgeing = { "0-30d": 0, "31-60d": 0, "61-90d": 0, "90+d": 0 };
  let remediationsOverdue = 0;

  for (const rem of state.remediations) {
    if (rem.implementationStatus !== "Closed") {
      const createdMs = new Date(rem.createdDate).getTime();
      const ageDays = Math.max(0, Math.floor((now - createdMs) / (1000 * 60 * 60 * 24)));
      if (ageDays <= 30) remediationAgeing["0-30d"] += 1;
      else if (ageDays <= 60) remediationAgeing["31-60d"] += 1;
      else if (ageDays <= 90) remediationAgeing["61-90d"] += 1;
      else remediationAgeing["90+d"] += 1;

      if (new Date(rem.targetDate).getTime() < now) {
        remediationsOverdue += 1;
      }
    }
  }

  const catMap = new Map<string, number>();
  for (const ex of state.exceptions) {
    const ctrl = state.controls.find((c) => c.id === ex.controlId);
    const cat = ctrl?.riskCategory ?? "Other";
    catMap.set(cat, (catMap.get(cat) ?? 0) + 1);
  }
  const exceptionByRiskCategory = Array.from(catMap.entries()).map(([category, count]) => ({
    category,
    count,
  }));

  return {
    totalControls,
    keyControls,
    controlsDesignAssessed,
    controlsOperatingTested,
    controlsFullyAssessed,
    testingProgressPct,
    designOutcomes,
    operatingOutcomes,
    samplesTotal: state.samples.length,
    sampleOutcomes,
    samplePassRatePct,
    evidenceTotal: state.evidenceRecords.length,
    evidenceExceptionsCount,
    avgEvidenceDimensionScores,
    overallEvidenceAvg,
    openExceptions,
    systemicExceptions,
    openDeficiencies,
    remediationsTotal: state.remediations.length,
    remediationsClosed: state.remediations.filter((r) => r.implementationStatus === "Closed")
      .length,
    remediationsOverdue,
    remediationAgeing,
    exceptionByRiskCategory,
    designVsOperatingMatrix,
  };
}
