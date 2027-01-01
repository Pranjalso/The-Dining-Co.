import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/connect';
import Order from '@/lib/db/models/Order';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get('date');
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');

    const matchQuery: any = {
      cafeSlug: params.slug,
      orderStatus: { $ne: 'cancelled' },
    };

    if (dateParam) {
      const target = new Date(dateParam);
      if (!isNaN(target.getTime())) {
        const start = new Date(target);
        start.setHours(0, 0, 0, 0);
        const end = new Date(target);
        end.setHours(23, 59, 59, 999);
        matchQuery.createdAt = { $gte: start, $lte: end };
      }
    } else if (startDateParam && endDateParam) {
      const start = new Date(startDateParam);
      const end = new Date(endDateParam);
      if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        matchQuery.createdAt = { $gte: start, $lte: end };
      }
    }

    const items = await Order.aggregate([
      { $match: matchQuery },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.name',
          quantitySold: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          ordersCount: { $sum: 1 },
        },
      },
      { $sort: { quantitySold: -1, revenue: -1 } },
      {
        $project: {
          _id: 0,
          name: '$_id',
          quantitySold: 1,
          revenue: 1,
          ordersCount: 1,
        },
      },
    ]);

    const totalQuantity = items.reduce((s: number, i: any) => s + (i.quantitySold || 0), 0);
    const totalRevenue = items.reduce((s: number, i: any) => s + (i.revenue || 0), 0);
    const starredItem = items.length > 0 ? items[0] : null;

    return NextResponse.json({
      success: true,
      data: {
        items,
        starredItem,
        totalQuantity,
        totalRevenue,
      },
    });
  } catch (error: any) {
    console.error('Item record GET error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to fetch item record' },
      { status: 500 }
    );
  }
}
