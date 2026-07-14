import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function TourDoneModal({ open, onDone }: { open: boolean; onDone: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onDone(); }}>
      <DialogContent className="sm:max-w-sm text-center" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="text-center">That's the whole flow</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">Feel free to explore on your own.</p>
        <DialogFooter className="sm:justify-center">
          <Button onClick={onDone} className="hover-elevate">Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
