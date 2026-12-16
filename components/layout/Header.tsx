'use client';

import { siteStockLabel } from '@/lib/site-stock-pilot';
import Image from 'next/image';
import Link from 'next/link';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Menu, Search, X } from 'lucide-react';

import type { Product } from '@/lib/types';
import {
  getDisplayBrand,
  getDisplayPartNumber,
} from '@/lib/product-display';
import ShareButton from '@/components/shared/ShareButton';

const SITE_URL = 'https://www.orbit-surplus.com';

const navLinks = [
  { label: 'Home', href: '/' },
  { label: 'Products', href: '/products' },
  { label: 'Brands', href: '/brands' },
  { label: 'Categories', href: '/categories' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const submittedRef = useRef(false);

  const closeSearch = (clearQuery = false) => {
    abortControllerRef.current?.abort();
    setSearchOpen(false);
    setSuggestions([]);
    setSelectedIndex(-1);
    setLoading(false);

    if (clearQuery) {
      setSearchQuery('');
    }
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    submittedRef.current = true;
    closeSearch(true);
    setMobileOpen(false);
    inputRef.current?.blur();
  }, [pathname, searchParams]);

  useEffect(() => {
    if (!mobileOpen) return;

    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setMobileOpen(false);
      }
    };

    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    // Capture also handles touch and descendants that stop event propagation.
    document.addEventListener('pointerdown', closeOnOutsidePress, true);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress, true);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileOpen]);

  useEffect(() => {
    const query = searchQuery.trim();

    if (submittedRef.current || query.length < 2) {
      if (query.length < 2) {
        setSuggestions([]);
        setSearchOpen(false);
        setSelectedIndex(-1);
      }
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      abortControllerRef.current?.abort();

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setLoading(true);

      try {
        const response = await fetch(
          `/api/search-products?q=${encodeURIComponent(query)}`,
          {
            signal: controller.signal,
            cache: 'no-store',
          }
        );

        if (!response.ok) {
          throw new Error(`Search failed: ${response.status}`);
        }

        const data = await response.json();

        if (controller.signal.aborted || submittedRef.current) {
          return;
        }

        const products: Product[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.products)
            ? data.products
            : [];

        setSuggestions(products);
        setSelectedIndex(-1);
        setSearchOpen(true);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }

        if (!submittedRef.current) {
          setSuggestions([]);
          setSelectedIndex(-1);
          setSearchOpen(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    return () => abortControllerRef.current?.abort();
  }, []);

  const submitSearch = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();

    const query = searchQuery.trim();
    if (!query) return;

    submittedRef.current = true;
    closeSearch(true);
    inputRef.current?.blur();

    router.push(`/products?q=${encodeURIComponent(query)}`);
  };

  const openProduct = (product: Product) => {
    submittedRef.current = true;
    closeSearch(true);
    inputRef.current?.blur();
    router.push(`/products/${product.slug}`);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setSearchOpen(false);
      setSelectedIndex(-1);
      inputRef.current?.blur();
      return;
    }

    if (!searchOpen || suggestions.length === 0) {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitSearch();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((index) =>
        index < suggestions.length - 1 ? index + 1 : 0
      );
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((index) =>
        index > 0 ? index - 1 : suggestions.length - 1
      );
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();

      const selectedProduct = suggestions[selectedIndex];
      if (selectedProduct) {
        openProduct(selectedProduct);
      } else {
        submitSearch();
      }
    }
  };

  return (
    <header
      ref={headerRef}
      className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-navy-700 bg-navy-900/85 shadow-lg shadow-black/30 backdrop-blur-md'
          : 'border-b border-navy-800 bg-navy-900/80 backdrop-blur-md'
      }`}
    >
      <div className="hidden border-b border-gold-500/15 bg-navy-900/40 md:block">
        <div className="page-container flex items-center justify-between py-2">
          <p className="text-xs text-slate-400">
            Worldwide Industrial Automation Spare Parts Supplier — UAE
          </p>

          <div className="flex items-center gap-4 text-xs text-slate-400">
            <a
              href="https://wa.me/971554835199"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-gold-500"
            >
              +971 55 483 5199
            </a>

            <span>|</span>

            <a
              href="mailto:info@orbit-surplus.com"
              className="transition-colors hover:text-gold-500"
            >
              info@orbit-surplus.com
            </a>
          </div>
        </div>
      </div>

      <div className="page-container">
        <div className="flex h-20 items-center justify-between gap-4">
          <Link href="/" onClick={() => setMobileOpen(false)} className="flex shrink-0 items-center">
            <Image
              src="/logo.png"
              alt="Orbit Control Automation"
              width={280}
              height={76}
              priority
              className="h-14 w-auto md:h-[68px]"
            />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded px-3 py-2 text-sm font-medium transition-colors ${
                  pathname === link.href
                    ? 'bg-gold-500/10 text-gold-500'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <div ref={searchRef} className="relative">
              <form
                onSubmit={submitSearch}
                className="flex items-center overflow-hidden rounded-md border border-navy-500 bg-navy-700 transition-all focus-within:border-gold-500 focus-within:ring-1 focus-within:ring-gold-500"
              >
                <Search size={15} className="ml-3 shrink-0 text-slate-400" />

                <input
                  ref={inputRef}
                  name="q"
                  type="text"
                  autoComplete="off"
                  aria-label="Search products by part number"
                  placeholder="Search part number..."
                  value={searchQuery}
                  onFocus={() => {
                    submittedRef.current = false;
                    if (searchQuery.trim() && suggestions.length > 0) {
                      setSearchOpen(true);
                    }
                  }}
                  onChange={(event) => {
                    submittedRef.current = false;
                    setSearchQuery(event.target.value);
                    setSelectedIndex(-1);
                  }}
                  onKeyDown={handleKeyDown}
                  className="w-52 bg-transparent px-2.5 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500 xl:w-60"
                />
              </form>

              {searchOpen && searchQuery.trim() && (
                <div className="absolute right-0 top-full z-50 mt-2 w-[430px] overflow-hidden rounded-xl border border-navy-600 bg-navy-800 shadow-2xl shadow-black/50">
                  {loading ? (
                    <div className="px-4 py-5 text-center text-sm text-slate-400">
                      Searching...
                    </div>
                  ) : suggestions.length > 0 ? (
                    <>
                      {suggestions.map((product, index) => (
                        <button
                          key={product.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(index)}
                          onClick={() => openProduct(product)}
                          className={`flex w-full items-start gap-3 border-b border-navy-700 px-4 py-3 text-left transition-colors last:border-0 ${
                            selectedIndex === index
                              ? 'bg-navy-700'
                              : 'hover:bg-navy-700'
                          }`}
                        >
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-navy-600 bg-white">
                            <Image
                              src={product.imageUrl || '/placeholder-product.jpg'}
                              alt={product.name}
                              fill
                              sizes="48px"
                              unoptimized
                              className="object-cover"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              {getDisplayPartNumber(product.partNumber) && (
                                <span className="font-mono text-xs font-semibold text-gold-500">
                                  {getDisplayPartNumber(product.partNumber)}
                                </span>
                              )}
                              {getDisplayBrand(product.brand) && (
                                <span className="text-xs text-slate-500">
                                  {getDisplayBrand(product.brand)}
                                </span>
                              )}
                            </div>

                            <p className="truncate text-sm text-slate-200">
                              {product.name}
                            </p>

                            <div className="mt-0.5 flex items-center gap-2">
                              <span className="text-xs text-slate-500">
                                {product.category}
                              </span>
                              <span
                                className={`text-xs ${
                                  product.inStock
                                    ? 'text-emerald-400'
                                    : product.siteStockStatus === 'out_of_stock'
                                      ? 'font-semibold text-red-300'
                                      : 'text-slate-500'
                                }`}
                              >
                                {product.inStock
                                  ? '● In Stock'
                                  : ('○ ' + (siteStockLabel(product.siteStockStatus) ?? 'Check availability'))}
                              </span>
                            </div>
                          </div>

                          <span className="shrink-0 text-xs font-semibold text-gold-500">
                            View →
                          </span>
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => submitSearch()}
                        className="block w-full px-4 py-3 text-center text-xs font-semibold text-gold-500 transition-colors hover:bg-navy-700"
                      >
                        Search all results for &quot;{searchQuery}&quot; →
                      </button>
                    </>
                  ) : (
                    <div className="px-4 py-4 text-center">
                      <p className="text-sm font-semibold text-white">
                        No matching products found
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Submit an RFQ and we will help source this part.
                      </p>
                      <Link
                        href={`/rfq?part=${encodeURIComponent(searchQuery.trim())}`}
                        onClick={() => closeSearch(true)}
                        className="mt-3 inline-flex rounded-lg bg-gold-500 px-4 py-2 text-xs font-semibold text-navy-900 transition hover:bg-gold-400"
                      >
                        Submit RFQ
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            <ShareButton
              title="Orbit Control Automation"
              text="Visit Orbit Control Automation for industrial automation and surplus spare parts."
              url={SITE_URL}
              label="Share"
              className="btn-outline-slate justify-center px-4 py-2 text-sm"
            />

            <Link href="/rfq" className="btn-gold px-5 py-2 text-sm">
              Request Quote
            </Link>
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            className="p-2 text-slate-300 transition-colors hover:text-white lg:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-navigation" className="animate-fade-in border-t border-navy-700 bg-navy-800 lg:hidden">
          <div className="page-container space-y-1 py-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`block rounded px-4 py-2.5 text-sm font-medium transition-colors ${
                  pathname === link.href
                    ? 'bg-gold-500/10 text-gold-500'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            ))}

            <Link
              href="/sell-surplus"
              onClick={() => setMobileOpen(false)}
              className="block rounded px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
            >
              Sell Surplus
            </Link>

            <ShareButton
              title="Orbit Control Automation"
              text="Visit Orbit Control Automation for industrial automation and surplus spare parts."
              url={SITE_URL}
              label="Share website"
              onShareFinished={() => setMobileOpen(false)}
              className="flex w-full items-center gap-2 rounded px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
            />

            <div className="border-t border-navy-700 pt-3">
              <Link href="/rfq" onClick={() => setMobileOpen(false)} className="btn-gold w-full justify-center text-sm">
                Request a Quote
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
