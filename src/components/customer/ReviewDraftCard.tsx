"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { copyTextSyncFirst, copyTextToClipboard } from "@/lib/utils/clipboard";
import { validateGoogleReviewUrl } from "@/lib/validators/google-url";
import type { GenerationSource } from "@/types/domain";
import { Badge, Button, Card, CardContent, StatusBanner } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button";

export function ReviewDraftCard({
  restaurantName,
  googleReviewUrl,
  draftText,
  generationSource,
  regenerating,
  onChangeDraft,
  onRegenerate,
  onCopied,
  onOpenGoogleLink,
}: {
  restaurantName: string;
  googleReviewUrl: string;
  draftText: string;
  generationSource: GenerationSource | "instant" | null;
  regenerating: boolean;
  onChangeDraft: (nextText: string) => void;
  onRegenerate: () => void;
  onCopied?: () => void;
  onOpenGoogleLink?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [openedAfterCopy, setOpenedAfterCopy] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  const urlCheck = validateGoogleReviewUrl(googleReviewUrl);

  async function handleCopyStep() {
    setCopyError(null);
    const ok = await copyTextToClipboard(draftText);
    if (!ok) {
      setCopyError(
        "Automatic copy was blocked by this browser. Long-press the review box above and tap Copy.",
      );
      return;
    }

    setCopied(true);
    onCopied?.();
  }

  function handleCopyAndOpenGoogle() {
    setCopyError(null);
    if (draftText.trim() && !copied) {
      const ok = copyTextSyncFirst(draftText);
      if (ok) {
        setCopied(true);
        onCopied?.();
      } else {
        setCopyError(
          "Clipboard access was blocked — you can long-press your text above to copy before pasting on Google.",
        );
      }
    }
    setOpenedAfterCopy(true);
    onOpenGoogleLink?.();
  }

  return (
    <Card className="border-brand/40 shadow-sm">
      <CardContent className="p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-ink">
              Ready to Paste on Google
            </p>
            <p className="text-xs text-ink-muted">
              Edit freely, copy in 1 tap, then paste inside Google&apos;s review
              box.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={generationSource === "gemini" ? "brand" : "neutral"}>
              {generationSource === "gemini" ? "AI Polished" : "Instant Draft"}
            </Badge>
            <button
              type="button"
              disabled={regenerating}
              onClick={onRegenerate}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-soft cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              New Wording
            </button>
          </div>
        </div>

        <textarea
          rows={3}
          value={draftText}
          onChange={(e) => {
            setCopied(false);
            setOpenedAfterCopy(false);
            onChangeDraft(e.target.value);
          }}
          aria-label="Editable review draft"
          className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-brand focus:bg-surface focus:outline-none"
        />

        {copyError && <StatusBanner tone="warning">{copyError}</StatusBanner>}

        {/* Visual 3-Step Reminder so guests don't tap stars and forget to paste */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-canvas p-2 text-center text-[11px] border border-border-subtle">
          <div
            className={
              copied
                ? "rounded-lg bg-emerald-100/80 px-2 py-1.5 font-bold text-emerald-800"
                : "rounded-lg bg-surface px-2 py-1.5 font-semibold text-ink"
            }
          >
            {copied ? "1. Text Copied ✓" : "1. Tap Copy"}
          </div>
          <div className="rounded-lg bg-surface px-2 py-1.5 font-medium text-ink-muted">
            2. Pick Stars
          </div>
          <div className="rounded-lg bg-surface px-2 py-1.5 font-medium text-ink-muted">
            3. Hold &amp; Paste
          </div>
        </div>

        {copied && (
          <StatusBanner
            tone="success"
            title={
              openedAfterCopy
                ? "Google Opened — Now Hold & Paste"
                : "Review Text Copied to Clipboard!"
            }
          >
            Inside <strong>{restaurantName}</strong>&apos;s Google screen: pick
            your stars, then <strong>long-press the empty comment box</strong>{" "}
            and tap <strong>Paste</strong>.
          </StatusBanner>
        )}

        <div className="space-y-2">
          {/* Step 1 explicit Copy CTA (prevents blind jump before clipboard succeeds) */}
          <Button
            type="button"
            variant={copied ? "secondary" : "outline"}
            size="md"
            fullWidth
            disabled={!draftText.trim()}
            onClick={handleCopyStep}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                Step 1 Done: Text Copied — Tap Below to Open Google
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Step 1: Copy Review Text First
              </>
            )}
          </Button>

          {/* Primary Open Google CTA (also sync-copies if tapped directly) */}
          {urlCheck.valid ? (
            <a
              href={urlCheck.normalizedUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleCopyAndOpenGoogle}
              className={buttonClasses({
                variant: "primary",
                size: "lg",
                fullWidth: true,
              })}
            >
              <Copy className="h-4 w-4" />
              <span>
                {copied
                  ? "Step 2: Open Google Reviews & Paste"
                  : "Copy Review & Open Google Reviews"}
              </span>
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <StatusBanner tone="error">
              This restaurant&apos;s Google review link is not configured properly.
            </StatusBanner>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
