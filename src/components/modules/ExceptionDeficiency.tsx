import React, { useState } from "react";
import { Card, SectionHeader, StatusBadge } from "../../components/ui/Primitives.tsx";
import {
  Deficiency,
  DeficiencySeverity,
  Exception,
  ExceptionNature,
  RiskSignificance,
  WorkbenchState,
} from "../../types/assurance.ts";
import { Plus } from "lucide-react";

export function ExceptionDeficiency({
  state,
  selectedControlId,
  onSaveException,
  onSaveDeficiency,
}: {
  state: WorkbenchState;
  selectedControlId: string;
  onSaveException: (exc: Exception, isNew: boolean) => void;
  onSaveDeficiency: (def: Deficiency, isNew: boolean) => void;
}) {
  const [scopeAll, setScopeAll] = useState(true);
  const [showNewExc, setShowNewExc] = useState(false);
  const [showNewDef, setShowNewDef] = useState(false);

  const [excForm, setExcForm] = useState<Partial<Exception>>({
    controlId: selectedControlId,
    riskSignificance: "Medium",
    exceptionNature: "Pending Root-Cause Analysis",
  });

  const [defForm, setDefForm] = useState<Partial<Deficiency>>({
    controlId: selectedControlId,
    severity: "Control Deficiency",
    designOrOperating: "Operating",
  });

  const exceptions = scopeAll
    ? state.exceptions
    : state.exceptions.filter((e) => e.controlId === selectedControlId);
  const deficiencies = scopeAll
    ? state.deficiencies
    : state.deficiencies.filter((d) => d.controlId === selectedControlId);

  const isolatedCount = exceptions.filter(
    (e) => e.exceptionNature === "Isolated Testing Deviation"
  ).length;
  const systemicCount = exceptions.filter(
    (e) => e.exceptionNature === "Systemic Control Weakness"
  ).length;

  const createException = (e: React.FormEvent) => {
    e.preventDefault();
    if (!excForm.title || !excForm.actualObservedCondition) return;
    const ctrlId = excForm.controlId || selectedControlId;
    onSaveException(
      {
        id: `EXC-${Date.now().toString(36).toUpperCase()}`,
        controlId: ctrlId,
        sampleId: excForm.sampleId,
        title: excForm.title,
        description: excForm.description || excForm.actualObservedCondition,
        expectedRequirement: excForm.expectedRequirement || "",
        actualObservedCondition: excForm.actualObservedCondition,
        potentialCause: excForm.potentialCause || "",
        impactAssessment: excForm.impactAssessment || "",
        riskSignificance: (excForm.riskSignificance as RiskSignificance) || "Medium",
        exceptionNature:
          (excForm.exceptionNature as ExceptionNature) || "Pending Root-Cause Analysis",
        rootCauseHypothesis: excForm.rootCauseHypothesis || "",
        supportingEvidenceIds: [],
        reviewerComments: excForm.reviewerComments || "",
        managementResponse: excForm.managementResponse || "",
        status: "Open",
        identifiedAt: new Date().toISOString().slice(0, 10),
      },
      true
    );
    setShowNewExc(false);
    setExcForm({ controlId: selectedControlId, riskSignificance: "Medium" });
  };

  const createDeficiency = (e: React.FormEvent) => {
    e.preventDefault();
    if (!defForm.title || !defForm.aggregationRationale) return;
    const ctrlId = defForm.controlId || selectedControlId;
    const ctrl = state.controls.find((c) => c.id === ctrlId);
    onSaveDeficiency(
      {
        id: `DEF-${Date.now().toString(36).toUpperCase()}`,
        controlId: ctrlId,
        linkedExceptionIds: exceptions
          .filter((x) => x.controlId === ctrlId)
          .map((x) => x.id),
        title: defForm.title,
        severity: (defForm.severity as DeficiencySeverity) || "Control Deficiency",
        aggregationRationale: defForm.aggregationRationale,
        designOrOperating: defForm.designOrOperating || "Operating",
        status: "Open",
        identifiedDate: new Date().toISOString().slice(0, 10),
        owner: ctrl?.controlOwner ?? "Control Owner",
      },
      true
    );
    setShowNewDef(false);
    setDefForm({ controlId: selectedControlId, severity: "Control Deficiency" });
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Exception & Deficiency Management"
        subtitle="Distinguish isolated testing deviations from systemic control weaknesses and aggregate formal control deficiencies."
        actions={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={() => setScopeAll(!scopeAll)}
              className="px-2.5 py-1.5 rounded border border-[#E1E5E8] bg-white text-[#0A2540]"
            >
              {scopeAll ? "Showing: All Controls" : `Filtered: ${selectedControlId}`}
            </button>
            <button
              onClick={() => setShowNewExc(!showNewExc)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#0A2540] text-white font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Log Exception
            </button>
            <button
              onClick={() => setShowNewDef(!showNewDef)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#173C5B] text-white font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Escalate Deficiency
            </button>
          </div>
        }
      />

      {/* Analytical Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <Card>
          <div className="text-[#687786]">Total Exceptions</div>
          <div className="text-xl font-semibold text-[#0A2540] tabular-nums">{exceptions.length}</div>
        </Card>
        <Card>
          <div className="text-[#687786]">Isolated Deviations</div>
          <div className="text-xl font-semibold text-amber-800 tabular-nums">{isolatedCount}</div>
        </Card>
        <Card>
          <div className="text-[#687786]">Systemic Weaknesses</div>
          <div className="text-xl font-semibold text-rose-800 tabular-nums">{systemicCount}</div>
        </Card>
        <Card>
          <div className="text-[#687786]">Formal Deficiencies</div>
          <div className="text-xl font-semibold text-[#0A2540] tabular-nums">{deficiencies.length}</div>
        </Card>
      </div>

      {showNewExc && (
        <Card title="Log New Testing Exception">
          <form onSubmit={createException} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <select
              value={excForm.controlId ?? selectedControlId}
              onChange={(e) => setExcForm({ ...excForm, controlId: e.target.value })}
              className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
            >
              {state.controls.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} — {c.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Exception Title *"
              value={excForm.title ?? ""}
              onChange={(e) => setExcForm({ ...excForm, title: e.target.value })}
              className="md:col-span-2 px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <select
              value={excForm.riskSignificance}
              onChange={(e) =>
                setExcForm({ ...excForm, riskSignificance: e.target.value as RiskSignificance })
              }
              className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
            >
              <option>Critical</option>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
            <select
              value={excForm.exceptionNature}
              onChange={(e) =>
                setExcForm({ ...excForm, exceptionNature: e.target.value as ExceptionNature })
              }
              className="md:col-span-2 px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
            >
              <option>Pending Root-Cause Analysis</option>
              <option>Isolated Testing Deviation</option>
              <option>Systemic Control Weakness</option>
            </select>
            <textarea
              rows={2}
              placeholder="Expected control requirement..."
              value={excForm.expectedRequirement ?? ""}
              onChange={(e) => setExcForm({ ...excForm, expectedRequirement: e.target.value })}
              className="px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <textarea
              required
              rows={2}
              placeholder="Actual observed condition *..."
              value={excForm.actualObservedCondition ?? ""}
              onChange={(e) => setExcForm({ ...excForm, actualObservedCondition: e.target.value })}
              className="px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <textarea
              rows={2}
              placeholder="Potential cause & root-cause hypothesis..."
              value={excForm.rootCauseHypothesis ?? ""}
              onChange={(e) => setExcForm({ ...excForm, rootCauseHypothesis: e.target.value })}
              className="px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <textarea
              rows={2}
              placeholder="Impact assessment..."
              value={excForm.impactAssessment ?? ""}
              onChange={(e) => setExcForm({ ...excForm, impactAssessment: e.target.value })}
              className="px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <textarea
              rows={2}
              placeholder="Management response..."
              value={excForm.managementResponse ?? ""}
              onChange={(e) => setExcForm({ ...excForm, managementResponse: e.target.value })}
              className="md:col-span-2 px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <div className="md:col-span-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewExc(false)}
                className="px-3 py-1 border border-[#E1E5E8] rounded"
              >
                Cancel
              </button>
              <button type="submit" className="px-3 py-1 bg-[#0A2540] text-white rounded">
                Save Exception
              </button>
            </div>
          </form>
        </Card>
      )}

      {showNewDef && (
        <Card title="Escalate Formal Control Deficiency">
          <form onSubmit={createDeficiency} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <select
              value={defForm.controlId ?? selectedControlId}
              onChange={(e) => setDefForm({ ...defForm, controlId: e.target.value })}
              className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
            >
              {state.controls.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Deficiency Title *"
              value={defForm.title ?? ""}
              onChange={(e) => setDefForm({ ...defForm, title: e.target.value })}
              className="px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <select
              value={defForm.severity}
              onChange={(e) =>
                setDefForm({ ...defForm, severity: e.target.value as DeficiencySeverity })
              }
              className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
            >
              <option>Control Deficiency</option>
              <option>Significant Deficiency</option>
              <option>Material Weakness</option>
            </select>
            <textarea
              required
              rows={2}
              placeholder="Aggregation & severity rationale *..."
              value={defForm.aggregationRationale ?? ""}
              onChange={(e) => setDefForm({ ...defForm, aggregationRationale: e.target.value })}
              className="md:col-span-3 px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <div className="md:col-span-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewDef(false)}
                className="px-3 py-1 border border-[#E1E5E8] rounded"
              >
                Cancel
              </button>
              <button type="submit" className="px-3 py-1 bg-[#173C5B] text-white rounded">
                Create Deficiency
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Exception Register */}
      <Card
        title="Exception Register"
        subtitle="Detailed root-cause hypothesis, expected vs. observed condition, management response, and classification"
      >
        <div className="space-y-3 text-xs">
          {exceptions.map((ex) => (
            <div key={ex.id} className="p-3 border border-[#E1E5E8] rounded space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-semibold text-[#0A2540]">{ex.id}</span>
                  <span className="text-[#687786] mx-1.5">·</span>
                  <span className="font-mono text-[#173C5B] font-medium">{ex.controlId}</span>
                  {ex.sampleId && (
                    <span className="text-[#687786]"> · Sample {ex.sampleId}</span>
                  )}
                  <div className="font-semibold text-[#1D2935] mt-0.5">{ex.title}</div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge label={ex.riskSignificance} />
                  <StatusBadge label={ex.exceptionNature} />
                  <StatusBadge label={ex.status} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-[#687786] font-medium">Expected Control Requirement:</span>
                  <p className="text-[#1D2935] mt-0.5">{ex.expectedRequirement || "—"}</p>
                </div>
                <div>
                  <span className="text-[#687786] font-medium">Actual Observed Condition:</span>
                  <p className="text-[#1D2935] mt-0.5">{ex.actualObservedCondition}</p>
                </div>
                <div>
                  <span className="text-[#687786] font-medium">
                    Potential Cause & Root-Cause Hypothesis:
                  </span>
                  <p className="text-[#1D2935] mt-0.5">
                    {ex.potentialCause ? `${ex.potentialCause} — ` : ""}
                    {ex.rootCauseHypothesis || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-[#687786] font-medium">Impact Assessment:</span>
                  <p className="text-[#1D2935] mt-0.5">{ex.impactAssessment || "—"}</p>
                </div>
                <div>
                  <span className="text-[#687786] font-medium">Management Response:</span>
                  <p className="text-[#1D2935] mt-0.5">{ex.managementResponse || "Pending"}</p>
                </div>
                <div>
                  <span className="text-[#687786] font-medium">Reviewer Comments:</span>
                  <p className="text-[#1D2935] mt-0.5">{ex.reviewerComments || "Pending"}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E1E5E8] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label className="text-[#687786]">Nature:</label>
                  <select
                    value={ex.exceptionNature}
                    onChange={(e) =>
                      onSaveException(
                        { ...ex, exceptionNature: e.target.value as ExceptionNature },
                        false
                      )
                    }
                    className="px-2 py-1 border border-[#E1E5E8] rounded bg-white"
                  >
                    <option>Pending Root-Cause Analysis</option>
                    <option>Isolated Testing Deviation</option>
                    <option>Systemic Control Weakness</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-[#687786]">Status:</label>
                  <select
                    value={ex.status}
                    onChange={(e) =>
                      onSaveException(
                        { ...ex, status: e.target.value as Exception["status"] },
                        false
                      )
                    }
                    className="px-2 py-1 border border-[#E1E5E8] rounded bg-white"
                  >
                    <option>Open</option>
                    <option>Under Assessment</option>
                    <option>Escalated to Deficiency</option>
                    <option>Closed</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
          {exceptions.length === 0 && (
            <p className="text-center text-[#687786] py-6">No exceptions recorded in this view.</p>
          )}
        </div>
      </Card>

      {/* Formal Deficiencies Register */}
      <Card
        title="Formal Control Deficiencies"
        subtitle="Aggregated weaknesses requiring management remediation and independent retesting"
      >
        <div className="space-y-3 text-xs">
          {deficiencies.map((def) => (
            <div key={def.id} className="p-3 border border-[#E1E5E8] rounded space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-semibold text-[#0A2540]">{def.id}</span>
                  <span className="text-[#687786] mx-1.5">·</span>
                  <span className="font-mono text-[#173C5B] font-medium">{def.controlId}</span>
                  <span className="text-[#687786] mx-1.5">·</span>
                  <span>{def.designOrOperating}</span>
                  <div className="font-semibold text-[#1D2935] mt-0.5">{def.title}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge label={def.severity} />
                  <StatusBadge label={def.status} />
                </div>
              </div>
              <p className="text-[#1D2935]">{def.aggregationRationale}</p>
              <div className="text-[#687786] flex flex-wrap justify-between pt-1">
                <span>Owner: {def.owner}</span>
                <span>
                  Linked Exceptions:{" "}
                  {def.linkedExceptionIds.length > 0 ? def.linkedExceptionIds.join(", ") : "None"}
                </span>
              </div>
            </div>
          ))}
          {deficiencies.length === 0 && (
            <p className="text-center text-[#687786] py-4">No formal deficiencies escalated.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
