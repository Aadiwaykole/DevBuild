"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

type JobStatus = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";

interface Job {
  id: string;
  status: JobStatus;
  completedAt: string | null;
  createdAt: string;
  error: string | null;
}

function ago(date: string) {
  const minutes = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function SyncGithubButton() {
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const previousStatus = useRef<JobStatus | null>(null);

  const busy = job?.status === "PENDING" || job?.status === "RUNNING";

  const fetchStatus = useCallback(async () => {
    try {
      const response = await fetch("/api/github/sync/status");
      if (!response.ok) return;
      const data = await response.json();
      setJob(data.job ?? null);
    } catch {
      // ignore polling errors
    }
  }, []);

  // Initial load
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStatus();
  }, [fetchStatus]);

  // Poll while a job is in progress; refresh the page data when it finishes.
  useEffect(() => {
    const status = job?.status ?? null;
    if (
      (previousStatus.current === "PENDING" || previousStatus.current === "RUNNING") &&
      status === "COMPLETED"
    ) {
      router.refresh();
    }
    previousStatus.current = status;

    if (status !== "PENDING" && status !== "RUNNING") return;

    const poll = setTimeout(fetchStatus, 3000);
    const staleTimer =
      status === "PENDING" && job
        ? setTimeout(
            () => setStale(true),
            Math.max(0, 20000 - (new Date().getTime() - new Date(job.createdAt).getTime()))
          )
        : undefined;

    return () => {
      clearTimeout(poll);
      if (staleTimer) clearTimeout(staleTimer);
    };
  }, [job, fetchStatus, router]);

  async function handleSync() {
    setError("");
    try {
      const response = await fetch("/api/github/sync", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Sync failed");
      setStale(false);
      setJob({
        id: data.jobId,
        status: "PENDING",
        completedAt: null,
        createdAt: new Date().toISOString(),
        error: null,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  let status = "";
  if (error) status = error;
  else if (job?.status === "PENDING")
    status = stale ? "Queued — is the sync worker running?" : "Queued…";
  else if (job?.status === "RUNNING") status = "Syncing your GitHub data…";
  else if (job?.status === "FAILED") status = `Last sync failed: ${job.error ?? "unknown error"}`;
  else if (job?.status === "COMPLETED" && job.completedAt) status = `Synced ${ago(job.completedAt)}`;
  else if (!job) status = "Never synced";

  return (
    <div className="flex items-center gap-3">
      <span
        className={`hidden text-xs sm:inline ${
          error || job?.status === "FAILED" ? "text-[#eb6263]" : "text-zinc-500"
        }`}
      >
        {status}
      </span>
      <button
        onClick={handleSync}
        disabled={busy}
        className="flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <RefreshCw size={15} className={busy ? "animate-spin" : ""} />
        {busy ? "Syncing" : "Sync GitHub"}
      </button>
    </div>
  );
}
