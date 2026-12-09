import React from "react";
import { Card, SectionHeader, StatusBadge } from "../../components/ui/Primitives.tsx";
import { EVIDENCE_DIMENSIONS } from "../../lib/evidenceEngine.ts";
import { computeDashboardMetrics } from "../../lib/metrics.ts";
import { ModuleId, WorkbenchState } from "../../types/assurance.ts";

export function AssuranceOverview({
  state,
  onNavigate,
  onSelectControl,
}: {
  state: WorkbenchState;
  onNavigate: (mod: ModuleId) => void;
  onSelectControl: (controlId: string) => void;
}) {
  const m = computeDashboardMetrics(state);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Assurance Overview"
        subtitle="Executive assurance metrics calculated dynamically from persisted control, testing, evidence, and remediation records."
        actions={
          <button
            onClick={() => onNavigate("reports")}
            className="px-3 py-1.5 rounded bg-[#0A2540] text-white text-xs font-medium hover:bg-[#173C5B] whitespace-nowrap shrink-0"
          >
            Generate Assurance Report
          </button>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E1E5E8] rounded-md p-4">
          <div className="text-xs font-medium text-[#687786]">Controls in Universe</div>
          <div className="text-2xl font-semibold text-[#0A2540] tabular-nums mt-1">
            {m.totalControls}{" "}
            <span className="text-xs font-normal text-[#687786]">· {m.keyControls} Key</span>
          </div>
          <div className="text-xs text-[#687786] mt-1 tabular-nums">
            ToD Assessed: {m.controlsDesignAssessed}/{m.totalControls} · ToE Tested:{" "}
            {m.controlsOperatingTested}/{m.totalControls}
          </div>
        </div>

        <div className="bg-white border border-[#E1E5E8] rounded-md p-4">
          <div className="text-xs font-medium text-[#687786]">Assurance Testing Progress</div>
          <div className="text-2xl font-semibold text-[#0A2540] tabular-nums mt-1">
            {m.testingProgressPct}%
          </div>
          <div className="w-full bg-[#F4F1EC] h-2 rounded-sm mt-2 overflow-hidden border border-[#E1E5E8]">
            <div
              className="bg-[#0A2540] h-full transition-all"
              style={{ width: `${m.testingProgressPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-[#E1E5E8] rounded-md p-4">
          <div className="text-xs font-medium text-[#687786]">Samples & Evidence Quality</div>
          <div className="text-2xl font-semibold text-[#0A2540] tabular-nums mt-1">
            {m.samplesTotal}{" "}
            <span className="text-xs font-normal text-[#687786]">
              · {m.samplePassRatePct}% Pass
            </span>
          </div>
          <div className="text-xs text-rose-800 mt-1 tabular-nums">
            {m.evidenceExceptionsCount} evidence exception(s) · Avg {m.overallEvidenceAvg.toFixed(2)}/5.00
          </div>
        </div>

        <div className="bg-white border border-[#E1E5E8] rounded-md p-4">
          <div className="text-xs font-medium text-[#687786]">Open Deficiencies & Ageing</div>
          <div className="text-2xl font-semibold text-[#0A2540] tabular-nums mt-1">
            {m.openDeficiencies}{" "}
            <span className="text-xs font-normal text-[#687786]">Open Deficiencies</span>
          </div>
          <div className="text-xs text-[#687786] mt-1 tabular-nums">
            {m.openExceptions} Open Exceptions · {m.remediationsOverdue} Overdue Actions
          </div>
        </div>
      </div>

      {/* Outcomes Breakdown Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Design Assessment Outcomes (ToD)" subtitle="Evaluated across 8 attributes">
          <div className="space-y-2 text-xs">
            {Object.entries(m.designOutcomes).map(([label, count]) => (
              <div key={label} className="flex items-center justify-between py-0.5">
                <StatusBadge label={label} />
                <span className="font-semibold tabular-nums text-[#0A2540]">{count}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Operating Effectiveness Outcomes (ToE)" subtitle="Grounded in verified sample evidence">
          <div className="space-y-2 text-xs">
            {Object.entries(m.operatingOutcomes).map(([label, count]) => (
              <div key={label} className="flex items-center justify-between py-0.5">
                <StatusBadge label={label} />
                <span className="font-semibold tabular-nums text-[#0A2540]">{count}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="7-Dimension Evidence Quality Trends" subtitle="Mean assurance score across evaluated artefacts">
          <div className="space-y-2 text-xs">
            {EVIDENCE_DIMENSIONS.map((dim) => {
              const val = m.avgEvidenceDimensionScores[dim.key];
              return (
                <div key={dim.key}>
                  <div className="flex justify-between mb-0.5">
                    <span className="text-[#1D2935]">{dim.label}</span>
                    <span className="font-mono font-medium tabular-nums text-[#0A2540]">
                      {val.toFixed(2)} / 5
                    </span>
                  </div>
                  <div className="w-full bg-[#F4F1EC] h-1.5 rounded-sm overflow-hidden">
                    <div
                      className={
                        val >= 4
                          ? "bg-[#0A2540] h-full"
                          : val >= 3
                          ? "bg-[#D4AF37] h-full"
                          : "bg-rose-700 h-full"
                      }
                      style={{ width: `${(val / 5) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Design vs Operating Matrix + Ageing / Exception Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card
          title="Design vs. Operating Effectiveness Comparison"
          subtitle="Select any control row to open its Operating Testing workspace"
          className="lg:col-span-2"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E1E5E8] text-[#687786]">
                  <th className="py-2 pr-3 font-medium">Control</th>
                  <th className="py-2 pr-3 font-medium">ToD Conclusion</th>
                  <th className="py-2 pr-3 font-medium">ToE Conclusion</th>
                  <th className="py-2 font-medium text-right">Open Exc.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E5E8]">
                {m.designVsOperatingMatrix.map((row) => (
                  <tr
                    key={row.controlId}
                    onClick={() => {
                      onSelectControl(row.controlId);
                      onNavigate("testing");
                    }}
                    className="hover:bg-[#F4F1EC]/70 cursor-pointer transition-colors"
                  >
                    <td className="py-2 pr-3">
                      <div className="font-mono font-semibold text-[#0A2540]">{row.controlId}</div>
                      <div className="text-[#687786] truncate max-w-[260px]">{row.controlName}</div>
                    </td>
                    <td className="py-2 pr-3">
                      <StatusBadge label={row.design} />
                    </td>
                    <td className="py-2 pr-3">
                      <StatusBadge label={row.operating} />
                    </td>
                    <td className="py-2 text-right font-mono font-semibold tabular-nums">
                      {row.openExceptions > 0 ? (
                        <span className="text-rose-800">{row.openExceptions}</span>
                      ) : (
                        <span className="text-[#687786]">0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Remediation Ageing" subtitle="Open corrective actions by age bucket">
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(m.remediationAgeing).map(([bucket, count]) => (
                <div
                  key={bucket}
                  className="p-2.5 rounded border border-[#E1E5E8] bg-[#F4F1EC]/50 flex justify-between items-center"
                >
                  <span className="text-[#687786]">{bucket}</span>
                  <span className="font-mono font-semibold text-[#0A2540] tabular-nums">{count}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-2 border-t border-[#E1E5E8] flex justify-between text-xs text-[#687786] tabular-nums">
              <span>Closed: {m.remediationsClosed}/{m.remediationsTotal}</span>
              <span className="text-rose-800 font-medium">Overdue: {m.remediationsOverdue}</span>
            </div>
          </Card>

          <Card title="Exception Distribution" subtitle="Count by banking risk category">
            {m.exceptionByRiskCategory.length === 0 ? (
              <p className="text-xs text-[#687786]">No exceptions recorded.</p>
            ) : (
              <div className="space-y-1.5 text-xs">
                {m.exceptionByRiskCategory.map((item) => (
                  <div key={item.category} className="flex justify-between items-center">
                    <span className="text-[#1D2935] truncate pr-2">{item.category}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0A2540]">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Recent Testing Activity */}
      <Card
        title="Recent Testing & Assurance Activity"
        subtitle="Chronological review accountability trail"
        rightSlot={
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#687786] tabular-nums">
            <span>Pass: {m.sampleOutcomes.Pass}</span>
            <span>·</span>
            <span>Fail: {m.sampleOutcomes.Fail}</span>
            <span>·</span>
            <span>
              Inconclusive/Partial: {m.sampleOutcomes["Unable to conclude"] + m.sampleOutcomes.Partial}
            </span>
            <span>·</span>
            <span>Systemic: {m.systemicExceptions}</span>
          </div>
        }
      >
        <div className="divide-y divide-[#E1E5E8] text-xs">
          {state.reviewHistory.slice(0, 8).map((h) => (
            <div
              key={h.id}
              className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
            >
              <div>
                <span className="font-mono font-semibold text-[#0A2540]">{h.controlId}</span>
                <span className="text-[#687786] mx-1.5">·</span>
                <span className="text-[#173C5B] font-medium">{h.action}</span>
                <p className="text-[#687786] mt-0.5">{h.details}</p>
              </div>
              <div className="sm:text-right shrink-0 text-[#687786]">
                <div className="font-medium text-[#1D2935]">
                  {h.actorName} · {h.actorRole}
                </div>
                <div className="font-mono text-[11px] tabular-nums">
                  {new Date(h.timestamp).toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
