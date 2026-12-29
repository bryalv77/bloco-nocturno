/** Stays at the bottom of the screen, so saving never needs a scroll on phones. */
export function FormActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-3 mt-3 flex items-center justify-end gap-2 border-t bg-background/90 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-5 sm:px-5">
      {children}
    </div>
  )
}
