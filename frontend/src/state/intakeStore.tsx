import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { QUESTIONS_BY_ID } from "../config/questions";
import { OFFICE } from "../config/office";
import { callbackMessage } from "../rules/callback";
import { missingDocuments, requiredDocuments } from "../rules/documents";
import { computeUrgency } from "../rules/urgency";
import { visibleQuestions } from "../rules/visibleQuestions";
import { navigate, parseRoute, type Route } from "../router";
import type { Answer, AnswerValue, Answers, HelpRequest, ProblemType, Receipt, UploadedDocument } from "../types";
import { loadDraft, saveDraft } from "./accounts";
import { now } from "./clock";
import { linkRequest, submitRequest } from "./officeClient";

// T013 in-memory intake store. The anonymous draft lives only in memory (R4):
// nothing here writes a draft to storage unless the applicant is logged in to a mock account.
// T070 (FR-027, R12, R14): a submitted request goes to the mock office store. Only after the store
// acknowledges it is the draft erased (memory and account draft), leaving a receipt for the open
// confirmation screen. Leaving that screen drops the receipt.

export type StepKey = `q:${string}` | "private-gate" | "upload" | "review";

export interface IntakeState {
  draft: HelpRequest | null;
  step: StepKey | null;
  loggedInNickname: string | null;
  /** In memory only, while #/confirmation is open (R14). */
  receipt: Receipt | null;
  /** Confirmation number carried to #/account by the confirmation screen's link (US5-AS3, R14). */
  pendingLink: string | null;
  /** Waiting for the office store to acknowledge (FR-027). */
  sending: boolean;
  /** The office store did not acknowledge; the draft is still in memory (US6-AS3). */
  sendError: boolean;
  /** The applicant chose "Save and finish later" while logged out (FR-019). */
  pendingSave: boolean;
  savedMessage: string | null;
}

const INITIAL: IntakeState = {
  draft: null,
  step: null,
  loggedInNickname: null,
  receipt: null,
  pendingLink: null,
  sending: false,
  sendError: false,
  pendingSave: false,
  savedMessage: null,
};

function newDraft(): HelpRequest {
  return {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()),
    confirmationNumber: null,
    problemType: null,
    helperPresent: null,
    answers: {},
    documents: [],
    missingDocuments: [],
    urgent: { isUrgent: false, reasons: [] },
    callbackMessage: null,
    status: "draft",
    ownerNickname: null,
    createdAt: now().toISOString(),
    submittedAt: null,
  };
}

/** Ordered steps for a draft: questions, the private-answers screen before danger questions (FR-011), upload, review. */
export function buildSteps(draft: HelpRequest): StepKey[] {
  const steps: StepKey[] = [];
  let gateAdded = false;
  for (const q of visibleQuestions(draft.problemType, draft.answers)) {
    if (q.section === "danger" && !gateAdded && draft.helperPresent !== false) {
      steps.push("private-gate");
      gateAdded = true;
    }
    steps.push(`q:${q.id}`);
  }
  steps.push("upload", "review");
  return steps;
}

/** First step without an answer, used when resuming a saved draft (FR-018, US5-AS2). */
export function firstUnansweredStep(draft: HelpRequest): StepKey {
  const steps = buildSteps(draft);
  const i = steps.findIndex((s) => s.startsWith("q:") && !draft.answers[s.slice(2)]);
  if (i === -1) return "upload";
  return i > 0 && steps[i - 1] === "private-gate" ? "private-gate" : steps[i];
}

function isPrivate(questionId: string, helperPresent: HelpRequest["helperPresent"]): boolean {
  return Boolean(QUESTIONS_BY_ID[questionId]?.private) && helperPresent !== false;
}

type Action =
  | { type: "start" }
  | { type: "answer"; questionId: string; value: AnswerValue; unsure: boolean }
  | { type: "next" }
  | { type: "back" }
  | { type: "setDocuments"; documents: UploadedDocument[] }
  | { type: "sending" }
  | { type: "sendFailed" }
  | { type: "submitted"; receipt: Receipt }
  | { type: "requestLink" }
  | { type: "routeChanged"; route: Route }
  | { type: "discardDraft" }
  | { type: "reset" }
  | { type: "login"; nickname: string; savedDraft: HelpRequest | null }
  | { type: "logout" }
  | { type: "pendingSave"; value: boolean }
  | { type: "savedMessage"; value: string | null };

