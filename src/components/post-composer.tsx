"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  formatDateTimeInIST,
  getDefaultIstScheduleInputs,
  istDateTimeToUtcIso,
} from "@/lib/ist";
import {
  deletePostMedia,
  uploadPostMedia,
  type UploadedMediaResult,
} from "@/lib/storage";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ConnectedAccountPublic, SocialPlatform } from "@/types/database";

interface PublishTargetResult {
  targetId: string;
  accountId: string;
  accountName: string;
  platform: SocialPlatform;
  status: "published" | "failed";
  externalPostId: string | null;
  errorMessage: string | null;
}

interface PostComposerProps {
  userId: string;
  accounts: ConnectedAccountPublic[];
}

export function PostComposer({ userId, accounts }: PostComposerProps) {
  const router = useRouter();
  const defaultIst = getDefaultIstScheduleInputs(15);

  const [selectedIds, setSelectedIds] = useState<string[]>(
    accounts.map((a) => a.id)
  );
  const [caption, setCaption] = useState("");
  const [media, setMedia] = useState<UploadedMediaResult | null>(null);
  const [mode, setMode] = useState<"now" | "schedule">("now");
  const [istDate, setIstDate] = useState(defaultIst.date);
  const [istTime, setIstTime] = useState(defaultIst.time);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<PublishTargetResult[] | null>(null);
  const [scheduledNotice, setScheduledNotice] = useState<string | null>(null);

  const selectedAccounts = accounts.filter((a) => selectedIds.includes(a.id));
  const needsMediaForInstagram = selectedAccounts.some(
    (a) => a.platform === "instagram"
  );

  function toggleAccount(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleMediaUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      const uploaded = await uploadPostMedia(userId, file);
      setMedia(uploaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Media upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleRemoveMedia() {
    if (!media) return;
    setError(null);
    try {
      await deletePostMedia(media.path);
      setMedia(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove media.");
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setResults(null);
    setScheduledNotice(null);

    if (selectedIds.length === 0) {
      setError("Select at least one Facebook Page or Instagram account.");
      return;
    }

    if (needsMediaForInstagram && !media) {
      setError(
        "Instagram requires an image or video (Reel). Upload a JPG, PNG, WebP, MP4, or MOV file first."
      );
      return;
    }

    if (!caption.trim() && !media) {
      setError("Write a caption or attach an image/video before continuing.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "schedule") {
        const scheduledAtIso = istDateTimeToUtcIso(istDate, istTime);
        const res = await fetch("/api/posts/schedule", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            caption: caption.trim(),
            mediaUrl: media?.publicUrl ?? null,
            mediaType: media?.mediaType,
            accountIds: selectedIds,
            scheduledAtIso,
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          scheduledAt?: string;
        };

        if (!res.ok) {
          setError(data.error || "Could not schedule post.");
          return;
        }

        const displayTime = data.scheduledAt
          ? formatDateTimeInIST(new Date(data.scheduledAt))
          : `${istDate} ${istTime} IST`;

        setScheduledNotice(`Post scheduled for ${displayTime}.`);
        setCaption("");
        setMedia(null);
        router.refresh();
        return;
      }

      const res = await fetch("/api/posts/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caption: caption.trim(),
          mediaUrl: media?.publicUrl ?? null,
          mediaType: media?.mediaType,
          accountIds: selectedIds,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        targets?: PublishTargetResult[];
      };

      if (!res.ok) {
        setError(data.error || "Publishing failed.");
        return;
      }

      setResults(data.targets ?? []);
      if ((data.targets ?? []).some((t) => t.status === "published")) {
        setCaption("");
        setMedia(null);
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (accounts.length === 0) {
    return (
      <Card className="border-border/80">
        <CardHeader>
          <CardTitle className="text-lg">No Connected Accounts Yet</CardTitle>
          <CardDescription>
            Connect at least one Facebook Page or Instagram Professional account
            before creating a post.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/dashboard/accounts" className={buttonVariants()}>
            Connect Accounts →
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Left: Composer Form */}
      <Card className="border-border/80 lg:col-span-3">
        <CardHeader>
          <CardTitle className="text-lg">Compose Post</CardTitle>
          <CardDescription>
            Create your content once and publish now or schedule in IST.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Account Selector */}
            <div className="space-y-2.5">
              <Label>Publish to</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {accounts.map((account) => {
                  const isSelected = selectedIds.includes(account.id);
                  return (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => toggleAccount(account.id)}
                      aria-pressed={isSelected}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                        isSelected
                          ? "border-foreground bg-foreground/5 font-medium"
                          : "border-border bg-background text-muted-foreground hover:border-foreground/40"
                      }`}
                    >
                      <span className="truncate pr-2">{account.account_name}</span>
                      <Badge
                        variant={
                          account.platform === "instagram"
                            ? "secondary"
                            : "outline"
                        }
                        className="shrink-0 text-[11px]"
                      >
                        {account.platform === "instagram" ? "IG" : "FB"}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Caption */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="caption">Caption</Label>
                <span className="font-mono text-xs text-muted-foreground">
                  {caption.length} / 2,200
                </span>
              </div>
              <Textarea
                id="caption"
                rows={5}
                maxLength={2200}
                placeholder="Write your post caption here..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                disabled={submitting}
              />
            </div>

            {/* Media Upload (Image or Video) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="post-media">
                  Image or Video{" "}
                  {needsMediaForInstagram
                    ? "(Required for Instagram)"
                    : "(Optional for Facebook)"}
                </Label>
                {media && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleRemoveMedia}
                    disabled={submitting}
                  >
                    Remove media
                  </Button>
                )}
              </div>

              {!media ? (
                <div className="space-y-1.5">
                  <Input
                    id="post-media"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
                    onChange={handleMediaUpload}
                    disabled={uploading || submitting}
                    className="cursor-pointer"
                  />
                  <p className="text-xs text-muted-foreground">
                    Images: JPG, PNG, WebP (max 8 MB) · Videos/Reels: MP4, MOV
                    (max 50 MB).
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  {media.mediaType === "video" ? (
                    <video
                      src={media.publicUrl}
                      controls
                      className="max-h-56 w-full rounded-md"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={media.publicUrl}
                      alt="Uploaded post media"
                      className="max-h-56 rounded-md object-contain"
                    />
                  )}
                </div>
              )}

              {uploading && (
                <p className="text-xs text-muted-foreground">
                  Uploading media to Supabase Storage...
                </p>
              )}
            </div>

            {/* Publish Mode Toggle */}
            <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-3.5">
              <Label>When to publish</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode("now")}
                  className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                    mode === "now"
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Publish Now
                </button>
                <button
                  type="button"
                  onClick={() => setMode("schedule")}
                  className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                    mode === "schedule"
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Schedule (IST)
                </button>
              </div>

              {mode === "schedule" && (
                <div className="grid gap-3 pt-2 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="ist-date" className="text-xs">
                      Date (IST)
                    </Label>
                    <Input
                      id="ist-date"
                      type="date"
                      value={istDate}
                      onChange={(e) => setIstDate(e.target.value)}
                      required
                      disabled={submitting}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ist-time" className="text-xs">
                      Time (IST · Asia/Kolkata)
                    </Label>
                    <Input
                      id="ist-time"
                      type="time"
                      value={istTime}
                      onChange={(e) => setIstTime(e.target.value)}
                      required
                      disabled={submitting}
                    />
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {scheduledNotice && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-800 dark:text-emerald-200"
              >
                <span>{scheduledNotice}</span>
                <Link
                  href="/dashboard/schedule"
                  className="font-medium underline underline-offset-4"
                >
                  View Queue →
                </Link>
              </div>
            )}

            {results && (
              <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Publishing Results
                </p>
                <ul className="space-y-1.5 text-sm">
                  {results.map((r) => (
                    <li
                      key={r.targetId}
                      className="flex items-start justify-between gap-2"
                    >
                      <span>
                        <strong>{r.accountName}</strong> ({r.platform})
                        {r.errorMessage ? ` — ${r.errorMessage}` : ""}
                      </span>
                      <Badge
                        variant={
                          r.status === "published" ? "secondary" : "destructive"
                        }
                        className="shrink-0 capitalize"
                      >
                        {r.status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting || uploading}
            >
              {submitting
                ? mode === "schedule"
                  ? "Scheduling in IST..."
                  : "Publishing to Meta..."
                : mode === "schedule"
                  ? "Schedule Post (IST)"
                  : "Publish Now"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Right: Simple Preview */}
      <Card className="border-border/80 lg:col-span-2 self-start">
        <CardHeader>
          <CardTitle className="text-base">Post Preview</CardTitle>
          <CardDescription>
            {selectedAccounts.length} account(s) selected
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {selectedAccounts.length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  No account selected
                </span>
              ) : (
                selectedAccounts.map((acc) => (
                  <Badge key={acc.id} variant="outline" className="text-[11px]">
                    {acc.account_name}
                  </Badge>
                ))
              )}
            </div>

            {media ? (
              media.mediaType === "video" ? (
                <video
                  src={media.publicUrl}
                  controls
                  className="w-full max-h-64 rounded-md border border-border"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={media.publicUrl}
                  alt="Post preview"
                  className="w-full max-h-64 rounded-md border border-border object-cover"
                />
              )
            ) : (
              <div className="flex h-36 items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground">
                No image or video attached
              </div>
            )}

            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {caption.trim() || (
                <span className="text-muted-foreground">
                  Your caption preview will appear here...
                </span>
              )}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
