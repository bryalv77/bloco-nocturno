import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/** Puts a tooltip on a button or link without adding a wrapper element. */
export function Tip({ label, children }: { label: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
