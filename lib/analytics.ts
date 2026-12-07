import { prisma } from './prisma';

export async function track(name: string, props: Record<string, any> = {}, sessionId: string = 'anon') {
  try {
    // Memastikan tidak menyimpan data pribadi di analytics sesuai PRD Bagian 16 & 18
    const safeProps = { ...props };
    delete safeProps.buyer_name;
    delete safeProps.buyer_phone;
    delete safeProps.buyer_email;
    delete safeProps.recipient_name;
    delete safeProps.recipient_phone;
    delete safeProps.address_line;
    delete safeProps.card_message;

    await prisma.analyticsEvent.create({
      data: {
        name,
        props: safeProps,
        session_id: sessionId || 'anon',
      },
    });
  } catch (error) {
    // Fail silently agar tidak mengganggu transaksi utama
    console.error(`[Analytics] Gagal mencatat event ${name}:`, error);
  }
}
