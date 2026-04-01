import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/departments?stateId=xxx - List departments with optional state filter
// SQL equivalent: SELECT d.*, s.name as state_name
//                 FROM departments d
//                 JOIN states_ut s ON d.state_id = s.id
//                 WHERE d.state_id = ?
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const stateId = searchParams.get('stateId');

    const where: Record<string, unknown> = {};
    if (stateId) where.stateId = parseInt(stateId);

    const departments = await db.department.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      include: {
        state: { select: { id: true, name: true, code: true } },
        _count: {
          select: { welfareSchemes: true },
        },
      },
      orderBy: [{ stateId: 'asc' }, { name: 'asc' }],
    });

    return NextResponse.json({ departments });
  } catch (error) {
    console.error('Get departments error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
