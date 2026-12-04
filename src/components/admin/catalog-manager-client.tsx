"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/primitives";

export interface CatalogField {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "select" | "checkbox";
  required?: boolean;
  options?: { value: string; label: string }[];
  defaultValue?: string | number | boolean;
}

export function AdminCatalogManager({
  resource,
  titleKey,
  subtitleKey,
  publishKey = "is_published",
  fields,
  items,
}: {
  resource: string;
  titleKey: string;
  subtitleKey?: string;
  publishKey?: string;
  fields: CatalogField[];
  items: Record<string, unknown>[];
}) {
  const router = useRouter();
  const [showCreate, setShowCreate] = React.useState(false);
  const [formState, setFormState] = React.useState<Record<string, unknown>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, f.defaultValue ?? (f.type === "checkbox" ? true : "")]))
  );
  const [busy, setBusy] = React.useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resource, data: formState }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Could not create record.");
        return;
      }
      toast.success("Created successfully.");
      setShowCreate(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (row: Record<string, unknown>) => {
    const current = row[publishKey];
    const nextValue =
      typeof current === "boolean"
        ? !current
        : current === "published"
          ? "draft"
          : "published";

    const res = await fetch("/api/admin/catalog", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resource,
        id: row.id,
        data: { [publishKey]: nextValue },
      }),
    });
    if (res.ok) {
      toast.success("Visibility updated.");
      router.refresh();
    } else {
      toast.error("Update failed.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Archive or remove this item?")) return;
    const res = await fetch("/api/admin/catalog", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource, id }),
    });
    if (res.ok) {
      toast.success("Item removed.");
      router.refresh();
    } else {
      toast.error("Delete failed.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="primary" size="sm" onClick={() => setShowCreate((s) => !s)}>
          <Plus className="h-4 w-4" /> {showCreate ? "Close Form" : "Add New"}
        </Button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="space-y-4 rounded-2xl border border-[#4285F4]/30 bg-white p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2 space-y-1.5" : "space-y-1.5"}>
                {f.type !== "checkbox" && <Label>{f.label}</Label>}
                {f.type === "textarea" ? (
                  <Textarea
                    required={f.required}
                    value={String(formState[f.key] ?? "")}
                    onChange={(e) => setFormState((p) => ({ ...p, [f.key]: e.target.value }))}
                  />
                ) : f.type === "select" ? (
                  <select
                    value={String(formState[f.key] ?? "")}
                    onChange={(e) => setFormState((p) => ({ ...p, [f.key]: e.target.value }))}
                    className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
                  >
                    {(f.options ?? []).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : f.type === "checkbox" ? (
                  <label className="flex items-center gap-2 pt-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={Boolean(formState[f.key])}
                      onChange={(e) => setFormState((p) => ({ ...p, [f.key]: e.target.checked }))}
                    />
                    {f.label}
                  </label>
                ) : (
                  <Input
                    type={f.type}
                    required={f.required}
                    value={String(formState[f.key] ?? "")}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value,
                      }))
                    }
                  />
                )}
              </div>
            ))}
          </div>
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? "Saving..." : "Create"}
          </Button>
        </form>
      )}

      {items.length === 0 ? (
        <EmptyState title="No items yet" description="Use Add New above to create your first item." />
      ) : (
        <div className="divide-y divide-[#E5E7EB] rounded-2xl border border-[#E5E7EB] bg-white">
          {items.map((row) => {
            const pubVal = row[publishKey];
            const isPub = pubVal === true || pubVal === "published";
            return (
              <div
                key={String(row.id)}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-display text-sm font-bold text-[#171717]">
                      {String(row[titleKey] ?? "Untitled")}
                    </p>
                    <Badge variant={isPub ? "green" : "neutral"}>
                      {isPub ? "Published" : "Draft"}
                    </Badge>
                  </div>
                  {subtitleKey && row[subtitleKey] ? (
                    <p className="mt-0.5 truncate text-xs text-[#666666]">
                      {String(row[subtitleKey])}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => togglePublish(row)}>
                    {isPub ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {isPub ? "Unpublish" : "Publish"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleDelete(String(row.id))}>
                    <Trash2 className="h-3.5 w-3.5 text-[#EA4335]" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
