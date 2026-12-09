import React, { useState } from "react";
import { Card, SectionHeader } from "../../components/ui/Primitives.tsx";
import { MethodologyConfig, WorkbenchState } from "../../types/assurance.ts";
import { CloudUpload, Download, RotateCcw, Upload } from "lucide-react";

export function MethodologySettings({
  state,
  isSignedIn,
  isSyncingCloud,
  onSaveMethodology,
  onSwitchUser,
  onSyncDemoToCloud,
  onResetDemo,
  onImportState,
}: {
  state: WorkbenchState;
  isSignedIn: boolean;
  isSyncingCloud: boolean;
  onSaveMethodology: (cfg: MethodologyConfig) => void;
  onSwitchUser: (userId: string) => void;
  onSyncDemoToCloud: () => void;
  onResetDemo: () => void;
  onImportState: (nextState: WorkbenchState) => void;
}) {
  const [cfg, setCfg] = useState<MethodologyConfig>({ ...state.methodologyConfig });
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState("");

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveMethodology(cfg);
    setNotice("Assurance methodology thresholds saved.");
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `control-assurance-workbench-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as WorkbenchState;
      if (!parsed.controls || !Array.isArray(parsed.controls)) {
        setNotice("Invalid workbench JSON export file.");
        return;
      }
      onImportState(parsed);
      setNotice(`Imported workbench dataset (${parsed.controls.length} controls).`);
    } catch {
      setNotice("Failed to parse imported JSON file.");
    }
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Methodology & Settings"
        subtitle="Configure evidence sufficiency thresholds, frequency sampling baselines, practitioner roles, cloud sync, and audit history."
      />

      {notice && (
        <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card
          title="Evidence & Testing Governance Thresholds"
          subtitle="Enforced live by the Evidence Assurance Engine across all modules"
        >
          <form onSubmit={handleSaveConfig} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[#687786] mb-1">
                  Min. Average Score for &lsquo;Sufficient&rsquo; (1.0–5.0)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="2.0"
                  max="5.0"
                  value={cfg.sufficientEvidenceThreshold}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      sufficientEvidenceThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[#687786] mb-1">Daily Control Sample Target</label>
                <input
                  type="number"
                  min="1"
                  value={cfg.dailySampleTarget}
                  onChange={(e) =>
                    setCfg({ ...cfg, dailySampleTarget: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[#687786] mb-1">Monthly Control Sample Target</label>
                <input
                  type="number"
                  min="1"
                  value={cfg.monthlySampleTarget}
                  onChange={(e) =>
                    setCfg({ ...cfg, monthlySampleTarget: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[#687786] mb-1">Quarterly Control Sample Target</label>
                <input
                  type="number"
                  min="1"
                  value={cfg.quarterlySampleTarget}
                  onChange={(e) =>
                    setCfg({ ...cfg, quarterlySampleTarget: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 font-medium text-[#0A2540]">
                <input
                  type="checkbox"
                  checked={cfg.requireIpeVerification}
                  onChange={(e) =>
                    setCfg({ ...cfg, requireIpeVerification: e.target.checked })
                  }
                />
                Block &lsquo;Effective&rsquo; Operating Conclusion if Population Completeness (IPE) is Unverified
              </label>
              <label className="flex items-center gap-2 font-medium text-[#0A2540]">
                <input
                  type="checkbox"
                  checked={cfg.requireIndependentReviewerSignOff}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      requireIndependentReviewerSignOff: e.target.checked,
                    })
                  }
                />
                Require Independent Assurance Reviewer Sign-Off for Formal Reports
              </label>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[#0A2540] text-white font-medium hover:bg-[#173C5B]"
              >
                Save Methodology Rules
              </button>
            </div>
          </form>
        </Card>

        <Card
          title="Practitioner Role & Workspace Data Controls"
          subtitle="Accountability context, Cloud Firestore sync, and dataset management"
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-[#687786] mb-1">Active Workbench Practitioner</label>
              <select
                value={state.currentUserId}
                onChange={(e) => onSwitchUser(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white"
              >
                {state.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} — {u.role} ({u.department})
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2 border-t border-[#E1E5E8] space-y-2">
              <div className="font-medium text-[#0A2540]">Cloud &amp; Portable Dataset Actions</div>
              <div className="flex flex-wrap gap-2">
                {isSignedIn && (
                  <button
                    onClick={onSyncDemoToCloud}
                    disabled={isSyncingCloud}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#173C5B] text-white font-medium hover:bg-[#0A2540] disabled:opacity-50"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    {isSyncingCloud ? "Syncing..." : "Sync Current Workspace to Cloud Firestore"}
                  </button>
                )}
                <button
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#E1E5E8] bg-white text-[#0A2540] hover:bg-[#F4F1EC]"
                >
                  <Download className="w-3.5 h-3.5" /> Export JSON
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#E1E5E8] bg-white text-[#0A2540] hover:bg-[#F4F1EC] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Import JSON
                  <input type="file" accept=".json" className="hidden" onChange={handleImportJson} />
                </label>

                {confirmReset ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        onResetDemo();
                        setConfirmReset(false);
                        setNotice("Synthetic banking demonstration dataset restored.");
                      }}
                      className="px-3 py-1.5 rounded bg-rose-700 text-white font-medium"
                    >
                      Confirm Reset
                    </button>
                    <button
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1.5 rounded border border-[#E1E5E8]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-rose-300 text-rose-800 hover:bg-rose-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Synthetic Demo
                  </button>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Full Review History Log */}
      <Card
        title={`Complete Review & Audit History (${state.reviewHistory.length} events)`}
        subtitle="Immutable record of practitioner actions, assessments, and status transitions"
      >
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E5E8] text-[#687786]">
                <th className="py-2 pr-3 font-medium">Timestamp</th>
                <th className="py-2 pr-3 font-medium">Control / Entity</th>
                <th className="py-2 pr-3 font-medium">Action</th>
                <th className="py-2 pr-3 font-medium">Actor</th>
                <th className="py-2 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E5E8]">
              {state.reviewHistory.map((h) => (
                <tr key={h.id}>
                  <td className="py-2 pr-3 font-mono text-[11px] text-[#687786] tabular-nums whitespace-nowrap">
                    {new Date(h.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    <span className="font-mono font-semibold text-[#0A2540]">{h.controlId}</span>{" "}
                    <span className="text-[#687786]">({h.entityType})</span>
                  </td>
                  <td className="py-2 pr-3 font-medium text-[#173C5B]">{h.action}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    {h.actorName} <span className="text-[#687786]">· {h.actorRole}</span>
                  </td>
                  <td className="py-2 text-[#1D2935]">{h.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
