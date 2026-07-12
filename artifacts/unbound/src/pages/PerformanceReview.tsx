import { useLocation, useParams } from "wouter";
import { 
  useGetPolicy, 
  useGetPolicyResults, 
  useRevertPolicy,
  getGetPolicyQueryKey,
  getGetPolicyResultsQueryKey,
  getListPoliciesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ShieldCheck, BarChart, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

export default function PerformanceReview() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: policy, isLoading: isPolicyLoading } = useGetPolicy(id, { query: { enabled: !!id, queryKey: getGetPolicyQueryKey(id) } });
  const { data: results, isLoading: isResultsLoading } = useGetPolicyResults(id, { query: { enabled: !!id, queryKey: getGetPolicyResultsQueryKey(id) } });
  
  const revertMutation = useRevertPolicy();

  if (isPolicyLoading || isResultsLoading) {
    return <div className="p-8 space-y-4"><Skeleton className="h-8 w-1/3"/><Skeleton className="h-64 w-full"/></div>;
  }

  if (!policy || policy.stage !== "Full Enforcement") {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold">Policy is not in Full Enforcement</h2>
        <Button className="mt-4" onClick={() => setLocation("/")}>Back to Policies</Button>
      </div>
    );
  }

  const handleRevert = () => {
    if (!confirm("Are you sure you want to revert this policy to Draft? All enforcement will stop across the entire organization.")) return;
    
    revertMutation.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPolicyQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListPoliciesQueryKey() });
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
              <Badge className="bg-primary hover:bg-primary text-primary-foreground border-transparent h-5 px-1.5">{policy.stage}</Badge>
              {policy.cohort && <Badge variant="outline" className="h-5 px-1.5">{policy.cohort}</Badge>}
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{policy.name}</h1>
          </div>
        </div>
        <Button variant="outline" className="text-destructive hover:bg-destructive/10 hover:text-destructive border-border" onClick={handleRevert} disabled={revertMutation.isPending}>
          <ShieldAlert className="w-4 h-4 mr-2" />
          Revert to Audit
        </Button>
      </div>

      <div className="bg-card border border-border rounded-lg p-8 shadow-sm">
        <div className="flex items-center justify-between mb-8 border-b border-border pb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-medium">Full Organization Protection Active</h2>
              <p className="text-muted-foreground text-sm mt-1">
                Protecting all teams since {results?.activatedAt ? formatDistanceToNow(new Date(results.activatedAt), { addSuffix: true }) : "recently"}.
              </p>
            </div>
          </div>
        </div>

        <h3 className="text-lg font-medium mb-6 flex items-center gap-2">
          <BarChart className="w-5 h-5 text-primary" /> Enforcement Metrics
        </h3>
        
        <div className="grid grid-cols-4 gap-6 mb-8">
          <div className="p-5 bg-background/50 border border-border/50 rounded-lg text-center">
            <div className="text-3xl font-light mb-1">{results?.developersAffected?.toLocaleString() ?? "—"}</div>
            <div className="text-sm text-muted-foreground">Devs Protected</div>
          </div>
          <div className="p-5 bg-background/50 border border-border/50 rounded-lg text-center">
            <div className="text-3xl font-light mb-1">{results?.policyMatches?.toLocaleString() ?? "—"}</div>
            <div className="text-sm text-muted-foreground">Total Scans</div>
          </div>
          <div className="p-5 bg-background/50 border border-border/50 rounded-lg text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-destructive/5" />
            <div className="relative text-3xl font-light text-destructive mb-1">{results?.blocks?.toLocaleString() ?? "—"}</div>
            <div className="relative text-sm text-muted-foreground">Actions Blocked</div>
          </div>
          <div className="p-5 bg-background/50 border border-border/50 rounded-lg text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-amber-500/5" />
            <div className="relative text-3xl font-light text-amber-500 mb-1">{results?.falsePositives?.toLocaleString() ?? "—"}</div>
            <div className="relative text-sm text-muted-foreground">False Positives</div>
          </div>
        </div>

        <div className="bg-secondary/30 rounded-lg p-6 border border-border/50 text-center max-w-2xl mx-auto">
          <p className="text-muted-foreground">
            This policy is operating in steady state. No further rollout actions are required.
            If the false positive rate spikes, you can revert it to Audit mode to investigate.
          </p>
        </div>
      </div>
    </div>
  );
}
