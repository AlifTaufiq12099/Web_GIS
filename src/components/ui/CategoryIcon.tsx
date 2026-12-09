import { CATEGORY_META, type CategoryKey } from '../../data/survey'
import { Icon } from './Icon'

interface CategoryIconProps {
  category: CategoryKey
  className?: string
  filled?: boolean
}

export function CategoryIcon({ category, className = '', filled = false }: CategoryIconProps) {
  const meta = CATEGORY_META[category]
  if (meta.image) {
    return (
      <img
        src={meta.image}
        alt=""
        aria-hidden="true"
        className={`h-[1em] w-[1em] object-contain ${className}`}
      />
    )
  }
  return <Icon name={meta.icon} className={className} filled={filled} />
}
