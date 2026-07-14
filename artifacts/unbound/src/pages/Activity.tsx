import { useListActivity } from "@workspace/api-client-react";
import { formatDistanceToNow } from "date-fns";
import { Activity as ActivityIcon } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

export default function Activity() {
  const { data: activity, isLoading } = useListActivity();

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Activity Log</h1>
        <p className="text-muted-foreground mt-1 text-sm">Chronological history of all policy changes.</p>
      </div>

      <div className="bg-card border border-border rounded-lg shadow-sm">
        {isLoading ? (
          <div className="p-4 space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : activity && activity.length > 0 ? (
          <div className="divide-y divide-border/50">
            {activity.map((entry, i) => (
              <div key={entry.id} data-tour={i === 0 ? "activity-newest-entry" : undefined} className="p-4 hover:bg-secondary/30 transition-colors flex items-start gap-4">
                <div className="mt-1 flex-shrink-0">
                  <div className="w-2 h-2 rounded-full bg-primary/80" />
                </div>
                <div className="flex-1 space-y-1">
                  <p className="text-sm leading-relaxed">
                    <span className="font-medium text-foreground">{entry.policyName}</span>{" "}
                    <span className="text-muted-foreground">({entry.policyIdentifier})</span>{" "}
                    moved{" "}
                    <span className="font-medium text-foreground">{entry.fromStage}</span>
                    {" → "}
                    <span className="font-medium text-foreground">{entry.toStage}</span>
                    {entry.cohort && (
                      <>
                        {" for "}
                        <span className="font-medium text-foreground">{entry.cohort}</span>
                      </>
                    )}
                  </p>
                  {entry.description && entry.description !== "Stage changed" && (
                    <p className="text-sm text-muted-foreground">{entry.description}</p>
                  )}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1">
                    <span>{formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}</span>
                    <span>•</span>
                    <span>{entry.actor}</span>
                    <span>•</span>
                    <Link href={`/policies/${entry.policyDbId}/review`} className="text-primary hover:underline">
                      View Policy
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-16 text-center flex flex-col items-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-secondary mb-4">
              <ActivityIcon className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium">No activity yet</h3>
            <p className="text-muted-foreground mt-1 mb-6">
              Changes to policies will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
