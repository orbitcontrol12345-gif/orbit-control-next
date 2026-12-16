import { siteStockLabel } from '@/lib/site-stock-pilot';
import ProductGallery from "@/components/product/ProductGallery";
import CopyableProductTitle from "@/components/product/CopyableProductTitle";

import JsonLd from "@/components/seo/JsonLd";
import ProductCard from "@/components/products/ProductCard";
import { buildProductSeo } from "@/lib/seo/productSeo";
import {
  cleanProductDisplayText,
  getDisplayBrand,
  getDisplayCategory,
  getDisplayPartNumber,
  getDisplaySku,
} from "@/lib/product-display";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";

import {
  CheckCircle,
  XCircle,
  FileText,
  ChevronRight,
  MessageSquare,
  Tag,
  Boxes,
  Building2,
} from "lucide-react";

import {
  getSupabaseProductBySlug,
  getSupabaseRelatedProducts,
} from "@/lib/supabase-products";

export const revalidate = 300;

const SITE_URL = "https://www.orbit-surplus.com";

interface Props {
  params: Promise<{
    slug: string;
  }>;
}

function uniqueImages(values: Array<string | null | undefined>): string[] {
  return [
    ...new Set(
      values.filter(
        (value): value is string =>
          typeof value === "string" && value.trim().length > 0,
      ),
    ),
  ];
}

