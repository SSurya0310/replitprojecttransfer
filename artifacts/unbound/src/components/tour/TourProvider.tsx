import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListPolicies,
  useListTeams,
  useActivatePolicy,
  useResetDemo,
  getListPoliciesQueryKey,
  getListRolloutsQueryKey,
  getListActivityQueryKey,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { WelcomeModal } from "./WelcomeModal";
import { TourDoneModal } from "./TourDoneModal";
import { TourSpotlight } from "./TourSpotlight";

// The one policy the guided tour walks an admin through activating. The
// reset behavior always seeds it back to Draft/Inactive so the tour can
// rely on its starting state.
const TARGET_POLICY_ID = "POL-0121";

interface TourStep {
  path: string;
  target: string;
  content: string;
}

function buildSteps(activatePath: string): TourStep[] {
  const rowSelector = `[data-tour="policy-row-${TARGET_POLICY_ID}"]`;
  return [
    {
      path: "/",
      target: '[data-tour="policies-table"]',
      content:
        "This is every policy your team has written — some are already Active, most start out Inactive, just being watched.",
    },
    {
      path: "/",
      target: rowSelector,
      content: "This one's Inactive — it's not protecting anyone yet. Let's activate it.",
    },
    {
      path: activatePath,
      target: '[data-tour="impact-preview"]',
      content:
        "Before anything changes, you see exactly what this policy would have done over the last 30 days — no guessing.",
    },
    {
      path: activatePath,
      target: '[data-tour="choose-cohort"]',
      content: "You decide how big a group to start with — one team, several, or the whole org.",
    },
    {
      path: activatePath,
      target: '[data-tour="rollback-plan"]',
      content: "A safety net — if it causes problems, it reverts automatically.",
    },
    {
      path: activatePath,
      target: '[data-tour="confirm-activate"]',
      content: "Everything you just reviewed, summarized in one place, before you commit.",
    },
    {
      path: "/",
      target: rowSelector,
      content: "And there it is — Active, with the new stage tracked right underneath.",
    },
    {
      path: "/rollouts",
      target: '[data-tour="nav-rollouts"]',
      content: "Anything currently mid-rollout lives here.",
    },
    {
      path: "/activity",
      target: '[data-tour="activity-newest-entry"]',
      content: "Every change is logged automatically — a full history, not just a snapshot.",
    },
    {
      path: "/activity",
      target: '[data-tour="reset-prototype"]',
      content: "This resets everything back to the start, anytime you want to try it again.",
    },
  ];
}

function useElementReady(selector: string | null): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    if (!selector) return;
    let cancelled = false;
    let attempts = 0;
    let raf = 0;
    const tick = () => {
      if (cancelled) return;
      if (document.querySelector(selector)) {
        setReady(true);
        return;
      }
      attempts += 1;
      if (attempts < 200) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [selector]);
  return ready;
}

interface TourContextValue {
  resetPrototype: () => void;
  restartTour: () => void;
  restartTourGlowing: boolean;
  isTourActive: boolean;
  tourForcedExpandPolicyId: number | null;
}

const TourContext = createContext<TourContextValue | null>(null);

export function useTour(): TourContextValue {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error("useTour must be used within TourProvider");
  return ctx;
}

