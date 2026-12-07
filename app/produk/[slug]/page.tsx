import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { formatRupiah } from '@/lib/pricing';
import ProductDetailClient from './ProductDetailClient';

interface ProductDetailPageProps {
  params: {
    slug: string;
  };
}

export const revalidate = 60;

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const product = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: {
      occasions: {
        include: { occasion: true },
      },
    },
  });

  if (!product) {
    notFound();
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ProductDetailClient product={product} />
    </div>
  );
}
