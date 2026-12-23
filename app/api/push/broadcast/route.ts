import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/connect';
import PushSubscription from '@/lib/db/models/PushSubscription';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const webpush = require('web-push');

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const cafeSlug = searchParams.get('slug');
    if (!cafeSlug) {
      return NextResponse.json({ success: false, message: 'slug is required' }, { status: 400 });
    }
    await connectDB();
    const count = await PushSubscription.countDocuments({ cafeSlug });
    return NextResponse.json({ success: true, subscriberCount: count });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Failed' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;

    if (!publicKey || !privateKey) {
      return NextResponse.json({ success: false, message: 'VAPID keys not configured' }, { status: 503 });
    }

    const { cafeSlug, title, body } = await req.json();
    if (!cafeSlug || !title?.trim() || !body?.trim()) {
      return NextResponse.json({ success: false, message: 'cafeSlug, title, and body are required' }, { status: 400 });
    }

    webpush.setVapidDetails('mailto:support@thediningco.com', publicKey, privateKey);
    await connectDB();

    const subs = await PushSubscription.find({ cafeSlug });
    const payload = JSON.stringify({
      title: title.trim(),
      body: body.trim(),
      url: `/${cafeSlug}/menu`,
    });

    let sent = 0;
    for (const sub of subs) {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, payload);
        sent++;
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id });
        }
      }
    }

    return NextResponse.json({ success: true, sent, total: subs.length });
  } catch (error: any) {
    console.error('Broadcast push error:', error);
    return NextResponse.json({ success: false, message: error?.message || 'Broadcast failed' }, { status: 500 });
  }
}
