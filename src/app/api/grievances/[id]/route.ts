import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// PUT /api/grievances/[id] - UPDATE grievance status
// SQL equivalent: UPDATE grievances SET status = ?, priority = ? WHERE id = ?
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const grievanceId = parseInt(id);
    const body = await request.json();

    if (isNaN(grievanceId)) {
      return NextResponse.json({ error: 'Invalid grievance ID' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (body.status) updateData.status = body.status;
    if (body.priority) updateData.priority = body.priority;
    if (body.description) updateData.description = body.description;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const grievance = await db.grievance.update({
      where: { id: grievanceId },
      data: updateData,
      include: {
        scheme: { select: { id: true, name: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ grievance });
  } catch (error) {
    console.error('Update grievance error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/grievances/[id] - DELETE grievance
// SQL equivalent: DELETE FROM grievances WHERE id = ?
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const grievanceId = parseInt(id);

    if (isNaN(grievanceId)) {
      return NextResponse.json({ error: 'Invalid grievance ID' }, { status: 400 });
    }

    const grievance = await db.grievance.findUnique({ where: { id: grievanceId } });
    if (!grievance) {
      return NextResponse.json({ error: 'Grievance not found' }, { status: 404 });
    }

    await db.grievance.delete({ where: { id: grievanceId } });

    return NextResponse.json({ message: 'Grievance deleted successfully' });
  } catch (error) {
    console.error('Delete grievance error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
