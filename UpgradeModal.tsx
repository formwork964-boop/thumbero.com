import { DAILY_FREE } from "@/lib/credits-store";

export function UpgradeModal({
  open,
  onClose,
  reason,
  needed,
  available,
}: {
  open: boolean;
  onClose: () => void;
  reason?: string;
  needed?: number;
  available?: number;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-background/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="glass rounded-3xl p-8 max-w-md w-full glow-neon"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-xs uppercase font-bold tracking-widest text-primary mb-2">Out of credits</div>
        <h2 className="font-display font-black text-2xl mb-3">You're out of free credits</h2>
        <p className="text-sm text-muted-foreground mb-1">
          {reason || `This generation needs ${needed ?? 1} credit${(needed ?? 1) > 1 ? "s" : ""} but you have ${available ?? 0}.`}
        </p>
        <p className="text-sm text-muted-foreground mb-6">
          Your free quota refills to {DAILY_FREE} credits every 24 hours. Upgrade for unlimited generation, higher quality, and priority queues.
        </p>
        <div className="space-y-2 mb-6">
          {[
            { name: "Creator", price: "$19/mo", credits: "500 credits/mo" },
            { name: "Pro", price: "$49/mo", credits: "2,000 credits + HD" },
            { name: "Studio", price: "$99/mo", credits: "Unlimited + team seats" },
          ].map((p) => (
            <div key={p.name} className="flex items-center justify-between glass rounded-xl px-4 py-3">
              <div>
                <div className="font-semibold text-sm">{p.name}</div>
                <div className="text-xs text-muted-foreground">{p.credits}</div>
              </div>
              <div className="text-sm font-bold">{p.price}</div>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 glass rounded-xl px-4 py-3 text-sm font-semibold"
          >
            Maybe later
          </button>
          <a
            href="#pricing"
            onClick={onClose}
            className="flex-1 text-center bg-gradient-primary text-primary-foreground rounded-xl px-4 py-3 text-sm font-bold hover:scale-[1.02] transition"
          >
            See plans
          </a>
        </div>
      </div>
    </div>
  );
}
