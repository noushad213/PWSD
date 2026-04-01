import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/schemes - List schemes with SEARCH, FILTER, JOIN, and ROLE-BASED SCOPING
// SQL equivalent: SELECT s.*, d.name as dept_name, st.name as state_name
//                 FROM welfare_schemes s
//                 JOIN departments d ON s.department_id = d.id
//                 JOIN states_ut st ON d.state_id = st.id
//                 WHERE [filters AND d.id = ? (if OFFICER)]
//                 ORDER BY s.created_at DESC
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const stateId = searchParams.get('stateId');
    const departmentId = searchParams.get('departmentId');
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const role = searchParams.get('role'); // role-based scoping
    const userDeptId = searchParams.get('userDeptId'); // officer's assigned department

    // Build WHERE clause dynamically
    const where: Record<string, unknown> = {};

    // OFFICER: scope to their assigned department only
    if (role === 'OFFICER' && userDeptId) {
      where.departmentId = parseInt(userDeptId);
    } else {
      // ADMIN/CITIZEN: apply normal filters
      if (departmentId) {
        where.departmentId = parseInt(departmentId);
      }
    }

    if (status) {
      where.status = status;
    }
    if (category) {
      where.category = category;
    }
    if (stateId && role !== 'OFFICER') {
      where.department = { stateId: parseInt(stateId) };
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const schemes = await db.welfareScheme.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      include: {
        department: {
          include: { state: true },
        },
        _count: {
          select: { grievances: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ schemes });
  } catch (error) {
    console.error('Get schemes error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/schemes - INSERT a new welfare scheme
// SQL equivalent: INSERT INTO welfare_schemes (...) VALUES (...)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, departmentId, startDate, endDate, status, category, eligibility, benefits } = body;

    if (!name || !description || !departmentId || !startDate || !category || !eligibility || !benefits) {
      return NextResponse.json(
        { error: 'name, description, departmentId, startDate, category, eligibility, and benefits are required' },
        { status: 400 }
      );
    }

    const scheme = await db.welfareScheme.create({
      data: {
        name,
        description,
        departmentId,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        status: status || 'ACTIVE',
        category,
        eligibility,
        benefits,
      },
      include: {
        department: { include: { state: true } },
      },
    });

    return NextResponse.json({ scheme }, { status: 201 });
  } catch (error) {
    console.error('Create scheme error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
