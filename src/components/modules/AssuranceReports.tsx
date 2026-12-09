import React, { useEffect, useRef, useState } from "react";
import { Card, SectionHeader, StatusBadge } from "../../components/ui/Primitives.tsx";
import { averageEvidenceScore } from "../../lib/evidenceEngine.ts";
import { exportAssuranceReportPdf } from "../../lib/reportPdf.ts";
import { AssuranceReport, ReviewStatus, WorkbenchState } from "../../types/assurance.ts";
import { FileCheck2, FileDown, FolderOpen, Printer } from "lucide-react";

export function AssuranceReports({
  state,
  selectedControlId,
  onSelectControl,
  onSaveReport,
}: {
  state: WorkbenchState;
  selectedControlId: string;
  onSelectControl: (controlId: string) => void;
  onSaveReport: (report: AssuranceReport, isNew: boolean) => void;
}) {
  const control = state.controls.find((c) => c.id === selectedControlId) ?? state.controls[0];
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
  const displayPreparedBy = existingReport?.preparedBy ?? actor.name;
  const displayPreparedRole =
    state.users.find((u) => u.name === displayPreparedBy)?.role ??
    (existingReport ? "Control Testing Analyst" : actor.role);

  const [execSummary, setExecSummary] = useState(
    existingReport?.executiveSummary ??
      `Assurance review for ${control.id} (${control.name}) covering ${control.testingPeriod}. Design conclusion: ${
        da?.overallDesignConclusion ?? "Not Assessed"
      }. Operating conclusion: ${tp?.overallOperatingConclusion ?? "Not Tested"}.`
  );
  const [reviewerObs, setReviewerObs] = useState(
    existingReport?.reviewerObservations ?? tp?.reviewerComments ?? ""
  );
  const [signOffStatus, setSignOffStatus] = useState<ReviewStatus>(
    existingReport?.signOffStatus ?? "Draft"
  );
  const [savedMsg, setSavedMsg] = useState("");
  const pendingPrintControlRef = useRef<string | null>(null);

  useEffect(() => {
    const rpt = state.assuranceReports.find((r) => r.controlId === control.id);
    setExecSummary(
      rpt?.executiveSummary ??
        `Assurance review for ${control.id} (${control.name}) covering ${control.testingPeriod}. Design conclusion: ${
          da?.overallDesignConclusion ?? "Not Assessed"
        }. Operating conclusion: ${tp?.overallOperatingConclusion ?? "Not Tested"}.`
    );
    setReviewerObs(rpt?.reviewerObservations ?? tp?.reviewerComments ?? "");
    setSignOffStatus(rpt?.signOffStatus ?? "Draft");
    if (pendingPrintControlRef.current === control.id) {
      pendingPrintControlRef.current = null;
      const timer = window.setTimeout(() => {
        try {
          window.print();
        } catch (err) {
          console.error("Print invocation error:", err);
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }
    setSavedMsg("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [control.id]);

  const triggerPrint = () => {
    try {
      window.print();
    } catch (err) {
      console.error("Print invocation error:", err);
      setSavedMsg("Browser print dialog could not be opened; use Export PDF to download the dossier.");
    }
  };

  const handlePrintCurrent = () => {
    triggerPrint();
  };

  const handleExportPdfCurrent = () => {
    const res = exportAssuranceReportPdf(state, control.id, {
      id: existingReport?.id ?? `RPT-${control.id}`,
      preparedBy: displayPreparedBy,
      executiveSummary: execSummary,
      reviewerObservations: reviewerObs,
      signOffStatus,
      generatedAt: existingReport?.generatedAt,
    });
    setSavedMsg(`Exported PDF dossier ${res.fileName} (${res.status}).`);
  };

  const handlePrintSavedReport = (rpt: AssuranceReport) => {
    if (rpt.controlId === control.id) {
      triggerPrint();
      return;
    }
    pendingPrintControlRef.current = rpt.controlId;
    onSelectControl(rpt.controlId);
  };

  const handleExportPdfSavedReport = (rpt: AssuranceReport) => {
    const res = exportAssuranceReportPdf(state, rpt.controlId, rpt);
    setSavedMsg(`Exported PDF dossier ${res.fileName} (${res.status}).`);
  };

  const handleSaveReport = () => {
    const isNew = !existingReport;
    const rpt: AssuranceReport = {
      id: existingReport?.id ?? `RPT-${control.id}`,
      controlId: control.id,
      generatedAt: new Date().toISOString(),
      preparedBy: existingReport ? existingReport.preparedBy : actor.name,
      executiveSummary: execSummary,
      reviewerObservations: reviewerObs,
      signOffStatus,
    };
    onSaveReport(rpt, isNew);
    setSavedMsg(`Assurance report ${rpt.id} saved (${signOffStatus}) · Prepared by ${rpt.preparedBy}.`);
  };

  return (
    <div className="space-y-4">
      <div className="no-print">
        <SectionHeader
          title={`Assurance Report — ${control.id}`}
          subtitle="Structured, audit-defensible control assurance dossier with print and PDF export."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePrintCurrent}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#E1E5E8] bg-white text-[#0A2540] text-xs font-medium hover:bg-[#F4F1EC] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button
                type="button"
                onClick={handleExportPdfCurrent}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#173C5B] bg-white text-[#0A2540] text-xs font-medium hover:bg-[#F4F1EC] cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" /> Export PDF
              </button>
              <button
                type="button"
                onClick={handleSaveReport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0A2540] text-white text-xs font-medium hover:bg-[#173C5B] cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5" /> Save Report Record
              </button>
            </div>
          }
        />
      </div>

      {savedMsg && (
        <div className="no-print p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {savedMsg}
        </div>
      )}

      {/* Printable Assurance Dossier */}
      <div className="bg-white border border-[#E1E5E8] rounded-md p-6 space-y-6 text-xs print-full">
        {/* Report Banner */}
        <div className="border-b-2 border-[#0A2540] pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#687786] font-semibold">
              Control Testing &amp; Evidence Assurance Workbench · Formal Dossier
            </div>
            <h1 className="text-xl font-bold text-[#0A2540] mt-1">
              {control.id} — {control.name}
            </h1>
            <div className="text-[#687786] mt-0.5">
              Testing Period: {control.testingPeriod} · Prepared By: {displayPreparedBy} ({displayPreparedRole})
              {existingReport && existingReport.preparedBy !== actor.name
                ? ` · Active Practitioner: ${actor.name} (${actor.role})`
                : ""}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge label={`ToD: ${da?.overallDesignConclusion ?? "Not Assessed"}`} />
            <StatusBadge label={`ToE: ${tp?.overallOperatingConclusion ?? "Not Tested"}`} />
            <StatusBadge label={signOffStatus} />
          </div>
        </div>

        {/* 1 & 2. Control Details & Risk Objectives */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print-break-avoid">
          <div>
            <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px] mb-1.5">
              01. Control Details
            </h3>
            <div className="space-y-1 text-[#1D2935]">
              <div><span className="text-[#687786]">Owner:</span> {control.controlOwner}</div>
              <div><span className="text-[#687786]">Operator:</span> {control.controlOperator}</div>
              <div><span className="text-[#687786]">Classification:</span> {control.nature} · {control.automation} · {control.frequency} ({control.isKeyControl ? "Key" : "Non-Key"})</div>
              <div><span className="text-[#687786]">Systems:</span> {control.systemsInvolved.join(", ")}</div>
              <div><span className="text-[#687786]">Control Description:</span> {control.controlDescription}</div>
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px] mb-1.5">
              02. Risk &amp; Control Objectives
            </h3>
            <div className="space-y-1 text-[#1D2935]">
              <div><span className="text-[#687786]">Risk Category:</span> {control.riskCategory} {risk ? `(${risk.code} · ${risk.inherentSeverity})` : ""}</div>
              <div><span className="text-[#687786]">Risk Statement:</span> {control.riskStatement}</div>
              <div><span className="text-[#687786]">Control Objective:</span> {control.controlObjective}</div>
              <div><span className="text-[#687786]">Evidence Requirements:</span> {control.evidenceRequirements}</div>
            </div>
          </div>
        </div>

        {/* 3 & 4. Walkthrough Summary & Design Assessment */}
        <div className="pt-3 border-t border-[#E1E5E8] grid grid-cols-1 md:grid-cols-2 gap-4 print-break-avoid">
          <div>
            <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px] mb-1.5">
              03. Walkthrough Summary
            </h3>
            {wk ? (
              <div className="space-y-1">
                <div><span className="text-[#687786]">Date &amp; Participants:</span> {wk.walkthroughDate} — {wk.participants}</div>
                <div><span className="text-[#687786]">Process:</span> {wk.processDescription}</div>
                <div><span className="text-[#687786]">Identified Design Weaknesses:</span> {wk.identifiedDesignWeaknesses || "None"}</div>
              </div>
            ) : (
              <p className="text-[#687786]">Walkthrough not yet documented.</p>
            )}
          </div>
          <div>
            <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px] mb-1.5">
              04. Design Assessment (ToD)
            </h3>
            {da ? (
              <div className="space-y-1">
                <div>
                  <span className="text-[#687786]">Overall Design Conclusion:</span>{" "}
                  <strong>{da.overallDesignConclusion}</strong> ({da.reviewStatus})
                </div>
                <div><span className="text-[#687786]">Rationale:</span> {da.overallRationale}</div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 pt-1 text-[11px]">
                  {da.attributes.map((a) => (
                    <div key={a.attribute} className="flex justify-between border-b border-[#E1E5E8]/60 py-0.5">
                      <span>{a.attribute}</span>
                      <span className="font-medium text-[#0A2540]">{a.rating}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-[#687786]">Design assessment not yet completed.</p>
            )}
          </div>
        </div>

        {/* 5 & 6. Testing Methodology & Sample Results */}
        <div className="pt-3 border-t border-[#E1E5E8] space-y-2 print-break-avoid">
          <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px]">
            05. Testing Methodology &amp; 06. Sample Results ({samples.length} sample(s))
          </h3>
          {tp ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[#1D2935]">
              <div><span className="text-[#687786]">Population (IPE):</span> {pop?.totalPopulationSize ?? 0} items ({pop?.completenessVerified ? "Completeness Verified" : "Unverified"})</div>
              <div><span className="text-[#687786]">Methodology:</span> {tp.samplingMethodology}</div>
              <div><span className="text-[#687786]">Scope:</span> {tp.scopeAndPeriod}</div>
            </div>
          ) : (
            <p className="text-[#687786]">No testing plan documented.</p>
          )}
          <table className="w-full text-left border-collapse mt-2">
            <thead>
              <tr className="border-b border-[#E1E5E8] text-[#687786]">
                <th className="py-1.5 pr-2">Sample Ref</th>
                <th className="py-1.5 pr-2">Date</th>
                <th className="py-1.5 pr-2">Item Tested</th>
                <th className="py-1.5 pr-2">Tested By</th>
                <th className="py-1.5 pr-2">Result</th>
                <th className="py-1.5">Testing Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E5E8]">
              {samples.map((s) => (
                <tr key={s.id}>
                  <td className="py-1.5 pr-2 font-mono font-medium text-[#0A2540]">{s.sampleRef}</td>
                  <td className="py-1.5 pr-2 font-mono tabular-nums">{s.transactionOrEventDate}</td>
                  <td className="py-1.5 pr-2">{s.itemDescription}</td>
                  <td className="py-1.5 pr-2 text-[#687786]">{s.testedBy}</td>
                  <td className="py-1.5 pr-2"><StatusBadge label={s.result} /></td>
                  <td className="py-1.5 text-[#1D2935]">{s.testingRationale}</td>
                </tr>
              ))}
              {samples.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-2 text-[#687786]">No samples tested.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 7. Evidence Evaluation */}
        <div className="pt-3 border-t border-[#E1E5E8] space-y-2 print-break-avoid">
          <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px]">
            07. Evidence Evaluation Summary ({evidence.length} artefact(s))
          </h3>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E5E8] text-[#687786]">
                <th className="py-1.5 pr-2">Evidence ID &amp; Name</th>
                <th className="py-1.5 pr-2">Type / Source</th>
                <th className="py-1.5 pr-2">7-Dim Avg</th>
                <th className="py-1.5 pr-2">Classification</th>
                <th className="py-1.5">Identified Gaps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E5E8]">
              {evidence.map((ev) => {
                const ea = evAssessments.find((a) => a.evidenceId === ev.id);
                return (
                  <tr key={ev.id}>
                    <td className="py-1.5 pr-2">
                      <span className="font-mono font-medium text-[#0A2540]">{ev.id}</span> · {ev.name}
                    </td>
                    <td className="py-1.5 pr-2 text-[#687786]">{ev.evidenceType} ({ev.source})</td>
                    <td className="py-1.5 pr-2 font-mono tabular-nums font-medium">
                      {averageEvidenceScore(ea).toFixed(2)}/5
                    </td>
                    <td className="py-1.5 pr-2">
                      <StatusBadge label={ea?.classification ?? "Requires further validation"} />
                    </td>
                    <td className="py-1.5">{ea?.identifiedGaps || "None"}</td>
                  </tr>
                );
              })}
              {evidence.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-2 text-[#687786]">No evidence records evaluated.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 8, 9, 10. Exceptions, Deficiencies, Remediation */}
        <div className="pt-3 border-t border-[#E1E5E8] grid grid-cols-1 md:grid-cols-3 gap-4 print-break-avoid">
          <div>
            <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px] mb-1">
              08. Exceptions ({exceptions.length})
            </h3>
            {exceptions.length === 0 ? (
              <p className="text-[#687786]">Zero exceptions identified.</p>
            ) : (
              <ul className="space-y-1.5">
                {exceptions.map((ex) => (
                  <li key={ex.id} className="border-b border-[#E1E5E8]/60 pb-1">
                    <span className="font-mono font-semibold">{ex.id}</span> ({ex.riskSignificance}) — {ex.exceptionNature}: {ex.title}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px] mb-1">
              09. Deficiency Assessment ({deficiencies.length})
            </h3>
            {deficiencies.length === 0 ? (
              <p className="text-[#687786]">No formal deficiencies raised.</p>
            ) : (
              <ul className="space-y-1.5">
                {deficiencies.map((d) => (
                  <li key={d.id} className="border-b border-[#E1E5E8]/60 pb-1">
                    <span className="font-mono font-semibold">{d.id}</span> ({d.severity} · {d.status}): {d.title}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px] mb-1">
              10. Remediation &amp; Retest Status ({remediations.length})
            </h3>
            {remediations.length === 0 ? (
              <p className="text-[#687786]">No remediation actions required.</p>
            ) : (
              <ul className="space-y-1.5">
                {remediations.map((rem) => {
                  const rts = retests.filter((rt) => rt.remediationId === rem.id);
                  return (
                    <li key={rem.id} className="border-b border-[#E1E5E8]/60 pb-1">
                      <span className="font-mono font-semibold">{rem.id}</span> ({rem.implementationStatus}) · Target {rem.targetDate} · Retests: {rts.length} ({rts.map((x) => x.retestingResults).join(", ") || "None"})
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* 11 & 12. Overall Conclusion & Reviewer Observations */}
        <div className="pt-3 border-t border-[#E1E5E8] space-y-3 print-break-avoid">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px] mb-1">
                11. Overall Assurance Conclusion &amp; Executive Summary
              </h3>
              <textarea
                rows={3}
                value={execSummary}
                onChange={(e) => setExecSummary(e.target.value)}
                className="no-print w-full p-2 border border-[#E1E5E8] rounded text-[#1D2935]"
              />
              <div className="hidden print:block whitespace-pre-wrap p-2 border border-[#E1E5E8] rounded text-[#1D2935]">
                {execSummary || "None recorded."}
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-[#0A2540] uppercase tracking-wider text-[11px] mb-1">
                12. Reviewer Observations &amp; Sign-Off Status
              </h3>
              <textarea
                rows={2}
                value={reviewerObs}
                onChange={(e) => setReviewerObs(e.target.value)}
                className="no-print w-full p-2 border border-[#E1E5E8] rounded text-[#1D2935] mb-2"
                placeholder="Enter independent reviewer observations..."
              />
              <div className="hidden print:block whitespace-pre-wrap p-2 border border-[#E1E5E8] rounded text-[#1D2935] mb-1.5">
                {reviewerObs || "None recorded."}
              </div>
              <div className="hidden print:block text-[#687786]">
                Sign-Off Status: <strong className="text-[#0A2540]">{signOffStatus}</strong>
              </div>
              <div className="no-print flex items-center gap-2">
                <span className="text-[#687786]">Report Sign-Off:</span>
                <select
                  value={signOffStatus}
                  onChange={(e) => setSignOffStatus(e.target.value as ReviewStatus)}
                  className="px-2 py-1 border border-[#E1E5E8] rounded bg-white"
                >
                  <option>Draft</option>
                  <option>Submitted for Review</option>
                  <option>Reviewed - Changes Requested</option>
                  <option>Approved</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Existing Saved Reports */}
      <Card
        title="Saved Assurance Reports Register"
        subtitle={`${state.assuranceReports.length} report(s) persisted · Print or Export PDF for any Draft or Final (Approved) report`}
        className="no-print"
      >
        <div className="divide-y divide-[#E1E5E8] text-xs">
          {state.assuranceReports.map((r) => (
            <div key={r.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div>
                  <span className="font-mono font-semibold text-[#0A2540]">{r.id}</span> ·{" "}
                  <span className="font-mono text-[#173C5B]">{r.controlId}</span> · Prepared by{" "}
                  {r.preparedBy}
                </div>
                <div className="text-[#687786] line-clamp-1">{r.executiveSummary}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <StatusBadge label={r.signOffStatus} />
                <button
                  type="button"
                  onClick={() => onSelectControl(r.controlId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E1E5E8] bg-white text-[#0A2540] hover:bg-[#F4F1EC] cursor-pointer"
                >
                  <FolderOpen className="w-3 h-3" /> Open
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintSavedReport(r)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E1E5E8] bg-white text-[#0A2540] hover:bg-[#F4F1EC] cursor-pointer"
                >
                  <Printer className="w-3 h-3" /> Print
                </button>
                <button
                  type="button"
                  onClick={() => handleExportPdfSavedReport(r)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#173C5B] bg-white text-[#0A2540] hover:bg-[#F4F1EC] cursor-pointer"
                >
                  <FileDown className="w-3 h-3" /> Export PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
