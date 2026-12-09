import { SEED_WORKBENCH_STATE } from "./seedData.ts";
import { ReviewHistory, User, WorkbenchState } from "../types/assurance.ts";

const STORAGE_KEY = "cteaw_workbench_state_v2";

export function loadWorkbenchState(): WorkbenchState {
  if (typeof window === "undefined") {
    return SEED_WORKBENCH_STATE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_WORKBENCH_STATE));
      return SEED_WORKBENCH_STATE;
    }
    const parsed = JSON.parse(raw) as WorkbenchState;
    if (!parsed.controls || !Array.isArray(parsed.controls)) {
      return SEED_WORKBENCH_STATE;
    }

    let migrated = false;
    const baseUsers =
      Array.isArray(parsed.users) && parsed.users.length > 0
        ? parsed.users
        : SEED_WORKBENCH_STATE.users;

    const users: User[] = baseUsers.map((u): User => {
      if (u.id === "USR-01" && u.name !== "Baranitharan J") {
        migrated = true;
        return {
          id: "USR-01",
          name: "Baranitharan J",
          role: "Control Testing Analyst",
          department: "Enterprise Controls Assurance",
        };
      }
      return u;
    });

    const validUser = users.some((u) => u.id === parsed.currentUserId);
    const currentUserId = validUser ? parsed.currentUserId : "USR-01";
    if (!validUser) migrated = true;

    const nextState: WorkbenchState = {
      ...SEED_WORKBENCH_STATE,
      ...parsed,
      users,
      currentUserId,
      methodologyConfig: {
        ...SEED_WORKBENCH_STATE.methodologyConfig,
        ...(parsed.methodologyConfig || {}),
      },
    };

    if (migrated) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    }
    return nextState;
  } catch {
    return SEED_WORKBENCH_STATE;
  }
}

export function saveWorkbenchState(state: WorkbenchState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error("Failed to persist workbench state:", err);
  }
}

export function resetWorkbenchState(): WorkbenchState {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_WORKBENCH_STATE));
  }
  return SEED_WORKBENCH_STATE;
}

export function createHistoryEntry(
  state: WorkbenchState,
  entry: Omit<ReviewHistory, "id" | "timestamp" | "actorName" | "actorRole">
): ReviewHistory {
  const actor = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  return {
    id: `HIS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    actorName: actor.name,
    actorRole: actor.role,
    ...entry,
  };
}

export function appendHistory(
  state: WorkbenchState,
  entry: Omit<ReviewHistory, "id" | "timestamp" | "actorName" | "actorRole">
): ReviewHistory[] {
  const record = createHistoryEntry(state, entry);
  return [record, ...state.reviewHistory].slice(0, 150);
}
