import React, { useEffect, useState } from "react";
import { AlertBox, Card, SectionHeader, StatusBadge } from "../../components/ui/Primitives.tsx";
import { validateDesignConclusion } from "../../lib/evidenceEngine.ts";
import {
  ControlFrequency,
  DesignAssessment,
  DesignAttributeEvaluation,
  DesignRating,
  ReviewStatus,
  Walkthrough,
  WorkbenchState,
} from "../../types/assurance.ts";

const DEFAULT_ATTRIBUTES: DesignAttributeEvaluation["attribute"][] = [
  "Risk Coverage",
  "Appropriate Ownership",
  "Defined Responsibilities",
  "Frequency Suitability",
  "Precision",
  "Completeness of Execution Steps",
  "Evidence Generation",
  "Escalation & Exception Handling",
];

export function WalkthroughDesign({
  state,
  selectedControlId,
  onSaveWalkthroughAndDesign,
}: {
  state: WorkbenchState;
  selectedControlId: string;
  onSaveWalkthroughAndDesign: (wk: Walkthrough, da: DesignAssessment) => void;
}) {
  const control = state.controls.find((c) => c.id === selectedControlId) ?? state.controls[0];

  const makeInitialWk = (ctrlId: string): Walkthrough => {
    const found = state.walkthroughs.find((w) => w.controlId === ctrlId);
    if (found) return { ...found, executionSteps: [...found.executionSteps] };
    return {
      id: `WK-${ctrlId}`,
      controlId: ctrlId,
      walkthroughDate: new Date().toISOString().slice(0, 10),
      facilitatorId: state.currentUserId,
      participants: "",
      processDescription: "",
      executionSteps: ["1. ", "2. "],
      responsibleParties: "",
      inputsAndOutputs: "",
      systemsAndDependencies: control?.systemsInvolved.join(", ") ?? "",
      observedFrequency: control?.frequency ?? "Monthly",
      evidenceProduced: "",
      identifiedDesignWeaknesses: "",
      reviewStatus: "Draft",
      updatedAt: new Date().toISOString(),
    };
  };

  const makeInitialDa = (ctrlId: string, wkId: string): DesignAssessment => {
    const found = state.designAssessments.find((d) => d.controlId === ctrlId);
    if (found) return { ...found, attributes: found.attributes.map((a) => ({ ...a })) };
    return {
      id: `DA-${ctrlId}`,
      controlId: ctrlId,
      walkthroughId: wkId,
      assessorId: state.currentUserId,
      attributes: DEFAULT_ATTRIBUTES.map((attr) => ({
        attribute: attr,
        rating: "Not Assessed",
        rationale: "",
      })),
      overallDesignConclusion: "Not Assessed",
      overallRationale: "",
      reviewStatus: "Draft",
      reviewerComments: "",
      assessedAt: new Date().toISOString().slice(0, 10),
    };
  };

  const [wk, setWk] = useState<Walkthrough>(() => makeInitialWk(control.id));
  const [da, setDa] = useState<DesignAssessment>(() => makeInitialDa(control.id, `WK-${control.id}`));
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    const nextWk = makeInitialWk(control.id);
    const nextDa = makeInitialDa(control.id, nextWk.id);
    setWk(nextWk);
    setDa(nextDa);
    setSavedNotice("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [control.id]);

  const check = validateDesignConclusion(da, wk);

  const handleSave = () => {
    if (!check.allowed) return;
    const isExistingWk = state.walkthroughs.some((w) => w.id === wk.id);
    const isExistingDa = state.designAssessments.some((d) => d.id === da.id);
    onSaveWalkthroughAndDesign(
      {
        ...wk,
        facilitatorId: isExistingWk ? wk.facilitatorId : state.currentUserId,
        updatedAt: new Date().toISOString(),
      },
      {
        ...da,
        assessorId: isExistingDa ? da.assessorId : state.currentUserId,
        assessedAt: new Date().toISOString().slice(0, 10),
      }
    );
    setSavedNotice("Walkthrough & Design Assessment saved with review accountability record.");
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title={`Walkthrough & Design Assessment (ToD) — ${control.id}`}
        subtitle={`${control.name} · Populating fields never auto-concludes Effectiveness; attribute rationales and weaknesses are enforced.`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge label={da.overallDesignConclusion} />
            <StatusBadge label={da.reviewStatus} />
          </div>
        }
      />

      <AlertBox type="blocker" title="Design Conclusion Blocked" items={check.blockers} />
      <AlertBox type="warning" title="Assurance Defensibility Warnings" items={check.warnings} />
      {savedNotice && (
        <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {savedNotice}
        </div>
      )}

      {/* Walkthrough Workspace */}
      <Card
        title="01. Structured Walkthrough Documentation"
        subtitle="End-to-end process observation, inputs/outputs, systems, and design weakness capture"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-[#687786] mb-1">Walkthrough Date</label>
            <input
              type="date"
              value={wk.walkthroughDate}
              onChange={(e) => setWk({ ...wk, walkthroughDate: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
          <div>
            <label className="block text-[#687786] mb-1">Observed Control Frequency</label>
            <select
              value={wk.observedFrequency}
              onChange={(e) =>
                setWk({ ...wk, observedFrequency: e.target.value as ControlFrequency })
              }
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white"
            >
              <option>Continuous / Real-time</option>
              <option>Daily</option>
              <option>Weekly</option>
              <option>Monthly</option>
              <option>Quarterly</option>
              <option>Annual</option>
              <option>Event-Driven</option>
            </select>
          </div>
          <div>
            <label className="block text-[#687786] mb-1">Participants</label>
            <input
              value={wk.participants}
              onChange={(e) => setWk({ ...wk, participants: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
              placeholder="Control Operator, System Admin, Tester"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-[#687786] mb-1">Process Description</label>
            <textarea
              rows={2}
              value={wk.processDescription}
              onChange={(e) => setWk({ ...wk, processDescription: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>

          <div className="md:col-span-3">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[#687786]">Control Execution Steps</label>
              <button
                type="button"
                onClick={() =>
                  setWk({
                    ...wk,
                    executionSteps: [...wk.executionSteps, `${wk.executionSteps.length + 1}. `],
                  })
                }
                className="text-[#0A2540] font-medium hover:underline"
              >
                + Add Step
              </button>
            </div>
            <div className="space-y-1.5">
              {wk.executionSteps.map((step, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    value={step}
                    onChange={(e) => {
                      const next = [...wk.executionSteps];
                      next[idx] = e.target.value;
                      setWk({ ...wk, executionSteps: next });
                    }}
                    className="flex-1 px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                  />
                  {wk.executionSteps.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setWk({
                          ...wk,
                          executionSteps: wk.executionSteps.filter((_, i) => i !== idx),
                        })
                      }
                      className="px-2 text-rose-700 border border-[#E1E5E8] rounded"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[#687786] mb-1">Responsible Parties</label>
            <input
              value={wk.responsibleParties}
              onChange={(e) => setWk({ ...wk, responsibleParties: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
          <div>
            <label className="block text-[#687786] mb-1">Input & Output Information</label>
            <input
              value={wk.inputsAndOutputs}
              onChange={(e) => setWk({ ...wk, inputsAndOutputs: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
          <div>
            <label className="block text-[#687786] mb-1">Systems & Dependencies</label>
            <input
              value={wk.systemsAndDependencies}
              onChange={(e) => setWk({ ...wk, systemsAndDependencies: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[#687786] mb-1">Evidence Produced</label>
            <input
              value={wk.evidenceProduced}
              onChange={(e) => setWk({ ...wk, evidenceProduced: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
          <div>
            <label className="block text-[#687786] mb-1">Identified Design Weaknesses</label>
            <input
              value={wk.identifiedDesignWeaknesses}
              onChange={(e) => setWk({ ...wk, identifiedDesignWeaknesses: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
        </div>
      </Card>

      {/* 8 Design Attributes */}
      <Card
        title="02. Test of Design (ToD) — 8 Attribute Evaluation"
        subtitle="Each attribute requires independent evaluation and written rationale"
      >
        <div className="space-y-2.5 text-xs">
          {da.attributes.map((attr, idx) => (
            <div
              key={attr.attribute}
              className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start p-2.5 rounded border border-[#E1E5E8] bg-[#F4F1EC]/35"
            >
              <div className="md:col-span-3 font-semibold text-[#0A2540] pt-1">
                {attr.attribute}
              </div>
              <div className="md:col-span-3">
                <select
                  value={attr.rating}
                  onChange={(e) => {
                    const next = [...da.attributes];
                    next[idx] = { ...attr, rating: e.target.value as DesignRating };
                    setDa({ ...da, attributes: next });
                  }}
                  className="w-full px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
                >
                  <option>Not Assessed</option>
                  <option>Effective</option>
                  <option>Partially Effective</option>
                  <option>Ineffective</option>
                  <option>Insufficient Evidence</option>
                </select>
              </div>
              <div className="md:col-span-6">
                <input
                  value={attr.rationale}
                  onChange={(e) => {
                    const next = [...da.attributes];
                    next[idx] = { ...attr, rationale: e.target.value };
                    setDa({ ...da, attributes: next });
                  }}
                  placeholder="Enter attribute-specific design assessment rationale..."
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t border-[#E1E5E8] grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-[#687786] mb-1">Overall Design Conclusion</label>
            <select
              value={da.overallDesignConclusion}
              onChange={(e) =>
                setDa({ ...da, overallDesignConclusion: e.target.value as DesignRating })
              }
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white font-medium"
            >
              <option>Not Assessed</option>
              <option>Effective</option>
              <option>Partially Effective</option>
              <option>Ineffective</option>
              <option>Insufficient Evidence</option>
            </select>
          </div>
          <div>
            <label className="block text-[#687786] mb-1">Review Status</label>
            <select
              value={da.reviewStatus}
              onChange={(e) =>
                setDa({ ...da, reviewStatus: e.target.value as ReviewStatus })
              }
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white"
            >
              <option>Draft</option>
              <option>Submitted for Review</option>
              <option>Reviewed - Changes Requested</option>
              <option>Approved</option>
            </select>
          </div>
          <div>
            <label className="block text-[#687786] mb-1">Reviewer Comments</label>
            <input
              value={da.reviewerComments}
              onChange={(e) => setDa({ ...da, reviewerComments: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[#687786] mb-1">Overall Design Rationale</label>
            <textarea
              rows={2}
              value={da.overallRationale}
              onChange={(e) => setDa({ ...da, overallRationale: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={handleSave}
            disabled={!check.allowed}
            className="px-4 py-2 rounded bg-[#0A2540] text-white text-xs font-medium hover:bg-[#173C5B] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Save Walkthrough & Design Assessment
          </button>
        </div>
      </Card>
    </div>
  );
}
