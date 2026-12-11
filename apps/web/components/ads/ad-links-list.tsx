import { Pill } from "@/components/common/pill";
import { SubmitButton } from "@/components/common/submit-button";
import { STATUS_TONE } from "@/components/common/tone";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { AdLink } from "@/lib/data/ad-detail";
import type { FormAction } from "@/lib/forms";
import { AtSign, Hand, Hash, Image, type LucideIcon, Unlink } from "lucide-react";

const METHOD_ICON: Record<AdLink["method"], LucideIcon> = {
  handle: AtSign,
  ad_id: Hash,
  creative_id: Image,
  manual: Hand,
};

const METHOD_LABEL: Record<AdLink["method"], string> = {
  handle: "Handle",
  ad_id: "Ad ID",
  creative_id: "Creative ID",
  manual: "Manual",
};

function MethodIcon({ method }: { method: AdLink["method"] }) {
  const Icon = METHOD_ICON[method];
  return <Icon aria-hidden className="size-3" />;
}

/** Assets an ad is linked to, with how each link was made and an unlink button that asks first. */
export function AdLinksList({
  adId,
  links,
  unlinkAction,
}: {
  adId: string;
  links: AdLink[];
  unlinkAction: FormAction;
}) {
  if (links.length === 0) return <p className="text-sm text-muted-foreground">Not linked to any asset yet.</p>;
  return (
    <ul className="divide-y divide-border/70 surface">
      {links.map((link) => (
        <li key={link.assetId} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="space-y-1">
            <p className="font-medium">{link.assetName}</p>
            <p className="flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
              {link.creatorName ?? "No creator"} · <MethodIcon method={link.method} /> {METHOD_LABEL[link.method]} ·{" "}
              {Math.round(link.confidence * 100)}% match · term ends {link.termEnd ?? "unknown"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Pill tone={STATUS_TONE[link.status]}>{link.status}</Pill>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Unlink aria-hidden />
                  Unlink
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Unlink {link.assetName}?</DialogTitle>
                  <DialogDescription>
                    This ad will no longer be checked against {link.assetName}&apos;s usage rights. You can link it
                    again at any time.
                  </DialogDescription>
                </DialogHeader>
                <form action={unlinkAction}>
                  <input type="hidden" name="adId" value={adId} />
                  <input type="hidden" name="assetId" value={link.assetId} />
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button type="button" variant="outline">
                        Cancel
                      </Button>
                    </DialogClose>
                    <SubmitButton variant="destructive" pendingLabel="Unlinking">
                      Unlink
                    </SubmitButton>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </li>
      ))}
    </ul>
  );
}
