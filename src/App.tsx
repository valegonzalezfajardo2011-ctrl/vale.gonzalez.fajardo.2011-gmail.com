import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowDown, ShoppingBag } from 'lucide-react';
import { GmailSection } from './components/GmailSection';
import { GoogleDocsSection } from './components/GoogleDocsSection';
import { GummyMenuCard } from './components/GummyMenuCard';
import { OrderDrawer } from './components/OrderDrawer';
import { ProductImage } from './components/ProductImage';
import { SpecialMenuCard } from './components/SpecialMenuCard';
import { googleSignIn, initAuth, logout } from './lib/gmailAuth';
import {
  GUMMY_MENU_ITEMS,
  GUMMY_PRICE_ROWS,
  HERO_IMAGE,
  SPECIAL_MENU_ITEMS,
  SPECIAL_PRICE_ROWS,
  type CartItem,
  type GummyFilter,
  type GummyMenuItem,
  type ProductOption,
  type SpecialMenuItem,
} from './data/menuData';

const QUICK_PRICE_STRIP = [
  {
    label: 'Gomitas Bolsa Pequeña',
    detail: 'Enchiladas o sin chile',
    price: 15,
  },
  {
    label: 'Gomitas Bolsa Grande',
    detail: 'Frutas, panditas, lombrices o aros',
    price: 20,
  },
  {
    label: 'Manzana Enchilada Sencilla',
    detail: 'Pasta de tamarindo y chile',
    price: 35,
  },
  {
    label: 'Manzana con Gomitas · Besos de Nuez',
    detail: 'Menú de Antojitos',
    price: 45,
  },
];

