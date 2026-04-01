import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/schemes/[id] - Get scheme by ID with JOINs
// Demonstrates: SELECT with multiple JOINs, COUNT subquery for grievance total
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const schemeId = parseInt(id);

    if (isNaN(schemeId)) {
      return NextResponse.json({ error: 'Invalid scheme ID' }, { status: 400 });
    }

    // Get scheme with department, budgets, and only last 15 grievances
    // Total grievance count is fetched separately for performance
    const [scheme, totalGrievanceCount] = await Promise.all([
      db.welfareScheme.findUnique({
        where: { id: schemeId },
        include: {
          department: {
            include: { state: true },
          },
          budgets: {
            orderBy: { financialYear: 'desc' },
          },
          grievances: {
            take: 15,
            include: {
              user: {
                select: { id: true, name: true, email: true },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
      db.grievance.count({
        where: { schemeId },
      }),
    ]);

    if (!scheme) {
      return NextResponse.json({ error: 'Scheme not found' }, { status: 404 });
    }

    // Attach total count for UI display
    (scheme as Record<string, unknown>)._count = {
      grievances: totalGrievanceCount,
    };

    return NextResponse.json({ scheme });
  } catch (error) {
    console.error('Get scheme error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT /api/schemes/[id] - UPDATE scheme (e.g., status)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const schemeId = parseInt(id);
    const body = await request.json();

    if (isNaN(schemeId)) {
      return NextResponse.json({ error: 'Invalid scheme ID' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    const allowedFields = ['name', 'description', 'status', 'category', 'eligibility', 'benefits', 'endDate'];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (field === 'endDate') {
          updateData[field] = body[field] ? new Date(body[field]) : null;
        } else {
          updateData[field] = body[field];
        }
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const scheme = await db.welfareScheme.update({
      where: { id: schemeId },
      data: updateData,
      include: {
        department: { include: { state: true } },
      },
    });

    return NextResponse.json({ scheme });
  } catch (error) {
    console.error('Update scheme error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/schemes/[id] - DELETE scheme
// Demonstrates: DELETE with CASCADE (deletes related budgets & grievances)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const schemeId = parseInt(id);

    if (isNaN(schemeId)) {
      return NextResponse.json({ error: 'Invalid scheme ID' }, { status: 400 });
    }

    // Verify scheme exists
    const scheme = await db.welfareScheme.findUnique({ where: { id: schemeId } });
    if (!scheme) {
      return NextResponse.json({ error: 'Scheme not found' }, { status: 404 });
    }

    // DELETE - CASCADE will remove related budgets and grievances
    await db.welfareScheme.delete({ where: { id: schemeId } });

    return NextResponse.json({
      message: `Scheme "${scheme.name}" deleted successfully`,
    });
  } catch (error) {
    console.error('Delete scheme error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
