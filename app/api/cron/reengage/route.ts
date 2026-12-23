import { NextResponse } from 'next/server';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const webpush = require('web-push');
import connectDB from '@/lib/db/connect';
import PushSubscription from '@/lib/db/models/PushSubscription';
import Cafe from '@/lib/db/models/Cafe';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;

    if (!publicKey || !privateKey) {
      return NextResponse.json({ success: false, message: 'VAPID keys not configured' }, { status: 503 });
    }

    webpush.setVapidDetails('mailto:support@thediningco.com', publicKey, privateKey);
    await connectDB();

    const fourDaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);

    const inactiveSubs = await PushSubscription.find({
      lastVisitAt: { $lte: fourDaysAgo },
      $or: [
        { lastNotifiedAt: { $exists: false } },
        { lastNotifiedAt: null },
        { lastNotifiedAt: { $lte: fourDaysAgo } },
      ],
    }).limit(200);

    let sent = 0;
    let removed = 0;

    for (const sub of inactiveSubs) {
      const cafe = await Cafe.findOne({ slug: sub.cafeSlug }).select('cafeName');
      const cafeName = cafe?.cafeName || 'The Dining Co.';

      const payload = JSON.stringify({
        title: `We miss you at ${cafeName}! ☕`,
        body: `It's been a few days since your last visit. Come enjoy your favorites today!`,
        url: `/${sub.cafeSlug}/menu`,
      });

      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          payload
        );
        sub.lastNotifiedAt = new Date();
        await sub.save();
        sent++;
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id });
          removed++;
        }
      }
    }

    return NextResponse.json({ success: true, checked: inactiveSubs.length, sent, removed });
  } catch (error: any) {
    console.error('Reengage cron error:', error);
    return NextResponse.json({ success: false, message: error?.message || 'Cron failed' }, { status: 500 });
  }
}
