import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import type { SpecialMenuItem } from '../data/menuData';
import { ProductImage } from './ProductImage';

interface SpecialMenuCardProps {
  item: SpecialMenuItem;
  onAdd: (item: SpecialMenuItem) => void;
}

export function SpecialMenuCard({ item, onAdd }: SpecialMenuCardProps) {
  const [justAdded, setJustAdded] = useState(false);

  const handleAdd = () => {
    onAdd(item);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group flex flex-col bg-white border border-[#E7E3DD] rounded-2xl overflow-hidden transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5">
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3F0EB]">
        <ProductImage
          src={item.image}
          alt={item.imageAlt}
          title={item.name}
          focusClass={item.imageFocus}
          className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-col flex-1 p-5 gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#78716C]">
              {item.availabilityLabel}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-[#1C1917] leading-snug">
              {item.name}
            </h3>
          </div>

          <div className="shrink-0 text-right">
            <span className="font-display text-2xl font-semibold text-[#B91C1C] tabular-nums leading-none">
              ${item.price}
            </span>
            <span className="block text-[11px] font-medium text-[#78716C] mt-0.5">
              MXN
            </span>
          </div>
        </div>

        <p className="text-sm text-[#57534E] leading-relaxed">
          {item.description}
        </p>

        <div className="mt-auto pt-3 border-t border-[#F0ECE6] flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#57534E]">
            {item.unitLabel} ·{' '}
            <strong className="text-[#1C1917] tabular-nums">${item.price} MXN</strong>
          </span>

          <button
            type="button"
            onClick={handleAdd}
            className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] cursor-pointer whitespace-nowrap shrink-0 ${
              justAdded
                ? 'bg-[#15803D] text-white'
                : 'bg-[#1C1917] text-white hover:bg-[#B91C1C]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Agregado</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Agregar · ${item.price}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
