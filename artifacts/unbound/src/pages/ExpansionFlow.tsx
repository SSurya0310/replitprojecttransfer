import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { 
  useGetPolicy, 
  useGetPolicyResults,
  useGetPolicyHistory,
  useListTeams,
  useActivatePolicy,
  useRevertPolicy,
  getGetPolicyQueryKey,
  getGetPolicyResultsQueryKey,
  getListPoliciesQueryKey,
  getListRolloutsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Users, Zap, Shield, ShieldAlert, BarChart, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";

export default function ExpansionFlow() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: policy, isLoading: isPolicyLoading } = useGetPolicy(id, { query: { enabled: !!id, queryKey: getGetPolicyQueryKey(id) } });
  const { data: results, isLoading: isResultsLoading } = useGetPolicyResults(id, { query: { enabled: !!id, queryKey: getGetPolicyResultsQueryKey(id) } });
  const { data: teams } = useListTeams();

  const activateMutation = useActivatePolicy();
  const revertMutation = useRevertPolicy();

  const [expandDialogOpen, setExpandDialogOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState("");
  const [expandScope, setExpandScope] = useState<"multiple_teams" | "full_org">("multiple_teams");

  if (isPolicyLoading || isResultsLoading) {
    return <div className="p-8 space-y-4"><Skeleton className="h-8 w-1/3"/><Skeleton className="h-64 w-full"/></div>;
  }

  if (!policy || (policy.stage !== "Piloting" && policy.stage !== "Expanding")) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold">Policy is not in expansion phases</h2>
        <Button className="mt-4" onClick={() => setLocation("/")}>Back to Policies</Button>
      </div>
    );
  }

  const availableTeams = teams?.filter(t => t !== policy.cohort) || [];

  const handleExpand = () => {
    activateMutation.mutate({
      id,
      data: {
        scope: expandScope,
        teams: expandScope === "multiple_teams" ? [selectedTeam] : [], // Simplification for expansion
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPolicyQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListPoliciesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListRolloutsQueryKey() });
        toast({ title: "Policy expanded", description: "The policy cohort has been updated." });
        setExpandDialogOpen(false);
        setLocation("/");
      },
      onError: (err) => {
        toast({ title: "Expansion failed", description: err.data?.error ?? err.message, variant: "destructive" });
      }
    });
  };

  const handleRevert = () => {
    if (!confirm("Are you sure you want to revert this policy to Draft? All enforcement will stop.")) return;
    
    revertMutation.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPolicyQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListPoliciesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListRolloutsQueryKey() });
        toast({ title: "Policy reverted", description: "Policy is now back in Draft (audit only)." });
        setLocation("/");
      },
      onError: (err) => {
        toast({ title: "Revert failed", description: err.data?.error ?? err.message, variant: "destructive" });
      }
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-24">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => setLocation("/")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-sm text-muted-foreground font-mono">{policy.policyId}</span>
              <Badge variant="secondary" className="bg-primary/20 text-primary border-transparent h-5 px-1.5">{policy.stage}</Badge>
              {policy.cohort && <Badge variant="outline" className="h-5 px-1.5">{policy.cohort}</Badge>}
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{policy.name}</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="text-destructive hover:bg-destructive/10 hover:text-destructive border-border" onClick={handleRevert} disabled={revertMutation.isPending}>
            Revert to Audit
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
            <h2 className="text-lg font-medium mb-6 flex items-center gap-2">
              <BarChart className="w-5 h-5 text-primary" /> Performance Results
            </h2>
            
            <div className="grid grid-cols-3 gap-6 mb-8">
              <div className="p-4 bg-background/50 border border-border/50 rounded-md">
                <div className="text-sm text-muted-foreground mb-1">Devs Affected</div>
                <div className="text-2xl font-semibold">{results?.developersAffected?.toLocaleString() ?? "—"}</div>
              </div>
              <div className="p-4 bg-background/50 border border-border/50 rounded-md">
                <div className="text-sm text-muted-foreground mb-1">Policy Matches</div>
                <div className="text-2xl font-semibold">{results?.policyMatches?.toLocaleString() ?? "—"}</div>
              </div>
              <div className="p-4 bg-background/50 border border-border/50 rounded-md">
                <div className="text-sm text-muted-foreground mb-1">False Positives</div>
                <div className="text-2xl font-semibold text-amber-500">{results?.falsePositives?.toLocaleString() ?? "—"}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-border/50">
              <div>
                <div className="text-sm text-muted-foreground mb-1">Warnings Sent</div>
                <div className="text-xl">{results?.warnings?.toLocaleString() ?? "—"}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Approvals Requested</div>
                <div className="text-xl">{results?.approvalsRequested?.toLocaleString() ?? "—"}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Blocks Enforced</div>
                <div className="text-xl text-destructive font-semibold">{results?.blocks?.toLocaleString() ?? "—"}</div>
              </div>
            </div>
          </div>

          <div className="bg-primary/5 border border-primary/20 rounded-lg p-6 flex items-start gap-4">
            <Zap className="w-6 h-6 text-primary mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-lg text-foreground mb-1">System Recommendation</h3>
              <p className="text-muted-foreground leading-relaxed">{results?.recommendation}</p>
            </div>
          </div>
        </div>

        <div className="col-span-1 space-y-6">
          <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
            <h3 className="font-medium text-lg mb-4">Rollout Status</h3>
            <div className="space-y-4">
              <div>
                <div className="text-sm text-muted-foreground">Current Stage</div>
                <div className="font-medium mt-1">{policy.stage}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Current Cohort</div>
                <div className="font-medium mt-1">{policy.cohort || "None"}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Time in Stage</div>
                <div className="font-medium mt-1">
                  {results?.activatedAt ? formatDistanceToNow(new Date(results.activatedAt)) : "Just started"}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
            <h3 className="font-medium mb-4">Next Steps</h3>
            <div className="space-y-3">
              <Dialog open={expandDialogOpen} onOpenChange={setExpandDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full hover-elevate">Expand Rollout</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Expand Policy Rollout</DialogTitle>
                    <DialogDescription>
                      Move this policy to a broader audience.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="py-4 space-y-6">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <input type="radio" id="multiple" name="scope" checked={expandScope === "multiple_teams"} onChange={() => setExpandScope("multiple_teams")} />
                        <label htmlFor="multiple" className="font-medium">Add another team (Expanding)</label>
                      </div>
                      {expandScope === "multiple_teams" && (
                        <div className="pl-6">
                          <select 
                            value={selectedTeam} 
                            onChange={e => setSelectedTeam(e.target.value)}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          >
                            <option value="" disabled>Select team...</option>
                            {availableTeams.map(t => <option key={t} value={t}>{t}</option>)}
                          </select>
                        </div>
                      )}
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <input type="radio" id="full" name="scope" checked={expandScope === "full_org"} onChange={() => setExpandScope("full_org")} />
                        <label htmlFor="full" className="font-medium flex items-center gap-2">
                          Deploy to Full Org
                          <Badge variant="outline" className="text-primary border-primary/30 bg-primary/10 text-[10px] h-4">Full Enforcement</Badge>
                        </label>
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setExpandDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleExpand} disabled={activateMutation.isPending || (expandScope === "multiple_teams" && !selectedTeam)}>
                      {activateMutation.isPending ? "Expanding..." : "Confirm Expansion"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Button variant="secondary" className="w-full" onClick={() => setLocation("/")}>
                Stay in current pilot
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
