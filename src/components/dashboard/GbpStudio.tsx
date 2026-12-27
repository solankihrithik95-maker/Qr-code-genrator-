"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Megaphone,
  MessageSquareQuote,
  PlugZap,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { copyTextToClipboard } from "@/lib/utils/clipboard";
import { cn } from "@/lib/utils/cn";
import {
  POST_CTAS,
  POST_CTA_LABELS,
  POST_TOPICS,
  POST_TOPIC_LABELS,
  REPLY_TONES,
  REPLY_TONE_LABELS,
  type GbpPostCta,
  type GbpPostTopic,
  type ReplyTone,
} from "@/lib/validators/gbp";
import {
  LANGUAGE_LABELS,
  REVIEW_LANGUAGES,
  type Restaurant,
  type ReviewLanguage,
} from "@/types/domain";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  StatusBanner,
} from "@/components/ui";

export interface SavedReplyDraftItem {
  id: string;
  customer_review: string;
  rating: number;
  tone: ReplyTone;
  language: ReviewLanguage;
  reply_text: string;
  created_at: string;
}

export interface ScheduledGbpPostItem {
  id: string;
  topic_type: GbpPostTopic;
  headline: string;
  summary: string;
  photo_idea: string | null;
  cta_type: GbpPostCta;
  language: ReviewLanguage;
  scheduled_for: string | null;
  status: "draft" | "scheduled" | "published";
  created_at: string;
}

type StudioTab = "replies" | "posts" | "connect";

