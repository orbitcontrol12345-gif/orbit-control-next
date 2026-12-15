import {
  getSupabaseProductsPage,
  getVisibleProductsCount,
} from '@/lib/supabase-products';
import {
  getProductSitemapCount,
  PRODUCT_SITEMAP_PAGES_PER_BATCH,
  PRODUCT_SITEMAP_PAGE_SIZE,
} from '@/lib/product-sitemaps';

const SITE_URL = 'https://www.orbit-surplus.com';

export const dynamic = 'force-static';
export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

// Reuse the public large gallery rendition already served by Next Image.
// This keeps image URLs on the canonical domain and adds no optimizer variants.
function getSitemapImageUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;

  try {
    const src = new URL(value.trim(), SITE_URL);
    if (src.protocol !== 'https:' || src.username || src.password ||
        src.hash || src.port) return null;

    if (src.origin === SITE_URL) {
      // Real local photos are eligible; generic placeholders and routes are not.
      return /[.](?:avif|gif|jpe?g|png|webp)$/i.test(src.pathname) &&
        !/^\/(?:api|admin|_next)\//i.test(src.pathname) &&
        !/(?:^|\/)(?:placeholder[^/]*|og-image[.][^/]+)$/i.test(src.pathname)
        ? src.href : null;
    }

    const allowed =
      (src.hostname === 'pub-e11286a0a91241bfbfe0d74a29552eed.r2.dev' &&
        src.pathname.startsWith('/orbit-control/products/') &&
        [...src.searchParams.keys()].every((key) => key === 'v')) ||
      (src.hostname === 'i.ebayimg.com' && !src.search) ||
      (src.hostname === 'xofucnqpqmxztazhtqix.supabase.co' &&
        src.pathname.startsWith('/storage/v1/object/public/') && !src.search);
    if (!allowed) return null;

    return `${SITE_URL}/_next/image?${new URLSearchParams({
      url: src.href,
      w: '1600',
      q: '75',
    })}`;
  } catch {
    return null;
  }
}

function formatLastModified(
  value?: string,
): string | null {
  if (!value) {
    return null;
  }

  const timestamp = new Date(value);

  return Number.isNaN(timestamp.getTime())
    ? null
    : timestamp.toISOString();
}

function parseBatchNumber(
  value: string,
  sitemapCount: number,
): number | null {
  const normalizedValue = value.replace(/\.xml$/i, '');
  const batchNumber = Number(normalizedValue);

  if (
    !Number.isInteger(batchNumber) ||
    batchNumber < 1 ||
    batchNumber > sitemapCount
  ) {
    return null;
  }

  return batchNumber;
}

export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{
      batch: string;
    }>;
  },
) {
  const { batch } = await params;
  const productCount = await getVisibleProductsCount();
  const productSitemapCount =
    getProductSitemapCount(productCount);
  const batchNumber = parseBatchNumber(
    batch,
    productSitemapCount,
  );

  if (!batchNumber) {
    return new Response('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }

  const startPage =
    (batchNumber - 1) *
      PRODUCT_SITEMAP_PAGES_PER_BATCH +
    1;

  const pageNumbers = Array.from(
    {
      length: PRODUCT_SITEMAP_PAGES_PER_BATCH,
    },
    (_, index) => startPage + index,
  );

  const results = await Promise.allSettled(
    pageNumbers.map((page) =>
      getSupabaseProductsPage({
        page,
        perPage: PRODUCT_SITEMAP_PAGE_SIZE,
      }),
    ),
  );

  const failedRequests = results.filter(
    (result) => result.status === 'rejected',
  );

  if (failedRequests.length === results.length) {
    return new Response(
      'Unable to generate product sitemap',
      {
        status: 503,
        headers: {
          'Content-Type':
            'text/plain; charset=utf-8',
          'Retry-After': '3600',
        },
      },
    );
  }

  if (failedRequests.length > 0) {
    console.error(
      `Product sitemap batch ${batchNumber}: ${failedRequests.length} Supabase page requests failed.`,
    );
  }

  const products = results.flatMap((result) => {
    if (result.status !== 'fulfilled') {
      return [];
    }

    return result.value.products;
  });

  const uniqueProducts = Array.from(
    new Map(
      products
        .filter(
          (product) =>
            typeof product.slug === 'string' &&
            product.slug.trim().length > 0,
        )
        .map((product) => [
          product.slug.trim(),
          product,
        ]),
    ).values(),
  );

  
  const urls = uniqueProducts
    .map((product) => {
      const productUrl =
        `${SITE_URL}/products/` +
        encodeURIComponent(product.slug.trim());
      const lastModified = formatLastModified(
        product.updatedAt || product.createdAt,
      );

      const imageUrl = getSitemapImageUrl(product.imageUrl);

      return `  <url>
    <loc>${escapeXml(productUrl)}</loc>
${lastModified ? `    <lastmod>${lastModified}</lastmod>\n` : ''}    <priority>0.8</priority>
${imageUrl ? `    <image:image><image:loc>${escapeXml(imageUrl)}</image:loc></image:image>\n` : ''}  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type':
        'application/xml; charset=utf-8',
      'Cache-Control':
        'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
