import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/connect';
import PushSubscription from '@/lib/db/models/PushSubscription';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { cafeSlug, subscription } = await req.json();

    if (!cafeSlug || !subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return NextResponse.json(
        { success: false, message: 'Invalid subscription payload' },
        { status: 400 }
      );
    }

    await PushSubscription.findOneAndUpdate(
      { endpoint: subscription.endpoint },
      {
        $set: {
          cafeSlug,
          keys: subscription.keys,
          lastVisitAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Push subscribe error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to save subscription' },
      { status: 500 }
    );
  }
}
