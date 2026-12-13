import { PrismaClient, ComponentKind } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Memulai Seeding Data PRD Toko Kado & Buket ---');

  // 1. Akun Admin
  const adminEmail = process.env.ADMIN_SEED_EMAIL || 'admin@florist.com';
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || 'AdminPassword123!';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: { password_hash: passwordHash, is_active: true },
    create: {
      email: adminEmail,
      password_hash: passwordHash,
      role: 'ADMIN',
      is_active: true,
    },
  });
  console.log(`✓ Admin dibuat: ${adminEmail}`);

  // 1b. Akun Demo Pembeli
  const demoEmail = 'demo@florist.com';
  const demoPasswordHash = await bcrypt.hash('DemoPassword123!', 10);

  await prisma.user.upsert({
    where: { email: demoEmail },
    update: {
      name: 'Pembeli Demo',
      phone: '081234567890',
      address: 'Jl. Melati Indah No. 12, Jakarta Selatan',
      passwordHash: demoPasswordHash,
    },
    create: {
      email: demoEmail,
      name: 'Pembeli Demo',
      phone: '081234567890',
      address: 'Jl. Melati Indah No. 12, Jakarta Selatan',
      passwordHash: demoPasswordHash,
    },
  });
  console.log(`✓ Akun demo pembeli dibuat: ${demoEmail}`);

  // 2. Pengaturan (Setting)
  const initialSettings = [
    { key: 'store_name', value: 'Florist & Hampers Studio' },
    { key: 'admin_whatsapp', value: '6281234567890' },
    { key: 'support_hours', value: '08:00 - 18:00 WIB' },
    { key: 'lead_time_days', value: '1' },
    { key: 'default_daily_capacity', value: '10' },
    { key: 'reservation_ttl_minutes', value: '60' },
    { key: 'card_max_chars', value: '200' },
    { key: 'enable_time_window', value: 'false' },
    { key: 'pii_retention_months', value: '12' },
  ];

  for (const s of initialSettings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: { key: s.key, value: s.value },
    });
  }
  console.log('✓ Pengaturan awal tersimpan');

  // 3. Acara (Occasion)
  const occasionsData = [
    { name: 'Wisuda', slug: 'wisuda', sort_order: 1 },
    { name: 'Ulang Tahun', slug: 'ulang-tahun', sort_order: 2 },
    { name: 'Hampers Acara', slug: 'hampers-acara', sort_order: 3 },
  ];

  const occasions: Record<string, any> = {};
  for (const occ of occasionsData) {
    const o = await prisma.occasion.upsert({
      where: { slug: occ.slug },
      update: { name: occ.name, sort_order: occ.sort_order, is_active: true },
      create: { name: occ.name, slug: occ.slug, sort_order: occ.sort_order, is_active: true },
    });
    occasions[occ.slug] = o;
  }
  console.log('✓ Acara terisi');

  // 4. Rentang Bujet (BudgetRange)
  const budgetRanges = [
    { label: '< Rp100.000', min_price: 0, max_price: 100000, sort_order: 1 },
    { label: 'Rp100.000–250.000', min_price: 100000, max_price: 250000, sort_order: 2 },
    { label: 'Rp250.000–500.000', min_price: 250000, max_price: 500000, sort_order: 3 },
    { label: '> Rp500.000', min_price: 500000, max_price: null, sort_order: 4 },
  ];

  for (const br of budgetRanges) {
    const existing = await prisma.budgetRange.findFirst({ where: { label: br.label } });
    if (existing) {
      await prisma.budgetRange.update({
        where: { id: existing.id },
        data: { min_price: br.min_price, max_price: br.max_price, sort_order: br.sort_order, is_active: true },
      });
    } else {
      await prisma.budgetRange.create({
        data: br,
      });
    }
  }
  console.log('✓ Rentang bujet terisi');

  // 5. Zona Pengiriman (DeliveryZone)
  const zonesData = [
    { name: 'Zona A (Dalam Kota radius 5km)', fee: 10000 },
    { name: 'Zona B (Sekitar Kota radius 5-15km)', fee: 20000 },
    { name: 'Zona C (Luar Wilayah Kota >15km)', fee: 35000 },
  ];

  for (const z of zonesData) {
    const existing = await prisma.deliveryZone.findFirst({ where: { name: z.name } });
    if (existing) {
      await prisma.deliveryZone.update({
        where: { id: existing.id },
        data: { fee: z.fee, is_active: true },
      });
    } else {
      await prisma.deliveryZone.create({
        data: { name: z.name, fee: z.fee, is_active: true },
      });
    }
  }
  console.log('✓ Zona pengiriman terisi');

  // 6. Jenis & Varian (BoxType & Variant)
  const boxTypesData = [
    {
      name: 'Buket',
      slug: 'buket',
      description: 'Rangkaian buket bunga atau kado elegan dengan wrapping premium',
      image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=600&auto=format&fit=crop',
      variants: [
        { name: 'Buket S (Kecil)', base_price: 75000, min_units: 3, capacity_units: 5 },
        { name: 'Buket M (Sedang)', base_price: 125000, min_units: 5, capacity_units: 10 },
        { name: 'Buket L (Besar)', base_price: 200000, min_units: 8, capacity_units: 15 },
      ],
    },
    {
      name: 'Kotak Kado',
      slug: 'kotak-kado',
      description: 'Kotak bingkisan kado eksklusif berpita dengan alas jerami dekoratif',
      image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop',
      variants: [
        { name: 'Kotak Kado S', base_price: 60000, min_units: 2, capacity_units: 4 },
        { name: 'Kotak Kado M', base_price: 110000, min_units: 4, capacity_units: 8 },
      ],
    },
    {
      name: 'Hampers',
      slug: 'hampers',
      description: 'Keranjang hampers anyam elegan cocok untuk perayaan dan bingkisan spesial',
      image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600&auto=format&fit=crop',
      variants: [
        { name: 'Hampers M', base_price: 150000, min_units: 6, capacity_units: 12 },
        { name: 'Hampers L', base_price: 250000, min_units: 10, capacity_units: 20 },
      ],
    },
  ];

  for (const bt of boxTypesData) {
    const box = await prisma.boxType.upsert({
      where: { slug: bt.slug },
      update: { name: bt.name, description: bt.description, image: bt.image, is_active: true },
      create: { name: bt.name, slug: bt.slug, description: bt.description, image: bt.image, is_active: true },
    });

    for (const v of bt.variants) {
      const existingV = await prisma.variant.findFirst({
        where: { box_type_id: box.id, name: v.name },
      });
      if (existingV) {
        await prisma.variant.update({
          where: { id: existingV.id },
          data: {
            base_price: v.base_price,
            min_units: v.min_units,
            capacity_units: v.capacity_units,
            is_active: true,
          },
        });
      } else {
        await prisma.variant.create({
          data: {
            box_type_id: box.id,
            name: v.name,
            base_price: v.base_price,
            min_units: v.min_units,
            capacity_units: v.capacity_units,
            is_active: true,
          },
        });
      }
    }
  }
  console.log('✓ Jenis dan varian perakit terisi');

  // 7. Kategori Komponen & Komponen (ISI & TAMBAHAN)
  const categoriesData = [
    {
      name: 'Bunga Segar & Kering',
      sort_order: 1,
      components: [
        {
          name: 'Mawar Merah (1 Tangkai)',
          legacyNames: ['Mawar Merah'],
          kind: ComponentKind.ISI,
          price: 12000,
          unit_size: 1,
          stock: 100,
          image: '/images/flowers/mawar-merah.png',
        },
        {
          name: 'Mawar Pink (1 Tangkai)',
          legacyNames: ['Mawar Pink'],
          kind: ComponentKind.ISI,
          price: 12000,
          unit_size: 1,
          stock: 100,
          image: '/images/flowers/mawar-pink.png',
        },
        {
          name: 'Mawar Putih (1 Tangkai)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 12000,
          unit_size: 1,
          stock: 100,
          image: '/images/flowers/mawar-putih.png',
        },
        {
          name: 'Tulip Pink Pastel (1 Tangkai)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 22000,
          unit_size: 1,
          stock: 80,
          image: '/images/flowers/tulip-pink.png',
        },
        {
          name: 'Bunga Matahari (1 Tangkai)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 18000,
          unit_size: 1,
          stock: 80,
          image: '/images/flowers/bunga-matahari.png',
        },
        {
          name: 'Lily Putih Casablanka (1 Tangkai)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 25000,
          unit_size: 1,
          stock: 60,
          image: '/images/flowers/lily-putih.png',
        },
        {
          name: 'Peony Blush (1 Tangkai)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 28000,
          unit_size: 1,
          stock: 60,
          image: '/images/flowers/peony-blush.png',
        },
        {
          name: 'Hydrangea Biru (1 Tangkai)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 26000,
          unit_size: 1,
          stock: 60,
          image: '/images/flowers/hydrangea-biru.png',
        },
        {
          name: 'Gerbera Daisy Peach (1 Tangkai)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 14000,
          unit_size: 1,
          stock: 90,
          image: '/images/flowers/gerbera-peach.png',
        },
        {
          name: "Baby's Breath (1 Tangkai)",
          legacyNames: ["Baby's Breath"],
          kind: ComponentKind.ISI,
          price: 8000,
          unit_size: 1,
          stock: 120,
          image: '/images/flowers/babys-breath.png',
        },
      ],
    },
    {
      name: 'Cokelat & Snack',
      sort_order: 2,
      components: [
        {
          name: 'Cokelat Batang Milk Almond (1 Pcs)',
          legacyNames: ['Cokelat Batang Silverqueen'],
          kind: ComponentKind.ISI,
          price: 18000,
          unit_size: 1,
          stock: 80,
          image: '/images/snacks/cokelat-milk-almond.png',
        },
        {
          name: 'Cokelat Truffle Emas (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 12000,
          unit_size: 1,
          stock: 100,
          image: '/images/snacks/cokelat-truffle-emas.png',
        },
        {
          name: 'Cokelat Wafer Hazelnut (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 16000,
          unit_size: 1,
          stock: 80,
          image: '/images/snacks/cokelat-wafer-hazelnut.png',
        },
        {
          name: 'Cokelat Dark Bar Premium (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 20000,
          unit_size: 1,
          stock: 70,
          image: '/images/snacks/cokelat-dark-bar.png',
        },
        {
          name: 'Cokelat Praline Hati (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 10000,
          unit_size: 1,
          stock: 120,
          image: '/images/snacks/cokelat-praline-hati.png',
        },
        {
          name: 'Wafer Roll Cokelat Mini (1 Pcs)',
          legacyNames: ['Snack Box Mini Spesial'],
          kind: ComponentKind.ISI,
          price: 14000,
          unit_size: 1,
          stock: 80,
          image: '/images/snacks/wafer-roll-mini.png',
        },
        {
          name: 'Biskuit Sandwich Cokelat (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 10000,
          unit_size: 1,
          stock: 100,
          image: '/images/snacks/biskuit-sandwich-cokelat.png',
        },
        {
          name: 'Macaron Rose Pastel (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 15000,
          unit_size: 1,
          stock: 60,
          image: '/images/snacks/macaron-rose-pastel.png',
        },
        {
          name: 'Macaron Matcha Krim (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 15000,
          unit_size: 1,
          stock: 60,
          image: '/images/snacks/macaron-matcha.png',
        },
        {
          name: 'Permen Lollipop Pelangi (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 8000,
          unit_size: 1,
          stock: 120,
          image: '/images/snacks/permen-lollipop-pelangi.png',
        },
      ],
    },
    {
      name: 'Boneka & Aksesoris Tambahan',
      sort_order: 3,
      components: [
        {
          name: 'Boneka Beruang Fluffy Cokelat (1 Pcs)',
          legacyNames: ['Boneka Mini Beruang Wisuda/Lucu'],
          kind: ComponentKind.ISI,
          price: 28000,
          unit_size: 1,
          stock: 60,
          image: '/images/accessories/boneka-beruang-fluffy.png',
        },
        {
          name: 'Boneka Beruang Cokelat Mini (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 25000,
          unit_size: 1,
          stock: 60,
          image: '/images/accessories/boneka-beruang-cokelat-hd.png',
        },
        {
          name: 'Boneka Beruang Krim Lucu (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 24000,
          unit_size: 1,
          stock: 60,
          image: '/images/accessories/boneka-beruang-krim.png',
        },
        {
          name: 'Boneka Panda Bambu Mini (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 25000,
          unit_size: 1,
          stock: 60,
          image: '/images/accessories/boneka-panda-mini.png',
        },
        {
          name: 'Topi Toga Wisuda Mini (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 15000,
          unit_size: 1,
          stock: 100,
          image: '/images/accessories/topi-wisuda-mini.png',
        },
        {
          name: 'Mahkota Permata Emas Mini (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 22000,
          unit_size: 1,
          stock: 80,
          image: '/images/accessories/mahkota-permata-emas.png',
        },
        {
          name: 'Mahkota Emas Klasik Mini (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 18000,
          unit_size: 1,
          stock: 80,
          image: '/images/accessories/mahkota-emas-mini.png',
        },
        {
          name: 'Kupu-Kupu Biru Dekorasi (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 10000,
          unit_size: 1,
          stock: 120,
          image: '/images/accessories/kupu-kupu-biru.png',
        },
        {
          name: 'Kupu-Kupu Klasik Dekorasi (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 10000,
          unit_size: 1,
          stock: 120,
          image: '/images/accessories/kupu-kupu-klasik.png',
        },
        {
          name: 'Kotak Kado Mini Pink (1 Pcs)',
          legacyNames: ['Kotak Kado Mini Pita Pink (1 Pcs)'],
          kind: ComponentKind.ISI,
          price: 16000,
          unit_size: 1,
          stock: 80,
          image: '/images/accessories/kotak-kado-pink-mini.png',
        },
        {
          name: 'Balon Foil Mini Karakter',
          legacyNames: [],
          kind: ComponentKind.TAMBAHAN,
          price: 10000,
          unit_size: 0,
          stock: null, // tak terbatas
          image: '/images/accessories/balon-foil-hati.png',
        },
        {
          name: 'Pita Satin Premium Gold/Silver',
          legacyNames: [],
          kind: ComponentKind.TAMBAHAN,
          price: 7000,
          unit_size: 0,
          stock: null, // tak terbatas
          image: '/images/accessories/pita-merah-satin.png',
        },
      ],
    },
    {
      name: 'Hiasan',
      sort_order: 4,
      components: [
        {
          name: 'Lampu LED Kawat Hangat (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 15000,
          unit_size: 1,
          stock: 100,
          image: '/images/decorations/lampu-led-fairy.png',
        },
        {
          name: 'Lilin Aroma Vanilla Rose (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 28000,
          unit_size: 1,
          stock: 60,
          image: '/images/decorations/lilin-aroma-glass.png',
        },
        {
          name: 'Topper Akrilik Happy Birthday (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 12000,
          unit_size: 1,
          stock: 100,
          image: '/images/decorations/topper-happy-birthday.png',
        },
        {
          name: 'Topper Akrilik Happy Graduation (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 12000,
          unit_size: 1,
          stock: 100,
          image: '/images/decorations/topper-happy-graduation.png',
        },
        {
          name: 'Tusukan Hiasan Hati Pink (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 10000,
          unit_size: 1,
          stock: 120,
          image: '/images/decorations/topper-love-heart.png',
        },
        {
          name: 'Kartu Mini Segel Lilin Emas (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 9000,
          unit_size: 1,
          stock: 120,
          image: '/images/decorations/kartu-ucapan-wax-seal.png',
        },
        {
          name: 'Daun Eucalyptus Emas (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 11000,
          unit_size: 1,
          stock: 100,
          image: '/images/decorations/daun-eucalyptus-gold.png',
        },
        {
          name: 'Tangkai Mutiara Putih Emas (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 12000,
          unit_size: 1,
          stock: 100,
          image: '/images/decorations/mutiara-tusuk-emas.png',
        },
        {
          name: 'Gantungan Bintang Emas (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 10000,
          unit_size: 1,
          stock: 100,
          image: '/images/decorations/lonceng-bintang-emas.png',
        },
        {
          name: 'Rantai Mutiara Dekorasi (1 Pcs)',
          legacyNames: [],
          kind: ComponentKind.ISI,
          price: 14000,
          unit_size: 1,
          stock: 90,
          image: '/images/decorations/pearl-beads-garland.png',
        },
      ],
    },
  ];

  for (const cat of categoriesData) {
    let category = await prisma.componentCategory.findFirst({ where: { name: cat.name } });
    if (!category) {
      category = await prisma.componentCategory.create({
        data: { name: cat.name, sort_order: cat.sort_order },
      });
    }

    for (const comp of cat.components) {
      const legacyNames = (comp as any).legacyNames as string[] | undefined;
      let existingC = await prisma.component.findFirst({
        where: { name: comp.name, category_id: category.id },
      });
      if (!existingC && legacyNames && legacyNames.length > 0) {
        existingC = await prisma.component.findFirst({
          where: { name: { in: legacyNames }, category_id: category.id },
        });
      }
      if (existingC) {
        await prisma.component.update({
          where: { id: existingC.id },
          data: {
            name: comp.name,
            kind: comp.kind,
            price: comp.price,
            unit_size: comp.unit_size,
            stock: comp.stock,
            image: comp.image,
            is_active: true,
          },
        });
      } else {
        await prisma.component.create({
          data: {
            category_id: category.id,
            name: comp.name,
            kind: comp.kind,
            price: comp.price,
            unit_size: comp.unit_size,
            stock: comp.stock,
            image: comp.image,
            is_active: true,
          },
        });
      }
    }
  }
  console.log('✓ Komponen ISI dan TAMBAHAN terisi');

  // 8. Produk Siap Beli (8-10 produk tersebar pada 3 acara dan 4 rentang bujet)
  const sampleProducts = [
    {
      name: 'Buket Mawar Simple Elegance',
      slug: 'buket-mawar-simple-elegance',
      description: 'Buket mawar merah cantik nan minimalis dengan sentuhan baby breath segar.',
      price: 85000, // < 100k
      stock: 30,
      images: ['https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=600&auto=format&fit=crop'],
      occasions: ['wisuda', 'ulang-tahun'],
    },
    {
      name: 'Kotak Kado Ceria Mini',
      slug: 'kotak-kado-ceria-mini',
      description: 'Bingkisan kado mungil berisi boneka mini dan cokelat lezat berhias pita.',
      price: 95000, // < 100k
      stock: 25,
      images: ['https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop'],
      occasions: ['ulang-tahun'],
    },
    {
      name: 'Buket Wisuda Mawar Merah Klasik',
      slug: 'buket-wisuda-mawar-merah-klasik',
      description: 'Rangkaian mawar merah segar dengan pembungkus hitam-emas mewah untuk perayaan kelulusan.',
      price: 150000, // 100k - 250k
      stock: 20,
      images: ['https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop'],
      occasions: ['wisuda'],
    },
    {
      name: 'Buket Boneka Kelulusan Bear',
      slug: 'buket-boneka-kelulusan-bear',
      description: 'Buket boneka beruang toga wisuda dilengkapi bunga abadi dan balon ucapan selamat.',
      price: 220000, // 100k - 250k
      stock: 15,
      images: ['https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=600&auto=format&fit=crop'],
      occasions: ['wisuda'],
    },
    {
      name: 'Hampers Mini Syukuran Manis',
      slug: 'hampers-mini-syukuran-manis',
      description: 'Paket hampers keranjang mini dengan aneka camilan premium dan kartu ucapan kustom.',
      price: 180000, // 100k - 250k
      stock: 18,
      images: ['https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600&auto=format&fit=crop'],
      occasions: ['hampers-acara'],
    },
    {
      name: 'Hampers Snack & Cokelat Ultah Ceria',
      slug: 'hampers-snack-cokelat-ultah-ceria',
      description: 'Keranjang hampers penuh aneka cokelat impor, snack renyah, dan balon karakter ulang tahun.',
      price: 280000, // 250k - 500k
      stock: 10,
      images: ['https://images.unsplash.com/photo-1621939514649-280e2ee25f60?w=600&auto=format&fit=crop'],
      occasions: ['ulang-tahun'],
    },
    {
      name: 'Buket Bunga Meja Perayaan Anggun',
      slug: 'buket-bunga-meja-perayaan-anggun',
      description: 'Rangkaian bunga segar di dalam vas kotak kayu estetik untuk hiasan meja acara spesial.',
      price: 320000, // 250k - 500k
      stock: 10,
      images: ['https://images.unsplash.com/photo-1559563458-527698bf5295?w=600&auto=format&fit=crop'],
      occasions: ['hampers-acara', 'wisuda'],
    },
    {
      name: 'Buket Mewah Sweet 17 Pink Rose Deluxe',
      slug: 'buket-mewah-sweet-17-pink-rose-deluxe',
      description: 'Buket raksasa berisi mawar pink import premium, lampu LED peri, dan pita satin mewah.',
      price: 550000, // > 500k
      stock: 8,
      images: ['https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?w=600&auto=format&fit=crop'],
      occasions: ['ulang-tahun'],
    },
    {
      name: 'Hampers Spesial Corporate Acara Eksekutif',
      slug: 'hampers-spesial-corporate-acara-eksekutif',
      description: 'Hampers keranjang kayu premium dengan kombinasi teh artisan, madu, cokelat, dan aroma diffuser.',
      price: 650000, // > 500k
      stock: 12,
      images: ['https://images.unsplash.com/photo-1513201099705-a9746e1e201f?w=600&auto=format&fit=crop'],
      occasions: ['hampers-acara'],
    },
  ];

  for (const p of sampleProducts) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        description: p.description,
        price: p.price,
        stock: p.stock,
        images: p.images,
        is_active: true,
      },
      create: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        stock: p.stock,
        images: p.images,
        is_active: true,
      },
    });

    // Hubungkan dengan Occasions
    for (const occSlug of p.occasions) {
      const occasionRecord = occasions[occSlug];
      if (occasionRecord) {
        await prisma.productOccasion.upsert({
          where: {
            product_id_occasion_id: {
              product_id: product.id,
              occasion_id: occasionRecord.id,
            },
          },
          update: {},
          create: {
            product_id: product.id,
            occasion_id: occasionRecord.id,
          },
        });
      }
    }
  }
  console.log('✓ Produk siap beli dan relasi acara terisi');

  console.log('--- SEEDING SELESAI DENGAN SUKSES ---');
}

main()
  .catch((e) => {
    console.error('Gagal melakukan seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
