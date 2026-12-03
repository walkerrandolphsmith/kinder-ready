/**
 * Shared look for the big tappable choices on the setup screen. A selected
 * tile has a blue border, a tinted fill and a check mark, so the state never
 * relies on color alone.
 */
export function tileClass(selected: boolean) {
  return `relative rounded-3xl border-4 p-4 text-left shadow-sm transition-colors ${
    selected
      ? 'border-brand-600 bg-brand-50'
      : 'border-gray-200 bg-white hover:border-brand-100'
  }`
}

export function CheckBadge({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full border-2 text-base font-bold ${
        selected
          ? 'border-brand-600 bg-brand-600 text-white'
          : 'border-gray-300 bg-white text-transparent'
      }`}
      data-test="check-badge"
    >
      ✓
    </span>
  )
}
