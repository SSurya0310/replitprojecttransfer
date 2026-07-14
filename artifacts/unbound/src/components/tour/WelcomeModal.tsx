import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function WelcomeModal({
  open,
  onSkip,
  onStart,
}: {
  open: boolean;
  onSkip: () => void;
  onStart: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onSkip(); }}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Policy Rollout Confidence</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground leading-relaxed">
          This is a concept prototype based on public research into Unbound's product. I
          don't have direct product access, so this represents my closest interpretation
          of the existing system, built from publicly available material. Layered on top
          is one proposed addition: a guided path that helps admins move a policy from
          Inactive to Active with greater confidence. A short guided tour is available
          below, or you're welcome to explore independently.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onSkip}>Skip Tour</Button>
          <Button onClick={onStart} className="hover-elevate">Start Tour</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
