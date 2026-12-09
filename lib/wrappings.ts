export interface BouquetWrappingOption {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  accentColor: string;
}

export const BOUQUET_WRAPPINGS: BouquetWrappingOption[] = [
  {
    id: 'korean-black-gold',
    name: 'Korean Matte Black',
    subtitle: 'Kertas hitam matte elegan & pita satin hitam mewah',
    image: '/images/wrappings/korean-black-gold.png',
    accentColor: '#1f2937',
  },
  {
    id: 'blush-pink-korean',
    name: 'Blush Pink Korean',
    subtitle: 'Kertas pink pastel lembut ala Korea & pita satin rose',
    image: '/images/wrappings/blush-pink-korean.png',
    accentColor: '#f472b6',
  },
  {
    id: 'ivory-champagne',
    name: 'Ivory Champagne Satin',
    subtitle: 'Kertas putih gading mutiara & pita satin champagne emas',
    image: '/images/wrappings/ivory-champagne.png',
    accentColor: '#d97706',
  },
  {
    id: 'kraft-rustic',
    name: 'Kraft Rustic Vintage',
    subtitle: 'Kertas kraft cokelat klasik dengan renda katun & tali rami',
    image: '/images/wrappings/kraft-rustic.png',
    accentColor: '#92400e',
  },
  {
    id: 'sage-botanical',
    name: 'Sage Botanical Linen',
    subtitle: 'Kertas hijau sage natural yang menenangkan & pita senada',
    image: '/images/wrappings/sage-botanical-linen.png',
    accentColor: '#4d7c5b',
  },
];
