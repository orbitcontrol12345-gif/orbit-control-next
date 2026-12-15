import type { Metadata } from 'next';
import ContactPage from '@/components/contact/ContactPage';

type Props = { searchParams: Promise<{ part?: string | string[] }> };

async function getPart({ searchParams }: Props): Promise<string> {
  const value = (await searchParams).part;
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 160)
    : '';
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return (await getPart(props)) ? {
    robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
  } : {};
}

export default async function Page(props: Props) {
  const part = await getPart(props);
  return <ContactPage key={part} part={part} />;
}