export function TourProvider({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: policies } = useListPolicies();
  const { data: teams } = useListTeams();
  const activateMutation = useActivatePolicy();
  const resetMutation = useResetDemo();

  const [booting, setBooting] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(-1);
  const [showDone, setShowDone] = useState(false);
  const [restartTourGlowing, setRestartTourGlowing] = useState(false);
  const [activating, setActivating] = useState(false);

  const hasBootedRef = useRef(false);

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: getListPoliciesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListRolloutsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListActivityQueryKey() });
  }, [queryClient]);

  // Fresh-load reset: this provider is mounted once above the wouter
  // Switch, so this effect fires exactly once per real document load
  // (refresh / new tab / first visit) and never again during client-side
  // navigation between pages.
  useEffect(() => {
    if (hasBootedRef.current) return;
    hasBootedRef.current = true;
    resetMutation.mutate(undefined, {
      onSuccess: () => {
        invalidateAll();
        setBooting(false);
        setShowWelcome(true);
        setRestartTourGlowing(true);
      },
      onError: () => setBooting(false),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const targetPolicy = policies?.find((p) => p.policyId === TARGET_POLICY_ID);
  const activatePath = targetPolicy ? `/policies/${targetPolicy.id}/activate` : "/";
  const steps = buildSteps(activatePath);

  const currentStep = tourActive && stepIndex >= 0 ? steps[stepIndex] : null;
  const elementReady = useElementReady(currentStep?.target ?? null);

  // Whichever step is showing dictates the page -- covers forward and back.
  useEffect(() => {
    if (!currentStep) return;
    if (location !== currentStep.path) navigate(currentStep.path);
  }, [currentStep, location, navigate]);

  const startTour = useCallback(() => {
    setShowWelcome(false);
    setShowDone(false);
    setTourActive(true);
    setStepIndex(0);
    navigate("/");
  }, [navigate]);

  const skipTour = useCallback(() => {
    setShowWelcome(false);
  }, []);

  const closeDone = useCallback(() => {
    setShowDone(false);
    setTourActive(false);
    setStepIndex(-1);
    navigate("/");
  }, [navigate]);

  const goNext = useCallback(async () => {
    if (stepIndex === 5 && targetPolicy) {
      setActivating(true);
      const defaultTeam = teams?.[0];
      await new Promise<void>((resolve) => {
        activateMutation.mutate(
          {
            id: targetPolicy.id,
            data: {
              scope: "single_team",
              teams: defaultTeam ? [defaultTeam] : [],
              rollbackEnabled: true,
              autoRevertThreshold: 50,
            },
          },
          { onSuccess: () => resolve(), onError: () => resolve() },
        );
      });
      invalidateAll();
      await queryClient.refetchQueries({ queryKey: getListPoliciesQueryKey() });
      setActivating(false);
    }

    if (stepIndex + 1 >= steps.length) {
      setStepIndex(-1);
      setShowDone(true);
      return;
    }
    setStepIndex((i) => i + 1);
  }, [stepIndex, steps.length, targetPolicy, teams, activateMutation, invalidateAll, queryClient]);

  const goBack = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  const skipFromSpotlight = useCallback(() => {
    setTourActive(false);
    setStepIndex(-1);
    navigate("/");
  }, [navigate]);

  const restartTour = useCallback(() => {
    setRestartTourGlowing(false);
    startTour();
  }, [startTour]);

  const resetPrototype = useCallback(() => {
    resetMutation.mutate(undefined, {
      onSuccess: () => {
        invalidateAll();
        toast({ title: "Prototype reset to default" });
        setTourActive(false);
        setStepIndex(-1);
        setShowDone(false);
        navigate("/");
      },
    });
  }, [resetMutation, invalidateAll, toast, navigate]);

  const tourForcedExpandPolicyId =
    tourActive && stepIndex >= 2 && stepIndex <= 5 && targetPolicy ? targetPolicy.id : null;

  return (
    <TourContext.Provider
      value={{
        resetPrototype,
        restartTour,
        restartTourGlowing,
        isTourActive: tourActive,
        tourForcedExpandPolicyId,
      }}
    >
      {children}

      {booting && (
        <div className="fixed inset-0 z-[100] bg-background flex items-center justify-center">
          <div className="text-sm text-muted-foreground animate-pulse">Loading demo environment…</div>
        </div>
      )}

      <WelcomeModal open={showWelcome} onSkip={skipTour} onStart={startTour} />

      {tourActive && currentStep && elementReady && !activating && (
        <TourSpotlight
          key={stepIndex}
          target={currentStep.target}
          content={currentStep.content}
          stepNumber={stepIndex + 1}
          totalSteps={steps.length}
          onBack={stepIndex > 0 ? goBack : undefined}
          onNext={goNext}
          onSkip={skipFromSpotlight}
          isLast={stepIndex === steps.length - 1}
        />
      )}

      <TourDoneModal open={showDone} onDone={closeDone} />
    </TourContext.Provider>
  );
}