export default function App() {
  const [gummyFilter, setGummyFilter] = useState<GummyFilter>('todas');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setAuthError(null);
      },
      () => {
        setUser(null);
        setAccessToken(null);
      },
    );
    return unsubscribe;
  }, []);

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setAccessToken(result.accessToken);
      }
    } catch (err: unknown) {
      const e = err as Error;
      setAuthError(
        e.message || 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.',
      );
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setAuthError(null);
  }, []);

  const handleTokenExpired = useCallback(() => {
    setAccessToken(null);
    setAuthError('Tu sesión de Gmail expiró. Vuelve a iniciar sesión con Google.');
  }, []);

  const filteredGummies = useMemo(() => {
    if (gummyFilter === 'todas') return GUMMY_MENU_ITEMS;
    return GUMMY_MENU_ITEMS.filter((item) => item.category === gummyFilter);
  }, [gummyFilter]);

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const totalAmount = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart],
  );

  const handleAddGummy = (item: GummyMenuItem, option: ProductOption) => {
    const cartKey = `${item.id}:${option.id}`;
    setCart((prev) => {
      const existing = prev.find((entry) => entry.cartKey === cartKey);
      if (existing) {
        return prev.map((entry) =>
          entry.cartKey === cartKey
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry,
        );
      }
      return [
        ...prev,
        {
          cartKey,
          productId: item.id,
          name: item.name,
          optionLabel: option.label,
          unitPrice: option.price,
          quantity: 1,
        },
      ];
    });
  };

  const handleAddSpecial = (item: SpecialMenuItem) => {
    const cartKey = `${item.id}:unico`;
    setCart((prev) => {
      const existing = prev.find((entry) => entry.cartKey === cartKey);
      if (existing) {
        return prev.map((entry) =>
          entry.cartKey === cartKey
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry,
        );
      }
      return [
        ...prev,
        {
          cartKey,
          productId: item.id,
          name: item.name,
          optionLabel: item.unitLabel,
          unitPrice: item.price,
          quantity: 1,
        },
      ];
    });
  };

  const handleUpdateQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.cartKey === cartKey
            ? { ...entry, quantity: entry.quantity + delta }
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCart((prev) => prev.filter((entry) => entry.cartKey !== cartKey));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1917]">
      {/* Top Bar: 3-zone contract */}
      <header className="sticky top-0 z-40 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E7E3DD]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            className="font-display text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            Dulce &amp; Chile
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]"
          >
            <a
              href="#menu-gomitas"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Gomitas
            </a>
            <a
              href="#antojitos"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Antojitos
            </a>
            <a
              href="#lista-precios"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Precios
            </a>
            <a
              href="#gmail"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Gmail
            </a>
            <a
              href="#google-docs"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Google Docs
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Mi Pedido{totalItems > 0 ? ` (${totalItems} · $${totalAmount})` : ''}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main id="inicio" className="flex-1">
        {/* Hero Split + 4-Column Quick Price Strip */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center py-2 lg:py-6">
              <p className="text-sm font-medium text-[#B91C1C] tracking-wide">
                Menú del día · Precios claros en pesos mexicanos
              </p>

              <h1 className="mt-3 font-display text-[clamp(2.15rem,4vw,3.35rem)] font-semibold leading-[1.1] tracking-tight text-[#1C1917] [text-wrap:balance]">
                Gomitas enchiladas, sin chile y antojos hechos al momento.
              </h1>

              <p className="mt-4 text-base text-[#57534E] leading-relaxed max-w-xl">
                Consulta todas nuestras variedades de gomitas con chamoy o al
                natural, además de nuestro menú de antojitos: besos de nuez y
                manzanas enchiladas.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href="#menu-gomitas"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#1C1917] text-white hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Ver Menú de Gomitas</span>
                  <ArrowDown className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="#antojitos"
                  className="inline-flex items-center px-5 py-3 rounded-xl text-sm font-semibold bg-white border border-[#E7E3DD] text-[#1C1917] hover:border-[#B91C1C] hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
                >
                  Ver Antojitos
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[16/10] lg:aspect-auto lg:h-full w-full rounded-2xl overflow-hidden border border-[#E7E3DD] bg-[#F3F0EB]">
                <ProductImage
                  src={HERO_IMAGE}
                  alt="Mesa con tazones de panditas, lombrices y aros de durazno enchilados, manzana enchilada con gomitas y besos de nuez"
                  title="Dulce & Chile — Menú completo"
                />
              </div>
            </div>
          </div>

          {/* 4-column Price Strip directly below Hero split */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUICK_PRICE_STRIP.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-4 p-4 sm:p-5 bg-white border border-[#E7E3DD] rounded-2xl"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1C1917] leading-snug">
                    {item.label}
                  </p>
                  <p className="text-xs text-[#78716C] mt-1">{item.detail}</p>
                </div>
                <span className="font-display text-2xl font-semibold text-[#B91C1C] tabular-nums shrink-0">
                  ${item.price}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Menu 1: Gomitas */}
        <section
          id="menu-gomitas"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-[#E7E3DD]"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-semibold text-[#B91C1C] tracking-wide">
                Menú 1 · Siempre disponible
              </p>
              <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] [text-wrap:balance]">
                Menú de Gomitas
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#57534E]">
                Bolsa pequeña{' '}
                <strong className="text-[#1C1917] tabular-nums">$15 MXN</strong>{' '}
                <span aria-hidden="true">·</span> Bolsa grande{' '}
                <strong className="text-[#1C1917] tabular-nums">$20 MXN</strong>{' '}
                <span aria-hidden="true">·</span> Gomitas sin chile pequeñas{' '}
                <strong className="text-[#1C1917] tabular-nums">$15 MXN</strong>
              </p>
            </div>

            <div
              role="group"
              aria-label="Filtrar menú de gomitas"
              className="inline-flex items-center gap-1 p-1 bg-[#EFECE6] rounded-xl self-start md:self-auto"
            >
              {(
                [
                  { id: 'todas', label: 'Todas' },
                  { id: 'enchiladas', label: 'Con chile' },
                  { id: 'sin-chile', label: 'Sin chile' },
                ] as const
              ).map((tab) => {
                const active = gummyFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGummyFilter(tab.id)}
                    aria-pressed={active}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGummies.map((item) => (
              <GummyMenuCard
                key={item.id}
                item={item}
                onAdd={handleAddGummy}
              />
            ))}
          </div>
        </section>

        {/* Menu 2: Antojitos */}
        <section
          id="antojitos"
          className="bg-[#F3F0EB] border-y border-[#E7E3DD] py-12 sm:py-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-8">
              <p className="text-xs font-semibold text-[#B91C1C] tracking-wide">
                Menú 2 · Por temporadas o bajo pedido
              </p>
              <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] [text-wrap:balance]">
                Antojitos
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#57534E]">
                Antojitos caseros que preparo por temporadas o cuando gustes
                encargar con anticipación. Todos los precios están listos para
                consultar.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {SPECIAL_MENU_ITEMS.map((item) => (
                <SpecialMenuCard
                  key={item.id}
                  item={item}
                  onAdd={handleAddSpecial}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Quick Price Ledger: Crystal-clear visibility */}
        <section
          id="lista-precios"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-16"
        >
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-semibold text-[#B91C1C] tracking-wide">
              Resumen completo
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#1C1917]">
              Lista rápida de precios
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#57534E]">
              Todos los precios en pesos mexicanos (MXN) para que revises cada
              opción de un vistazo.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Ledger 1 */}
            <div className="bg-white border border-[#E7E3DD] rounded-2xl p-6">
              <div className="pb-4 border-b border-[#E7E3DD]">
                <h3 className="font-display text-xl font-semibold text-[#1C1917]">
                  Menú 1 · Gomitas
                </h3>
                <p className="text-xs text-[#78716C] mt-1">
                  De frutas, panditas, lombrices, aros de durazno y manzana
                </p>
              </div>

              <ul className="divide-y divide-[#F0ECE6]">
                {GUMMY_PRICE_ROWS.map((row) => (
                  <li
                    key={row.item}
                    className="py-4 flex items-baseline justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C1917]">
                        {row.item}
                      </p>
                      <p className="text-xs text-[#78716C] mt-0.5">
                        {row.detail}
                      </p>
                    </div>
                    <span className="font-display text-2xl font-semibold text-[#B91C1C] tabular-nums shrink-0">
                      ${row.price}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Ledger 2 */}
            <div className="bg-white border border-[#E7E3DD] rounded-2xl p-6">
              <div className="pb-4 border-b border-[#E7E3DD]">
                <h3 className="font-display text-xl font-semibold text-[#1C1917]">
                  Menú 2 · Antojitos
                </h3>
                <p className="text-xs text-[#78716C] mt-1">
                  Manzanas enchiladas y besos de nuez por temporada o pedido
                </p>
              </div>

              <ul className="divide-y divide-[#F0ECE6]">
                {SPECIAL_PRICE_ROWS.map((row) => (
                  <li
                    key={row.item}
                    className="py-4 flex items-baseline justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C1917]">
                        {row.item}
                      </p>
                      <p className="text-xs text-[#78716C] mt-0.5">
                        {row.detail}
                      </p>
                    </div>
                    <span className="font-display text-2xl font-semibold text-[#B91C1C] tabular-nums shrink-0">
                      ${row.price}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
        <GmailSection
          user={user}
          accessToken={accessToken}
          isSigningIn={isSigningIn}
          authError={authError}
          cart={cart}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onTokenExpired={handleTokenExpired}
        />

        <GoogleDocsSection
          user={user}
          accessToken={accessToken}
          isSigningIn={isSigningIn}
          authError={authError}
          cart={cart}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onTokenExpired={handleTokenExpired}
        />
      </main>

      {/* Quiet Footer */}
      <footer
        id="como-pedir"
        className="border-t border-[#E7E3DD] bg-white py-10"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg font-semibold text-[#1C1917]">
              Dulce &amp; Chile
            </p>
            <p className="text-sm text-[#57534E] mt-1 max-w-md">
              Arma tu selección con el botón «Agregar» en cada producto,
              envíala por Gmail o guárdala en Google Docs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href="#menu-gomitas"
              className="text-sm font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
            >
              Gomitas
            </a>
            <a
              href="#antojitos"
              className="text-sm font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
            >
              Antojitos
            </a>
            <a
              href="#gmail"
              className="text-sm font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
            >
              Gmail
            </a>
            <a
              href="#google-docs"
              className="text-sm font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
            >
              Google Docs
            </a>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#1C1917] text-white hover:bg-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap"
            >
              Abrir Mi Pedido
            </button>
          </div>
        </div>
      </footer>

      <OrderDrawer
        isOpen={isDrawerOpen}
        items={cart}
        user={user}
        accessToken={accessToken}
        isSigningIn={isSigningIn}
        onSignIn={() => void handleSignIn()}
        onTokenExpired={handleTokenExpired}
        onClose={() => setIsDrawerOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveItem}
        onClear={() => setCart([])}
      />
    </div>
  );
}
