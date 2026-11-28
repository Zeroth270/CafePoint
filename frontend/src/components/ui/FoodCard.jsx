import { Heart, Plus, Star } from 'lucide-react';
import { QuantityStepper } from './Controls';

export default function FoodCard({
  item,
  quantity = 0,
  liked = false,
  onToggleLike,
  onAdd,
  onDecrement,
  onOpenDetail,
}) {
  return (
    <article className="group bg-[var(--surface)] rounded-[28px] p-4 shadow-resting transition-all ease-cafe hover:-translate-y-1 hover:shadow-floating flex flex-col">
      <div
        onClick={() => onOpenDetail?.(item)}
        className="relative aspect-[4/3] w-full rounded-[24px] overflow-hidden bg-[var(--surface-muted)] cursor-pointer"
      >
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform ease-cafe group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[13px] text-[var(--ink-faint)]">
            No photo
          </div>
        )}

        <button
          type="button"
          aria-label={liked ? `Remove ${item.name} from favorites` : `Favorite ${item.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike?.(item.id);
          }}
          className="absolute top-3 right-3 w-11 h-11 rounded-full bg-[var(--surface)] shadow-resting flex items-center justify-center transition-colors ease-cafe hover:bg-[var(--accent-soft)]"
        >
          <Heart
            size={18}
            strokeWidth={1.75}
            className={liked ? 'fill-[var(--tag-red-fg)] text-[var(--tag-red-fg)]' : 'text-[var(--ink)]'}
          />
        </button>

        <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--tag-green-bg)] text-[var(--tag-green-fg)] text-[11px] font-semibold">
            <span className="w-2 h-2 rounded-full bg-[var(--tag-green-fg)]" />
            Fresh
          </span>
          {item.redeemable && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--ink)] text-[11px] font-semibold tabular-nums">
              <Star size={11} className="fill-[var(--accent)] text-[var(--accent)]" />
              {item.pointsCost} pts
            </span>
          )}
        </div>
      </div>

      <div className="pt-4 px-1 flex-1 flex flex-col justify-between gap-3">
        <div onClick={() => onOpenDetail?.(item)} className="cursor-pointer">
          <h3 className="text-[18px] leading-[24px] font-bold text-[var(--ink)]">{item.name}</h3>
          {item.description && (
            <p className="text-[14px] leading-[22px] text-[var(--ink-soft)] mt-1 line-clamp-1">
              {item.description}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[20px] font-bold text-[var(--ink)] tabular-nums">₹{item.price}</span>
          {quantity === 0 ? (
            <button
              type="button"
              aria-label={`Add ${item.name} to cart`}
              onClick={() => onAdd(item)}
              className="w-11 h-11 rounded-full bg-[var(--accent)] text-[var(--ink)] inline-flex items-center justify-center transition-transform ease-cafe hover:scale-105"
            >
              <Plus size={18} strokeWidth={2.2} />
            </button>
          ) : (
            <QuantityStepper
              value={quantity}
              onDecrement={() => onDecrement(item)}
              onIncrement={() => onAdd(item)}
            />
          )}
        </div>
      </div>
    </article>
  );
}
