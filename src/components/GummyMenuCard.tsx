import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import type { GummyMenuItem, ProductOption } from '../data/menuData';
import { ProductImage } from './ProductImage';

interface GummyMenuCardProps {
  item: GummyMenuItem;
  onAdd: (item: GummyMenuItem, option: ProductOption) => void;
}

export function GummyMenuCard({ item, onAdd }: GummyMenuCardProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string>(item.options[0].id);
  const [justAdded, setJustAdded] = useState(false);

  const selectedOption =
    item.options.find((opt) => opt.id === selectedOptionId) ?? item.options[0];

  const handleAdd = () => {
    onAdd(item, selectedOption);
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
            <p className="text-xs font-medium text-[#78716C] tracking-wide">
              {item.categoryLabel}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-[#1C1917] leading-snug">
              {item.name}
            </h3>
          </div>

          <div className="shrink-0 text-right">
            <span className="font-display text-2xl font-semibold text-[#B91C1C] tabular-nums leading-none">
              ${selectedOption.price}
            </span>
            <span className="block text-[11px] font-medium text-[#78716C] mt-0.5">
              MXN
            </span>
          </div>
        </div>

        <p className="text-sm text-[#57534E] leading-relaxed">
          {item.description}
        </p>

        <div className="mt-auto pt-3 border-t border-[#F0ECE6] space-y-3">
          <div>
            <span className="block text-xs font-medium text-[#57534E] mb-2">
              Elige tamaño / estilo (precio visible):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {item.options.map((opt) => {
                const isSelected = opt.id === selectedOption.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedOptionId(opt.id)}
                    aria-pressed={isSelected}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] cursor-pointer ${
                      isSelected
                        ? 'bg-[#FEF2F2] border-[#B91C1C] text-[#1C1917]'
                        : 'bg-[#FAF9F7] border-[#E7E3DD] text-[#44403C] hover:border-[#D6D0C6]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span
                      className={`shrink-0 font-semibold tabular-nums ${
                        isSelected ? 'text-[#B91C1C]' : 'text-[#1C1917]'
                      }`}
                    >
                      ${opt.price}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] cursor-pointer whitespace-nowrap ${
              justAdded
                ? 'bg-[#15803D] text-white'
                : 'bg-[#1C1917] text-white hover:bg-[#B91C1C]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Agregado (${selectedOption.price})</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Agregar {selectedOption.label} · ${selectedOption.price}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