function getProductReference(product: {
  sku?: string | null;
  slug?: string | null;
}): string | null {
  const displaySku = getDisplaySku(product.sku);

  if (displaySku) {
    return displaySku;
  }

  return product.slug?.match(/^(\d{12})(?:-|$)/)?.[1] || null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getSupabaseProductBySlug(slug);

  if (!product) {
    return {
      title: "Product Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const validBrand = getDisplayBrand(product.brand);
  const validPartNumber = getDisplayPartNumber(product.partNumber);
  const productReference = getProductReference(product);

  const seo = buildProductSeo({
    brand: validBrand,
    manufacturer: validBrand,
    partNumber: validPartNumber,
    name: product.name,
    description: product.description,
    condition: product.condition,
    category:
      product.category || product.tags?.[0] || "Industrial Automation Parts",
  });

  const { partNumber, title, metaDescription, description, imageAlt } = seo;

  const canonicalSlug = product.slug || slug;
  const productPath = `/products/${encodeURIComponent(canonicalSlug)}`;
  const productUrl = `${SITE_URL}${productPath}`;

  const image =
    product.r2ImageUrl || product.imageUrl || `${SITE_URL}/og-image.jpg`;

  return {
    title: {
      absolute: `${title} | Orbit Control`,
    },
    description: metaDescription,

    alternates: {
      canonical: productUrl,
    },

    robots: {
      index: true,
      follow: true,

      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },

    openGraph: {
      type: "website",
      siteName: "Orbit Control Automation",
      title,
      description: metaDescription,
      url: productUrl,

      images: [
        {
          url: image,
          alt: imageAlt,
        },
      ],
    },

    twitter: {
      card: "summary_large_image",
      title,
      description: metaDescription,
      images: [image],
    },

    other: {
      ...(validBrand ? { "product:brand": validBrand } : {}),
      ...(productReference || partNumber
        ? {
            "product:retailer_item_id":
              productReference || partNumber,
          }
        : {}),
      "product:condition": product.condition || "Used",
      ...(product.siteStockStatus === 'check_availability' ? {} : {
        "product:availability": product.siteStockStatus === 'out_of_stock'
          ? 'out of stock' : product.inStock ? 'in stock' : 'available for order',
      }),
    },
  };
}

function ConditionBadge({ condition }: { condition: string }) {
  const map: Record<string, string> = {
    New: "badge-condition-new",
    Used: "badge-condition-used",
    Refurbished: "badge-condition-refurbished",
    "Not Working": "badge-condition-not-working",
  };

  return (
    <span
      className={`${
        map[condition] || "badge-condition-used"
      } px-3 py-1 text-sm`}
    >
      {condition}
    </span>
  );
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await getSupabaseProductBySlug(slug);

  if (!product) {
    notFound();
  }
  const requestedSlug = decodeURIComponent(slug);

  if (product.slug && requestedSlug !== product.slug) {
    permanentRedirect(`/products/${encodeURIComponent(product.slug)}`);
  }

  const validBrand = getDisplayBrand(product.brand);
  const validPartNumber = getDisplayPartNumber(product.partNumber);
  const productReference = getProductReference(product);

  const seo = buildProductSeo({
    brand: validBrand,
    manufacturer: validBrand,
    partNumber: validPartNumber,
    name: product.name,
    description: product.description,
    condition: product.condition,
  });

  const related = await getSupabaseRelatedProducts(product);

  const relatedTags = Array.from(
    new Set(
      [
        productReference,
        validPartNumber,
        validBrand,
        getDisplayCategory(product.category),
      ]
        .map((value) => cleanProductDisplayText(value))
        .filter(Boolean),
    ),
  );

  const canonicalSlug = product.slug || slug;
  const productUrl = `${SITE_URL}/products/${encodeURIComponent(canonicalSlug)}`;

  const productImages = uniqueImages([
    product.r2ImageUrl,
    product.imageUrl,
    ...(product.r2GalleryUrls || []),
    ...(product.ebayGalleryUrls || []),
  ]);

  const primaryImage =
    productImages[0] || `${SITE_URL}/placeholder-product.jpg`;

  const schemaDescription = seo.description;

  const itemPageSchema = {
    "@context": "https://schema.org",
    "@type": "ItemPage",
    "@id": `${productUrl}#webpage`,

    url: productUrl,
    name: product.name,
    description: schemaDescription,
    inLanguage: "en",

    isPartOf: {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Orbit Control Automation",
    },

    primaryImageOfPage: {
      "@type": "ImageObject",
      url: primaryImage,
      contentUrl: primaryImage,
      caption: product.name,
    },

    breadcrumb: {
      "@id": `${productUrl}#breadcrumb`,
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${productUrl}#breadcrumb`,

    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Products",
        item: `${SITE_URL}/products`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: validPartNumber || product.name,
        item: productUrl,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-navy-900 pt-20">
      <JsonLd id={`item-page-schema-${product.id}`} data={itemPageSchema} />

      <JsonLd id={`breadcrumb-schema-${product.id}`} data={breadcrumbSchema} />

      <div className="border-b border-navy-700 bg-navy-800">
        <div className="page-container py-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-slate-500"
          >
            <Link href="/" className="hover:text-gold-500">
              Home
            </Link>

            <ChevronRight size={12} />

            <Link href="/products" className="hover:text-gold-500">
              Products
            </Link>

            <ChevronRight size={12} />

            <span className="max-w-xs truncate text-slate-300">
              {validPartNumber || product.name}
            </span>
          </nav>
        </div>
      </div>

      <section className="border-b border-navy-600 bg-gradient-to-r from-navy-800 to-navy-700">
        <div className="page-container py-12">
          {validBrand && (
            <div className="mb-3 flex items-center gap-3">
              <span className="text-sm font-bold uppercase tracking-wider text-gold-500">
                {validBrand}
              </span>

              <span className="text-slate-600">•</span>
            </div>
          )}

          <CopyableProductTitle title={product.name} />

          <p className="max-w-3xl text-slate-300">
            Industrial automation spare part available for RFQ, worldwide
            shipping and fast quotation support.
          </p>
        </div>
      </section>

      <div className="page-container py-10">
        <div className="mb-14 grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="sticky top-24">
              <ProductGallery
                r2GalleryUrls={product.r2GalleryUrls}
                ebayGalleryUrls={product.ebayGalleryUrls}
                mainImageUrl={product.r2ImageUrl || product.imageUrl}
                alt={[validBrand, validPartNumber, product.name]
                  .filter(Boolean)
                  .join(" ")}
                shareTitle={`${validPartNumber ? `${validPartNumber} — ` : ""}${product.name}`}
                shareText={`Orbit Control Automation${validPartNumber ? ` — Part ${validPartNumber}` : ""}: ${product.name}`}
                shareUrl={productUrl}
                shareImageName={validPartNumber || productReference || product.name}
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="mb-5 grid grid-cols-12 gap-3">
              {validPartNumber && (
                <div className="col-span-7 rounded-xl border border-gold-500/30 bg-gold-500/5 p-5">
                  <p className="mb-1 flex items-center gap-1 text-xs uppercase tracking-wider text-gold-500">
                    <Tag size={12} />
                    Part Number
                  </p>

                  <p className="font-mono text-3xl font-bold tracking-wide text-white">
                    {validPartNumber}
                  </p>
                </div>
              )}

              <div
                className={`rounded-lg border border-navy-700 bg-navy-800 p-3 ${
                  validPartNumber ? "col-span-2" : "col-span-6"
                }`}
              >
                <p className="mb-1 text-xs text-slate-500">Condition</p>

                <ConditionBadge condition={product.condition} />
              </div>

              <div
                className={`rounded-lg border border-navy-700 bg-navy-800 p-3 ${
                  validPartNumber ? "col-span-3" : "col-span-6"
                }`}
              >
                <p className="mb-1 text-xs text-slate-500">Availability</p>

                {product.inStock ? (
                  <div className="flex items-center gap-1.5">
                    <CheckCircle size={14} className="text-emerald-400" />

                    <span className="text-sm font-semibold text-emerald-400">
                      In Stock
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <XCircle size={14} className="text-slate-500" />

                    <span className={`text-sm ${product.siteStockStatus === "out_of_stock" ? "font-semibold text-red-300" : "text-slate-400"}`}>{siteStockLabel(product.siteStockStatus) ?? "RFQ"}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="mb-8 rounded-xl border border-navy-700 bg-navy-800 overflow-hidden">
              <div className="border-b border-navy-700 px-5 py-4">
                <h2 className="text-lg font-bold text-white">
                  Product Specifications
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2">
                {validBrand && (
                  <div className="flex justify-between border-b border-navy-700 px-5 py-3">
                    <span className="text-slate-400">Manufacturer</span>
                    <span className="font-semibold text-white">
                      {validBrand}
                    </span>
                  </div>
                )}

                {validPartNumber && (
                  <div className="flex justify-between border-b border-navy-700 px-5 py-3">
                    <span className="text-slate-400">Part Number</span>
                    <span className="font-mono font-semibold text-gold-500">
                      {validPartNumber}
                    </span>
                  </div>
                )}

                <div className="flex justify-between border-b border-navy-700 px-5 py-3">
                  <span className="text-slate-400">Condition</span>
                  <span className="text-white">{product.condition}</span>
                </div>

                <div className="flex justify-between border-b border-navy-700 px-5 py-3">
                  <span className="text-slate-400">Availability</span>
                  <span className={product.siteStockStatus === "out_of_stock" ? "font-semibold text-red-300" : "text-white"}>
                    {siteStockLabel(product.siteStockStatus) ?? (product.inStock ? "In Stock" : "Request For Quote")}
                  </span>
                </div>

                {(productReference || validPartNumber) && (
                  <div className="flex justify-between border-b border-navy-700 px-5 py-3">
                    <span className="text-slate-400">SKU</span>
                    <span className="font-mono text-white">
                      {productReference || validPartNumber}
                    </span>
                  </div>
                )}

                <div className="flex justify-between border-b border-navy-700 px-5 py-3">
                  <span className="text-slate-400">Shipping</span>
                  <span className="text-white">DHL / FedEx Worldwide</span>
                </div>
              </div>
            </div>
            <div className="mb-6">
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-300">
                Description
              </h2>

              <div className="space-y-5 text-sm leading-8 text-slate-300">
                {seo.description
                  .split("\n\n")
                  .filter(Boolean)
                  .map((paragraph, index) => (
                    <p
                      key={`${product.id}-description-${index}`}
                      className={
                        index === 0 ? "font-medium text-slate-200" : ""
                      }
                    >
                      {paragraph}
                    </p>
                  ))}
              </div>
            </div>

            <div className="mb-6 grid gap-3 sm:grid-cols-2">
              <Link
                href={`/rfq?part=${encodeURIComponent(
                  validPartNumber || productReference || product.name,
                )}&name=${encodeURIComponent(product.name)}`}
                rel="nofollow"
                className="btn-gold flex-1 justify-center py-3 text-base"
              >
                <FileText size={17} />
                Request a Quote
              </Link>

              <Link
                href={`/contact?part=${encodeURIComponent(
                  validPartNumber || productReference || product.name,
                )}`}
                rel="nofollow"
                className="btn-outline-slate flex-1 justify-center py-3 text-base"
              >
                <MessageSquare size={17} />
                Ask About This Item
              </Link>

            </div>

            <div className="mb-6 grid grid-cols-2 gap-3">
              {[
                "Worldwide Shipping",
                "RFQ Response Within 24 Hours",
                "New • Used • Surplus",
                "Global Industrial Supply",
              ].map((text) => (
                <div
                  key={text}
                  className="rounded-lg border border-navy-700 bg-navy-800 p-3 text-center"
                >
                  <p className="text-xs font-semibold text-gold-500">{text}</p>
                </div>
              ))}
            </div>

            {validBrand && (
              <div className="flex items-center gap-2 rounded-lg border border-navy-700 bg-navy-800 p-3">
                <Building2 size={15} className="shrink-0 text-slate-400" />

                <p className="text-xs text-slate-400">
                  Manufactured by{" "}
                  <span className="font-semibold text-gold-500">
                    {validBrand}
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>

        {relatedTags.length > 0 && (
          <div className="mb-10">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
              Related Tags
            </h2>

            <div className="flex flex-wrap gap-2">
              {relatedTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded border border-navy-700 bg-navy-800 px-3 py-1 text-xs text-slate-400"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {related.length > 0 && (
          <section className="mt-14 rounded-3xl border border-navy-700 bg-navy-800 p-8">
            <h2 className="mb-7 text-2xl font-bold text-white">
              Related Products
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related
                .filter((item) => item.id !== product.id)
                .slice(0, 4)
                .map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