export function GbpStudio({
  restaurant,
  dishNames,
  initialReplies,
  initialPosts,
  schemaReady,
  ownerAiEnabled = false,
  appOrigin,
}: {
  restaurant: Restaurant;
  dishNames: string[];
  initialReplies: SavedReplyDraftItem[];
  initialPosts: ScheduledGbpPostItem[];
  schemaReady: boolean;
  ownerAiEnabled?: boolean;
  appOrigin: string;
}) {
  const [activeTab, setActiveTab] = useState<StudioTab>("replies");

  // Reply Generator state
  const [customerReview, setCustomerReview] = useState("");
  const [rating, setRating] = useState(5);
  const [replyTone, setReplyTone] = useState<ReplyTone>("seo");
  const [replyLanguage, setReplyLanguage] = useState<ReviewLanguage>(
    restaurant.default_language,
  );
  const [generatingReply, setGeneratingReply] = useState(false);
  const [generatedReply, setGeneratedReply] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);
  const [copiedReplyId, setCopiedReplyId] = useState<string | null>(null);
  const [savedReplies, setSavedReplies] =
    useState<SavedReplyDraftItem[]>(initialReplies);

  // Post Scheduler state
  const [topicType, setTopicType] = useState<GbpPostTopic>("STANDARD");
  const [ctaType, setCtaType] = useState<GbpPostCta>("ORDER");
  const [featuredDish, setFeaturedDish] = useState(dishNames[0] ?? "");
  const [promoAngle, setPromoAngle] = useState("");
  const [postLanguage, setPostLanguage] = useState<ReviewLanguage>(
    restaurant.default_language,
  );
  const [scheduledFor, setScheduledFor] = useState("");
  const [generatingPost, setGeneratingPost] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [latestPost, setLatestPost] = useState<{
    headline: string;
    summary: string;
    photoIdea: string;
    ctaType: GbpPostCta;
  } | null>(null);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [scheduledPosts, setScheduledPosts] =
    useState<ScheduledGbpPostItem[]>(initialPosts);

  async function handleGenerateReply() {
    setReplyError(null);
    if (customerReview.trim().length < 2) {
      setReplyError("Paste a customer's Google review first.");
      return;
    }

    setGeneratingReply(true);
    try {
      const res = await fetch("/api/dashboard/gbp/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerReview,
          rating,
          tone: replyTone,
          language: replyLanguage,
        }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        replyText?: string;
        savedId?: string | null;
        error?: string;
      };

      if (!res.ok || !payload.ok || !payload.replyText) {
        setReplyError(payload.error ?? "Unable to draft reply right now.");
        return;
      }

      setGeneratedReply(payload.replyText);
      if (payload.savedId) {
        setSavedReplies((prev) => [
          {
            id: payload.savedId!,
            customer_review: customerReview.trim(),
            rating,
            tone: replyTone,
            language: replyLanguage,
            reply_text: payload.replyText!,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    } catch {
      setReplyError("Network error while drafting reply.");
    } finally {
      setGeneratingReply(false);
    }
  }

  async function handleGeneratePost() {
    setPostError(null);
    setGeneratingPost(true);

    try {
      const res = await fetch("/api/dashboard/gbp/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicType,
          ctaType,
          featuredDish,
          promoAngle,
          language: postLanguage,
          scheduledFor: scheduledFor || undefined,
          saveToQueue: true,
        }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        post?: {
          headline: string;
          summary: string;
          photoIdea: string;
          ctaType: GbpPostCta;
        };
        savedRecord?: ScheduledGbpPostItem | null;
        error?: string;
      };

      if (!res.ok || !payload.ok || !payload.post) {
        setPostError(payload.error ?? "Unable to generate Google post.");
        return;
      }

      setLatestPost(payload.post);
      if (payload.savedRecord) {
        setScheduledPosts((prev) => [payload.savedRecord!, ...prev]);
      }
    } catch {
      setPostError("Network error while creating post.");
    } finally {
      setGeneratingPost(false);
    }
  }

  async function handleMarkPostStatus(
    id: string,
    status: "draft" | "scheduled" | "published",
  ) {
    const res = await fetch("/api/dashboard/gbp/post", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setScheduledPosts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
    }
  }

  async function handleDeletePost(id: string) {
    const res = await fetch(`/api/dashboard/gbp/post?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setScheduledPosts((prev) => prev.filter((item) => item.id !== id));
    }
  }

  async function handleCopy(text: string, marker: string, kind: "reply" | "post") {
    const ok = await copyTextToClipboard(text);
    if (!ok) return;
    if (kind === "reply") {
      setCopiedReplyId(marker);
      window.setTimeout(() => setCopiedReplyId(null), 2500);
    } else {
      setCopiedPostId(marker);
      window.setTimeout(() => setCopiedPostId(null), 2500);
    }
  }

  return (
    <div className="space-y-6">
      {!schemaReady && (
        <StatusBanner tone="info" title="Draft-Only Mode (Optional Migration 005 Not Installed)">
          Review replies and Google post drafts generate right away for
          copy-and-paste, but history and schedule saving are{" "}
          <strong>not saved to your database</strong> unless optional migration{" "}
          <code>supabase/migrations/005_gbp_studio.sql</code> is later reviewed
          and enabled.
        </StatusBanner>
      )}

      {!ownerAiEnabled && (
        <StatusBanner tone="info" title="Local Template Mode Active">
          Third-party Gemini AI calls are disabled by default so pasted customer
          reviews stay strictly on your own server.
        </StatusBanner>
      )}

      {/* Mode Switcher Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-border-subtle bg-surface p-2">
        <button
          type="button"
          onClick={() => setActiveTab("replies")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
            activeTab === "replies"
              ? "bg-brand text-white shadow-xs"
              : "text-ink-muted hover:bg-surface-muted hover:text-ink",
          )}
        >
          <MessageSquareQuote className="h-4 w-4" />
          AI Review Replies
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("posts")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
            activeTab === "posts"
              ? "bg-brand text-white shadow-xs"
              : "text-ink-muted hover:bg-surface-muted hover:text-ink",
          )}
        >
          <Megaphone className="h-4 w-4" />
          Google Post Scheduler
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("connect")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
            activeTab === "connect"
              ? "bg-ink text-white shadow-xs"
              : "text-ink-muted hover:bg-surface-muted hover:text-ink",
          )}
        >
          <PlugZap className="h-4 w-4" />
          Auto-Sync &amp; API Setup
        </button>
      </div>

      {/* TAB 1: AI REVIEW REPLIES */}
      {activeTab === "replies" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Generate Owner Reply</CardTitle>
              <CardDescription>
                Paste a Google review to craft a local-SEO or calm service
                recovery reply grounded in <strong>{restaurant.name}</strong>
                &apos;s menu.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {replyError && (
                <StatusBanner tone="error">{replyError}</StatusBanner>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="gbp_customer_review"
                  className="text-sm font-medium text-ink"
                >
                  Customer Google Review Text
                </label>
                <textarea
                  id="gbp_customer_review"
                  rows={3}
                  maxLength={1000}
                  value={customerReview}
                  onChange={(e) => setCustomerReview(e.target.value)}
                  placeholder="Paste what the customer wrote on Google Maps..."
                  className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Star Rating
                </p>
                <div className="flex flex-wrap gap-2">
                  {[5, 4, 3, 2, 1].map((stars) => (
                    <button
                      key={stars}
                      type="button"
                      onClick={() => {
                        setRating(stars);
                        if (stars <= 3) setReplyTone("recovery");
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer",
                        rating === stars
                          ? "border-brand bg-brand text-white"
                          : "border-border-strong bg-canvas text-ink hover:bg-surface-muted",
                      )}
                    >
                      <span>{stars}</span>
                      <Star className="h-3.5 w-3.5 fill-current" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Reply Tone
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {REPLY_TONES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setReplyTone(t)}
                      className={cn(
                        "rounded-xl border p-2.5 text-left transition-colors cursor-pointer",
                        replyTone === t
                          ? "border-ink bg-ink text-white"
                          : "border-border-strong bg-surface text-ink hover:bg-surface-muted",
                      )}
                    >
                      <p className="text-xs font-semibold">
                        {REPLY_TONE_LABELS[t].label}
                      </p>
                      <p
                        className={cn(
                          "text-[10px]",
                          replyTone === t ? "text-white/80" : "text-ink-subtle",
                        )}
                      >
                        {REPLY_TONE_LABELS[t].hint}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Language
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {REVIEW_LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setReplyLanguage(lang)}
                      className={cn(
                        "rounded-xl border py-2 text-xs font-semibold cursor-pointer",
                        replyLanguage === lang
                          ? "border-brand bg-brand text-white"
                          : "border-border-strong bg-surface text-ink hover:bg-surface-muted",
                      )}
                    >
                      {LANGUAGE_LABELS[lang]}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                type="button"
                size="lg"
                fullWidth
                loading={generatingReply}
                onClick={handleGenerateReply}
              >
                <Sparkles className="h-4 w-4" />
                Generate Reply Draft
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-6 lg:col-span-6">
            <Card>
              <CardHeader>
                <CardTitle>Ready-to-Paste Reply</CardTitle>
                <CardDescription>
                  Edit if needed, copy in one tap, and paste into Google Maps.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {generatedReply ? (
                  <>
                    <textarea
                      rows={5}
                      value={generatedReply}
                      onChange={(e) => setGeneratedReply(e.target.value)}
                      className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-brand focus:bg-surface focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        onClick={() =>
                          handleCopy(generatedReply, "current", "reply")
                        }
                      >
                        {copiedReplyId === "current" ? (
                          <>
                            <Check className="h-4 w-4" />
                            Copied Reply
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" />
                            Copy Reply
                          </>
                        )}
                      </Button>
                      <a
                        href={restaurant.google_review_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted"
                      >
                        Open Google Listing
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </>
                ) : (
                  <EmptyState
                    icon={<MessageSquareQuote className="h-5 w-5" />}
                    title="No reply generated yet"
                    description="Paste a Google review on the left to create a tailored reply in seconds."
                  />
                )}
              </CardContent>
            </Card>

            {savedReplies.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Recent Saved Replies</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {savedReplies.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-border-subtle bg-canvas p-3 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="neutral">{item.rating}★</Badge>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(item.reply_text, item.id, "reply")
                          }
                          className="inline-flex items-center gap-1 font-semibold text-brand hover:underline cursor-pointer"
                        >
                          {copiedReplyId === item.id ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <p className="line-clamp-2 text-ink-muted">
                        &ldquo;{item.customer_review}&rdquo;
                      </p>
                      <p className="text-ink">{item.reply_text}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: GOOGLE POST SCHEDULER */}
      {activeTab === "posts" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Create &amp; Schedule Google Post</CardTitle>
              <CardDescription>
                Generate keyword-rich <em>What&apos;s New</em>, <em>Offer</em>,
                or <em>Event</em> updates using your menu items.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {postError && <StatusBanner tone="error">{postError}</StatusBanner>}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Post Type
                  </label>
                  <select
                    value={topicType}
                    onChange={(e) => setTopicType(e.target.value as GbpPostTopic)}
                    className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                  >
                    {POST_TOPICS.map((topic) => (
                      <option key={topic} value={topic}>
                        {POST_TOPIC_LABELS[topic]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    CTA Button
                  </label>
                  <select
                    value={ctaType}
                    onChange={(e) => setCtaType(e.target.value as GbpPostCta)}
                    className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                  >
                    {POST_CTAS.map((cta) => (
                      <option key={cta} value={cta}>
                        {POST_CTA_LABELS[cta]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Input
                label="Featured Dish or Item"
                value={featuredDish}
                onChange={(e) => setFeaturedDish(e.target.value)}
                placeholder="e.g., Masala Dosa or Pizza Momo"
              />

              {dishNames.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {dishNames.slice(0, 6).map((dish) => (
                    <button
                      key={dish}
                      type="button"
                      onClick={() => setFeaturedDish(dish)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer",
                        featuredDish === dish
                          ? "border-brand bg-brand-soft text-brand"
                          : "border-border-subtle bg-canvas text-ink-muted hover:text-ink",
                      )}
                    >
                      {dish}
                    </button>
                  ))}
                </div>
              )}

              <Input
                label="Offer / Timing / Special Note (optional)"
                value={promoAngle}
                onChange={(e) => setPromoAngle(e.target.value)}
                placeholder="e.g., Open until 12 AM • Dine-in & Takeaway"
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Language
                  </label>
                  <select
                    value={postLanguage}
                    onChange={(e) =>
                      setPostLanguage(e.target.value as ReviewLanguage)
                    }
                    className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                  >
                    {REVIEW_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {LANGUAGE_LABELS[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Schedule Date/Time (optional)"
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                />
              </div>

              <Button
                type="button"
                size="lg"
                fullWidth
                loading={generatingPost}
                onClick={handleGeneratePost}
              >
                <Calendar className="h-4 w-4" />
                {schemaReady
                  ? "Generate & Save Post Draft"
                  : "Generate Post Draft (Not Saved)"}
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-6 lg:col-span-6">
            {latestPost && (
              <Card className="border-brand/40">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      {latestPost.headline}
                    </CardTitle>
                    <Badge variant="brand">
                      {POST_CTA_LABELS[latestPost.ctaType]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p className="text-ink leading-relaxed">{latestPost.summary}</p>
                  <p className="rounded-xl bg-canvas p-3 text-xs text-ink-muted">
                    <strong>Photo tip:</strong> {latestPost.photoIdea}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      handleCopy(
                        `${latestPost.headline}\n\n${latestPost.summary}`,
                        "latest-post",
                        "post",
                      )
                    }
                  >
                    {copiedPostId === "latest-post" ? (
                      <>
                        <Check className="h-4 w-4" />
                        Copied Post
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy Post Text
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Manual Post Planner Queue</CardTitle>
                <CardDescription>
                  Manual checklist only: copy ready drafts and paste them in
                  Google Business Profile yourself. Live auto-publishing is not
                  active until Google OAuth approval and explicit consent.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {scheduledPosts.length === 0 ? (
                  <EmptyState
                    icon={<Megaphone className="h-5 w-5" />}
                    title="No scheduled posts yet"
                    description="Create a What's New, Offer, or Event post on the left to build your weekly calendar."
                  />
                ) : (
                  <div className="space-y-3">
                    {scheduledPosts.map((post) => (
                      <div
                        key={post.id}
                        className="rounded-xl border border-border-subtle bg-canvas p-3.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="neutral">
                              {POST_TOPIC_LABELS[post.topic_type]}
                            </Badge>
                            <Badge
                              variant={
                                post.status === "published"
                                  ? "success"
                                  : post.status === "scheduled"
                                    ? "brand"
                                    : "neutral"
                              }
                            >
                              {post.status}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(
                                  `${post.headline}\n\n${post.summary}`,
                                  post.id,
                                  "post",
                                )
                              }
                              className="font-semibold text-brand hover:underline cursor-pointer"
                            >
                              {copiedPostId === post.id ? "Copied" : "Copy"}
                            </button>
                            {post.status !== "published" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleMarkPostStatus(post.id, "published")
                                }
                                className="font-semibold text-emerald-700 hover:underline cursor-pointer"
                              >
                                Mark Posted Manually
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label="Delete post"
                              onClick={() => handleDeletePost(post.id)}
                              className="text-ink-subtle hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm font-semibold text-ink">
                          {post.headline}
                        </p>
                        <p className="text-xs text-ink-muted leading-relaxed">
                          {post.summary}
                        </p>
                        {post.scheduled_for && (
                          <p className="inline-flex items-center gap-1 text-[11px] text-ink-subtle">
                            <Clock className="h-3 w-3" />
                            {new Date(post.scheduled_for).toLocaleString()}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: GOOGLE API & OAUTH READINESS CHECKLIST */}
      {activeTab === "connect" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>24/7 Google Automation Modules</CardTitle>
              <CardDescription>
                Current status of direct Google Business Profile automation for{" "}
                <strong>{restaurant.name}</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  name: "AI Review Reply Co-Pilot & GBP Post Builder",
                  status: "Live Today",
                  done: true,
                },
                {
                  name: "Privacy Policy (/privacy) & Terms (/terms) for Google OAuth",
                  status: "Live Today",
                  done: true,
                },
                {
                  name: "Google Business Profile OAuth (business.manage)",
                  status: "Waiting Google Basic API Approval",
                  done: false,
                },
                {
                  name: "24/7 Cron Auto-Reply & Auto-Post Publishing (v4)",
                  status: "Phase 2 After OAuth Approval",
                  done: false,
                },
                {
                  name: "Maps Views, Call Clicks & Directions Sync (Performance v1)",
                  status: "Phase 2 After OAuth Approval",
                  done: false,
                },
              ].map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                    )}
                    <span className="text-sm font-medium text-ink">
                      {item.name}
                    </span>
                  </div>
                  <Badge variant={item.done ? "success" : "neutral"}>
                    {item.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Google API Approval Checklist (Free ₹0)</CardTitle>
              <CardDescription>
                Follow these 4 steps using your verified 60+ day Google Business
                Profile to unlock 300 QPM direct API publishing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-ink-muted">
              <div className="rounded-xl bg-canvas p-3.5 border border-border-subtle">
                <p className="font-semibold text-ink">
                  1. Add Website &amp; Phone on Your 60+ Day Verified GBP
                </p>
                <p className="mt-1 text-xs">
                  Google requires a website link on the qualifying GBP (such as{" "}
                  <code>{`${appOrigin}/r/${restaurant.slug}`}</code> or your
                  agency site).
                </p>
              </div>
              <div className="rounded-xl bg-canvas p-3.5 border border-border-subtle">
                <p className="font-semibold text-ink">
                  2. Enable GBP APIs &amp; Apply for Basic Access
                </p>
                <p className="mt-1 text-xs">
                  Submit Google&apos;s Business Profile APIs Access Request Form
                  using the exact Gmail listed as Owner/Manager of that GBP.
                </p>
              </div>
              <div className="rounded-xl bg-canvas p-3.5 border border-border-subtle">
                <p className="font-semibold text-ink">
                  3. Verify OAuth Consent Screen URLs Ready
                </p>
                <p className="mt-1 text-xs">
                  Use{" "}
                  <Link href="/privacy" className="text-brand underline">
                    /privacy
                  </Link>{" "}
                  and{" "}
                  <Link href="/terms" className="text-brand underline">
                    /terms
                  </Link>{" "}
                  in Google Cloud Console when submitting{" "}
                  <code>business.manage</code> (Sensitive scope — no paid CASA
                  security audit required).
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