function move(state: IntakeState, delta: 1 | -1): IntakeState {
  if (!state.draft || !state.step) return state;
  const steps = buildSteps(state.draft);
  const i = steps.indexOf(state.step);
  const next = steps[Math.min(Math.max(i + delta, 0), steps.length - 1)];
  return { ...state, step: next, savedMessage: null };
}

function reducer(state: IntakeState, action: Action): IntakeState {
  switch (action.type) {
    case "start": {
      const draft = newDraft();
      return { ...state, draft, step: buildSteps(draft)[0], receipt: null, pendingLink: null, sendError: false, savedMessage: null };
    }
    case "answer": {
      if (!state.draft) return state;
      const draft: HelpRequest = { ...state.draft, answers: { ...state.draft.answers } };
      const { questionId, value, unsure } = action;
      if (questionId === "Q-PROBLEM-TYPE") draft.problemType = unsure ? "unsure" : (value as ProblemType);
      if (questionId === "Q-HELPER") draft.helperPresent = unsure ? "unsure" : value === "helper";
      const answer: Answer = { questionId, value: unsure ? null : value, unsure, private: false };
      if (QUESTIONS_BY_ID[questionId]?.reported && !unsure) answer.source = "reported";
      draft.answers[questionId] = answer;
      // Recompute privacy for every answer, since the helper answer may have changed (FR-011, K5).
      for (const id of Object.keys(draft.answers)) {
        draft.answers[id] = { ...draft.answers[id], private: isPrivate(id, draft.helperPresent) };
      }
      return move({ ...state, draft }, 1);
    }
    case "next":
      return move(state, 1);
    case "back":
      return move(state, -1);
    case "setDocuments":
      return state.draft ? { ...state, draft: { ...state.draft, documents: action.documents } } : state;
    case "sending":
      return { ...state, sending: true, sendError: false };
    case "sendFailed":
      return { ...state, sending: false, sendError: true };
    case "submitted":
      // FR-027: the whole in-memory request is reset; only the receipt for the open confirmation screen stays.
      return {
        ...state,
        draft: null,
        step: null,
        receipt: action.receipt,
        pendingLink: null,
        sending: false,
        sendError: false,
        pendingSave: false,
        savedMessage: null,
      };
    case "requestLink":
      return state.receipt ? { ...state, receipt: { ...state.receipt, linkRequested: true } } : state;
    case "routeChanged": {
      // R14: leaving #/confirmation by any route drops the receipt. The account link keeps only the number.
      if (action.route === "confirmation") return state;
      if (action.route === "account") {
        if (state.receipt?.linkRequested) return { ...state, receipt: null, pendingLink: state.receipt.confirmationNumber };
        return state.receipt ? { ...state, receipt: null } : state;
      }
      return state.receipt || state.pendingLink ? { ...state, receipt: null, pendingLink: null } : state;
    }
    case "discardDraft":
      return { ...state, draft: null, step: null, pendingSave: false, savedMessage: null };
    case "reset":
      return INITIAL;
    case "login": {
      const base = { ...state, loggedInNickname: action.nickname, pendingLink: null };
      if (!state.draft && action.savedDraft) {
        return { ...base, draft: action.savedDraft, step: firstUnansweredStep(action.savedDraft) };
      }
      return base;
    }
    case "logout":
      return { ...state, loggedInNickname: null };
    case "pendingSave":
      return { ...state, pendingSave: action.value };
    case "savedMessage":
      return { ...state, savedMessage: action.value };
  }
}

/** Answers for questions the applicant can still see; stale answers from a changed path are dropped. */
function visibleAnswers(draft: HelpRequest): Answers {
  const ids = new Set(visibleQuestions(draft.problemType, draft.answers).map((q) => q.id));
  return Object.fromEntries(Object.entries(draft.answers).filter(([id]) => ids.has(id)));
}

interface IntakeApi {
  state: IntakeState;
  start: () => void;
  answer: (questionId: string, value: AnswerValue, unsure: boolean) => void;
  next: () => void;
  back: () => void;
  setDocuments: (documents: UploadedDocument[]) => void;
  submit: () => Promise<void>;
  discardDraft: () => void;
  reset: () => void;
  saveLater: () => void;
  completeLogin: (nickname: string) => Promise<void>;
  requestLink: () => void;
  logout: () => void;
  cancelPendingSave: () => void;
}

