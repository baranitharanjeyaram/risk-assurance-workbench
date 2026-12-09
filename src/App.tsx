import React, { useEffect, useState } from "react";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { AssistantDrawer } from "./components/AssistantDrawer.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import { AssuranceOverview } from "./components/modules/AssuranceOverview.tsx";
import { AssuranceReports } from "./components/modules/AssuranceReports.tsx";
import { ControlInventory } from "./components/modules/ControlInventory.tsx";
import { ExceptionDeficiency } from "./components/modules/ExceptionDeficiency.tsx";
import { MethodologySettings } from "./components/modules/MethodologySettings.tsx";
import { OperatingTesting } from "./components/modules/OperatingTesting.tsx";
import { RemediationRetesting } from "./components/modules/RemediationRetesting.tsx";
import { SampleEvidenceWorkspace } from "./components/modules/SampleEvidenceWorkspace.tsx";
import { WalkthroughDesign } from "./components/modules/WalkthroughDesign.tsx";
import {
  appendFirestoreHistory,
  auth,
  deleteFirestoreDoc,
  ensureUserAndWorkspace,
  loadWorkspaceFromFirestore,
  signInWithGooglePopup,
  signOutUser,
  syncStateToFirestore,
  testConnection,
  upsertFirestoreDoc,
} from "./lib/firebase.ts";
import { SEED_WORKBENCH_STATE } from "./lib/seedData.ts";
import {
  appendHistory,
  createHistoryEntry,
  loadWorkbenchState,
  resetWorkbenchState,
  saveWorkbenchState,
} from "./lib/storage.ts";
import type {
  AssuranceReport,
  Control,
  Deficiency,
  DesignAssessment,
  EvidenceAssessment,
  EvidenceRecord,
  Exception,
  MethodologyConfig,
  ModuleId,
  Population,
  RemediationAction,
  Retest,
  Sample,
  TestingPlan,
  Walkthrough,
  WorkbenchState,
} from "./types/assurance.ts";
import {
  AlertOctagon,
  Bot,
  ClipboardCheck,
  FileBarChart2,
  FileSearch,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";

const NAV_ITEMS: { id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Assurance Overview", icon: LayoutDashboard },
  { id: "inventory", label: "Control Inventory", icon: FolderKanban },
  { id: "walkthrough", label: "Walkthrough & Design", icon: GitBranch },
  { id: "testing", label: "Operating Testing", icon: ClipboardCheck },
  { id: "evidence", label: "Sample & Evidence", icon: FileSearch },
  { id: "exceptions", label: "Exceptions & Deficiencies", icon: AlertOctagon },
  { id: "remediation", label: "Remediation & Retesting", icon: RefreshCw },
  { id: "reports", label: "Assurance Reports", icon: FileBarChart2 },
  { id: "methodology", label: "Methodology & Settings", icon: Settings },
];

function WorkbenchShell() {
  const [state, setState] = useState<WorkbenchState>(() => loadWorkbenchState());
  const [activeModule, setActiveModule] = useState<ModuleId>("overview");
  const [selectedControlId, setSelectedControlId] = useState<string>(
    () => loadWorkbenchState().controls[0]?.id ?? "CTRL-IAM-001"
  );
  const [focusedSampleId, setFocusedSampleId] = useState<string | undefined>(undefined);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudBanner, setCloudBanner] = useState("");
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (user) {
        try {
          const { workspaceId, seededDemo } = await ensureUserAndWorkspace(
            user,
            state.methodologyConfig
          );
          if (seededDemo) {
            const cloudState = await loadWorkspaceFromFirestore(workspaceId);
            if (cloudState && cloudState.controls.length > 0) {
              setState((prev) => {
                const keepCurrent = cloudState.users.some((u) => u.id === prev.currentUserId);
                const merged: WorkbenchState = {
                  ...cloudState,
                  currentUserId: keepCurrent ? prev.currentUserId : cloudState.currentUserId,
                };
                saveWorkbenchState(merged);
                return merged;
              });
              setSelectedControlId(cloudState.controls[0].id);
            }
          }
        } catch (err) {
          console.error("Cloud workspace initialization notice:", err);
          setCloudBanner(
            err instanceof Error ? err.message : "Unable to load cloud workspace."
          );
        }
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistState = (updater: (prev: WorkbenchState) => WorkbenchState) => {
    setState((prev) => {
      const next = updater(prev);
      saveWorkbenchState(next);
      return next;
    });
  };

  const handleGoogleSignIn = async () => {
    setCloudBanner("");
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setCloudBanner(err instanceof Error ? err.message : "Sign-in was cancelled or failed.");
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setCloudBanner("");
  };

  const handleSyncToCloud = async () => {
    if (!fbUser) return;
    setIsSyncingCloud(true);
    setCloudBanner("");
    try {
      await syncStateToFirestore(fbUser.uid, state);
      setCloudBanner("Workspace synchronized to Cloud Firestore.");
    } catch (err) {
      setCloudBanner(err instanceof Error ? err.message : "Cloud sync failed.");
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const syncSingleDoc = (
    subcollection: string,
    docId: string,
    payload: Record<string, unknown>,
    isNew: boolean,
    historyEntry: ReturnType<typeof createHistoryEntry>
  ) => {
    if (!fbUser) return;
    upsertFirestoreDoc(fbUser.uid, subcollection, docId, payload, isNew).catch((err) =>
      setCloudBanner(err instanceof Error ? err.message : "Firestore write failed.")
    );
    appendFirestoreHistory(fbUser.uid, historyEntry).catch(() => {});
  };

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];

  const handleSaveControl = (ctrl: Control, isNew: boolean) => {
    const entry = createHistoryEntry(state, {
      entityType: "Control",
      entityId: ctrl.id,
      controlId: ctrl.id,
      action: isNew ? "Created Control Record" : "Updated Control Record",
      details: `${ctrl.name} (${ctrl.nature}, ${ctrl.automation}, ${ctrl.frequency})`,
    });
    persistState((prev) => ({
      ...prev,
      controls: isNew
        ? [...prev.controls, ctrl]
        : prev.controls.map((c) => (c.id === ctrl.id ? ctrl : c)),
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    setSelectedControlId(ctrl.id);
    syncSingleDoc("controls", ctrl.id, { ...ctrl }, isNew, entry);
  };

  const handleDeleteControl = (id: string) => {
    const entry = createHistoryEntry(state, {
      entityType: "Control",
      entityId: id,
      controlId: id,
      action: "Deleted Control Record",
      details: `Removed control ${id} and cascade-linked records.`,
    });
    persistState((prev) => {
      const remaining = prev.controls.filter((c) => c.id !== id);
      if (selectedControlId === id && remaining.length > 0) {
        setSelectedControlId(remaining[0].id);
      }
      return {
        ...prev,
        controls: remaining,
        walkthroughs: prev.walkthroughs.filter((w) => w.controlId !== id),
        designAssessments: prev.designAssessments.filter((d) => d.controlId !== id),
        populations: prev.populations.filter((p) => p.controlId !== id),
        testingPlans: prev.testingPlans.filter((t) => t.controlId !== id),
        samples: prev.samples.filter((s) => s.controlId !== id),
        evidenceRecords: prev.evidenceRecords.filter((e) => e.controlId !== id),
        evidenceAssessments: prev.evidenceAssessments.filter((a) => a.controlId !== id),
        exceptions: prev.exceptions.filter((x) => x.controlId !== id),
        deficiencies: prev.deficiencies.filter((df) => df.controlId !== id),
        remediations: prev.remediations.filter((rm) => rm.controlId !== id),
        retests: prev.retests.filter((rt) => rt.controlId !== id),
        assuranceReports: prev.assuranceReports.filter((rp) => rp.controlId !== id),
        reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
      };
    });
    if (fbUser) {
      deleteFirestoreDoc(fbUser.uid, "controls", id).catch(() => {});
      appendFirestoreHistory(fbUser.uid, entry).catch(() => {});
    }
  };

  const handleSaveWalkthroughAndDesign = (wk: Walkthrough, da: DesignAssessment) => {
    const entry = createHistoryEntry(state, {
      entityType: "DesignAssessment",
      entityId: da.id,
      controlId: da.controlId,
      action: `Saved Walkthrough & ToD (${da.overallDesignConclusion})`,
      details: `Review status: ${da.reviewStatus}. ${da.overallRationale.slice(0, 120)}`,
    });
    const isNew = !state.walkthroughs.some((w) => w.id === wk.id);
    persistState((prev) => ({
      ...prev,
      walkthroughs: prev.walkthroughs.some((w) => w.controlId === wk.controlId)
        ? prev.walkthroughs.map((w) => (w.controlId === wk.controlId ? wk : w))
        : [...prev.walkthroughs, wk],
      designAssessments: prev.designAssessments.some((d) => d.controlId === da.controlId)
        ? prev.designAssessments.map((d) => (d.controlId === da.controlId ? da : d))
        : [...prev.designAssessments, da],
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    syncSingleDoc(
      "walkthroughs",
      wk.id,
      {
        id: wk.id,
        controlId: wk.controlId,
        walkthrough: wk,
        designAssessment: da,
        reviewStatus: da.reviewStatus,
      },
      isNew,
      entry
    );
  };

  const handleSaveTestingPlanAndPop = (tp: TestingPlan, pop: Population) => {
    const entry = createHistoryEntry(state, {
      entityType: "TestingPlan",
      entityId: tp.id,
      controlId: tp.controlId,
      action: `Saved Testing Plan & ToE (${tp.overallOperatingConclusion})`,
      details: `IPE verified: ${pop.completenessVerified}. Review: ${tp.reviewStatus}.`,
    });
    const isNew = !state.testingPlans.some((t) => t.id === tp.id);
    persistState((prev) => ({
      ...prev,
      populations: prev.populations.some((p) => p.controlId === pop.controlId)
        ? prev.populations.map((p) => (p.controlId === pop.controlId ? pop : p))
        : [...prev.populations, pop],
      testingPlans: prev.testingPlans.some((t) => t.controlId === tp.controlId)
        ? prev.testingPlans.map((t) => (t.controlId === tp.controlId ? tp : t))
        : [...prev.testingPlans, tp],
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    syncSingleDoc(
      "testingPlans",
      tp.id,
      {
        id: tp.id,
        controlId: tp.controlId,
        population: pop,
        testingPlan: tp,
        reviewStatus: tp.reviewStatus,
      },
      isNew,
      entry
    );
  };

  const handleSaveSample = (sample: Sample, isNew: boolean) => {
    const entry = createHistoryEntry(state, {
      entityType: "Sample",
      entityId: sample.id,
      controlId: sample.controlId,
      action: isNew
        ? `Added Sample ${sample.sampleRef} (${sample.result})`
        : `Updated Sample ${sample.sampleRef} (${sample.result})`,
      details: sample.testingRationale.slice(0, 120),
    });
    persistState((prev) => ({
      ...prev,
      samples: isNew
        ? [...prev.samples, sample]
        : prev.samples.map((s) => (s.id === sample.id ? sample : s)),
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    syncSingleDoc("samples", sample.id, { ...sample }, isNew, entry);
  };

  const handleDeleteSample = (sampleId: string) => {
    const target = state.samples.find((s) => s.id === sampleId);
    const entry = createHistoryEntry(state, {
      entityType: "Sample",
      entityId: sampleId,
      controlId: target?.controlId ?? selectedControlId,
      action: `Deleted Sample ${target?.sampleRef ?? sampleId}`,
      details: "Removed sample and linked evidence records.",
    });
    persistState((prev) => ({
      ...prev,
      samples: prev.samples.filter((s) => s.id !== sampleId),
      evidenceRecords: prev.evidenceRecords.filter((e) => e.sampleId !== sampleId),
      evidenceAssessments: prev.evidenceAssessments.filter((a) => a.sampleId !== sampleId),
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    if (fbUser) {
      deleteFirestoreDoc(fbUser.uid, "samples", sampleId).catch(() => {});
      appendFirestoreHistory(fbUser.uid, entry).catch(() => {});
    }
  };

  const handleSaveEvidence = (
    rec: EvidenceRecord,
    assessment: EvidenceAssessment,
    isNew: boolean
  ) => {
    const entry = createHistoryEntry(state, {
      entityType: "Evidence",
      entityId: rec.id,
      controlId: rec.controlId,
      action: `Evaluated Evidence ${rec.id} (${assessment.classification})`,
      details: `${rec.name} — ${assessment.validationNotes.slice(0, 100)}`,
    });
    persistState((prev) => ({
      ...prev,
      evidenceRecords: isNew
        ? [...prev.evidenceRecords, rec]
        : prev.evidenceRecords.map((e) => (e.id === rec.id ? rec : e)),
      evidenceAssessments: isNew
        ? [...prev.evidenceAssessments, assessment]
        : prev.evidenceAssessments.map((a) => (a.evidenceId === rec.id ? assessment : a)),
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    syncSingleDoc(
      "evidence",
      rec.id,
      {
        id: rec.id,
        controlId: rec.controlId,
        sampleId: rec.sampleId,
        record: rec,
        assessment,
        classification: assessment.classification,
      },
      isNew,
      entry
    );
  };

  const handleSaveException = (exc: Exception, isNew: boolean) => {
    const entry = createHistoryEntry(state, {
      entityType: "Exception",
      entityId: exc.id,
      controlId: exc.controlId,
      action: isNew
        ? `Logged Exception ${exc.id}`
        : `Updated Exception ${exc.id} (${exc.exceptionNature})`,
      details: `${exc.title} · Status: ${exc.status}`,
    });
    persistState((prev) => ({
      ...prev,
      exceptions: isNew
        ? [...prev.exceptions, exc]
        : prev.exceptions.map((x) => (x.id === exc.id ? exc : x)),
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    syncSingleDoc("exceptions", exc.id, { ...exc }, isNew, entry);
  };

  const handleSaveDeficiency = (def: Deficiency, isNew: boolean) => {
    const entry = createHistoryEntry(state, {
      entityType: "Deficiency",
      entityId: def.id,
      controlId: def.controlId,
      action: `Escalated ${def.severity} (${def.id})`,
      details: def.title,
    });
    persistState((prev) => ({
      ...prev,
      deficiencies: isNew
        ? [...prev.deficiencies, def]
        : prev.deficiencies.map((d) => (d.id === def.id ? def : d)),
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    syncSingleDoc("deficiencies", def.id, { ...def }, isNew, entry);
  };

  const handleSaveRemediation = (rem: RemediationAction, isNew: boolean) => {
    const entry = createHistoryEntry(state, {
      entityType: "Remediation",
      entityId: rem.id,
      controlId: rem.controlId,
      action: isNew
        ? `Created Remediation ${rem.id}`
        : `Updated Remediation ${rem.id} (${rem.implementationStatus})`,
      details: `Evidence validated: ${rem.evidenceValidated} · Recommendation: ${rem.closureRecommendation}`,
    });
    persistState((prev) => ({
      ...prev,
      remediations: isNew
        ? [...prev.remediations, rem]
        : prev.remediations.map((r) => (r.id === rem.id ? rem : r)),
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    syncSingleDoc("remediations", rem.id, { ...rem }, isNew, entry);
  };

  const handleSaveRetest = (ret: Retest, isNew: boolean) => {
    const entry = createHistoryEntry(state, {
      entityType: "Retest",
      entityId: ret.id,
      controlId: ret.controlId,
      action: `Logged Retest ${ret.id} (${ret.retestingResults})`,
      details: `${ret.samplesRetestedCount} sample(s) retested — ${ret.conclusionNotes.slice(0, 100)}`,
    });
    persistState((prev) => ({
      ...prev,
      retests: isNew
        ? [...prev.retests, ret]
        : prev.retests.map((r) => (r.id === ret.id ? ret : r)),
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    syncSingleDoc("retests", ret.id, { ...ret }, isNew, entry);
  };

  const handleSaveReport = (rpt: AssuranceReport, isNew: boolean) => {
    const entry = createHistoryEntry(state, {
      entityType: "AssuranceReport",
      entityId: rpt.id,
      controlId: rpt.controlId,
      action: `Saved Assurance Report ${rpt.id} (${rpt.signOffStatus})`,
      details: rpt.executiveSummary.slice(0, 120),
    });
    persistState((prev) => ({
      ...prev,
      assuranceReports: isNew
        ? [...prev.assuranceReports, rpt]
        : prev.assuranceReports.map((r) => (r.id === rpt.id ? rpt : r)),
      reviewHistory: [entry, ...prev.reviewHistory].slice(0, 150),
    }));
    syncSingleDoc("reports", rpt.id, { ...rpt }, isNew, entry);
  };

  const handleSaveMethodology = (cfg: MethodologyConfig) => {
    persistState((prev) => ({
      ...prev,
      methodologyConfig: cfg,
      reviewHistory: appendHistory(prev, {
        entityType: "Control",
        entityId: "METHODOLOGY",
        controlId: "GLOBAL",
        action: "Updated Assurance Methodology Settings",
        details: `Sufficient threshold ${cfg.sufficientEvidenceThreshold.toFixed(1)}/5 · IPE required: ${cfg.requireIpeVerification}`,
      }),
    }));
  };

  return (
    <div className="min-h-screen flex bg-[#F4F1EC] text-[#1D2935]">
      {/* Persistent Left Navigation */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-[#0A2540] text-white flex flex-col border-r border-[#173C5B] transition-transform lg:translate-x-0 lg:static ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-4 py-4 border-b border-[#173C5B] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <div>
              <div className="text-xs font-semibold tracking-wide text-white leading-tight">
                Control Testing &amp;
              </div>
              <div className="text-xs font-semibold tracking-wide text-[#D4AF37] leading-tight">
                Evidence Assurance
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveModule(item.id);
                  if (item.id !== "evidence") setFocusedSampleId(undefined);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium transition-colors text-left ${
                  active
                    ? "bg-[#173C5B] text-white border border-[#D4AF37]/50"
                    : "text-slate-300 hover:bg-[#173C5B]/60 hover:text-white"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#D4AF37]" : "text-slate-400"}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#173C5B] space-y-2 text-xs">
          <div className="text-[11px] text-slate-300">
            <div className="font-medium text-white truncate">{currentUser.name}</div>
            <div className="text-slate-400 truncate">{currentUser.role}</div>
          </div>
          {authReady && (
            <div className="pt-1">
              {fbUser ? (
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-300 truncate">
                    Cloud: {fbUser.email || "Connected"}
                  </span>
                  <button
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-white shrink-0"
                    title="Sign out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleGoogleSignIn}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#173C5B] hover:bg-[#173C5B]/80 text-white text-[11px] font-medium border border-[#D4AF37]/40"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#D4AF37]" /> Sign in for Cloud Sync
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Top Bar */}
        <header className="no-print h-14 bg-white border-b border-[#E1E5E8] px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded border border-[#E1E5E8] text-[#0A2540]"
              aria-label="Open Navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-[#0A2540] whitespace-nowrap shrink-0 hidden sm:inline">
              Control Testing &amp; Evidence Assurance Workbench
            </span>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 text-xs min-w-0">
              <label className="text-[#687786] whitespace-nowrap hidden md:inline">
                Active Control:
              </label>
              <select
                value={selectedControlId}
                onChange={(e) => {
                  setSelectedControlId(e.target.value);
                  setFocusedSampleId(undefined);
                }}
                className="max-w-[260px] px-2.5 py-1.5 border border-[#E1E5E8] rounded bg-white text-xs font-medium text-[#0A2540] truncate"
              >
                {state.controls.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setAssistantOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0A2540] text-white text-xs font-medium hover:bg-[#173C5B] whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Evidence Assistant</span>
            </button>
          </div>
        </header>

        {cloudBanner && (
          <div className="no-print px-4 lg:px-6 py-2 bg-slate-50 border-b border-[#E1E5E8] text-xs text-[#0A2540] flex items-center justify-between gap-2">
            <span>{cloudBanner}</span>
            <button
              onClick={() => setCloudBanner("")}
              className="text-[#687786] hover:text-[#0A2540] text-[11px]"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-6 max-w-[1400px] w-full mx-auto">
          {activeModule === "overview" && (
            <AssuranceOverview
              state={state}
              onNavigate={setActiveModule}
              onSelectControl={(id) => {
                setSelectedControlId(id);
                setFocusedSampleId(undefined);
              }}
            />
          )}

          {activeModule === "inventory" && (
            <ControlInventory
              state={state}
              selectedControlId={selectedControlId}
              onSelectControl={setSelectedControlId}
              onSaveControl={handleSaveControl}
              onDeleteControl={handleDeleteControl}
            />
          )}

          {activeModule === "walkthrough" && (
            <WalkthroughDesign
              state={state}
              selectedControlId={selectedControlId}
              onSaveWalkthroughAndDesign={handleSaveWalkthroughAndDesign}
            />
          )}

          {activeModule === "testing" && (
            <OperatingTesting
              state={state}
              selectedControlId={selectedControlId}
              onSaveTestingPlanAndPop={handleSaveTestingPlanAndPop}
              onSaveSample={handleSaveSample}
              onDeleteSample={handleDeleteSample}
              onNavigateToEvidence={(sampleId) => {
                setFocusedSampleId(sampleId);
                setActiveModule("evidence");
              }}
            />
          )}

          {activeModule === "evidence" && (
            <SampleEvidenceWorkspace
              state={state}
              selectedControlId={selectedControlId}
              focusedSampleId={focusedSampleId}
              onSaveEvidence={handleSaveEvidence}
            />
          )}

          {activeModule === "exceptions" && (
            <ExceptionDeficiency
              state={state}
              selectedControlId={selectedControlId}
              onSaveException={handleSaveException}
              onSaveDeficiency={handleSaveDeficiency}
            />
          )}

          {activeModule === "remediation" && (
            <RemediationRetesting
              state={state}
              selectedControlId={selectedControlId}
              onSaveRemediation={handleSaveRemediation}
              onSaveRetest={handleSaveRetest}
            />
          )}

          {activeModule === "reports" && (
            <AssuranceReports
              state={state}
              selectedControlId={selectedControlId}
              onSelectControl={setSelectedControlId}
              onSaveReport={handleSaveReport}
            />
          )}

          {activeModule === "methodology" && (
            <MethodologySettings
              state={state}
              isSignedIn={Boolean(fbUser)}
              isSyncingCloud={isSyncingCloud}
              onSaveMethodology={handleSaveMethodology}
              onSwitchUser={(userId) =>
                persistState((prev) => ({ ...prev, currentUserId: userId }))
              }
              onSyncDemoToCloud={handleSyncToCloud}
              onResetDemo={() => {
                const fresh = resetWorkbenchState();
                setState(fresh);
                setSelectedControlId(fresh.controls[0].id);
              }}
              onImportState={(imported) => {
                const normalized: WorkbenchState = {
                  ...SEED_WORKBENCH_STATE,
                  ...imported,
                };
                saveWorkbenchState(normalized);
                setState(normalized);
                if (normalized.controls[0]) {
                  setSelectedControlId(normalized.controls[0].id);
                }
              }}
            />
          )}
        </main>
      </div>

      <AssistantDrawer
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        state={state}
        selectedControlId={selectedControlId}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkbenchShell />
    </ErrorBoundary>
  );
}
