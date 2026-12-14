import type { EditionStatus } from "@/types/dti";

const STATUS_META: Record<
  EditionStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  draft: {
    label: "Draft",
    dotClass: "bg-[#AEB9D2]/60",
    badgeClass: "border-white/12 bg-white/5 text-[#AEB9D2]",
  },
  submission_open: {
    label: "Submissions Open",
    dotClass: "bg-[#F2761B]",
    badgeClass: "border-[#F2761B]/35 bg-[#F2761B]/12 text-[#FFB27A]",
  },
  extension_poll: {
    label: "Extension Poll",
    dotClass: "bg-amber-400",
    badgeClass: "border-amber-400/35 bg-amber-500/12 text-amber-200",
  },
  voting_open: {
    label: "Voting Open",
    dotClass: "bg-[#5D87FF]",
    badgeClass: "border-[#8FB0FF]/35 bg-[#5D87FF]/15 text-[#8FB0FF]",
  },
  completed: {
    label: "Completed",
    dotClass: "bg-[#F4F7FF]",
    badgeClass: "border-white/18 bg-white/10 text-[#F4F7FF]",
  },
};

export function StatusBadge({ status }: { status: EditionStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.draft;

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}
