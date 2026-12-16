import { NextRequest, NextResponse } from 'next/server';
import { searchSupabaseProducts } from '@/lib/supabase-products';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim() || '';

  if (q.length < 2) {
    return NextResponse.json([]);
  }

  if (q.length > 120) {
    return NextResponse.json(
      { error: 'Search query is too long.' },
      { status: 400 },
    );
  }

  const products = await searchSupabaseProducts(q, 8);

  const results = products.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    category: product.category,
    partNumber: product.partNumber,
    imageUrl: product.imageUrl,
    inStock: product.inStock,
    siteStockStatus: product.siteStockStatus,
  }));

  return NextResponse.json(results, {
    headers: {
      'Cache-Control': 'private, no-store, max-age=0',
    },
  });
}
