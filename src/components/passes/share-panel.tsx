"use client";

import { Check, Copy, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { ShareData } from "@/lib/passes/share-data";

/** Shown once, right after a link is made: the only time the link exists outside the visitor's phone. */
export function SharePanel({ share }: { share: ShareData }) {
  const t = useTranslations("passes.share");
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(share.url);
      setCopied(true);
    } catch {
      // Clipboard blocked (old browser or not HTTPS): let the person copy by hand.
      window.prompt(t("copy"), share.url);
    }
  }

  return (
    <div className="space-y-4" data-testid="share-panel">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- inline data: URL, nothing to optimize */}
      <img src={share.qr} alt="" className="mx-auto size-48 rounded-lg border bg-white" />
      <p className="text-center">
        <span className="block text-sm text-muted-foreground">{t("code")}</span>
        <span className="font-mono text-3xl font-bold tracking-[0.3em]" dir="ltr">
          {share.code}
        </span>
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button asChild>
          <a href={share.whatsApp} target="_blank" rel="noopener noreferrer">
            <MessageCircle data-icon="inline-start" />
            {t("whatsApp")}
          </a>
        </Button>
        <Button variant="outline" onClick={copy}>
          {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
          {copied ? t("copied") : t("copy")}
        </Button>
      </div>
    </div>
  );
}
