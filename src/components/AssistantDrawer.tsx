import React, { useState } from "react";
import { WorkbenchState } from "../types/assurance.ts";
import { Send, ShieldCheck, X } from "lucide-react";

const QUICK_TASKS = [
  {
    label: "Control & Missing Procedures",
    taskType: "Understand Control & Identify Missing Testing Procedures",
    prompt:
      "Analyse the selected control description, risk statement, walkthrough, and testing plan. Identify any missing testing procedures, unverified IPE dependencies, or gaps in design coverage.",
  },
  {
    label: "Review Evidence & Inconsistencies",
    taskType: "Review Evidence Descriptions & Identify Inconsistencies",
    prompt:
      "Review all evidence records and 7-dimension evaluations for the selected control. Flag potential inconsistencies, missing completeness/traceability attributes, and explain why each artefact is or is not defensible.",
  },
  {
    label: "Summarise Sample Observations",
    taskType: "Summarise Sample Observations & Draft Testing Rationales",
    prompt:
      "Summarise sample-level testing observations for the selected control and draft structured, evidence-anchored testing rationales without automatically marking any sample Pass or Effective.",
  },
  {
    label: "Assess Deficiencies & Remediation",
    taskType: "Identify Potential Deficiencies & Review Remediation Evidence",
    prompt:
      "Evaluate exceptions, root-cause hypotheses, deficiencies, remediation evidence, and retests for the selected control. Distinguish isolated deviations from systemic weaknesses and state whether closure evidence is sufficient.",
  },
  {
    label: "Draft Assurance Report Brief",
    taskType: "Prepare Assurance Report Summary",
    prompt:
      "Draft an executive assurance report brief covering ToD, ToE, sample results, evidence quality, exceptions, and remediation status—clearly flagging any [INSUFFICIENT INFORMATION] gaps.",
  },
];

