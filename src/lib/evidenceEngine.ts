import {
  DesignAssessment,
  EvidenceAssessment,
  EvidenceDimensionKey,
  EvidenceRecord,
  Exception,
  Population,
  RemediationAction,
  Retest,
  Sample,
  TestingPlan,
  Walkthrough,
} from "../types/assurance.ts";

export const EVIDENCE_DIMENSIONS: {
  key: EvidenceDimensionKey;
  label: string;
  guidance: string;
}[] = [
  {
    key: "completeness",
    label: "Completeness",
    guidance: "Full population/period covered with no truncated pages or missing approvals.",
  },
  {
    key: "accuracy",
    label: "Accuracy",
    guidance: "Figures, timestamps, and identifiers tie back to authoritative system outputs.",
  },
  {
    key: "consistency",
    label: "Consistency",
    guidance: "Corroborates control description, walkthrough steps, and parallel samples.",
  },
  {
    key: "traceability",
    label: "Traceability",
    guidance: "Independent audit trail back to source query, batch ID, or system log.",
  },
  {
    key: "relevance",
    label: "Relevance",
    guidance: "Directly demonstrates execution of the stated control objective.",
  },
  {
    key: "timeliness",
    label: "Timeliness",
    guidance: "Executed within required control SLA/frequency prior to downstream impact.",
  },
  {
    key: "sufficiency",
    label: "Sufficiency",
    guidance: "Provides persuasive, objective basis for an independent reviewer to concur.",
  },
];

export interface DefensibilityCheck {
  allowed: boolean;
  warnings: string[];
  blockers: string[];
}

