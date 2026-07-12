import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { 
  useListRollouts, 
} from "@workspace/api-client-react";
import { formatDistanceToNow } from "date-fns";
import { GitCommitHorizontal } from "lucide-react";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

function PolicyStageBadge({ stage }: { stage: string }) {
  if (stage === "Draft") {
    return <Badge variant="outline" className="text-muted-foreground border-muted-foreground/30">Draft</Badge>;
  }
  if (stage === "Piloting") {
    return <Badge variant="secondary" className="bg-primary/20 text-primary border-transparent">Piloting</Badge>;
  }
  if (stage === "Expanding") {
    return <Badge variant="secondary" className="bg-primary/30 text-primary border-transparent">Expanding</Badge>;
  }
  if (stage === "Full Enforcement") {
    return <Badge className="bg-primary hover:bg-primary text-primary-foreground border-transparent">Full Enforcement</Badge>;
  }
  return <Badge>{stage}</Badge>;
}

export default function Rollouts() {
  const [, setLocation] = useLocation();
  const { data: rollouts, isLoading } = useListRollouts();

  const handleRowClick = (policy: any) => {
    setLocation(`/policies/${policy.id}/expand`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Active Rollouts</h1>
        <p className="text-muted-foreground mt-1 text-sm">Policies currently in Piloting or Expanding stages.</p>
      </div>

      <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : rollouts && rollouts.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead className="w-[120px]">ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Cohort</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead className="text-right">Activated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rollouts.map(policy => (
                <TableRow 
                  key={policy.id} 
                  onClick={() => handleRowClick(policy)}
                  className="cursor-pointer group hover:bg-secondary/50 border-border/50"
                >
                  <TableCell className="font-mono text-xs text-muted-foreground">{policy.policyId}</TableCell>
                  <TableCell className="font-medium">{policy.name}</TableCell>
                  <TableCell>{policy.cohort}</TableCell>
                  <TableCell>
                    <PolicyStageBadge stage={policy.stage} />
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {policy.activatedAt ? formatDistanceToNow(new Date(policy.activatedAt), { addSuffix: true }) : "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="py-16 text-center flex flex-col items-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-secondary mb-4">
              <GitCommitHorizontal className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium">Nothing is currently rolling out</h3>
            <p className="text-muted-foreground mt-1 mb-6 max-w-md">
              There are no policies in the Piloting or Expanding stages right now.
            </p>
            <Link href="/" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-9 px-4 py-2 hover-elevate">
              Go to Policies
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
