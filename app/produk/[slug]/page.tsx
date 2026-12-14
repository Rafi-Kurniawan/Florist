import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getUserSession } from '@/lib/user-auth';
import ProductDetailClient from './ProductDetailClient';

interface ProductDetailPageProps {
  params: {
    slug: string;
  };
}

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  let sessionUser = null;
  try {
    sessionUser = await getUserSession();
  } catch {
    sessionUser = null;
  }

  if (!sessionUser) {
    redirect(`/masuk?next=${encodeURIComponent(`/produk/${params.slug}`)}`);
  }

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
