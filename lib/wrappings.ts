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
  {
    id: 'lilac-lavender-organza',
    name: 'Lilac Lavender Organza',
    subtitle: 'Kertas ungu pastel ala Korea dengan lapisan organza mutiara putih',
    image: '/images/wrappings/lilac-lavender-organza.png',
    accentColor: '#9333ea',
  },
  {
    id: 'burgundy-wine-velvet',
    name: 'Burgundy Wine Velvet',
    subtitle: 'Kertas merah marun velvet mewah dengan aksen tepian emas & pita satin',
    image: '/images/wrappings/burgundy-wine-velvet.png',
    accentColor: '#881337',
  },
  {
    id: 'sky-blue-tulle',
    name: 'Sky Blue Cloud Tulle',
    subtitle: 'Kertas biru langit lembut dengan tulle awan putih berenda',
    image: '/images/wrappings/sky-blue-tulle.png',
    accentColor: '#0284c7',
  },
  {
    id: 'frosted-mica-gold',
    name: 'Frosted Mica Gold',
    subtitle: 'Wrapping mika buram transparan modern dengan list emas & pita krim',
    image: '/images/wrappings/frosted-mica-gold.png',
    accentColor: '#ca8a04',
  },
  {
    id: 'terracotta-linen',
    name: 'Terracotta Warm Linen',
    subtitle: 'Kertas linen hangat warna terakota dengan tisu krem natural',
    image: '/images/wrappings/terracotta-linen.png',
    accentColor: '#c2410c',
  },
];

export const GIFT_BOX_WRAPPINGS: BouquetWrappingOption[] = [
  {
    id: 'box-blush-luxury',
    name: 'Blush Ribbon Box',
    subtitle: 'Kotak rigid blush pink dengan kertas cacah & pita satin dusty rose',
    image: '/images/boxes/blush-luxury.png',
    accentColor: '#f43f5e',
  },
  {
    id: 'box-black-gold',
    name: 'Black Noir Gold Box',
    subtitle: 'Kotak hitam matte mewah dengan list emas & pita satin gold',
    image: '/images/boxes/black-gold.png',
    accentColor: '#d97706',
  },
  {
    id: 'box-ivory-ribbon',
    name: 'Ivory Pearl Box',
    subtitle: 'Kotak putih gading klasik dengan isian kertas cacah & pita sampanye',
    image: '/images/boxes/ivory-ribbon.png',
    accentColor: '#eab308',
  },
  {
    id: 'box-kraft-rustic',
    name: 'Kraft Rustic Box',
    subtitle: 'Kotak kertas kraft natural hangat dengan pita satin burgundy',
    image: '/images/boxes/kraft-rustic.png',
    accentColor: '#92400e',
  },
  {
    id: 'box-sage-velvet',
    name: 'Sage Velvet Box',
    subtitle: 'Kotak velvet hijau sage lembut dengan pita satin emerald',
    image: '/images/boxes/sage-velvet.png',
    accentColor: '#059669',
  },
];

export const HAMPERS_WRAPPINGS: BouquetWrappingOption[] = [
  {
    id: 'hamper-natural-rattan',
    name: 'Natural Rattan Hamper',
    subtitle: 'Keranjang rotan honey berlapis linen krem dengan pita dusty rose',
    image: '/images/hampers/natural-rattan.png',
    accentColor: '#b45309',
  },
  {
    id: 'hamper-white-wicker',
    name: 'Ivory White Wicker',
    subtitle: 'Keranjang anyaman putih gading dengan kain blush & pita sampanye',
    image: '/images/hampers/white-wicker.png',
    accentColor: '#eab308',
  },
  {
    id: 'hamper-espresso-woven',
    name: 'Espresso Luxury Hamper',
    subtitle: 'Anyaman rotan cokelat tua elegan dengan pita satin gold',
    image: '/images/hampers/espresso-woven.png',
    accentColor: '#78350f',
  },
  {
    id: 'hamper-sage-picnic',
    name: 'Botanical Sage Hamper',
    subtitle: 'Keranjang tangkai rotan berlapis kain sage green & pita emerald',
    image: '/images/hampers/sage-picnic.png',
    accentColor: '#059669',
  },
  {
    id: 'hamper-seagrass-boho',
    name: 'Seagrass Boho Hamper',
    subtitle: 'Keranjang anyaman seagrass natural dua pegangan & pita terakota',
    image: '/images/hampers/seagrass-boho.png',
    accentColor: '#c2410c',
  },
];
