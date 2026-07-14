import { Joyride, type Step, type TooltipRenderProps } from "react-joyride";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

function TourTooltip({
  content,
  stepNumber,
  totalSteps,
  onBack,
  onNext,
  onSkip,
  isLast,
  tooltipProps,
}: {
  content: string;
  stepNumber: number;
  totalSteps: number;
  onBack?: () => void;
  onNext: () => void;
  onSkip: () => void;
  isLast: boolean;
  tooltipProps: TooltipRenderProps["tooltipProps"];
}) {
  return (
    <div
      {...tooltipProps}
      className="bg-popover border border-primary/30 shadow-xl rounded-lg p-4 max-w-sm text-sm"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <span className="text-xs font-medium text-primary tracking-wide">
          {stepNumber} of {totalSteps}
        </span>
        <button onClick={onSkip} className="text-muted-foreground hover:text-foreground -mt-1 -mr-1">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <p className="text-foreground/90 leading-relaxed mb-4">{content}</p>
      <div className="flex items-center justify-between gap-2">
        <button onClick={onSkip} className="text-xs text-muted-foreground hover:text-foreground">
          Skip
        </button>
        <div className="flex gap-2">
          {onBack && (
            <Button variant="outline" size="sm" onClick={onBack}>Back</Button>
          )}
          <Button size="sm" onClick={onNext} className="hover-elevate">
            {isLast ? "Finish" : "Next"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function TourSpotlight({
  target,
  content,
  stepNumber,
  totalSteps,
  onBack,
  onNext,
  onSkip,
  isLast,
}: {
  target: string;
  content: string;
  stepNumber: number;
  totalSteps: number;
  onBack?: () => void;
  onNext: () => void;
  onSkip: () => void;
  isLast: boolean;
}) {
  const steps: Step[] = [
    {
      target,
      content: "",
      skipBeacon: true,
      placement: "auto",
    },
  ];

  return (
    <Joyride
      steps={steps}
      run
      stepIndex={0}
      continuous={false}
      options={{
        overlayClickAction: false,
        dismissKeyAction: false,
        blockTargetInteraction: true,
        zIndex: 10000,
        overlayColor: "rgba(10, 8, 20, 0.55)",
        spotlightRadius: 8,
      }}
      styles={{
        spotlight: {
          filter: "drop-shadow(0 0 3px rgba(123, 92, 250, 0.85)) drop-shadow(0 0 18px rgba(123, 92, 250, 0.5))",
        },
      }}
      tooltipComponent={(props: TooltipRenderProps) => (
        <TourTooltip
          content={content}
          stepNumber={stepNumber}
          totalSteps={totalSteps}
          onBack={onBack}
          onNext={onNext}
          onSkip={onSkip}
          isLast={isLast}
          tooltipProps={props.tooltipProps}
        />
      )}
    />
  );
}
