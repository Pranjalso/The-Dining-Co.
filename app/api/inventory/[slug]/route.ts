import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/connect';
import InventoryItem from '@/lib/db/models/InventoryItem';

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

    const query: any = { cafeSlug: params.slug };

    if (dateParam) {
      const target = new Date(dateParam);
      if (!isNaN(target.getTime())) {
        const start = new Date(target);
        start.setHours(0, 0, 0, 0);
        const end = new Date(target);
        end.setHours(23, 59, 59, 999);
        query.purchaseDate = { $gte: start, $lte: end };
      }
    } else if (startDateParam && endDateParam) {
      const start = new Date(startDateParam);
      const end = new Date(endDateParam);
      if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        query.purchaseDate = { $gte: start, $lte: end };
      }
    }

    const items = await InventoryItem.find(query).sort({ purchaseDate: -1, createdAt: -1 });

    return NextResponse.json({ success: true, data: items });
  } catch (error: any) {
    console.error('Inventory GET error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to fetch inventory' },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    await connectDB();

    const body = await req.json();
    const { itemName, quantity, category, price, purchaseDate, notes } = body;

    if (!itemName || !quantity || price === undefined || price === null || Number(price) < 0) {
      return NextResponse.json(
        { success: false, message: 'Item name, quantity, and valid price are required' },
        { status: 400 }
      );
    }

    const parsedDate = purchaseDate ? new Date(purchaseDate) : new Date();

    const created = await InventoryItem.create({
      cafeSlug: params.slug,
      itemName: String(itemName).trim(),
      quantity: String(quantity).trim(),
      category: category || 'Other',
      price: Number(price),
      purchaseDate: isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
      notes: notes ? String(notes).trim() : undefined,
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error: any) {
    console.error('Inventory POST error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to add inventory item' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    await connectDB();

    const body = await req.json();
    const { id, itemName, quantity, category, price, purchaseDate, notes } = body;

    if (!id || !itemName || !quantity || price === undefined || price === null || Number(price) < 0) {
      return NextResponse.json(
        { success: false, message: 'ID, item name, quantity, and valid price are required' },
        { status: 400 }
      );
    }

    const parsedDate = purchaseDate ? new Date(purchaseDate) : new Date();

    const updated = await InventoryItem.findOneAndUpdate(
      { _id: id, cafeSlug: params.slug },
      {
        $set: {
          itemName: String(itemName).trim(),
          quantity: String(quantity).trim(),
          category: category || 'Other',
          price: Number(price),
          purchaseDate: isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
          notes: notes ? String(notes).trim() : '',
        },
      },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Inventory item not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    console.error('Inventory PATCH error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to update inventory item' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Item id is required' },
        { status: 400 }
      );
    }

    const deleted = await InventoryItem.findOneAndDelete({
      _id: id,
      cafeSlug: params.slug,
    });

    if (!deleted) {
      return NextResponse.json(
        { success: false, message: 'Inventory item not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: 'Deleted successfully' });
  } catch (error: any) {
    console.error('Inventory DELETE error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to delete inventory item' },
      { status: 500 }
    );
  }
}