export function AssistantDrawer({
  isOpen,
  onClose,
  state,
  selectedControlId,
}: {
  isOpen: boolean;
  onClose: () => void;
  state: WorkbenchState;
  selectedControlId: string;
}) {
  const [prompt, setPrompt] = useState("");
  const [taskType, setTaskType] = useState("Control Assurance Review");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<{
    advisoryText: string;
    disclaimer: string;
    model?: string;
  } | null>(null);

  if (!isOpen) return null;

  const control = state.controls.find((c) => c.id === selectedControlId) ?? state.controls[0];

  const buildControlContext = () => ({
    control,
    risk: state.risks.find((r) => r.id === control.riskId) ?? null,
    walkthrough: state.walkthroughs.find((w) => w.controlId === control.id) ?? null,
    designAssessment: state.designAssessments.find((d) => d.controlId === control.id) ?? null,
    population: state.populations.find((p) => p.controlId === control.id) ?? null,
    testingPlan: state.testingPlans.find((t) => t.controlId === control.id) ?? null,
    samples: state.samples.filter((s) => s.controlId === control.id),
    evidenceRecords: state.evidenceRecords.filter((e) => e.controlId === control.id),
    evidenceAssessments: state.evidenceAssessments.filter((a) => a.controlId === control.id),
    exceptions: state.exceptions.filter((x) => x.controlId === control.id),
    deficiencies: state.deficiencies.filter((d) => d.controlId === control.id),
    remediations: state.remediations.filter((r) => r.controlId === control.id),
    retests: state.retests.filter((rt) => rt.controlId === control.id),
  });

  const runAnalysis = async (customPrompt?: string, customTaskType?: string) => {
    const activePrompt = (customPrompt ?? prompt).trim();
    if (!activePrompt) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: activePrompt,
          taskType: customTaskType ?? taskType,
          contextPayload: buildControlContext(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || `Request failed (${res.status}).`);
        setResult(null);
      } else {
        setResult({
          advisoryText: data.advisoryText,
          disclaimer: data.disclaimer,
          model: data.model,
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Network error calling Evidence Assurance Assistant."
      );
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-xl bg-white border-l border-[#E1E5E8] shadow-2xl flex flex-col no-print">
      {/* Drawer Header */}
      <div className="px-4 py-3 bg-[#0A2540] text-white flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">Evidence Assurance Assistant</div>
          <div className="text-[11px] text-slate-300">
            Advisory Analysis · Context: {control.id} · Requires Human Approval
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded hover:bg-[#173C5B] text-white"
          aria-label="Close Assistant"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Governance Guardrail Notice */}
      <div className="px-4 py-2 bg-[#F4F1EC] border-b border-[#E1E5E8] text-[11px] text-[#1D2935] flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-[#0A2540] shrink-0" />
        <span>
          Advisory suggestions only. The assistant never auto-passes samples, fabricates evidence,
          or replaces independent reviewer sign-off.
        </span>
      </div>

      {/* Quick Prompts */}
      <div className="p-4 border-b border-[#E1E5E8] space-y-2">
        <div className="text-xs font-semibold text-[#0A2540]">Quick Assurance Workflows</div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_TASKS.map((qt) => (
            <button
              key={qt.label}
              disabled={loading}
              onClick={() => {
                setTaskType(qt.taskType);
                setPrompt(qt.prompt);
                runAnalysis(qt.prompt, qt.taskType);
              }}
              className="px-2.5 py-1 rounded border border-[#E1E5E8] bg-[#F4F1EC]/60 hover:bg-[#0A2540] hover:text-white text-[11px] font-medium text-[#0A2540] transition-colors disabled:opacity-40"
            >
              {qt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Response Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
        {loading && (
          <div className="p-4 border border-[#E1E5E8] rounded bg-[#F4F1EC]/50 text-[#0A2540]">
            Analysing {control.id} records, walkthroughs, samples, and 7-dimension evidence...
          </div>
        )}

        {errorMsg && (
          <div className="p-3 border border-rose-300 bg-rose-50 text-rose-950 rounded">
            <div className="font-semibold mb-1">Assistant Request Notice</div>
            <p>{errorMsg}</p>
          </div>
        )}

        {result && (
          <div className="border border-[#D4AF37] bg-[#F4F1EC]/35 rounded-md overflow-hidden">
            <div className="px-3 py-2 bg-[#0A2540] text-[#D4AF37] font-semibold text-[11px] flex justify-between items-center">
              <span>AI ADVISORY SUGGESTION — REQUIRES HUMAN REVIEW</span>
              {result.model && <span className="font-mono text-[10px] text-slate-300">{result.model}</span>}
            </div>
            <div className="p-3.5 whitespace-pre-wrap leading-relaxed text-[#1D2935]">
              {result.advisoryText}
            </div>
            <div className="px-3 py-2 border-t border-[#E1E5E8] bg-white text-[11px] text-[#687786]">
              {result.disclaimer}
            </div>
          </div>
        )}

        {!loading && !result && !errorMsg && (
          <div className="text-[#687786] py-8 text-center space-y-2">
            <p>
              Select a workflow above or ask a specific question about{" "}
              <strong className="text-[#0A2540]">{control.id}</strong>.
            </p>
            <p className="text-[11px]">
              Server-side context includes control specification, walkthrough, ToD attributes,
              population IPE, sample results, 7-dimension evidence scores, exceptions, and
              remediations.
            </p>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runAnalysis();
        }}
        className="p-3 border-t border-[#E1E5E8] bg-white flex gap-2"
      >
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={`Ask Evidence Assurance Assistant about ${control.id}...`}
          className="flex-1 px-3 py-2 border border-[#E1E5E8] rounded text-xs focus:outline-none focus:border-[#0A2540]"
        />
        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-[#0A2540] text-white text-xs font-medium hover:bg-[#173C5B] disabled:opacity-40"
        >
          <Send className="w-3.5 h-3.5" /> Analyse
        </button>
      </form>
    </div>
  );
}
