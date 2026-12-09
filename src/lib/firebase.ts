import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import type {
  AssuranceReport,
  Control,
  Deficiency,
  DesignAssessment,
  EvidenceAssessment,
  EvidenceRecord,
  Exception,
  MethodologyConfig,
  Population,
  RemediationAction,
  Retest,
  ReviewHistory,
  Sample,
  TestingPlan,
  Walkthrough,
  WorkbenchState,
} from "../types/assurance.ts";
import { SEED_WORKBENCH_STATE } from "./seedData.ts";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration (client offline).");
      return false;
    }
    return true;
  }
}

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128);
  return cleaned || `ID_${Date.now()}`;
}

export async function ensureUserAndWorkspace(
  fbUser: FirebaseUser,
  methodologyConfig: MethodologyConfig
): Promise<{ workspaceId: string; seededDemo: boolean }> {
  const uid = sanitizeId(fbUser.uid);
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/contact`;
  const wsPath = `workspaces/${uid}`;

  try {
    const userSnap = await getDoc(doc(db, "users", uid));
    if (!userSnap.exists()) {
      await setDoc(doc(db, "users", uid), {
        uid,
        displayName: (fbUser.displayName || "Assurance Practitioner").slice(0, 120),
        role: "Control Testing Analyst",
        department: "Enterprise Controls Assurance",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  if (fbUser.email) {
    try {
      await setDoc(doc(db, "users", uid, "private", "contact"), {
        email: fbUser.email.slice(0, 254),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, privatePath);
    }
  }

  try {
    const wsSnap = await getDoc(doc(db, "workspaces", uid));
    if (!wsSnap.exists()) {
      await setDoc(doc(db, "workspaces", uid), {
        id: uid,
        ownerId: uid,
        name: "Enterprise Banking Assurance Workspace",
        seededDemo: false,
        methodologyConfig,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { workspaceId: uid, seededDemo: false };
    }
    const data = wsSnap.data();
    return { workspaceId: uid, seededDemo: Boolean(data?.seededDemo) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, wsPath);
  }
}

export async function loadWorkspaceFromFirestore(
  uidRaw: string
): Promise<WorkbenchState | null> {
  const uid = sanitizeId(uidRaw);
  const wsRef = doc(db, "workspaces", uid);
  let wsData: Record<string, unknown> | undefined;

  try {
    const wsSnap = await getDoc(wsRef);
    if (!wsSnap.exists()) return null;
    wsData = wsSnap.data();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `workspaces/${uid}`);
  }

  const fetchSub = async <T>(subName: string): Promise<T[]> => {
    const path = `workspaces/${uid}/${subName}`;
    try {
      const q = query(collection(db, "workspaces", uid, subName), where("ownerId", "==", uid), limit(200));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as T);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const [
    rawControls,
    rawWalkthroughs,
    rawTestingPlans,
    rawSamples,
    rawEvidence,
    rawExceptions,
    rawDeficiencies,
    rawRemediations,
    rawRetests,
    rawReports,
    rawHistory,
  ] = await Promise.all([
    fetchSub<Control>("controls"),
    fetchSub<{
      id: string;
      controlId: string;
      walkthrough: Walkthrough;
      designAssessment: DesignAssessment;
    }>("walkthroughs"),
    fetchSub<{
      id: string;
      controlId: string;
      population: Population;
      testingPlan: TestingPlan;
    }>("testingPlans"),
    fetchSub<Sample>("samples"),
    fetchSub<{
      id: string;
      record: EvidenceRecord;
      assessment: EvidenceAssessment;
    }>("evidence"),
    fetchSub<Exception>("exceptions"),
    fetchSub<Deficiency>("deficiencies"),
    fetchSub<RemediationAction>("remediations"),
    fetchSub<Retest>("retests"),
    fetchSub<AssuranceReport>("reports"),
    fetchSub<ReviewHistory>("history"),
  ]);

  if (rawControls.length === 0 && !wsData?.seededDemo) {
    return null;
  }

  return {
    ...SEED_WORKBENCH_STATE,
    methodologyConfig:
      (wsData?.methodologyConfig as MethodologyConfig) || SEED_WORKBENCH_STATE.methodologyConfig,
    controls: rawControls,
    walkthroughs: rawWalkthroughs.map((w) => w.walkthrough),
    designAssessments: rawWalkthroughs.map((w) => w.designAssessment),
    populations: rawTestingPlans.map((tp) => tp.population),
    testingPlans: rawTestingPlans.map((tp) => tp.testingPlan),
    samples: rawSamples,
    evidenceRecords: rawEvidence.map((e) => e.record),
    evidenceAssessments: rawEvidence.map((e) => e.assessment),
    exceptions: rawExceptions,
    deficiencies: rawDeficiencies,
    remediations: rawRemediations,
    retests: rawRetests,
    assuranceReports: rawReports,
    reviewHistory: rawHistory.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
  };
}

export async function syncStateToFirestore(
  uidRaw: string,
  state: WorkbenchState
): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const batch = writeBatch(db);

  batch.set(
    doc(db, "workspaces", uid),
    {
      id: uid,
      ownerId: uid,
      name: "Enterprise Banking Assurance Workspace",
      seededDemo: true,
      methodologyConfig: state.methodologyConfig,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: false }
  );

  for (const ctrl of state.controls) {
    const cid = sanitizeId(ctrl.id);
    batch.set(doc(db, "workspaces", uid, "controls", cid), {
      id: cid,
      ownerId: uid,
      riskId: ctrl.riskId,
      name: ctrl.name.slice(0, 200),
      riskCategory: ctrl.riskCategory.slice(0, 120),
      riskStatement: ctrl.riskStatement.slice(0, 2000),
      controlObjective: ctrl.controlObjective.slice(0, 2000),
      controlDescription: ctrl.controlDescription.slice(0, 4000),
      controlOwner: ctrl.controlOwner.slice(0, 160),
      controlOperator: ctrl.controlOperator.slice(0, 160),
      frequency: ctrl.frequency,
      nature: ctrl.nature,
      automation: ctrl.automation,
      isKeyControl: ctrl.isKeyControl,
      systemsInvolved: ctrl.systemsInvolved.slice(0, 20),
      populationSource: ctrl.populationSource.slice(0, 500),
      testingPeriod: ctrl.testingPeriod.slice(0, 120),
      evidenceRequirements: ctrl.evidenceRequirements.slice(0, 2000),
      isSyntheticDemo: ctrl.isSyntheticDemo,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const wk of state.walkthroughs) {
    const da = state.designAssessments.find((d) => d.controlId === wk.controlId);
    if (!da) continue;
    const wid = sanitizeId(wk.id);
    batch.set(doc(db, "workspaces", uid, "walkthroughs", wid), {
      id: wid,
      ownerId: uid,
      controlId: sanitizeId(wk.controlId),
      walkthrough: wk,
      designAssessment: da,
      reviewStatus: da.reviewStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const tp of state.testingPlans) {
    const pop = state.populations.find((p) => p.controlId === tp.controlId);
    if (!pop) continue;
    const tid = sanitizeId(tp.id);
    batch.set(doc(db, "workspaces", uid, "testingPlans", tid), {
      id: tid,
      ownerId: uid,
      controlId: sanitizeId(tp.controlId),
      population: pop,
      testingPlan: tp,
      reviewStatus: tp.reviewStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const smp of state.samples) {
    const sid = sanitizeId(smp.id);
    batch.set(doc(db, "workspaces", uid, "samples", sid), {
      ...smp,
      id: sid,
      ownerId: uid,
      controlId: sanitizeId(smp.controlId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const ev of state.evidenceRecords) {
    const ea = state.evidenceAssessments.find((a) => a.evidenceId === ev.id);
    if (!ea) continue;
    const eid = sanitizeId(ev.id);
    batch.set(doc(db, "workspaces", uid, "evidence", eid), {
      id: eid,
      ownerId: uid,
      controlId: sanitizeId(ev.controlId),
      sampleId: sanitizeId(ev.sampleId),
      record: ev,
      assessment: ea,
      classification: ea.classification,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const exc of state.exceptions) {
    const xid = sanitizeId(exc.id);
    const payload: Record<string, unknown> = {
      id: xid,
      ownerId: uid,
      controlId: sanitizeId(exc.controlId),
      title: exc.title.slice(0, 240),
      description: exc.description.slice(0, 4000),
      expectedRequirement: exc.expectedRequirement.slice(0, 2000),
      actualObservedCondition: exc.actualObservedCondition.slice(0, 4000),
      potentialCause: exc.potentialCause.slice(0, 2000),
      impactAssessment: exc.impactAssessment.slice(0, 2000),
      riskSignificance: exc.riskSignificance,
      exceptionNature: exc.exceptionNature,
      rootCauseHypothesis: exc.rootCauseHypothesis.slice(0, 2000),
      supportingEvidenceIds: exc.supportingEvidenceIds.slice(0, 20),
      reviewerComments: exc.reviewerComments.slice(0, 2000),
      managementResponse: exc.managementResponse.slice(0, 2000),
      status: exc.status,
      identifiedAt: exc.identifiedAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (exc.sampleId) payload.sampleId = exc.sampleId;
    batch.set(doc(db, "workspaces", uid, "exceptions", xid), payload);
  }

  for (const def of state.deficiencies) {
    const did = sanitizeId(def.id);
    batch.set(doc(db, "workspaces", uid, "deficiencies", did), {
      ...def,
      id: did,
      ownerId: uid,
      controlId: sanitizeId(def.controlId),
      linkedExceptionIds: def.linkedExceptionIds.slice(0, 30),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const rem of state.remediations) {
    const rid = sanitizeId(rem.id);
    const payload: Record<string, unknown> = {
      id: rid,
      ownerId: uid,
      controlId: sanitizeId(rem.controlId),
      agreedCorrectiveAction: rem.agreedCorrectiveAction.slice(0, 4000),
      actionOwner: rem.actionOwner.slice(0, 160),
      createdDate: rem.createdDate,
      targetDate: rem.targetDate,
      rootCauseAddressed: rem.rootCauseAddressed.slice(0, 2000),
      supportingRemediationEvidence: rem.supportingRemediationEvidence.slice(0, 4000),
      evidenceValidated: rem.evidenceValidated,
      implementationStatus: rem.implementationStatus,
      closureRecommendation: rem.closureRecommendation,
      reviewStatus: rem.reviewStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (rem.deficiencyId) payload.deficiencyId = rem.deficiencyId;
    if (rem.exceptionId) payload.exceptionId = rem.exceptionId;
    batch.set(doc(db, "workspaces", uid, "remediations", rid), payload);
  }

  for (const ret of state.retests) {
    const rtid = sanitizeId(ret.id);
    batch.set(doc(db, "workspaces", uid, "retests", rtid), {
      ...ret,
      id: rtid,
      ownerId: uid,
      remediationId: sanitizeId(ret.remediationId),
      controlId: sanitizeId(ret.controlId),
      samplesRetestedCount: Math.max(0, Math.round(ret.samplesRetestedCount)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const rpt of state.assuranceReports) {
    const rpid = sanitizeId(rpt.id);
    batch.set(doc(db, "workspaces", uid, "reports", rpid), {
      ...rpt,
      id: rpid,
      ownerId: uid,
      controlId: sanitizeId(rpt.controlId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const his of state.reviewHistory.slice(0, 25)) {
    const hid = sanitizeId(his.id);
    batch.set(doc(db, "workspaces", uid, "history", hid), {
      ...his,
      id: hid,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `workspaces/${uid}`);
  }
}

export async function upsertFirestoreDoc(
  uidRaw: string,
  subcollection: string,
  docIdRaw: string,
  payload: Record<string, unknown>,
  isNew: boolean
): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const docId = sanitizeId(docIdRaw);
  const ref = doc(db, "workspaces", uid, subcollection, docId);
  const path = `workspaces/${uid}/${subcollection}/${docId}`;
  try {
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        id: docId,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingSnap = await getDoc(ref);
      if (!existingSnap.exists()) {
        await setDoc(ref, {
          ...payload,
          id: docId,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingData = existingSnap.data();
        await setDoc(ref, {
          ...payload,
          id: docId,
          ownerId: existingData.ownerId,
          createdAt: existingData.createdAt,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function appendFirestoreHistory(
  uidRaw: string,
  entry: ReviewHistory
): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const hid = sanitizeId(entry.id);
  const path = `workspaces/${uid}/history/${hid}`;
  try {
    await setDoc(doc(db, "workspaces", uid, "history", hid), {
      ...entry,
      id: hid,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteFirestoreDoc(
  uidRaw: string,
  subcollection: string,
  docIdRaw: string
): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const docId = sanitizeId(docIdRaw);
  const path = `workspaces/${uid}/${subcollection}/${docId}`;
  try {
    await deleteDoc(doc(db, "workspaces", uid, subcollection, docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
