import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/states - List all states and UTs
// SQL equivalent: SELECT * FROM states_ut ORDER BY name
export async function GET() {
  try {
    const states = await db.stateUt.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            departments: true,
            users: true,
          },
        },
      },
    });
    return NextResponse.json({ states });
  } catch (error) {
    console.error('Get states error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
