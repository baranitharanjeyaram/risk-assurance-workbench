import React, { useEffect, useState } from "react";
import { AlertBox, Card, SectionHeader, StatusBadge } from "../../components/ui/Primitives.tsx";
import { validateOperatingConclusion } from "../../lib/evidenceEngine.ts";
import {
  OperatingConclusion,
  Population,
  ReviewStatus,
  Sample,
  SampleResult,
  TestingPlan,
  WorkbenchState,
} from "../../types/assurance.ts";
import { Plus, Trash2 } from "lucide-react";

export function OperatingTesting({
  state,
  selectedControlId,
  onSaveTestingPlanAndPop,
  onSaveSample,
  onDeleteSample,
  onNavigateToEvidence,
}: {
  state: WorkbenchState;
  selectedControlId: string;
  onSaveTestingPlanAndPop: (tp: TestingPlan, pop: Population) => void;
  onSaveSample: (sample: Sample, isNew: boolean) => void;
  onDeleteSample: (sampleId: string) => void;
  onNavigateToEvidence: (sampleId: string) => void;
}) {
  const control = state.controls.find((c) => c.id === selectedControlId) ?? state.controls[0];

  const initPop = (ctrlId: string): Population => {
    const found = state.populations.find((p) => p.controlId === ctrlId);
    return found
      ? { ...found }
      : {
          id: `POP-${ctrlId}`,
          controlId: ctrlId,
          sourceSystem: control.systemsInvolved[0] ?? "",
          extractionQueryOrMethod: "",
          extractionDate: new Date().toISOString().slice(0, 10),
          periodCovered: control.testingPeriod,
          totalPopulationSize: 0,
          completenessVerified: false,
          completenessEvidenceNote: "",
        };
  };

  const initPlan = (ctrlId: string, popId: string): TestingPlan => {
    const found = state.testingPlans.find((t) => t.controlId === ctrlId);
    return found
      ? { ...found, testingProcedures: [...found.testingProcedures] }
      : {
          id: `TP-${ctrlId}`,
          controlId: ctrlId,
          populationId: popId,
          testerId: state.currentUserId,
          testingObjectives: "",
          scopeAndPeriod: control.testingPeriod,
          testingProcedures: ["1. "],
          samplingMethodology: "Attribute Sampling",
          targetSampleSize: 25,
          overallOperatingConclusion: "Not Tested",
          overallConclusionRationale: "",
          deviationEvaluationSummary: "",
          reviewStatus: "Draft",
          reviewerComments: "",
          updatedAt: new Date().toISOString(),
        };
  };

  const [pop, setPop] = useState<Population>(() => initPop(control.id));
  const [plan, setPlan] = useState<TestingPlan>(() => initPlan(control.id, `POP-${control.id}`));
  const [newSample, setNewSample] = useState<Partial<Sample> | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const nextPop = initPop(control.id);
    setPop(nextPop);
    setPlan(initPlan(control.id, nextPop.id));
    setNewSample(null);
    setNotice("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [control.id]);

  const samples = state.samples.filter((s) => s.controlId === control.id);
  const controlEvidence = state.evidenceRecords.filter((e) => e.controlId === control.id);
  const controlEvAssessments = state.evidenceAssessments.filter((a) => a.controlId === control.id);
  const controlExceptions = state.exceptions.filter((ex) => ex.controlId === control.id);

  const check = validateOperatingConclusion(
    plan,
    pop,
    samples,
    controlEvidence,
    controlEvAssessments,
    controlExceptions,
    state.methodologyConfig.requireIpeVerification
  );

  const savePlan = () => {
    if (!check.allowed) return;
    const isExistingPlan = state.testingPlans.some((t) => t.id === plan.id);
    onSaveTestingPlanAndPop(
      {
        ...plan,
        testerId: isExistingPlan ? plan.testerId : state.currentUserId,
        updatedAt: new Date().toISOString(),
      },
      pop
    );
    setNotice("Testing Plan, Population IPE, and Operating Conclusion saved.");
  };

  const createSample = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSample?.sampleRef || !newSample?.itemDescription || !newSample?.testingRationale) return;
    const actor = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
    const sample: Sample = {
      id: `SMP-${Date.now().toString(36).toUpperCase()}`,
      controlId: control.id,
      testingPlanId: plan.id,
      sampleRef: newSample.sampleRef,
      selectionBasis: newSample.selectionBasis ?? "Random sample",
      transactionOrEventDate:
        newSample.transactionOrEventDate ?? new Date().toISOString().slice(0, 10),
      itemDescription: newSample.itemDescription,
      result: (newSample.result as SampleResult) ?? "Unable to conclude",
      testingRationale: newSample.testingRationale,
      deviationsObserved: newSample.deviationsObserved ?? "None",
      testerComments: newSample.testerComments ?? "",
      reviewStatus: "Draft",
      testedBy: actor.name,
      testedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveSample(sample, true);
    setNewSample(null);
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title={`Operating Effectiveness Testing (ToE) — ${control.id}`}
        subtitle="Population completeness (IPE), sampling methodology, sample-level rationales, and isolated-vs-systemic deviation evaluation."
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge label={plan.overallOperatingConclusion} />
            <StatusBadge label={plan.reviewStatus} />
          </div>
        }
      />

      <AlertBox type="blocker" title="Operating Conclusion Blocked" items={check.blockers} />
      <AlertBox type="warning" title="Testing & IPE Defensibility Warnings" items={check.warnings} />
      {notice && (
        <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {notice}
        </div>
      )}

      {/* Population & Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Population & IPE Completeness" subtitle="Information Produced by Entity validation">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[#687786] mb-1">Source System</label>
              <input
                value={pop.sourceSystem}
                onChange={(e) => setPop({ ...pop, sourceSystem: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
              />
            </div>
            <div>
              <label className="block text-[#687786] mb-1">Population Count</label>
              <input
                type="number"
                value={pop.totalPopulationSize}
                onChange={(e) =>
                  setPop({ ...pop, totalPopulationSize: Number(e.target.value) })
                }
                className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded tabular-nums"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[#687786] mb-1">Extraction Query / Method</label>
              <input
                value={pop.extractionQueryOrMethod}
                onChange={(e) => setPop({ ...pop, extractionQueryOrMethod: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
              />
            </div>
            <div className="col-span-2">
              <label className="inline-flex items-center gap-2 font-medium text-[#0A2540]">
                <input
                  type="checkbox"
                  checked={pop.completenessVerified}
                  onChange={(e) =>
                    setPop({ ...pop, completenessVerified: e.target.checked })
                  }
                />
                Population Completeness Independently Verified
              </label>
            </div>
            <div className="col-span-2">
              <label className="block text-[#687786] mb-1">Completeness Evidence Note</label>
              <textarea
                rows={2}
                value={pop.completenessEvidenceNote}
                onChange={(e) =>
                  setPop({ ...pop, completenessEvidenceNote: e.target.value })
                }
                className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
              />
            </div>
          </div>
        </Card>

        <Card title="Testing Objectives & Sampling Methodology" subtitle="Scope, procedures & target sample size">
          <div className="space-y-2.5 text-xs">
            <div>
              <label className="block text-[#687786] mb-1">Testing Objectives</label>
              <textarea
                rows={2}
                value={plan.testingObjectives}
                onChange={(e) => setPlan({ ...plan, testingObjectives: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[#687786] mb-1">Sampling Methodology</label>
                <input
                  value={plan.samplingMethodology}
                  onChange={(e) => setPlan({ ...plan, samplingMethodology: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                />
              </div>
              <div>
                <label className="block text-[#687786] mb-1">Target Sample Size</label>
                <input
                  type="number"
                  value={plan.targetSampleSize}
                  onChange={(e) =>
                    setPlan({ ...plan, targetSampleSize: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-[#687786] mb-1">Testing Procedures (1 per line)</label>
              <textarea
                rows={3}
                value={plan.testingProcedures.join("\n")}
                onChange={(e) =>
                  setPlan({ ...plan, testingProcedures: e.target.value.split("\n") })
                }
                className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Samples Table */}
      <Card
        title={`Sample-Level Testing Results (${samples.length} recorded)`}
        subtitle="Record result and mandatory testing rationale per sample; verify supporting evidence in the Evidence Workspace."
        rightSlot={
          <button
            onClick={() =>
              setNewSample({
                sampleRef: `${control.id.split("-")[1] || "SMP"}-${samples.length + 1}`,
                result: "Unable to conclude",
                selectionBasis: "Random attribute sample",
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#0A2540] text-white text-xs font-medium hover:bg-[#173C5B]"
          >
            <Plus className="w-3.5 h-3.5" /> Add Sample
          </button>
        }
      >
        {newSample && (
          <form
            onSubmit={createSample}
            className="mb-4 p-3 border border-[#173C5B]/30 rounded bg-[#F4F1EC]/50 space-y-2 text-xs"
          >
            <div className="font-semibold text-[#0A2540]">New Sample Item</div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <input
                required
                placeholder="Sample Ref (e.g. IAM-Q3-01)"
                value={newSample.sampleRef ?? ""}
                onChange={(e) => setNewSample({ ...newSample, sampleRef: e.target.value })}
                className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
              />
              <input
                type="date"
                value={newSample.transactionOrEventDate ?? ""}
                onChange={(e) =>
                  setNewSample({ ...newSample, transactionOrEventDate: e.target.value })
                }
                className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
              />
              <select
                value={newSample.result ?? "Unable to conclude"}
                onChange={(e) =>
                  setNewSample({ ...newSample, result: e.target.value as SampleResult })
                }
                className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
              >
                <option>Unable to conclude</option>
                <option>Pass</option>
                <option>Fail</option>
                <option>Partial</option>
                <option>Not applicable</option>
              </select>
              <input
                placeholder="Selection basis"
                value={newSample.selectionBasis ?? ""}
                onChange={(e) => setNewSample({ ...newSample, selectionBasis: e.target.value })}
                className="px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
              />
            </div>
            <input
              required
              placeholder="Sample item description..."
              value={newSample.itemDescription ?? ""}
              onChange={(e) => setNewSample({ ...newSample, itemDescription: e.target.value })}
              className="w-full px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
            />
            <textarea
              required
              rows={2}
              placeholder="Mandatory testing rationale..."
              value={newSample.testingRationale ?? ""}
              onChange={(e) => setNewSample({ ...newSample, testingRationale: e.target.value })}
              className="w-full px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewSample(null)}
                className="px-3 py-1 border border-[#E1E5E8] rounded bg-white"
              >
                Cancel
              </button>
              <button type="submit" className="px-3 py-1 bg-[#0A2540] text-white rounded">
                Save Sample
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3 text-xs">
          {samples.map((s) => {
            const evCount = controlEvidence.filter((e) => e.sampleId === s.id).length;
            return (
              <div key={s.id} className="p-3 border border-[#E1E5E8] rounded bg-white space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold text-[#0A2540]">{s.sampleRef}</span>{" "}
                    <span className="text-[#687786]">
                      · {s.transactionOrEventDate} · Tested by {s.testedBy} ·{" "}
                    </span>
                    <span className="font-medium text-[#1D2935]">{s.itemDescription}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={s.result}
                      onChange={(e) =>
                        onSaveSample({ ...s, result: e.target.value as SampleResult }, false)
                      }
                      className="px-2 py-1 border border-[#E1E5E8] rounded bg-white font-medium"
                    >
                      <option>Pass</option>
                      <option>Fail</option>
                      <option>Partial</option>
                      <option>Unable to conclude</option>
                      <option>Not applicable</option>
                    </select>
                    <StatusBadge label={s.result} />
                    <button
                      onClick={() => onNavigateToEvidence(s.id)}
                      className="px-2 py-1 rounded border border-[#173C5B] text-[#0A2540] hover:bg-[#F4F1EC]"
                    >
                      Evidence ({evCount})
                    </button>
                    <button
                      onClick={() => onDeleteSample(s.id)}
                      className="p-1 text-rose-700 hover:bg-rose-50 rounded"
                      title="Delete Sample"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <span className="text-[#687786]">Testing Rationale:</span>
                    <textarea
                      rows={2}
                      value={s.testingRationale}
                      onChange={(e) =>
                        onSaveSample({ ...s, testingRationale: e.target.value }, false)
                      }
                      className="w-full mt-0.5 px-2 py-1 border border-[#E1E5E8] rounded"
                    />
                  </div>
                  <div>
                    <span className="text-[#687786]">Deviations & Tester Comments:</span>
                    <textarea
                      rows={2}
                      value={s.deviationsObserved}
                      onChange={(e) =>
                        onSaveSample({ ...s, deviationsObserved: e.target.value }, false)
                      }
                      className="w-full mt-0.5 px-2 py-1 border border-[#E1E5E8] rounded"
                    />
                  </div>
                </div>
              </div>
            );
          })}
          {samples.length === 0 && (
            <div className="text-[#687786] py-4 text-center">
              No samples recorded yet for {control.id}.
            </div>
          )}
        </div>
      </Card>

      {/* Overall Operating Effectiveness Conclusion */}
      <Card
        title="Overall Operating Effectiveness Evaluation"
        subtitle="Distinguish isolated sample deviations from systemic control weaknesses before concluding"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-[#687786] mb-1">Overall Operating Conclusion</label>
            <select
              value={plan.overallOperatingConclusion}
              onChange={(e) =>
                setPlan({
                  ...plan,
                  overallOperatingConclusion: e.target.value as OperatingConclusion,
                })
              }
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white font-medium"
            >
              <option>Not Tested</option>
              <option>Effective</option>
              <option>Effective with Observations</option>
              <option>Ineffective</option>
              <option>Unable to Conclude</option>
            </select>
          </div>
          <div>
            <label className="block text-[#687786] mb-1">Review Status</label>
            <select
              value={plan.reviewStatus}
              onChange={(e) =>
                setPlan({ ...plan, reviewStatus: e.target.value as ReviewStatus })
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
              value={plan.reviewerComments}
              onChange={(e) => setPlan({ ...plan, reviewerComments: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[#687786] mb-1">
              Deviation Evaluation (Isolated Deviation vs. Systemic Weakness Analysis)
            </label>
            <textarea
              rows={2}
              value={plan.deviationEvaluationSummary}
              onChange={(e) =>
                setPlan({ ...plan, deviationEvaluationSummary: e.target.value })
              }
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[#687786] mb-1">Overall Conclusion Rationale</label>
            <textarea
              rows={2}
              value={plan.overallConclusionRationale}
              onChange={(e) =>
                setPlan({ ...plan, overallConclusionRationale: e.target.value })
              }
              className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
            />
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <button
            onClick={savePlan}
            disabled={!check.allowed}
            className="px-4 py-2 rounded bg-[#0A2540] text-white text-xs font-medium hover:bg-[#173C5B] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Save Testing Plan & Conclusion
          </button>
        </div>
      </Card>
    </div>
  );
}
