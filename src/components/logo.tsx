import { Icons } from "@/components/icons";

export function Logo() {
  return (
    <div className="flex items-center gap-2" aria-label="PadelPro Manager">
      <Icons.logo className="h-7 w-7 text-primary" />
      <span className="hidden text-lg font-semibold md:block group-data-[collapsible=icon]/sidebar:hidden">
        PadelPro Manager
      </span>
    </div>
  );
}
