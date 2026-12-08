"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface DisconnectAccountButtonProps {
  accountId: string;
  accountName: string;
}

export function DisconnectAccountButton({
  accountId,
  accountName,
}: DisconnectAccountButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDisconnect() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/accounts/${accountId}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not disconnect account.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while disconnecting.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleDisconnect}
        disabled={loading}
        aria-label={`Disconnect ${accountName}`}
      >
        {loading ? "Disconnecting..." : "Disconnect"}
      </Button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
