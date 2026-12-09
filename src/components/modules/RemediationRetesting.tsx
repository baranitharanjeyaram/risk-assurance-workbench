import React, { useState } from "react";
import { AlertBox, Card, SectionHeader, StatusBadge } from "../../components/ui/Primitives.tsx";
import { validateRemediationClosure } from "../../lib/evidenceEngine.ts";
import {
  RemediationAction,
  RemediationStatus,
  Retest,
  ReviewStatus,
  WorkbenchState,
} from "../../types/assurance.ts";
import { Plus } from "lucide-react";

export function RemediationRetesting({
  state,
  selectedControlId,
  onSaveRemediation,
  onSaveRetest,
}: {
  state: WorkbenchState;
  selectedControlId: string;
  onSaveRemediation: (rem: RemediationAction, isNew: boolean) => void;
  onSaveRetest: (ret: Retest, isNew: boolean) => void;
}) {
  const [scopeAll, setScopeAll] = useState(true);
  const [showNewRem, setShowNewRem] = useState(false);
  const [retestForRemId, setRetestForRemId] = useState<string | null>(null);

  const [remForm, setRemForm] = useState<Partial<RemediationAction>>({
    controlId: selectedControlId,
    targetDate: "2027-02-28",
  });

  const [retForm, setRetForm] = useState<Partial<Retest>>({
    retestingResults: "Inconclusive",
    samplesRetestedCount: 5,
    residualIssues: "None",
  });

  const remediations = scopeAll
    ? state.remediations
    : state.remediations.filter((r) => r.controlId === selectedControlId);

  const createRemediation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remForm.agreedCorrectiveAction || !remForm.actionOwner) return;
    onSaveRemediation(
      {
        id: `REM-${Date.now().toString(36).toUpperCase()}`,
        controlId: remForm.controlId || selectedControlId,
        deficiencyId: remForm.deficiencyId,
        agreedCorrectiveAction: remForm.agreedCorrectiveAction,
        actionOwner: remForm.actionOwner,
        createdDate: new Date().toISOString().slice(0, 10),
        targetDate: remForm.targetDate || "2027-02-28",
        rootCauseAddressed: remForm.rootCauseAddressed || "",
        supportingRemediationEvidence: remForm.supportingRemediationEvidence || "",
        evidenceValidated: false,
        implementationStatus: "Not Started",
        closureRecommendation: "Pending Action",
        reviewStatus: "Draft",
      },
      true
    );
    setShowNewRem(false);
    setRemForm({ controlId: selectedControlId, targetDate: "2027-02-28" });
  };

  const createRetest = (e: React.FormEvent, rem: RemediationAction) => {
    e.preventDefault();
    if (!retForm.retestingProcedure || !retForm.conclusionNotes) return;
    onSaveRetest(
      {
        id: `RET-${Date.now().toString(36).toUpperCase()}`,
        remediationId: rem.id,
        controlId: rem.controlId,
        retestDate: new Date().toISOString().slice(0, 10),
        retesterId: state.currentUserId,
        retestingProcedure: retForm.retestingProcedure,
        samplesRetestedCount: Number(retForm.samplesRetestedCount ?? 0),
        retestingResults: (retForm.retestingResults as Retest["retestingResults"]) || "Inconclusive",
        residualIssues: retForm.residualIssues || "None",
        conclusionNotes: retForm.conclusionNotes,
        reviewStatus: "Submitted for Review",
      },
      true
    );
    setRetestForRemId(null);
    setRetForm({
      retestingResults: "Inconclusive",
      samplesRetestedCount: 5,
      residualIssues: "None",
    });
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Remediation & Retesting"
        subtitle="Evidence-based remediation validation and independent retesting gate required prior to closure recommendation."
        actions={
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setScopeAll(!scopeAll)}
              className="px-2.5 py-1.5 rounded border border-[#E1E5E8] bg-white text-[#0A2540]"
            >
              {scopeAll ? "Showing: All Controls" : `Filtered: ${selectedControlId}`}
            </button>
            <button
              onClick={() => setShowNewRem(!showNewRem)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#0A2540] text-white font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Add Remediation Action
            </button>
          </div>
        }
      />

      {showNewRem && (
        <Card title="Create Remediation Action Plan">
          <form onSubmit={createRemediation} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <select
              value={remForm.controlId ?? selectedControlId}
              onChange={(e) => setRemForm({ ...remForm, controlId: e.target.value })}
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
              placeholder="Action Owner *"
              value={remForm.actionOwner ?? ""}
              onChange={(e) => setRemForm({ ...remForm, actionOwner: e.target.value })}
              className="px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <input
              type="date"
              value={remForm.targetDate ?? "2027-02-28"}
              onChange={(e) => setRemForm({ ...remForm, targetDate: e.target.value })}
              className="px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <textarea
              required
              rows={2}
              placeholder="Agreed corrective action *..."
              value={remForm.agreedCorrectiveAction ?? ""}
              onChange={(e) =>
                setRemForm({ ...remForm, agreedCorrectiveAction: e.target.value })
              }
              className="md:col-span-2 px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <textarea
              rows={2}
              placeholder="Root cause addressed..."
              value={remForm.rootCauseAddressed ?? ""}
              onChange={(e) => setRemForm({ ...remForm, rootCauseAddressed: e.target.value })}
              className="px-2 py-1.5 border border-[#E1E5E8] rounded"
            />
            <div className="md:col-span-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewRem(false)}
                className="px-3 py-1 border border-[#E1E5E8] rounded"
              >
                Cancel
              </button>
              <button type="submit" className="px-3 py-1 bg-[#0A2540] text-white rounded">
                Save Action
              </button>
            </div>
          </form>
        </Card>
      )}

      <div className="space-y-4">
        {remediations.map((rem) => {
          const linkedRetests = state.retests.filter((r) => r.remediationId === rem.id);
          const closureCheck = validateRemediationClosure(rem, linkedRetests);
          const isOverdue =
            rem.implementationStatus !== "Closed" &&
            new Date(rem.targetDate).getTime() < Date.now();

          return (
            <Card
              key={rem.id}
              title={`${rem.id} · ${rem.controlId}${rem.deficiencyId ? ` (${rem.deficiencyId})` : ""}`}
              subtitle={`Owner: ${rem.actionOwner} · Target Date: ${rem.targetDate}${
                isOverdue ? " (OVERDUE)" : ""
              }`}
              rightSlot={
                <div className="flex items-center gap-1.5">
                  <StatusBadge label={rem.implementationStatus} />
                  <StatusBadge label={rem.closureRecommendation} />
                </div>
              }
            >
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <div className="text-[#687786] font-medium">Agreed Corrective Action</div>
                    <p className="mt-0.5 text-[#1D2935]">{rem.agreedCorrectiveAction}</p>
                  </div>
                  <div>
                    <div className="text-[#687786] font-medium">Root Cause Addressed</div>
                    <p className="mt-0.5 text-[#1D2935]">{rem.rootCauseAddressed || "—"}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-[#687786] font-medium mb-1">
                    Supporting Remediation Evidence
                  </label>
                  <textarea
                    rows={2}
                    value={rem.supportingRemediationEvidence}
                    onChange={(e) =>
                      onSaveRemediation(
                        { ...rem, supportingRemediationEvidence: e.target.value },
                        false
                      )
                    }
                    className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 font-medium text-[#0A2540]">
                    <input
                      type="checkbox"
                      checked={rem.evidenceValidated}
                      onChange={(e) =>
                        onSaveRemediation(
                          { ...rem, evidenceValidated: e.target.checked },
                          false
                        )
                      }
                    />
                    Remediation Evidence Independently Validated
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={rem.implementationStatus}
                      onChange={(e) => {
                        const nextStatus = e.target.value as RemediationStatus;
                        if (nextStatus === "Closed" && !closureCheck.allowed) return;
                        onSaveRemediation({ ...rem, implementationStatus: nextStatus }, false);
                      }}
                      className="px-2 py-1 border border-[#E1E5E8] rounded bg-white"
                    >
                      <option>Not Started</option>
                      <option>In Progress</option>
                      <option>Implemented - Pending Retest</option>
                      <option>Retesting</option>
                      <option disabled={!closureCheck.allowed} value="Closed">
                        Closed {closureCheck.allowed ? "" : "(Blocked)"}
                      </option>
                    </select>

                    <select
                      value={rem.closureRecommendation}
                      onChange={(e) => {
                        const nextRec = e.target.value as RemediationAction["closureRecommendation"];
                        if (nextRec === "Recommend Closure" && !closureCheck.allowed) return;
                        onSaveRemediation({ ...rem, closureRecommendation: nextRec }, false);
                      }}
                      className="px-2 py-1 border border-[#E1E5E8] rounded bg-white"
                    >
                      <option>Pending Action</option>
                      <option>Ready for Retest</option>
                      <option disabled={!closureCheck.allowed} value="Recommend Closure">
                        Recommend Closure {closureCheck.allowed ? "" : "(Blocked)"}
                      </option>
                      <option>Closure Blocked - Insufficient Evidence</option>
                    </select>

                    <select
                      value={rem.reviewStatus}
                      onChange={(e) =>
                        onSaveRemediation(
                          { ...rem, reviewStatus: e.target.value as ReviewStatus },
                          false
                        )
                      }
                      className="px-2 py-1 border border-[#E1E5E8] rounded bg-white"
                    >
                      <option>Draft</option>
                      <option>Submitted for Review</option>
                      <option>Reviewed - Changes Requested</option>
                      <option>Approved</option>
                    </select>

                    <button
                      onClick={() =>
                        setRetestForRemId(retestForRemId === rem.id ? null : rem.id)
                      }
                      className="px-2.5 py-1 rounded bg-[#173C5B] text-white font-medium hover:bg-[#0A2540]"
                    >
                      + Log Retest
                    </button>
                  </div>
                </div>

                {!closureCheck.allowed && (
                  <AlertBox
                    type="info"
                    title="Closure Gating Requirements"
                    items={closureCheck.blockers}
                  />
                )}
                <AlertBox
                  type="warning"
                  title="Retest Residual Warnings"
                  items={closureCheck.warnings}
                />

                {retestForRemId === rem.id && (
                  <form
                    onSubmit={(e) => createRetest(e, rem)}
                    className="p-3 border border-[#173C5B]/30 rounded bg-[#F4F1EC]/60 space-y-2"
                  >
                    <div className="font-semibold text-[#0A2540]">
                      Log Independent Retest for {rem.id}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <select
                        value={retForm.retestingResults}
                        onChange={(e) =>
                          setRetForm({
                            ...retForm,
                            retestingResults: e.target.value as Retest["retestingResults"],
                          })
                        }
                        className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
                      >
                        <option>Passed</option>
                        <option>Failed</option>
                        <option>Partial</option>
                        <option>Inconclusive</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        placeholder="Samples retested"
                        value={retForm.samplesRetestedCount ?? 5}
                        onChange={(e) =>
                          setRetForm({
                            ...retForm,
                            samplesRetestedCount: Number(e.target.value),
                          })
                        }
                        className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white tabular-nums"
                      />
                      <input
                        placeholder="Residual issues (or None)"
                        value={retForm.residualIssues ?? "None"}
                        onChange={(e) =>
                          setRetForm({ ...retForm, residualIssues: e.target.value })
                        }
                        className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
                      />
                    </div>
                    <textarea
                      required
                      rows={2}
                      placeholder="Retesting procedure executed *..."
                      value={retForm.retestingProcedure ?? ""}
                      onChange={(e) =>
                        setRetForm({ ...retForm, retestingProcedure: e.target.value })
                      }
                      className="w-full px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
                    />
                    <textarea
                      required
                      rows={2}
                      placeholder="Retest conclusion notes & evidence references *..."
                      value={retForm.conclusionNotes ?? ""}
                      onChange={(e) =>
                        setRetForm({ ...retForm, conclusionNotes: e.target.value })
                      }
                      className="w-full px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRetestForRemId(null)}
                        className="px-3 py-1 border border-[#E1E5E8] rounded bg-white"
                      >
                        Cancel
                      </button>
                      <button type="submit" className="px-3 py-1 bg-[#0A2540] text-white rounded">
                        Save Retest
                      </button>
                    </div>
                  </form>
                )}

                {linkedRetests.length > 0 && (
                  <div className="pt-2 border-t border-[#E1E5E8] space-y-2">
                    <div className="font-semibold text-[#0A2540]">
                      Independent Retest History ({linkedRetests.length})
                    </div>
                    {linkedRetests.map((ret) => (
                      <div
                        key={ret.id}
                        className="p-2.5 rounded border border-[#E1E5E8] bg-[#F4F1EC]/35 space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#0A2540]">
                            {ret.id} · {ret.retestDate} · {ret.samplesRetestedCount} sample(s)
                          </span>
                          <div className="flex items-center gap-1.5">
                            <StatusBadge label={ret.retestingResults} />
                            <StatusBadge label={ret.reviewStatus} />
                          </div>
                        </div>
                        <p className="text-[#1D2935]">{ret.retestingProcedure}</p>
                        <p className="text-[#687786]">
                          Conclusion: {ret.conclusionNotes} · Residual Issues: {ret.residualIssues}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          );
        })}
        {remediations.length === 0 && (
          <Card>
            <p className="text-center text-xs text-[#687786] py-6">
              No remediation actions recorded in this view.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
