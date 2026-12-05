export type GummyFilter = 'todas' | 'enchiladas' | 'sin-chile';

export interface ProductOption {
  id: string;
  label: string;
  detail: string;
  price: number;
}

export interface GummyMenuItem {
  id: string;
  name: string;
  category: 'enchiladas' | 'sin-chile';
  categoryLabel: string;
  description: string;
  image: string;
  imageAlt: string;
  imageFocus?: string;
  options: ProductOption[];
  flavorNote?: string;
}

export interface SpecialMenuItem {
  id: string;
  name: string;
  availabilityLabel: string;
  description: string;
  price: number;
  unitLabel: string;
  image: string;
  imageAlt: string;
  imageFocus?: string;
}

export interface CartItem {
  cartKey: string;
  productId: string;
  name: string;
  optionLabel: string;
  unitPrice: number;
  quantity: number;
}

export const HERO_IMAGE = '/src/assets/images/hero_dulceria_spread_1796510832934.jpg';

export const GUMMY_MENU_ITEMS: GummyMenuItem[] = [
  {
    id: 'panditas',
    name: 'Panditas Enchilados',
    category: 'enchiladas',
    categoryLabel: 'Con chile y chamoy',
    description: 'Ositos suaves de sabores frutales cubiertos con chamoy artesanal y chile en polvo.',
    image: '/src/assets/images/gomitas_enchiladas_mix_1796510834311.jpg',
    imageAlt: 'Panditas enchilados cubiertos con chamoy y chile en polvo',
    imageFocus: 'object-center',
    options: [
      { id: 'pequena', label: 'Bolsa pequeña', detail: 'Con chile', price: 15 },
      { id: 'grande', label: 'Bolsa grande', detail: 'Con chile', price: 20 },
      { id: 'sin-chile-peq', label: 'Sin chile pequeña', detail: 'Natural', price: 15 },
    ],
  },
  {
    id: 'lombrices',
    name: 'Lombrices Enchiladas',
    category: 'enchiladas',
    categoryLabel: 'Con chile y chamoy',
    description: 'Gomitas alargadas aciditas y dulces bañadas en nuestra mezcla picante de la casa.',
    image: '/src/assets/images/gomitas_enchiladas_mix_1796510834311.jpg',
    imageAlt: 'Lombrices de gomita enchiladas con chamoy en tazón de cerámica',
    imageFocus: 'object-bottom',
    options: [
      { id: 'pequena', label: 'Bolsa pequeña', detail: 'Con chile', price: 15 },
      { id: 'grande', label: 'Bolsa grande', detail: 'Con chile', price: 20 },
      { id: 'sin-chile-peq', label: 'Sin chile pequeña', detail: 'Natural', price: 15 },
    ],
  },
  {
    id: 'gomitas-frutas',
    name: 'Gomitas de Frutas Enchiladas',
    category: 'enchiladas',
    categoryLabel: 'Con chile y chamoy',
    description: 'Surtido de figuras frutales jugosas preparadas con capa uniforme de chamoy y chile.',
    image: '/src/assets/images/hero_dulceria_spread_1796510832934.jpg',
    imageAlt: 'Surtido de gomitas de frutas enchiladas en tazón artesanal',
    imageFocus: 'object-left',
    options: [
      { id: 'pequena', label: 'Bolsa pequeña', detail: 'Con chile', price: 15 },
      { id: 'grande', label: 'Bolsa grande', detail: 'Con chile', price: 20 },
      { id: 'sin-chile-peq', label: 'Sin chile pequeña', detail: 'Natural', price: 15 },
    ],
  },
  {
    id: 'aros-durazno',
    name: 'Aros de Durazno Enchilados',
    category: 'enchiladas',
    categoryLabel: 'Con chile y chamoy',
    description: 'Clásicos aros dulces sabor durazno con el contraste perfecto de chile piquín y chamoy.',
    image: '/src/assets/images/aros_durazno_manzana_1796510833468.jpg',
    imageAlt: 'Aros de durazno enchilados con polvo de chile y chamoy',
    imageFocus: 'object-left',
    options: [
      { id: 'pequena', label: 'Bolsa pequeña', detail: 'Con chile', price: 15 },
      { id: 'grande', label: 'Bolsa grande', detail: 'Con chile', price: 20 },
      { id: 'sin-chile-peq', label: 'Sin chile pequeña', detail: 'Natural', price: 15 },
    ],
  },
  {
    id: 'aros-manzana',
    name: 'Aros de Manzana Enchilados',
    category: 'enchiladas',
    categoryLabel: 'Con chile y chamoy',
    description: 'Aros de manzana verde con toque acidito y cobertura generosa de chamoy y chile.',
    image: '/src/assets/images/aros_durazno_manzana_1796510833468.jpg',
    imageAlt: 'Aros de manzana verde enchilados con chamoy y chile',
    imageFocus: 'object-right',
    options: [
      { id: 'pequena', label: 'Bolsa pequeña', detail: 'Con chile', price: 15 },
      { id: 'grande', label: 'Bolsa grande', detail: 'Con chile', price: 20 },
      { id: 'sin-chile-peq', label: 'Sin chile pequeña', detail: 'Natural', price: 15 },
    ],
  },
  {
    id: 'gomitas-sin-chile',
    name: 'Gomitas Sin Chile (Naturales)',
    category: 'sin-chile',
    categoryLabel: 'Sin picante · Dulces',
    description: 'Para quienes prefieren lo dulce al natural. Elige tu variedad favorita en bolsa pequeña.',
    image: '/src/assets/images/gomitas_frutas_natural_1796510834026.jpg',
    imageAlt: 'Gomitas de frutas, panditas, lombrices y aros sin chile en tazón de vidrio',
    imageFocus: 'object-center',
    options: [
      { id: 'frutas-peq', label: 'De frutas · Pequeña', detail: 'Sin chile', price: 15 },
      { id: 'panditas-peq', label: 'Panditas · Pequeña', detail: 'Sin chile', price: 15 },
      { id: 'lombrices-peq', label: 'Lombrices · Pequeña', detail: 'Sin chile', price: 15 },
      { id: 'aros-peq', label: 'Aros · Pequeña', detail: 'Sin chile', price: 15 },
    ],
  },
];

