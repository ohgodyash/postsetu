"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { istDateTimeToUtcIso, utcIsoToIstInputs } from "@/lib/ist";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ScheduledPostActionsProps {
  postId: string;
  initialCaption: string;
  initialScheduledAt: string;
}

export function ScheduledPostActions({
  postId,
  initialCaption,
  initialScheduledAt,
}: ScheduledPostActionsProps) {
  const router = useRouter();
  const initialIst = utcIsoToIstInputs(initialScheduledAt);

  const [editing, setEditing] = useState(false);
  const [caption, setCaption] = useState(initialCaption);
  const [istDate, setIstDate] = useState(initialIst.date);
  const [istTime, setIstTime] = useState(initialIst.time);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const scheduledAtIso = istDateTimeToUtcIso(istDate, istTime);
      const res = await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption, scheduledAtIso }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not update scheduled post.");
        return;
      }
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not cancel scheduled post.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while cancelling.");
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <div className="flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditing(true)}
            disabled={busy}
          >
            Edit
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleCancel}
            disabled={busy}
          >
            {busy ? "Cancelling..." : "Cancel Post"}
          </Button>
        </div>
        {error && <span className="text-xs text-destructive">{error}</span>}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="mt-3 space-y-3 rounded-lg border border-border bg-muted/30 p-3"
    >
      <div className="space-y-1.5">
        <Label htmlFor={`edit-caption-${postId}`} className="text-xs">
          Caption
        </Label>
        <Textarea
          id={`edit-caption-${postId}`}
          rows={3}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          disabled={busy}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`edit-date-${postId}`} className="text-xs">
            Date (IST)
          </Label>
          <Input
            id={`edit-date-${postId}`}
            type="date"
            value={istDate}
            onChange={(e) => setIstDate(e.target.value)}
            required
            disabled={busy}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`edit-time-${postId}`} className="text-xs">
            Time (IST)
          </Label>
          <Input
            id={`edit-time-${postId}`}
            type="time"
            value={istTime}
            onChange={(e) => setIstTime(e.target.value)}
            required
            disabled={busy}
          />
        </div>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? "Saving..." : "Save Changes"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setEditing(false);
            setError(null);
          }}
          disabled={busy}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
