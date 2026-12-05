import { CATEGORY_META, type CategoryKey } from '../../data/survey'
import { Icon } from './Icon'

interface CategoryChipProps {
  category: CategoryKey
  className?: string
  compact?: boolean
}

export function CategoryChip({ category, className = '', compact = false }: CategoryChipProps) {
  const meta = CATEGORY_META[category]
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded border px-2 py-1 font-label-telemetry text-[10px] font-medium ${className}`}
      style={{ color: meta.color, backgroundColor: meta.tint, borderColor: meta.border }}
    >
      <Icon name={meta.icon} className="text-[13px]" filled />
      {compact ? meta.short : meta.label}
    </span>
  )
}
