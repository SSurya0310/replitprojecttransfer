import { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  useListPolicies, 
  useCreatePolicy, 
  getListPoliciesQueryKey, 
  PolicyType, 
  PolicyAction 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, Shield, ShieldAlert, Zap, Clock, Activity, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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

function PolicyActionBadge({ action }: { action: string }) {
  if (action === "Block") {
    return <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10">Block</Badge>;
  }
  if (action === "Warn") {
    return <Badge variant="outline" className="text-amber-500 border-amber-500/30 bg-amber-500/10">Warn</Badge>;
  }
  if (action === "Approve") {
    return <Badge variant="outline" className="text-emerald-500 border-emerald-500/30 bg-emerald-500/10">Approve</Badge>;
  }
  return <Badge variant="outline" className="text-muted-foreground border-muted-foreground/30">Audit</Badge>;
}

function NewPolicyDialog({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [name, setName] = useState("");
  const [type, setType] = useState<string>("MCP Tool");
  const [serverOrCommand, setServerOrCommand] = useState("");
  const [targetPattern, setTargetPattern] = useState("");
  const [action, setAction] = useState<string>("Audit");

  const createPolicy = useCreatePolicy({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPoliciesQueryKey() });
        toast({ title: "Policy created", description: "New policy started in Draft." });
        setOpen(false);
        // Reset form
        setName("");
        setType("MCP Tool");
        setServerOrCommand("");
        setTargetPattern("");
        setAction("Audit");
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message || "Failed to create policy", variant: "destructive" });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !serverOrCommand || !targetPattern) return;
    createPolicy.mutate({
      data: {
        name,
        type: type as any,
        serverOrCommand,
        targetPattern,
        action: action as any,
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create New Policy</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Policy Name</Label>
              <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Prevent API Key Leak" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="type">Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MCP Tool">MCP Tool</SelectItem>
                    <SelectItem value="Network">Network</SelectItem>
                    <SelectItem value="File Access">File Access</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="action">Action</Label>
                <Select value={action} onValueChange={setAction}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Audit">Audit</SelectItem>
                    <SelectItem value="Warn">Warn</SelectItem>
                    <SelectItem value="Approve">Approve</SelectItem>
                    <SelectItem value="Block">Block</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="serverOrCommand">Server or Command</Label>
              <Input id="serverOrCommand" value={serverOrCommand} onChange={e => setServerOrCommand(e.target.value)} placeholder="e.g. github-mcp" className="font-mono text-sm" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="targetPattern">Target Pattern</Label>
              <Input id="targetPattern" value={targetPattern} onChange={e => setTargetPattern(e.target.value)} placeholder="e.g. .env" className="font-mono text-sm" required />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createPolicy.isPending}>
              {createPolicy.isPending ? "Creating..." : "Create Policy"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Policies() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const { data: policies, isLoading } = useListPolicies();

  const filtered = policies?.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.policyId.toLowerCase().includes(search.toLowerCase()) ||
    p.serverOrCommand.toLowerCase().includes(search.toLowerCase())
  );

  const handleRowClick = (policy: any) => {
    if (policy.stage === "Draft") {
      setLocation(`/policies/${policy.id}/activate`);
    } else if (policy.stage === "Piloting" || policy.stage === "Expanding") {
      setLocation(`/policies/${policy.id}/expand`);
    } else {
      setLocation(`/policies/${policy.id}/review`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Policies</h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage agent action guards and monitor their lifecycle.</p>
        </div>
        <NewPolicyDialog>
          <Button className="hover-elevate">
            <Plus className="w-4 h-4 mr-2" />
            New Policy
          </Button>
        </NewPolicyDialog>
      </div>

      <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border flex items-center gap-4">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder="Search policies..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 bg-background/50 border-border/50" 
            />
          </div>
        </div>

        {isLoading ? (
          <div className="p-4 space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : filtered && filtered.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead className="w-[120px]">ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead className="text-right">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(policy => (
                <TableRow 
                  key={policy.id} 
                  onClick={() => handleRowClick(policy)}
                  className="cursor-pointer group hover:bg-secondary/50 border-border/50"
                >
                  <TableCell className="font-mono text-xs text-muted-foreground">{policy.policyId}</TableCell>
                  <TableCell className="font-medium">{policy.name}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-background/50 text-foreground/80 border border-border/50">
                        {policy.serverOrCommand}
                      </span>
                      <span className="text-muted-foreground text-sm">→</span>
                      <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-background/50 text-foreground/80 border border-border/50">
                        {policy.targetPattern}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell><PolicyActionBadge action={policy.action} /></TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <PolicyStageBadge stage={policy.stage} />
                      {policy.cohort && (
                        <span className="text-[10px] text-muted-foreground">{policy.cohort}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {formatDistanceToNow(new Date(policy.updatedAt), { addSuffix: true })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="py-12 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-secondary mb-4">
              <Shield className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium">No policies found</h3>
            <p className="text-muted-foreground mt-1 mb-4">Get started by creating a new policy.</p>
            <NewPolicyDialog>
              <Button variant="outline">Create Policy</Button>
            </NewPolicyDialog>
          </div>
        )}
      </div>
    </div>
  );
}