export const SPECIAL_MENU_ITEMS: SpecialMenuItem[] = [
  {
    id: 'manzana-sencilla',
    name: 'Manzana Enchilada Sencilla',
    availabilityLabel: 'Antojitos · Bajo pedido',
    description: 'Manzana fresca cubierta con una capa pareja de pasta de tamarindo artesanal y chile piquín.',
    price: 35,
    unitLabel: 'Por pieza',
    image: '/src/assets/images/manzana_enchilada_sencilla_1796511981798.jpg',
    imageAlt: 'Dos manzanas enchiladas sencillas cubiertas únicamente con pasta de tamarindo y chile',
    imageFocus: 'object-center',
  },
  {
    id: 'manzana-gomitas',
    name: 'Manzana Enchilada con Gomitas',
    availabilityLabel: 'Antojitos · Bajo pedido',
    description: 'Manzana enchilada con pasta de tamarindo y decorada con panditas y lombrices con chile.',
    price: 45,
    unitLabel: 'Por pieza',
    image: '/assets/aistudio/IMG-20261205-WA0014_845a32fe.jpg',
    imageAlt: 'Manzana enchilada cubierta completamente con gomitas y chile en polvo',
    imageFocus: 'object-[50%_62%]',
  },
  {
    id: 'besos-nuez',
    name: 'Besos de Nuez',
    availabilityLabel: 'Antojitos · Bajo pedido',
    description: 'Galletas caseras de mantequilla con trocitos de nuez, suaves por dentro y cubiertas de azúcar glass.',
    price: 45,
    unitLabel: 'Por porción',
    image: '/src/assets/images/besos_de_nuez_1796510834651.jpg',
    imageAlt: 'Besos de nuez artesanales espolvoreados con azúcar glass en plato de cerámica',
    imageFocus: 'object-center',
  },
];

export interface PriceTableRow {
  item: string;
  detail: string;
  price: number;
}

export const GUMMY_PRICE_ROWS: PriceTableRow[] = [
  {
    item: 'Gomitas enchiladas — Bolsa pequeña',
    detail: 'De frutas, panditas, lombrices, aros de durazno o manzana',
    price: 15,
  },
  {
    item: 'Gomitas enchiladas — Bolsa grande',
    detail: 'De frutas, panditas, lombrices, aros de durazno o manzana',
    price: 20,
  },
  {
    item: 'Gomitas sin chile — Bolsa pequeña',
    detail: 'Cualquier variedad al natural sin picante',
    price: 15,
  },
];

export const SPECIAL_PRICE_ROWS: PriceTableRow[] = [
  {
    item: 'Manzana enchilada sencilla',
    detail: 'Pasta de tamarindo con chile (por pieza)',
    price: 35,
  },
  {
    item: 'Manzana enchilada con gomitas',
    detail: 'Pasta de tamarindo, chile y gomitas arriba (por pieza)',
    price: 45,
  },
  {
    item: 'Besos de nuez',
    detail: 'Galletas artesanales de nuez con azúcar glass',
    price: 45,
  },
];
