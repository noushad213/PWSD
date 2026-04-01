import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/budgets - List budgets with JOIN to scheme
// SQL equivalent: SELECT b.*, s.name as scheme_name FROM budgets b JOIN welfare_schemes s ON b.scheme_id = s.id
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const schemeId = searchParams.get('schemeId');
    const financialYear = searchParams.get('financialYear');

    const where: Record<string, unknown> = {};
    if (schemeId) where.schemeId = parseInt(schemeId);
    if (financialYear) where.financialYear = financialYear;

    const budgets = await db.budget.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      include: {
        scheme: {
          select: { id: true, name: true, departmentId: true },
        },
      },
      orderBy: [{ financialYear: 'desc' }, { schemeId: 'asc' }],
    });

    return NextResponse.json({ budgets });
  } catch (error) {
    console.error('Get budgets error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/budgets - INSERT budget record
// SQL equivalent: INSERT INTO budgets (scheme_id, financial_year, allocated_amount, utilized_amount, description)
//                 VALUES (...)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { schemeId, financialYear, allocatedAmount, utilizedAmount, description } = body;

    if (!schemeId || !financialYear || allocatedAmount === undefined) {
      return NextResponse.json(
        { error: 'schemeId, financialYear, and allocatedAmount are required' },
        { status: 400 }
      );
    }

    const budget = await db.budget.create({
      data: {
        schemeId: parseInt(schemeId),
        financialYear,
        allocatedAmount: parseFloat(allocatedAmount),
        utilizedAmount: parseFloat(utilizedAmount) || 0,
        description: description || null,
      },
      include: {
        scheme: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ budget }, { status: 201 });
  } catch (error) {
    console.error('Create budget error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
