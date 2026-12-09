import React, { useEffect, useState } from "react";
import { AlertBox, Card, SectionHeader, StatusBadge } from "../../components/ui/Primitives.tsx";
import {
  averageEvidenceScore,
  EVIDENCE_DIMENSIONS,
  validateEvidenceClassification,
} from "../../lib/evidenceEngine.ts";
import {
  EvidenceAssessment,
  EvidenceClassification,
  EvidenceDimensionKey,
  EvidenceRecord,
  ReviewStatus,
  WorkbenchState,
} from "../../types/assurance.ts";
import { FileUp, Plus } from "lucide-react";

async function computeFileSha256(file: File): Promise<string> {
  try {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 24) + "...";
  } catch {
    return "hash-unavailable";
  }
}

export function SampleEvidenceWorkspace({
  state,
  selectedControlId,
  focusedSampleId,
  onSaveEvidence,
}: {
  state: WorkbenchState;
  selectedControlId: string;
  focusedSampleId?: string;
  onSaveEvidence: (rec: EvidenceRecord, assessment: EvidenceAssessment, isNew: boolean) => void;
}) {
  const control = state.controls.find((c) => c.id === selectedControlId) ?? state.controls[0];
  const samples = state.samples.filter((s) => s.controlId === control.id);
  const evidenceList = state.evidenceRecords.filter((e) => e.controlId === control.id);

  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string>(
    () =>
      evidenceList.find((e) => (focusedSampleId ? e.sampleId === focusedSampleId : true))?.id ??
      evidenceList[0]?.id ??
      ""
  );
  const [addingNew, setAddingNew] = useState(false);

  const activeRecord = state.evidenceRecords.find((e) => e.id === selectedEvidenceId);
  const activeAssessment = state.evidenceAssessments.find(
    (a) => a.evidenceId === selectedEvidenceId
  );

  const [draftRecord, setDraftRecord] = useState<EvidenceRecord | null>(
    activeRecord ? { ...activeRecord } : null
  );
  const [draftAssessment, setDraftAssessment] = useState<EvidenceAssessment | null>(
    activeAssessment ? JSON.parse(JSON.stringify(activeAssessment)) : null
  );
  const [savedBanner, setSavedBanner] = useState("");

  useEffect(() => {
    const list = state.evidenceRecords.filter((e) => e.controlId === control.id);
    const preferred =
      (focusedSampleId ? list.find((e) => e.sampleId === focusedSampleId) : undefined) ?? list[0];
    setSelectedEvidenceId(preferred?.id ?? "");
    setAddingNew(false);
    setSavedBanner("");
  }, [control.id, focusedSampleId, state.evidenceRecords]);

  useEffect(() => {
    if (addingNew) return;
    const rec = state.evidenceRecords.find((e) => e.id === selectedEvidenceId);
    const ass = state.evidenceAssessments.find((a) => a.evidenceId === selectedEvidenceId);
    setDraftRecord(rec ? { ...rec } : null);
    setDraftAssessment(ass ? JSON.parse(JSON.stringify(ass)) : null);
  }, [selectedEvidenceId, addingNew, state.evidenceRecords, state.evidenceAssessments]);

  const startNewEvidence = () => {
    const targetSampleId = focusedSampleId || samples[0]?.id || "";
    const newId = `EVD-${Date.now().toString(36).toUpperCase()}`;
    const rec: EvidenceRecord = {
      id: newId,
      controlId: control.id,
      sampleId: targetSampleId,
      name: "",
      evidenceType: "System Extract / Log",
      source: "",
      dateReceived: new Date().toISOString().slice(0, 10),
      evidenceOwner: control.controlOperator,
      description: "",
      reviewStatus: "Draft",
    };
    const ass: EvidenceAssessment = {
      id: `EA-${Date.now().toString(36).toUpperCase()}`,
      evidenceId: newId,
      sampleId: targetSampleId,
      controlId: control.id,
      assessorId: state.currentUserId,
      dimensions: {
        completeness: { score: 3, notes: "" },
        accuracy: { score: 3, notes: "" },
        consistency: { score: 3, notes: "" },
        traceability: { score: 3, notes: "" },
        relevance: { score: 3, notes: "" },
        timeliness: { score: 3, notes: "" },
        sufficiency: { score: 3, notes: "" },
      },
      classification: "Requires further validation",
      validationNotes: "",
      identifiedGaps: "",
      assessedAt: new Date().toISOString().slice(0, 10),
    };
    setAddingNew(true);
    setDraftRecord(rec);
    setDraftAssessment(ass);
    setSavedBanner("");
  };

  const handleFileAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draftRecord) return;
    const sha = await computeFileSha256(file);
    setDraftRecord({
      ...draftRecord,
      uploadedFileName: file.name,
      uploadedFileSizeBytes: file.size,
      uploadedFileSha256: sha,
      uploadedAt: new Date().toISOString(),
      reviewStatus: "Draft",
    });
    setSavedBanner(
      "File metadata and SHA-256 captured. Attachment NEVER implies verification — complete the 7-dimension evaluation below."
    );
  };

  const check =
    draftRecord && draftAssessment
      ? validateEvidenceClassification(
          draftRecord,
          draftAssessment,
          state.methodologyConfig.sufficientEvidenceThreshold
        )
      : { allowed: true, warnings: [], blockers: [] };

  const handleSave = () => {
    if (!draftRecord || !draftAssessment || !check.allowed) return;
    if (!draftRecord.name.trim() || !draftRecord.sampleId) {
      setSavedBanner("Evidence Name and Related Sample are mandatory.");
      return;
    }
    onSaveEvidence(
      draftRecord,
      {
        ...draftAssessment,
        sampleId: draftRecord.sampleId,
        assessedAt: new Date().toISOString().slice(0, 10),
      },
      addingNew
    );
    setAddingNew(false);
    setSelectedEvidenceId(draftRecord.id);
    setSavedBanner("Evidence record and 7-dimension evaluation persisted.");
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title={`Sample & Evidence Assurance Engine — ${control.id}`}
        subtitle="Evaluate every supporting artefact across 7 assurance dimensions. File attachment never constitutes verification."
        actions={
          <button
            onClick={startNewEvidence}
            disabled={samples.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0A2540] text-white text-xs font-medium hover:bg-[#173C5B] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Record / Attach Evidence
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left List */}
        <Card
          title="Sample Evidence Queue"
          subtitle={`${evidenceList.length} artefacts`}
          className="lg:col-span-4"
        >
          <div className="space-y-2 text-xs">
            {evidenceList.map((ev) => {
              const ea = state.evidenceAssessments.find((a) => a.evidenceId === ev.id);
              const smp = samples.find((s) => s.id === ev.sampleId);
              const active = !addingNew && ev.id === selectedEvidenceId;
              return (
                <button
                  key={ev.id}
                  onClick={() => {
                    setAddingNew(false);
                    setSelectedEvidenceId(ev.id);
                  }}
                  className={`w-full text-left p-2.5 rounded border transition-colors ${
                    active
                      ? "border-[#0A2540] bg-[#0A2540]/[0.05]"
                      : "border-[#E1E5E8] hover:bg-[#F4F1EC]/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono font-semibold text-[#0A2540]">{ev.id}</span>
                    <StatusBadge label={ea?.classification ?? "Requires further validation"} />
                  </div>
                  <div className="font-medium text-[#1D2935] mt-1">{ev.name}</div>
                  <div className="text-[#687786] mt-0.5 flex justify-between">
                    <span>Sample: {smp?.sampleRef ?? ev.sampleId}</span>
                    <span className="font-mono tabular-nums font-medium">
                      {averageEvidenceScore(ea).toFixed(2)}/5
                    </span>
                  </div>
                </button>
              );
            })}
            {evidenceList.length === 0 && (
              <p className="text-[#687786] py-3">
                {samples.length === 0
                  ? "Add a sample in Operating Effectiveness Testing first."
                  : "No evidence recorded for this control yet."}
              </p>
            )}
          </div>
        </Card>

        {/* Right Evaluation Engine */}
        <div className="lg:col-span-8 space-y-4">
          {draftRecord && draftAssessment ? (
            <>
              <AlertBox
                type="blocker"
                title="Classification Blocked by Evidence Engine"
                items={check.blockers}
              />
              <AlertBox
                type="warning"
                title="Evidence Assurance Warnings"
                items={check.warnings}
              />
              {savedBanner && (
                <div className="p-2.5 rounded bg-slate-50 border border-[#173C5B]/30 text-xs text-[#0A2540]">
                  {savedBanner}
                </div>
              )}

              <Card
                title={addingNew ? "New Evidence Artefact" : `Evidence Metadata — ${draftRecord.id}`}
                rightSlot={
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#0A2540]">
                      Score: {averageEvidenceScore(draftAssessment).toFixed(2)} / 5.00
                    </span>
                    <StatusBadge label={draftAssessment.classification} />
                  </div>
                }
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[#687786] mb-1">Evidence Name *</label>
                    <input
                      value={draftRecord.name}
                      onChange={(e) => setDraftRecord({ ...draftRecord, name: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[#687786] mb-1">Related Sample *</label>
                    <select
                      value={draftRecord.sampleId}
                      onChange={(e) =>
                        setDraftRecord({ ...draftRecord, sampleId: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white"
                    >
                      {samples.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.sampleRef} — {s.itemDescription.slice(0, 45)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#687786] mb-1">Evidence Type</label>
                    <select
                      value={draftRecord.evidenceType}
                      onChange={(e) =>
                        setDraftRecord({
                          ...draftRecord,
                          evidenceType: e.target.value as EvidenceRecord["evidenceType"],
                        })
                      }
                      className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white"
                    >
                      <option>System Extract / Log</option>
                      <option>Approval Workflow Record</option>
                      <option>Reconciliation Workbook</option>
                      <option>Governance Minutes</option>
                      <option>Exception Report</option>
                      <option>Email / Attestation</option>
                      <option>Configuration Screenshot</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#687786] mb-1">Source System / Origin</label>
                    <input
                      value={draftRecord.source}
                      onChange={(e) => setDraftRecord({ ...draftRecord, source: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[#687786] mb-1">Date Received</label>
                    <input
                      type="date"
                      value={draftRecord.dateReceived}
                      onChange={(e) =>
                        setDraftRecord({ ...draftRecord, dateReceived: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[#687786] mb-1">Evidence Owner</label>
                    <input
                      value={draftRecord.evidenceOwner}
                      onChange={(e) =>
                        setDraftRecord({ ...draftRecord, evidenceOwner: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[#687786] mb-1">Evidence Description</label>
                    <textarea
                      rows={2}
                      value={draftRecord.description}
                      onChange={(e) =>
                        setDraftRecord({ ...draftRecord, description: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                    />
                  </div>

                  {/* File Attachment with Non-Verification Rule */}
                  <div className="md:col-span-2 p-2.5 rounded border border-dashed border-[#173C5B]/40 bg-[#F4F1EC]/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <div className="font-medium text-[#0A2540]">
                        Supporting File Metadata & SHA-256 Integrity Hash
                      </div>
                      <div className="text-[#687786]">
                        {draftRecord.uploadedFileName
                          ? `${draftRecord.uploadedFileName} (${Math.round(
                              (draftRecord.uploadedFileSizeBytes ?? 0) / 1024
                            )} KB · SHA-256: ${draftRecord.uploadedFileSha256})`
                          : "No file attached. Uploading a document never verifies its sufficiency."}
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-white border border-[#E1E5E8] text-[#0A2540] cursor-pointer hover:bg-[#F4F1EC] whitespace-nowrap shrink-0">
                      <FileUp className="w-3.5 h-3.5" /> Attach File
                      <input type="file" className="hidden" onChange={handleFileAttach} />
                    </label>
                  </div>
                </div>
              </Card>

              {/* 7-Dimension Scoring */}
              <Card
                title="7-Dimension Evidence Evaluation Engine"
                subtitle="Score each dimension (1 = Unacceptable, 5 = Verified) and document validation rationale"
              >
                <div className="space-y-2.5 text-xs">
                  {EVIDENCE_DIMENSIONS.map((dim) => {
                    const current = draftAssessment.dimensions[dim.key as EvidenceDimensionKey];
                    return (
                      <div
                        key={dim.key}
                        className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2 rounded border border-[#E1E5E8]"
                      >
                        <div className="md:col-span-4">
                          <div className="font-semibold text-[#0A2540]">{dim.label}</div>
                          <div className="text-[11px] text-[#687786]">{dim.guidance}</div>
                        </div>
                        <div className="md:col-span-2">
                          <select
                            value={current.score}
                            onChange={(e) =>
                              setDraftAssessment({
                                ...draftAssessment,
                                dimensions: {
                                  ...draftAssessment.dimensions,
                                  [dim.key]: {
                                    ...current,
                                    score: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                                  },
                                },
                              })
                            }
                            className="w-full px-2 py-1 border border-[#E1E5E8] rounded bg-white tabular-nums font-medium"
                          >
                            <option value={1}>1 - Deficient</option>
                            <option value={2}>2 - Weak</option>
                            <option value={3}>3 - Partial</option>
                            <option value={4}>4 - Strong</option>
                            <option value={5}>5 - Verified</option>
                          </select>
                        </div>
                        <div className="md:col-span-6">
                          <input
                            value={current.notes}
                            onChange={(e) =>
                              setDraftAssessment({
                                ...draftAssessment,
                                dimensions: {
                                  ...draftAssessment.dimensions,
                                  [dim.key]: { ...current, notes: e.target.value },
                                },
                              })
                            }
                            placeholder={`Notes for ${dim.label}...`}
                            className="w-full px-2 py-1 border border-[#E1E5E8] rounded"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 pt-3 border-t border-[#E1E5E8] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[#687786] mb-1">Evidence Classification</label>
                    <select
                      value={draftAssessment.classification}
                      onChange={(e) =>
                        setDraftAssessment({
                          ...draftAssessment,
                          classification: e.target.value as EvidenceClassification,
                        })
                      }
                      className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white font-medium"
                    >
                      <option>Sufficient</option>
                      <option>Sufficient with observations</option>
                      <option>Insufficient</option>
                      <option>Inconsistent</option>
                      <option>Missing</option>
                      <option>Requires further validation</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#687786] mb-1">Review Status</label>
                    <select
                      value={draftRecord.reviewStatus}
                      onChange={(e) =>
                        setDraftRecord({
                          ...draftRecord,
                          reviewStatus: e.target.value as ReviewStatus,
                        })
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
                    <label className="block text-[#687786] mb-1">Validation Notes</label>
                    <textarea
                      rows={2}
                      value={draftAssessment.validationNotes}
                      onChange={(e) =>
                        setDraftAssessment({
                          ...draftAssessment,
                          validationNotes: e.target.value,
                        })
                      }
                      className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[#687786] mb-1">Identified Gaps</label>
                    <textarea
                      rows={2}
                      value={draftAssessment.identifiedGaps}
                      onChange={(e) =>
                        setDraftAssessment({
                          ...draftAssessment,
                          identifiedGaps: e.target.value,
                        })
                      }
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
                    Save Evidence & 7-Dimension Assessment
                  </button>
                </div>
              </Card>
            </>
          ) : (
            <Card>
              <p className="text-xs text-[#687786] py-8 text-center">
                Select an evidence item on the left or click &ldquo;Record / Attach Evidence&rdquo;.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
