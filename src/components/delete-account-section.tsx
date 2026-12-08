"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DeleteAccountSection({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConfirmed = confirmText.trim() === "DELETE";

  async function handleDelete(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isConfirmed) return;

    setError(null);
    setDeleting(true);
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not delete account.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while deleting account.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleDelete} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        This will permanently delete <strong className="text-foreground">{userEmail}</strong>,
        all connected Facebook/Instagram tokens, all scheduled and past posts, and
        all uploaded media. This action cannot be undone.
      </p>

      <div className="space-y-2 max-w-xs">
        <Label htmlFor="delete-confirm" className="text-xs">
          Type <code className="font-mono font-semibold">DELETE</code> to confirm
        </Label>
        <Input
          id="delete-confirm"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DELETE"
          disabled={deleting}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button
        type="submit"
        variant="destructive"
        disabled={!isConfirmed || deleting}
      >
        {deleting ? "Deleting Account..." : "Permanently Delete Account"}
      </Button>
    </form>
  );
}