const IntakeContext = createContext<IntakeApi | null>(null);

export function IntakeProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  // Bumped by reset (quick exit): an acknowledgment that arrives afterwards is ignored.
  const epoch = useRef(0);

  useEffect(() => {
    // Use the hash this event is for: when two hash changes come quickly, location.hash already shows the later one,
    // and the earlier step (for example leaving #/account) must not be missed (R14).
    const onChange = (e: HashChangeEvent) =>
      dispatch({ type: "routeChanged", route: parseRoute(e.newURL ? new URL(e.newURL).hash : window.location.hash) });
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const submit = useCallback(async () => {
    if (!state.draft || state.sending) return;
    const started = epoch.current;
    const submittedAt = now();
    const answers = visibleAnswers(state.draft);
    const urgent = computeUrgency(answers, submittedAt, OFFICE);
    const required = requiredDocuments(state.draft.problemType, answers, urgent);
    const request: HelpRequest = {
      ...state.draft,
      answers,
      urgent,
      missingDocuments: missingDocuments(required, state.draft.documents),
      callbackMessage: callbackMessage(urgent, submittedAt, OFFICE),
      confirmationNumber: null, // assigned by the office store (R12)
      status: "waitingForStaffReview",
      ownerNickname: state.loggedInNickname,
      submittedAt: submittedAt.toISOString(),
    };
    dispatch({ type: "sending" });
    let confirmationNumber: string;
    try {
      confirmationNumber = await submitRequest(request);
    } catch {
      // US6-AS3: nothing is written to the device; the draft stays in memory for a retry.
      if (epoch.current === started) dispatch({ type: "sendFailed" });
      return;
    }
    if (epoch.current !== started) return;
    if (state.loggedInNickname) saveDraft(state.loggedInNickname, null); // FR-018, US6-AS5
    const receivedTypes = [
      ...new Set(request.documents.filter((d) => d.readability === "readable").map((d) => d.type)),
    ];
    dispatch({
      type: "submitted",
      receipt: { confirmationNumber, callbackMessage: request.callbackMessage!, receivedTypes, linkRequested: false },
    });
    navigate("confirmation");
  }, [state.draft, state.sending, state.loggedInNickname]);

  const saveLater = useCallback(() => {
    if (!state.draft) return;
    if (state.loggedInNickname) {
      saveDraft(state.loggedInNickname, state.draft);
      dispatch({ type: "savedMessage", value: "Saved. You can come back and finish later." });
    } else {
      dispatch({ type: "pendingSave", value: true });
      navigate("account");
    }
  }, [state.draft, state.loggedInNickname]);

  const completeLogin = useCallback(
    async (nickname: string) => {
      if (state.draft && state.pendingSave) {
        saveDraft(nickname, state.draft);
        dispatch({ type: "pendingSave", value: false });
      }
      if (state.pendingLink) {
        // US5-AS3: add the anonymous request's status entry to the account, in the office store only.
        try {
          await linkRequest(nickname, state.pendingLink);
        } catch {
          // The account still works; the status list simply will not include that request.
        }
      }
      dispatch({ type: "login", nickname, savedDraft: state.draft ? null : loadDraft(nickname) });
    },
    [state.draft, state.pendingSave, state.pendingLink],
  );

  const api = useMemo<IntakeApi>(
    () => ({
      state,
      start: () => dispatch({ type: "start" }),
      answer: (questionId, value, unsure) => dispatch({ type: "answer", questionId, value, unsure }),
      next: () => dispatch({ type: "next" }),
      back: () => dispatch({ type: "back" }),
      setDocuments: (documents) => dispatch({ type: "setDocuments", documents }),
      submit,
      discardDraft: () => dispatch({ type: "discardDraft" }),
      reset: () => {
        epoch.current += 1;
        dispatch({ type: "reset" });
      },
      saveLater,
      completeLogin,
      logout: () => dispatch({ type: "logout" }),
      cancelPendingSave: () => dispatch({ type: "pendingSave", value: false }),
      requestLink: () => dispatch({ type: "requestLink" }),
    }),
    [state, submit, saveLater, completeLogin],
  );

  return <IntakeContext.Provider value={api}>{children}</IntakeContext.Provider>;
}

export function useIntake(): IntakeApi {
  const api = useContext(IntakeContext);
  if (!api) throw new Error("useIntake must be used inside IntakeProvider");
  return api;
}
