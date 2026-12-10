"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Info,
  RefreshCw,
} from "lucide-react";
import { copyTextToClipboard } from "@/lib/utils/clipboard";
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
  generationSource: GenerationSource | null;
  regenerating: boolean;
  onChangeDraft: (nextText: string) => void;
  onRegenerate: () => void;
  onCopied?: () => void;
  onOpenGoogleLink?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  const urlCheck = validateGoogleReviewUrl(googleReviewUrl);

  async function handleCopy() {
    setCopyError(null);
    const ok = await copyTextToClipboard(draftText);
    if (!ok) {
      setCopyError(
        "Automatic copy was blocked by this browser. Please long-press the text above and tap Copy.",
      );
      return;
    }

    setCopied(true);
    onCopied?.();
    window.setTimeout(() => setCopied(false), 3500);
  }

  return (
    <Card className="border-brand/35 shadow-sm">
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-ink">
              Step 4: Edit, Copy & Submit on Google
            </p>
            <p className="text-xs text-ink-muted">
              Make any edits so the review reflects your own visit.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {generationSource && (
              <Badge variant={generationSource === "gemini" ? "brand" : "neutral"}>
                {generationSource === "gemini" ? "Gemini Draft" : "Quick Template"}
              </Badge>
            )}
            <button
              type="button"
              disabled={regenerating}
              onClick={onRegenerate}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-soft cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </button>
          </div>
        </div>

        <textarea
          rows={4}
          value={draftText}
          onChange={(e) => {
            setCopied(false);
            onChangeDraft(e.target.value);
          }}
          aria-label="Editable review draft"
          className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-3 text-sm leading-relaxed text-ink focus:border-brand focus:bg-surface focus:outline-none"
        />

        {copyError && <StatusBanner tone="warning">{copyError}</StatusBanner>}

        {/* Copy + Open Google Reviews Actions */}
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Button
            type="button"
            variant={copied ? "secondary" : "outline"}
            size="lg"
            fullWidth
            disabled={!draftText.trim()}
            onClick={handleCopy}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                Review Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Review
              </>
            )}
          </Button>

          {urlCheck.valid ? (
            <a
              href={urlCheck.normalizedUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onOpenGoogleLink?.()}
              className={buttonClasses({
                variant: "primary",
                size: "lg",
                fullWidth: true,
              })}
            >
              Open Google Reviews
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <StatusBanner tone="error">
              This restaurant&apos;s Google review link is not configured properly.
            </StatusBanner>
          )}
        </div>

        {/* Clear Manual Paste Guidance (Google Policy Compliant) */}
        <div className="flex items-start gap-2.5 rounded-xl bg-canvas p-3.5 text-xs text-ink-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
          <p>
            <strong>How to submit:</strong> Copy your review, tap{" "}
            <strong>Open Google Reviews</strong>, and paste it into{" "}
            <strong>{restaurantName}</strong>&apos;s Google review box before
            voluntarily submitting. Google requires you to paste and submit
            your review directly.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