export function averageEvidenceScore(assessment?: EvidenceAssessment): number {
  if (!assessment) return 0;
  const values = Object.values(assessment.dimensions).map((d) => d.score);
  return Number((values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(2));
}

export function validateEvidenceClassification(
  record: EvidenceRecord,
  assessment: EvidenceAssessment,
  sufficientThreshold = 3.8
): DefensibilityCheck {
  const warnings: string[] = [];
  const blockers: string[] = [];
  const scores = Object.entries(assessment.dimensions) as [
    EvidenceDimensionKey,
    { score: number; notes: string }
  ][];
  const minScore = Math.min(...scores.map(([, d]) => d.score));
  const avg = averageEvidenceScore(assessment);

  if (record.uploadedFileName && record.reviewStatus === "Draft") {
    warnings.push(
      "File attachment metadata is present, but upload alone never verifies authenticity or completeness. Complete 7-dimension evaluation."
    );
  }

  if (assessment.classification === "Sufficient") {
    if (minScore <= 2) {
      blockers.push(
        `Cannot classify as 'Sufficient' while a dimension is scored ${minScore}/5. Reclassify or resolve the underlying gap.`
      );
    }
    if (avg < sufficientThreshold) {
      blockers.push(
        `Average 7-dimension score (${avg}/5) is below the ${sufficientThreshold.toFixed(2)} threshold required for 'Sufficient'.`
      );
    }
    if (
      assessment.identifiedGaps.trim().length > 0 &&
      !assessment.identifiedGaps.toLowerCase().includes("none")
    ) {
      warnings.push(
        "Identified gaps are recorded; consider 'Sufficient with observations' instead of 'Sufficient'."
      );
    }
  }

  const weakDimensions = scores.filter(([, d]) => d.score <= 2).map(([k]) => k);
  if (weakDimensions.length > 0) {
    warnings.push(`Weak evidence dimensions (<=2/5): ${weakDimensions.join(", ")}.`);
  }

  return {
    allowed: blockers.length === 0,
    warnings,
    blockers,
  };
}

export function validateDesignConclusion(
  assessment: DesignAssessment,
  walkthrough?: Walkthrough
): DefensibilityCheck {
  const warnings: string[] = [];
  const blockers: string[] = [];

  if (!walkthrough || walkthrough.executionSteps.filter((s) => s.trim()).length === 0) {
    blockers.push("Walkthrough execution steps must be documented before concluding design.");
  }

  const ineffectiveAttrs = assessment.attributes.filter(
    (a) => a.rating === "Ineffective" || a.rating === "Insufficient Evidence"
  );
  const partialAttrs = assessment.attributes.filter((a) => a.rating === "Partially Effective");
  const unassessedAttrs = assessment.attributes.filter((a) => a.rating === "Not Assessed");
  const emptyRationales = assessment.attributes.filter((a) => a.rationale.trim().length < 15);

  if (emptyRationales.length > 0) {
    warnings.push(
      `${emptyRationales.length} design attribute(s) lack substantive rationale (>=15 characters).`
    );
  }

  if (assessment.overallDesignConclusion === "Effective") {
    if (unassessedAttrs.length > 0) {
      blockers.push("Cannot conclude 'Effective' while design attributes remain 'Not Assessed'.");
    }
    if (ineffectiveAttrs.length > 0) {
      blockers.push(
        `Cannot conclude 'Effective' when ${ineffectiveAttrs
          .map((a) => a.attribute)
          .join(", ")} rated Ineffective or Insufficient Evidence.`
      );
    }
    if (partialAttrs.length >= 2) {
      warnings.push(
        `${partialAttrs.length} attributes are rated 'Partially Effective'. Verify whether overall conclusion should be 'Partially Effective'.`
      );
    }
    if (
      walkthrough &&
      walkthrough.identifiedDesignWeaknesses.trim().length > 0 &&
      !walkthrough.identifiedDesignWeaknesses.toLowerCase().includes("none")
    ) {
      warnings.push(
        "Walkthrough recorded design weaknesses; rationale must justify why residual design remains Effective."
      );
    }
  }

  return {
    allowed: blockers.length === 0,
    warnings,
    blockers,
  };
}

export function validateOperatingConclusion(
  plan: TestingPlan,
  population: Population | undefined,
  samples: Sample[],
  evidenceRecords: EvidenceRecord[],
  evidenceAssessments: EvidenceAssessment[],
  exceptions: Exception[],
  requireIpeVerification = true
): DefensibilityCheck {
  const warnings: string[] = [];
  const blockers: string[] = [];

  if (!population || !population.completenessVerified) {
    if (requireIpeVerification && plan.overallOperatingConclusion === "Effective") {
      blockers.push(
        "Population completeness (IPE) is not verified. Methodology requires IPE verification before concluding 'Effective'."
      );
    } else {
      warnings.push(
        "Population completeness has not been verified (IPE). Operating conclusion remains exposed to completeness challenge."
      );
    }
  }

  if (samples.length === 0 && plan.overallOperatingConclusion !== "Not Tested") {
    blockers.push("Cannot assign an operating effectiveness conclusion without tested samples.");
  }

  const failedSamples = samples.filter((s) => s.result === "Fail");
  const inconclusiveSamples = samples.filter(
    (s) => s.result === "Unable to conclude" || s.result === "Partial"
  );

  for (const sample of samples.filter((s) => s.result === "Pass")) {
    const sampleEv = evidenceRecords.filter((e) => e.sampleId === sample.id);
    if (sampleEv.length === 0) {
      blockers.push(
        `Sample ${sample.sampleRef} is marked 'Pass' with zero supporting evidence records.`
      );
    } else {
      const sampleAssessments = sampleEv
        .map((e) => evidenceAssessments.find((a) => a.evidenceId === e.id))
        .filter((a): a is EvidenceAssessment => Boolean(a));
      const badEv = sampleAssessments.some(
        (a) =>
          a.classification === "Insufficient" ||
          a.classification === "Missing" ||
          a.classification === "Inconsistent"
      );
      if (badEv) {
        blockers.push(
          `Sample ${sample.sampleRef} is marked 'Pass' despite evidence classified Insufficient, Missing, or Inconsistent.`
        );
      }
    }
  }

  if (
    plan.overallOperatingConclusion === "Effective" &&
    (failedSamples.length > 0 || inconclusiveSamples.length > 0)
  ) {
    blockers.push(
      `Cannot conclude 'Effective' with ${failedSamples.length} failed and ${inconclusiveSamples.length} partial/inconclusive sample(s).`
    );
  }

  if (failedSamples.length > 0 && plan.deviationEvaluationSummary.trim().length < 20) {
    warnings.push(
      "Failed sample(s) exist: document explicit isolated-vs-systemic deviation evaluation before finalising."
    );
  }

  const systemicExceptions = exceptions.filter(
    (e) => e.exceptionNature === "Systemic Control Weakness" && e.status !== "Closed"
  );
  if (
    systemicExceptions.length > 0 &&
    (plan.overallOperatingConclusion === "Effective" ||
      plan.overallOperatingConclusion === "Effective with Observations")
  ) {
    blockers.push(
      `${systemicExceptions.length} open Systemic Control Weakness exception(s) preclude an Effective conclusion.`
    );
  }

  return {
    allowed: blockers.length === 0,
    warnings,
    blockers,
  };
}

export function validateRemediationClosure(
  remediation: RemediationAction,
  retests: Retest[]
): DefensibilityCheck {
  const warnings: string[] = [];
  const blockers: string[] = [];

  if (
    !remediation.supportingRemediationEvidence ||
    remediation.supportingRemediationEvidence.trim().length < 15
  ) {
    blockers.push(
      "Substantive supporting remediation evidence description/reference is required before closure."
    );
  }

  if (!remediation.evidenceValidated) {
    blockers.push(
      "Remediation evidence must be explicitly validated by Assurance before closure recommendation."
    );
  }

  const passedRetests = retests.filter((r) => r.retestingResults === "Passed");
  if (passedRetests.length === 0) {
    blockers.push(
      "At least one independent Retest with 'Passed' outcome is required prior to recommending closure."
    );
  }

  const hasResidualIssues = retests.some(
    (r) =>
      r.residualIssues.trim().length > 0 &&
      !r.residualIssues.toLowerCase().includes("none")
  );
  if (hasResidualIssues) {
    warnings.push(
      "Retest notes indicate residual issues. Confirm risk acceptance prior to closing."
    );
  }

  return {
    allowed: blockers.length === 0,
    warnings,
    blockers,
  };
}
