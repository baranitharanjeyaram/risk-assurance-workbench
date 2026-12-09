import React, { useMemo, useState } from "react";
import { Card, SectionHeader, StatusBadge } from "../../components/ui/Primitives.tsx";
import {
  Control,
  ControlAutomation,
  ControlFrequency,
  ControlNature,
  WorkbenchState,
} from "../../types/assurance.ts";
import { Edit3, Plus, Search, Trash2, X } from "lucide-react";

const BLANK_CONTROL: Control = {
  id: "",
  riskId: "RSK-01",
  name: "",
  riskCategory: "Identity & Access Management",
  riskStatement: "",
  controlObjective: "",
  controlDescription: "",
  controlOwner: "",
  controlOperator: "",
  frequency: "Monthly",
  nature: "Detective",
  automation: "IT-Dependent Manual",
  isKeyControl: true,
  systemsInvolved: [],
  populationSource: "",
  testingPeriod: "01 Jan 2026 – 31 Dec 2026",
  evidenceRequirements: "",
  isSyntheticDemo: false,
  updatedAt: "",
};

export function ControlInventory({
  state,
  selectedControlId,
  onSelectControl,
  onSaveControl,
  onDeleteControl,
}: {
  state: WorkbenchState;
  selectedControlId: string;
  onSelectControl: (id: string) => void;
  onSaveControl: (ctrl: Control, isNew: boolean) => void;
  onDeleteControl: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [natureFilter, setNatureFilter] = useState<string>("ALL");
  const [keyFilter, setKeyFilter] = useState<string>("ALL");
  const [sortField, setSortField] = useState<"id" | "name" | "riskCategory">("id");
  const [editing, setEditing] = useState<{ control: Control; isNew: boolean } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [systemsInput, setSystemsInput] = useState("");
  const [formError, setFormError] = useState("");

  const filtered = useMemo(() => {
    return state.controls
      .filter((c) => {
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          c.id.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.riskCategory.toLowerCase().includes(q) ||
          c.controlOwner.toLowerCase().includes(q);
        const matchesNature = natureFilter === "ALL" || c.nature === natureFilter;
        const matchesKey =
          keyFilter === "ALL" ||
          (keyFilter === "KEY" && c.isKeyControl) ||
          (keyFilter === "NON_KEY" && !c.isKeyControl);
        return matchesSearch && matchesNature && matchesKey;
      })
      .sort((a, b) => a[sortField].localeCompare(b[sortField]));
  }, [state.controls, search, natureFilter, keyFilter, sortField]);

  const openNew = () => {
    const nextNum = state.controls.length + 1;
    const draft: Control = {
      ...BLANK_CONTROL,
      id: `CTRL-NEW-${String(nextNum).padStart(3, "0")}`,
      updatedAt: new Date().toISOString(),
    };
    setSystemsInput("Core Banking");
    setFormError("");
    setEditing({ control: draft, isNew: true });
  };

  const openEdit = (c: Control) => {
    setSystemsInput(c.systemsInvolved.join(", "));
    setFormError("");
    setEditing({ control: { ...c }, isNew: false });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const c = editing.control;
    const cleanId = c.id.trim();
    if (!cleanId || !c.name.trim() || !c.controlDescription.trim() || !c.controlOwner.trim()) {
      setFormError("Control ID, Name, Description, and Control Owner are mandatory.");
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(cleanId)) {
      setFormError("Control ID may only contain letters, numbers, hyphens, and underscores.");
      return;
    }
    if (editing.isNew && state.controls.some((existing) => existing.id === cleanId)) {
      setFormError(`Control ID '${cleanId}' already exists.`);
      return;
    }
    onSaveControl(
      {
        ...c,
        id: cleanId,
        systemsInvolved: systemsInput
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        updatedAt: new Date().toISOString(),
      },
      editing.isNew
    );
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Control Inventory"
        subtitle="Authoritative control universe with risk linkage, ownership, automation classification, population source, and evidence requirements."
        actions={
          <button
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0A2540] text-white text-xs font-medium hover:bg-[#173C5B] whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Add Control
          </button>
        }
      />

      {/* Search & Filters */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div className="relative md:col-span-2">
            <Search className="w-3.5 h-3.5 text-[#687786] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Control ID, name, risk category, or owner..."
              className="w-full pl-8 pr-3 py-1.5 border border-[#E1E5E8] rounded focus:outline-none focus:border-[#0A2540]"
            />
          </div>
          <select
            value={natureFilter}
            onChange={(e) => setNatureFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white"
          >
            <option value="ALL">All Control Natures</option>
            <option value="Preventive">Preventive</option>
            <option value="Detective">Detective</option>
          </select>
          <div className="flex gap-2">
            <select
              value={keyFilter}
              onChange={(e) => setKeyFilter(e.target.value)}
              className="flex-1 px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white"
            >
              <option value="ALL">Key & Non-Key</option>
              <option value="KEY">Key Only</option>
              <option value="NON_KEY">Non-Key Only</option>
            </select>
            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value as "id" | "name" | "riskCategory")}
              className="px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white"
            >
              <option value="id">Sort: ID</option>
              <option value="name">Sort: Name</option>
              <option value="riskCategory">Sort: Category</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Inventory Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E5E8] text-[#687786]">
                <th className="py-2 pr-3 font-medium">Control ID & Name</th>
                <th className="py-2 pr-3 font-medium">Risk Category</th>
                <th className="py-2 pr-3 font-medium">Owner / Operator</th>
                <th className="py-2 pr-3 font-medium">Classification</th>
                <th className="py-2 pr-3 font-medium">ToD / ToE</th>
                <th className="py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E5E8]">
              {filtered.map((c) => {
                const da = state.designAssessments.find((d) => d.controlId === c.id);
                const tp = state.testingPlans.find((t) => t.controlId === c.id);
                const active = c.id === selectedControlId;
                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectControl(c.id)}
                    className={`cursor-pointer transition-colors ${
                      active ? "bg-[#0A2540]/[0.05]" : "hover:bg-[#F4F1EC]/70"
                    }`}
                  >
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-[#0A2540]">{c.id}</span>
                        <span className="text-[11px] text-[#687786]">
                          · {c.isKeyControl ? "Key Control" : "Non-Key"}
                        </span>
                      </div>
                      <div className="text-[#1D2935] font-medium mt-0.5">{c.name}</div>
                      <div className="text-[#687786] line-clamp-1 max-w-md">{c.controlObjective}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-[#1D2935]">{c.riskCategory}</td>
                    <td className="py-2.5 pr-3">
                      <div className="text-[#1D2935]">{c.controlOwner}</div>
                      <div className="text-[#687786]">Op: {c.controlOperator}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div>
                        {c.nature} · {c.automation}
                      </div>
                      <div className="text-[#687786]">
                        {c.frequency} · {c.testingPeriod}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 space-y-1">
                      <div>
                        <StatusBadge label={da?.overallDesignConclusion ?? "Not Assessed"} />
                      </div>
                      <div>
                        <StatusBadge label={tp?.overallOperatingConclusion ?? "Not Tested"} />
                      </div>
                    </td>
                    <td
                      className="py-2.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {confirmDeleteId === c.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => {
                              onDeleteControl(c.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 rounded bg-rose-700 text-white text-[11px] font-medium"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded border border-[#E1E5E8] text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => openEdit(c)}
                            className="p-1.5 text-[#173C5B] hover:bg-[#F4F1EC] rounded mr-1"
                            title="Edit Control"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(c.id)}
                            className="p-1.5 text-rose-700 hover:bg-rose-50 rounded"
                            title="Delete Control"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#687786]">
                    No controls match the active search or filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Selected Control Specification */}
      {(() => {
        const active = state.controls.find((c) => c.id === selectedControlId);
        if (!active) return null;
        return (
          <Card title={`Selected Control Specification — ${active.id}`} subtitle={active.name}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-[#687786] font-medium">Risk Statement</div>
                <p className="mt-0.5 text-[#1D2935]">{active.riskStatement}</p>
              </div>
              <div>
                <div className="text-[#687786] font-medium">Control Objective</div>
                <p className="mt-0.5 text-[#1D2935]">{active.controlObjective}</p>
              </div>
              <div className="md:col-span-2">
                <div className="text-[#687786] font-medium">Control Description</div>
                <p className="mt-0.5 text-[#1D2935]">{active.controlDescription}</p>
              </div>
              <div>
                <div className="text-[#687786] font-medium">Systems Involved & Population Source</div>
                <p className="mt-0.5 text-[#1D2935]">
                  {active.systemsInvolved.join(", ")} ·{" "}
                  <span className="text-[#687786]">{active.populationSource}</span>
                </p>
              </div>
              <div>
                <div className="text-[#687786] font-medium">Evidence Requirements</div>
                <p className="mt-0.5 text-[#1D2935]">{active.evidenceRequirements}</p>
              </div>
            </div>
          </Card>
        );
      })()}

      {/* Add/Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#0A2540]/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E1E5E8] rounded-md w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-4 py-3 border-b border-[#E1E5E8] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0A2540]">
                {editing.isNew ? "Create Control Record" : `Edit Control — ${editing.control.id}`}
              </h3>
              <button onClick={() => setEditing(null)} className="text-[#687786] hover:text-[#0A2540]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-4 space-y-3 text-xs">
              {formError && (
                <div className="p-2 bg-rose-50 border border-rose-200 text-rose-800 rounded">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#687786] mb-1">Control ID *</label>
                  <input
                    disabled={!editing.isNew}
                    value={editing.control.id}
                    onChange={(e) =>
                      setEditing({ ...editing, control: { ...editing.control, id: e.target.value } })
                    }
                    className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded disabled:bg-[#F4F1EC] font-mono"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[#687786] mb-1">Control Name *</label>
                  <input
                    value={editing.control.name}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        control: { ...editing.control, name: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#687786] mb-1">Linked Risk</label>
                  <select
                    value={editing.control.riskId}
                    onChange={(e) => {
                      const r = state.risks.find((rk) => rk.id === e.target.value);
                      setEditing({
                        ...editing,
                        control: {
                          ...editing.control,
                          riskId: e.target.value,
                          riskCategory: r?.category ?? editing.control.riskCategory,
                        },
                      });
                    }}
                    className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white"
                  >
                    {state.risks.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} — {r.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#687786] mb-1">Control Owner *</label>
                  <input
                    value={editing.control.controlOwner}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        control: { ...editing.control, controlOwner: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                  />
                </div>
                <div>
                  <label className="block text-[#687786] mb-1">Control Operator</label>
                  <input
                    value={editing.control.controlOperator}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        control: { ...editing.control, controlOperator: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[#687786] mb-1">Frequency</label>
                  <select
                    value={editing.control.frequency}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        control: {
                          ...editing.control,
                          frequency: e.target.value as ControlFrequency,
                        },
                      })
                    }
                    className="w-full px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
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
                  <label className="block text-[#687786] mb-1">Nature</label>
                  <select
                    value={editing.control.nature}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        control: { ...editing.control, nature: e.target.value as ControlNature },
                      })
                    }
                    className="w-full px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
                  >
                    <option>Preventive</option>
                    <option>Detective</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#687786] mb-1">Automation</label>
                  <select
                    value={editing.control.automation}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        control: {
                          ...editing.control,
                          automation: e.target.value as ControlAutomation,
                        },
                      })
                    }
                    className="w-full px-2 py-1.5 border border-[#E1E5E8] rounded bg-white"
                  >
                    <option>Manual</option>
                    <option>Automated</option>
                    <option>IT-Dependent Manual</option>
                  </select>
                </div>
                <div className="flex items-end pb-1.5">
                  <label className="inline-flex items-center gap-2 font-medium text-[#0A2540]">
                    <input
                      type="checkbox"
                      checked={editing.control.isKeyControl}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          control: { ...editing.control, isKeyControl: e.target.checked },
                        })
                      }
                    />
                    Key Control
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[#687786] mb-1">Risk Category</label>
                <input
                  value={editing.control.riskCategory}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      control: { ...editing.control, riskCategory: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                />
              </div>

              <div>
                <label className="block text-[#687786] mb-1">Risk Statement</label>
                <textarea
                  rows={2}
                  value={editing.control.riskStatement}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      control: { ...editing.control, riskStatement: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                />
              </div>

              <div>
                <label className="block text-[#687786] mb-1">Control Objective</label>
                <textarea
                  rows={2}
                  value={editing.control.controlObjective}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      control: { ...editing.control, controlObjective: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                />
              </div>

              <div>
                <label className="block text-[#687786] mb-1">Control Description *</label>
                <textarea
                  rows={2}
                  value={editing.control.controlDescription}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      control: { ...editing.control, controlDescription: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#687786] mb-1">Systems Involved (comma-separated)</label>
                  <input
                    value={systemsInput}
                    onChange={(e) => setSystemsInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                  />
                </div>
                <div>
                  <label className="block text-[#687786] mb-1">Population Source</label>
                  <input
                    value={editing.control.populationSource}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        control: { ...editing.control, populationSource: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                  />
                </div>
                <div>
                  <label className="block text-[#687786] mb-1">Testing Period</label>
                  <input
                    value={editing.control.testingPeriod}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        control: { ...editing.control, testingPeriod: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#687786] mb-1">Evidence Requirements</label>
                <textarea
                  rows={2}
                  value={editing.control.evidenceRequirements}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      control: { ...editing.control, evidenceRequirements: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-[#E1E5E8] rounded"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[#E1E5E8]">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-3 py-1.5 rounded border border-[#E1E5E8] text-[#1D2935]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#0A2540] text-white font-medium hover:bg-[#173C5B]"
                >
                  Save Control
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
