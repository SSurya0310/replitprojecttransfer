import { useState, useEffect } from "react";
import { useLocation, useParams, Link } from "wouter";
import { 
  useGetPolicy, 
  useGetImpactPreview, 
  useListTeams,
  useActivatePolicy,
  getGetPolicyQueryKey,
  getGetImpactPreviewQueryKey,
  getListPoliciesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Users, Zap, Shield, ChevronRight, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useTour } from "@/components/tour/TourProvider";

function ConfidenceGauge({ score, label, caption }: { score: number; label: string; caption: string }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);

  return (
    <div className="flex items-center gap-6">
      <div className="relative flex-shrink-0 w-32 h-32">
        <svg viewBox="0 0 120 120" className="w-32 h-32 -rotate-90">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="hsl(var(--secondary))" strokeWidth="10" />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold tabular-nums leading-none">{score}</span>
          <span className="text-xs text-muted-foreground mt-0.5">/ 100</span>
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="text-sm font-medium text-muted-foreground">Confidence Score</div>
        <div className="text-xl font-semibold text-primary">{label}</div>
        <p className="text-sm text-muted-foreground max-w-xs">{caption}</p>
      </div>
    </div>
  );
}

export default function ActivationFlow() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: policy, isLoading: isPolicyLoading } = useGetPolicy(id, { query: { enabled: !!id, queryKey: getGetPolicyQueryKey(id) } });
  const { data: impact, isLoading: isImpactLoading } = useGetImpactPreview(id, { query: { enabled: !!id, queryKey: getGetImpactPreviewQueryKey(id) } });
  const { data: teams, isLoading: isTeamsLoading } = useListTeams();

  const activateMutation = useActivatePolicy();
  const { tourForcedExpandPolicyId } = useTour();

  // Sequence state
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // While the guided tour is walking through this exact policy's activation
  // flow, fully expand every section so each one has a real spotlight
  // target instead of being dimmed/blurred behind the wizard gating.
  useEffect(() => {
    if (tourForcedExpandPolicyId === id) setCurrentStep(4);
  }, [tourForcedExpandPolicyId, id]);
  const [scope, setScope] = useState<"single_team" | "multiple_teams" | "full_org">("single_team");
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [rollbackEnabled, setRollbackEnabled] = useState(true);
  const [autoRevertThreshold, setAutoRevertThreshold] = useState("50");

  if (isPolicyLoading || isImpactLoading || isTeamsLoading) {
    return <div className="p-8 space-y-4"><Skeleton className="h-8 w-1/3"/><Skeleton className="h-64 w-full"/></div>;
  }

  if (!policy || policy.stage !== "Draft") {
    // If not draft, shouldn't be here
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold">Policy is not in Draft stage</h2>
        <Button className="mt-4" onClick={() => setLocation("/")}>Back to Policies</Button>
      </div>
    );
  }

  const handleActivate = () => {
    let teamsToSubmit = selectedTeams;
    if (scope === "single_team" && teamsToSubmit.length === 0 && teams?.[0]) {
      teamsToSubmit = [teams[0]];
    }

    activateMutation.mutate({
      id,
      data: {
        scope,
        teams: teamsToSubmit,
        rollbackEnabled,
        autoRevertThreshold: rollbackEnabled ? Number(autoRevertThreshold) : null,
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPolicyQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListPoliciesQueryKey() });
        toast({ title: "Policy activated", description: "The policy has moved forward in its enforcement journey." });
        setLocation("/");
      },
      onError: (err) => {
        toast({ title: "Activation failed", description: err.data?.error ?? err.message, variant: "destructive" });
      }
    });
  };

  const getCohortName = () => {
    if (scope === "full_org") return "Full Org";
    if (scope === "single_team") return selectedTeams[0] || (teams?.[0] ?? "Selected Team");
    return "Multiple Teams";
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-24">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => setLocation("/")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <div className="text-sm text-muted-foreground font-mono mb-1">{policy.policyId}</div>
          <h1 className="text-2xl font-bold tracking-tight">Activate: {policy.name}</h1>
        </div>
      </div>

      <div className="relative border-l-2 border-border ml-4 space-y-12">
        
        {/* STEP 1: Impact Preview */}
        <div data-tour="impact-preview" className={cn("relative pl-8 transition-opacity duration-300", currentStep < 1 && "opacity-50 pointer-events-none")}>
          <div className={cn("absolute -left-[11px] top-0 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-background", currentStep > 1 ? "border-primary text-primary" : "border-muted-foreground text-transparent")}>
            {currentStep > 1 && <CheckCircle2 className="w-3 h-3" />}
          </div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            1. Impact Preview
            {currentStep === 1 && <Badge className="bg-primary/20 text-primary hover:bg-primary/20 ml-2 border-transparent">Current Step</Badge>}
          </h2>
          
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="grid grid-cols-3 gap-6 mb-6">
              <div>
                <div className="text-sm text-muted-foreground mb-1">Total Matches (30d)</div>
                <div className="text-3xl font-light">{impact?.totalMatches?.toLocaleString() ?? "—"}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Developers Affected</div>
                <div className="text-3xl font-light">{impact?.developersAffected?.toLocaleString() ?? "—"}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Would Have Blocked</div>
                <div className="text-3xl font-light text-destructive">{impact?.wouldHaveBlocked?.toLocaleString() ?? "—"}</div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-sm font-medium text-muted-foreground">Matches by Team</div>
              <div className="border border-border/50 rounded-md overflow-hidden bg-background/50">
                {impact?.byTeam?.map((row, i) => (
                  <div key={row.team} className={cn("flex justify-between p-3 text-sm", i > 0 && "border-t border-border/50")}>
                    <span className="font-medium">{row.team}</span>
                    <span className="text-muted-foreground">{row.matches} matches ({row.developersAffected} devs)</span>
                  </div>
                ))}
              </div>
            </div>

            {currentStep === 1 && (
              <div className="mt-6 flex justify-end">
                <Button onClick={() => setCurrentStep(2)} className="hover-elevate">
                  Acknowledge Impact <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* STEP 2: Choose Cohort */}
        <div data-tour="choose-cohort" className={cn("relative pl-8 transition-all duration-500", currentStep < 2 ? "opacity-30 pointer-events-none filter blur-[1px]" : "opacity-100")}>
          <div className={cn("absolute -left-[11px] top-0 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-background", currentStep > 2 ? "border-primary text-primary" : currentStep === 2 ? "border-primary" : "border-muted-foreground text-transparent")}>
            {currentStep > 2 && <CheckCircle2 className="w-3 h-3" />}
            {currentStep === 2 && <div className="w-2 h-2 rounded-full bg-primary" />}
          </div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            2. Choose Cohort
            {currentStep === 2 && <Badge className="bg-primary/20 text-primary hover:bg-primary/20 ml-2 border-transparent">Current Step</Badge>}
          </h2>
          
          <div className="bg-card border border-border rounded-lg p-6">
            <RadioGroup value={scope} onValueChange={(v: any) => {
              setScope(v);
              if (v === "single_team" && teams?.length) setSelectedTeams([teams[0]]);
              if (v === "full_org") setSelectedTeams([]);
            }} className="space-y-4">
              <div className={cn("flex items-start space-x-3 border border-border/50 p-4 rounded-lg cursor-pointer transition-colors hover:bg-secondary/30", scope === "single_team" && "border-primary/50 bg-primary/5")}>
                <RadioGroupItem value="single_team" id="single_team" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="single_team" className="text-base cursor-pointer">Pilot with one team</Label>
                  <p className="text-sm text-muted-foreground mt-1">Recommended for initial rollouts. Limits blast radius.</p>
                  
                  {scope === "single_team" && (
                    <div className="mt-4">
                      <SelectTeam value={selectedTeams[0] || (teams?.[0] ?? "")} onChange={v => setSelectedTeams([v])} teams={teams || []} />
                    </div>
                  )}
                </div>
              </div>

              <div className={cn("flex items-start space-x-3 border border-border/50 p-4 rounded-lg cursor-pointer transition-colors hover:bg-secondary/30", scope === "full_org" && "border-primary/50 bg-primary/5")}>
                <RadioGroupItem value="full_org" id="full_org" className="mt-1" />
                <div>
                  <Label htmlFor="full_org" className="text-base cursor-pointer flex items-center gap-2">
                    Full Organization
                    <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10 text-[10px] px-1 py-0 h-4">High Risk</Badge>
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">Jumps straight to Full Enforcement. Bypasses pilot phase.</p>
                </div>
              </div>
            </RadioGroup>

            {currentStep === 2 && (
              <div className="mt-6 flex justify-end">
                <Button onClick={() => setCurrentStep(3)} className="hover-elevate">
                  Confirm Cohort <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* STEP 3: Rollback Plan */}
        <div data-tour="rollback-plan" className={cn("relative pl-8 transition-all duration-500", currentStep < 3 ? "opacity-30 pointer-events-none filter blur-[1px]" : "opacity-100")}>
          <div className={cn("absolute -left-[11px] top-0 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-background", currentStep > 3 ? "border-primary text-primary" : currentStep === 3 ? "border-primary" : "border-muted-foreground text-transparent")}>
            {currentStep > 3 && <CheckCircle2 className="w-3 h-3" />}
            {currentStep === 3 && <div className="w-2 h-2 rounded-full bg-primary" />}
          </div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            3. Rollback Plan
            {currentStep === 3 && <Badge className="bg-primary/20 text-primary hover:bg-primary/20 ml-2 border-transparent">Current Step</Badge>}
          </h2>
          
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Auto-revert to Audit</Label>
                <p className="text-sm text-muted-foreground">Automatically downgrade policy if false positive rate spikes.</p>
              </div>
              <Switch checked={rollbackEnabled} onCheckedChange={setRollbackEnabled} />
            </div>

            {rollbackEnabled && (
              <div className="mt-6 pt-6 border-t border-border flex items-center gap-4">
                <div className="flex-1 space-y-1">
                  <Label>Revert threshold (matches/hour)</Label>
                  <p className="text-xs text-muted-foreground">If blocked actions exceed this rate, the policy reverts to Draft.</p>
                </div>
                <Input 
                  type="number" 
                  value={autoRevertThreshold} 
                  onChange={(e) => setAutoRevertThreshold(e.target.value)} 
                  className="w-24 text-right"
                />
              </div>
            )}

            {currentStep === 3 && (
              <div className="mt-6 flex justify-end">
                <Button onClick={() => setCurrentStep(4)} className="hover-elevate">
                  Set Safety Rails <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* STEP 4: Confirm */}
        <div data-tour="confirm-activate" className={cn("relative pl-8 transition-all duration-500", currentStep < 4 ? "opacity-30 pointer-events-none filter blur-[1px]" : "opacity-100")}>
          <div className={cn("absolute -left-[11px] top-0 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-background", currentStep === 4 ? "border-primary" : "border-muted-foreground text-transparent")}>
            {currentStep === 4 && <div className="w-2 h-2 rounded-full bg-primary" />}
          </div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            4. Confirm & Activate
          </h2>
          
          <div className="bg-card border border-border rounded-lg p-6">

            {(() => {
              const previewDone = currentStep >= 2;
              const cohortDone = currentStep >= 3;
              const rollbackDone = currentStep >= 4;
              const completed = [previewDone, cohortDone, rollbackDone].filter(Boolean).length;
              const score = Math.round((completed / 3) * 100);

              const label =
                score === 100 ? "Ready to activate" :
                score >= 60 ? "Almost ready" :
                score >= 30 ? "Needs more prep" :
                "Not started";

              const missing: string[] = [];
              if (!previewDone) missing.push("review the impact preview");
              if (!cohortDone) missing.push("scope a cohort");
              if (!rollbackDone) missing.push("configure a rollback plan");

              const caption = missing.length === 0
                ? "Impact reviewed, cohort scoped, and rollback plan configured."
                : `Still need to ${missing.join(" and ")} before activating.`;

              return (
                <div className="mb-8">
                  <ConfidenceGauge score={score} label={label} caption={caption} />
                </div>
              );
            })()}

            <div className="bg-secondary/30 rounded border border-border p-4 mb-6 text-sm flex gap-3">
              <Shield className="w-5 h-5 text-primary flex-shrink-0" />
              <p>
                You are about to activate <strong>{policy.name}</strong> for <strong>{getCohortName()}</strong>. 
                This will move the policy from Draft to {scope === "full_org" ? "Full Enforcement" : "Piloting"}. 
                {rollbackEnabled && ` If blocks exceed ${autoRevertThreshold}/hr, it will auto-revert.`}
              </p>
            </div>

            <Button 
              onClick={handleActivate} 
              disabled={activateMutation.isPending} 
              className="w-full text-lg h-12 hover-elevate shadow-md"
            >
              {activateMutation.isPending ? "Activating..." : `Activate for ${getCohortName()}`}
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
}

// Simple internal select for teams to avoid massive refactoring
function SelectTeam({ value, onChange, teams }: { value: string, onChange: (v: string) => void, teams: string[] }) {
  return (
    <select 
      value={value} 
      onChange={e => onChange(e.target.value)}
      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {teams.map(t => <option key={t} value={t}>{t}</option>)}
    </select>
  );
}
