"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client/fetch";

export function DeleteRoleButton({ roleId, title, redirectHome = false }: { roleId: string; title: string; redirectHome?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(`Delete "${title}" and all of its resumes? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await api(`/api/roles/${roleId}`, { method: "DELETE" });
      if (redirectHome) router.push("/");
      router.refresh();
    } catch (e) {
      window.alert((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <button type="button" className="btn btn-quiet px-2 text-xs" onClick={remove} disabled={busy} aria-label={`Delete ${title}`}>
      {busy ? "Deleting…" : redirectHome ? "Delete this role and its resumes" : "Delete"}
    </button>
  );
}
