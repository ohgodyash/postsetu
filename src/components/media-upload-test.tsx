"use client";

import { useState } from "react";
import { uploadPostImage, deletePostImage, type UploadedMediaResult } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface MediaUploadTestProps {
  userId: string;
}

export function MediaUploadTest({ userId }: MediaUploadTestProps) {
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<UploadedMediaResult | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      const result = await uploadPostImage(userId, file);
      setUploaded(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed. Check that the SQL migration has been run."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleRemove() {
    if (!uploaded) return;
    setError(null);
    setRemoving(true);
    try {
      await deletePostImage(uploaded.path);
      setUploaded(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete image.");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <Card className="border-border/80">
      <CardHeader>
        <CardTitle className="text-base">Media Storage Check (Phase 3)</CardTitle>
        <CardDescription>
          Upload a JPG, PNG, or WebP image (max 8 MB) to verify your Supabase{" "}
          <code className="font-mono text-xs">post-media</code> bucket and public URL.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploading || removing}
            className="max-w-sm cursor-pointer"
          />
          {uploading && (
            <span className="text-xs text-muted-foreground">Uploading...</span>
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

        {uploaded && (
          <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Uploaded to Supabase Storage
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRemove}
                disabled={removing}
              >
                {removing ? "Removing..." : "Delete Test Image"}
              </Button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={uploaded.publicUrl}
              alt="Uploaded test preview"
              className="max-h-48 rounded-md border border-border object-contain"
            />
            <p className="break-all font-mono text-[11px] text-muted-foreground">
              {uploaded.publicUrl}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
