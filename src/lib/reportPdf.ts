import { jsPDF } from "jspdf";
import { averageEvidenceScore } from "./evidenceEngine.ts";
import type { AssuranceReport, ReviewStatus, WorkbenchState } from "../types/assurance.ts";

export interface PdfExportOverrides {
  id?: string;
  preparedBy?: string;
  executiveSummary?: string;
  reviewerObservations?: string;
  signOffStatus?: ReviewStatus;
  generatedAt?: string;
}

export function exportAssuranceReportPdf(
  state: WorkbenchState,
  controlId: string,
  overrides?: PdfExportOverrides
): { fileName: string; reportId: string; status: ReviewStatus } {
  const control = state.controls.find((c) => c.id === controlId) ?? state.controls[0];
  const risk = state.risks.find((r) => r.id === control.riskId);
  const wk = state.walkthroughs.find((w) => w.controlId === control.id);
  const da = state.designAssessments.find((d) => d.controlId === control.id);
  const pop = state.populations.find((p) => p.controlId === control.id);
  const tp = state.testingPlans.find((t) => t.controlId === control.id);
  const samples = state.samples.filter((s) => s.controlId === control.id);
  const evidence = state.evidenceRecords.filter((e) => e.controlId === control.id);
  const evAssessments = state.evidenceAssessments.filter((a) => a.controlId === control.id);
  const exceptions = state.exceptions.filter((x) => x.controlId === control.id);
  const deficiencies = state.deficiencies.filter((d) => d.controlId === control.id);
  const remediations = state.remediations.filter((r) => r.controlId === control.id);
  const retests = state.retests.filter((rt) => rt.controlId === control.id);

  const existingReport = state.assuranceReports.find((r) => r.controlId === control.id);
  const actor = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];

  const reportId = overrides?.id ?? existingReport?.id ?? `RPT-${control.id}`;
  const preparedBy = overrides?.preparedBy ?? existingReport?.preparedBy ?? actor.name;
  const signOffStatus: ReviewStatus =
    overrides?.signOffStatus ?? existingReport?.signOffStatus ?? "Draft";
  const generatedAt =
    overrides?.generatedAt ?? existingReport?.generatedAt ?? new Date().toISOString();
  const executiveSummary =
    overrides?.executiveSummary ??
    existingReport?.executiveSummary ??
    `Assurance review for ${control.id} (${control.name}) covering ${control.testingPeriod}. Design conclusion: ${
      da?.overallDesignConclusion ?? "Not Assessed"
    }. Operating conclusion: ${tp?.overallOperatingConclusion ?? "Not Tested"}.`;
  const reviewerObservations =
    overrides?.reviewerObservations ??
    existingReport?.reviewerObservations ??
    tp?.reviewerComments ??
    "None recorded.";

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const maxWidth = pageWidth - margin * 2;
  let y = 14;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  const addSectionHeading = (title: string) => {
    ensureSpace(12);
    y += 2;
    doc.setDrawColor(225, 229, 232);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(10, 37, 64);
    doc.text(title.toUpperCase(), margin, y);
    y += 4.5;
  };

  const addLabeledLine = (label: string, value: string) => {
    const text = `${label}: ${value || "N/A"}`;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(29, 41, 53);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    ensureSpace(lines.length * 4 + 1.5);
    doc.text(lines, margin, y);
    y += lines.length * 4 + 1;
  };

  const addParagraph = (text: string, muted = false) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    if (muted) {
      doc.setTextColor(104, 119, 134);
    } else {
      doc.setTextColor(29, 41, 53);
    }
    const lines = doc.splitTextToSize(text || "None", maxWidth) as string[];
    ensureSpace(lines.length * 4 + 2);
    doc.text(lines, margin, y);
    y += lines.length * 4 + 1.5;
  };

  // Top Navy Header Banner
  doc.setFillColor(10, 37, 64);
  doc.rect(margin, y, maxWidth, 24, "F");
  doc.setFillColor(212, 175, 55);
  doc.rect(margin, y + 23.2, maxWidth, 0.8, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(212, 175, 55);
  doc.text("CONTROL TESTING & EVIDENCE ASSURANCE WORKBENCH · FORMAL DOSSIER", margin + 4, y + 6);

  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(`${control.id} — ${control.name}`, maxWidth - 8) as string[];
  doc.text(titleLines.slice(0, 2), margin + 4, y + 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(225, 229, 232);
  const statusDisplay = signOffStatus === "Approved" ? "Approved (Final)" : signOffStatus;
  doc.text(
    `Report ${reportId} · Status: ${statusDisplay} · ToD: ${
      da?.overallDesignConclusion ?? "Not Assessed"
    } · ToE: ${tp?.overallOperatingConclusion ?? "Not Tested"}`,
    margin + 4,
    y + 20.5
  );
  y += 29;

  addLabeledLine("Testing Period", control.testingPeriod);
  addLabeledLine("Prepared By", preparedBy);
  addLabeledLine("Generated At", new Date(generatedAt).toLocaleString());

  // 01 & 02
  addSectionHeading("01. Control Details");
  addLabeledLine("Control Owner / Operator", `${control.controlOwner} / ${control.controlOperator}`);
  addLabeledLine(
    "Classification",
    `${control.nature} · ${control.automation} · ${control.frequency} (${
      control.isKeyControl ? "Key Control" : "Non-Key Control"
    })`
  );
  addLabeledLine("Systems Involved", control.systemsInvolved.join(", "));
  addLabeledLine("Control Description", control.controlDescription);

  addSectionHeading("02. Risk & Control Objectives");
  addLabeledLine(
    "Risk Category",
    `${control.riskCategory}${risk ? ` (${risk.code} · Inherent: ${risk.inherentSeverity})` : ""}`
  );
  addLabeledLine("Risk Statement", control.riskStatement);
  addLabeledLine("Control Objective", control.controlObjective);
  addLabeledLine("Evidence Requirements", control.evidenceRequirements);

  // 03 & 04
  addSectionHeading("03. Walkthrough Summary");
  if (wk) {
    addLabeledLine("Date & Participants", `${wk.walkthroughDate} — ${wk.participants}`);
    addLabeledLine("Process Description", wk.processDescription);
    addLabeledLine("Identified Design Weaknesses", wk.identifiedDesignWeaknesses || "None");
  } else {
    addParagraph("Walkthrough not yet documented.", true);
  }

  addSectionHeading("04. Design Assessment (ToD)");
  if (da) {
    addLabeledLine(
      "Overall Design Conclusion",
      `${da.overallDesignConclusion} (${da.reviewStatus})`
    );
    addLabeledLine("Design Rationale", da.overallRationale);
    for (const attr of da.attributes) {
      addLabeledLine(`  • ${attr.attribute}`, `${attr.rating} — ${attr.rationale || "No notes"}`);
    }
  } else {
    addParagraph("Design assessment not yet completed.", true);
  }

  // 05 & 06
  addSectionHeading(`05. Testing Methodology & 06. Sample Results (${samples.length} sample(s))`);
  if (tp) {
    addLabeledLine(
      "Population (IPE)",
      `${pop?.totalPopulationSize ?? 0} items (${
        pop?.completenessVerified ? "Completeness Verified" : "Unverified"
      })`
    );
    addLabeledLine("Sampling Methodology", tp.samplingMethodology);
    addLabeledLine("Scope & Period", tp.scopeAndPeriod);
  } else {
    addParagraph("No testing plan documented.", true);
  }

  if (samples.length === 0) {
    addParagraph("No samples tested.", true);
  } else {
    for (const s of samples) {
      addLabeledLine(
        `Sample ${s.sampleRef} (${s.transactionOrEventDate}) [${s.result}]`,
        `${s.itemDescription} · Tested by ${s.testedBy} · Rationale: ${s.testingRationale}`
      );
    }
  }

  // 07
  addSectionHeading(`07. Evidence Evaluation Summary (${evidence.length} artefact(s))`);
  if (evidence.length === 0) {
    addParagraph("No evidence records evaluated.", true);
  } else {
    for (const ev of evidence) {
      const ea = evAssessments.find((a) => a.evidenceId === ev.id);
      addLabeledLine(
        `${ev.id} · ${ev.name}`,
        `${ev.evidenceType} (${ev.source}) · 7-Dim Avg: ${averageEvidenceScore(ea).toFixed(
          2
        )}/5 · ${ea?.classification ?? "Requires further validation"} · Gaps: ${
          ea?.identifiedGaps || "None"
        }`
      );
    }
  }

  // 08, 09, 10
  addSectionHeading(`08. Exceptions (${exceptions.length})`);
  if (exceptions.length === 0) {
    addParagraph("Zero exceptions identified.", true);
  } else {
    for (const ex of exceptions) {
      addLabeledLine(
        `${ex.id} (${ex.riskSignificance})`,
        `${ex.exceptionNature}: ${ex.title} — ${ex.actualObservedCondition}`
      );
    }
  }

  addSectionHeading(`09. Deficiency Assessment (${deficiencies.length})`);
  if (deficiencies.length === 0) {
    addParagraph("No formal deficiencies raised.", true);
  } else {
    for (const d of deficiencies) {
      addLabeledLine(
        `${d.id} (${d.severity} · ${d.status})`,
        `${d.title} — ${d.aggregationRationale}`
      );
    }
  }

  addSectionHeading(`10. Remediation & Retest Status (${remediations.length})`);
  if (remediations.length === 0) {
    addParagraph("No remediation actions required.", true);
  } else {
    for (const rem of remediations) {
      const rts = retests.filter((rt) => rt.remediationId === rem.id);
      addLabeledLine(
        `${rem.id} (${rem.implementationStatus})`,
        `Owner: ${rem.actionOwner} · Target ${rem.targetDate} · Retests: ${rts.length} (${
          rts.map((x) => x.retestingResults).join(", ") || "None"
        }) · ${rem.agreedCorrectiveAction}`
      );
    }
  }

  // 11 & 12
  addSectionHeading("11. Overall Assurance Conclusion & Executive Summary");
  addParagraph(executiveSummary);

  addSectionHeading("12. Reviewer Observations & Sign-Off Status");
  addLabeledLine("Sign-Off Status", statusDisplay);
  addParagraph(reviewerObservations);

  // Page Footers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(225, 229, 232);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(104, 119, 134);
    doc.text(
      `Control Testing & Evidence Assurance Workbench · ${reportId} (${statusDisplay})`,
      margin,
      pageHeight - 6.5
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 6.5, {
      align: "right",
    });
  }

  const slugStatus = signOffStatus.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const fileName = `${reportId}_${control.id}_${slugStatus}.pdf`;
  doc.save(fileName);

  return { fileName, reportId, status: signOffStatus };
}
