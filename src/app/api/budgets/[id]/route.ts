import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// PUT /api/budgets/[id] - UPDATE budget
// SQL equivalent: UPDATE budgets SET allocated_amount = ?, utilized_amount = ? WHERE id = ?
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const budgetId = parseInt(id);
    const body = await request.json();

    if (isNaN(budgetId)) {
      return NextResponse.json({ error: 'Invalid budget ID' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (body.allocatedAmount !== undefined) updateData.allocatedAmount = parseFloat(body.allocatedAmount);
    if (body.utilizedAmount !== undefined) updateData.utilizedAmount = parseFloat(body.utilizedAmount);
    if (body.description !== undefined) updateData.description = body.description;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const budget = await db.budget.update({
      where: { id: budgetId },
      data: updateData,
      include: {
        scheme: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ budget });
  } catch (error) {
    console.error('Update budget error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/budgets/[id] - DELETE budget
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const budgetId = parseInt(id);

    if (isNaN(budgetId)) {
      return NextResponse.json({ error: 'Invalid budget ID' }, { status: 400 });
    }

    await db.budget.delete({ where: { id: budgetId } });
    return NextResponse.json({ message: 'Budget deleted successfully' });
  } catch (error) {
    console.error('Delete budget error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
