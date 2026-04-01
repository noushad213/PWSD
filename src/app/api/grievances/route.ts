import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/grievances - List grievances with pagination, JOINs, and role-based scoping
// SQL equivalent:
//   SELECT g.*, s.name as scheme_name, u.name as user_name
//   FROM grievances g
//   JOIN welfare_schemes s ON g.scheme_id = s.id
//   JOIN users u ON g.user_id = u.id
//   WHERE [filters AND s.department_id = ? (if OFFICER)]
//   ORDER BY g.created_at DESC
//   LIMIT ? OFFSET ?
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const schemeId = searchParams.get('schemeId');
    const status = searchParams.get('status');
    const role = searchParams.get('role');
    const userDeptId = searchParams.get('userDeptId');
    const search = searchParams.get('search');

    // Pagination
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const offset = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    // CITIZEN: only see own grievances
    if (role === 'CITIZEN' && userId) {
      where.userId = userId;
    }

    // OFFICER: only see grievances for schemes in their department
    if (role === 'OFFICER' && userDeptId) {
      where.scheme = { departmentId: parseInt(userDeptId) };
    }

    // ADMIN: see everything (or filtered by explicit params)
    if (schemeId) where.schemeId = parseInt(schemeId);
    if (status) where.status = status;

    // Search by subject
    if (search) {
      where.subject = { contains: search };
    }

    const whereClause = Object.keys(where).length > 0 ? where : undefined;

    // Run count + data query in parallel
    const [total, grievances] = await Promise.all([
      db.grievance.count({ where: whereClause }),
      db.grievance.findMany({
        where: whereClause,
        include: {
          scheme: {
            select: { id: true, name: true, departmentId: true, category: true },
          },
          user: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      grievances,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('Get grievances error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/grievances - INSERT new grievance
// SQL equivalent: INSERT INTO grievances (scheme_id, user_id, subject, description, status, priority) VALUES (...)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { schemeId, userId, subject, description, priority } = body;

    if (!schemeId || !userId || !subject || !description) {
      return NextResponse.json(
        { error: 'schemeId, userId, subject, and description are required' },
        { status: 400 }
      );
    }

    // Verify scheme exists (FK constraint check)
    const scheme = await db.welfareScheme.findUnique({ where: { id: parseInt(schemeId) } });
    if (!scheme) {
      return NextResponse.json({ error: 'Referenced scheme not found' }, { status: 404 });
    }

    // Verify user exists (FK constraint check)
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: 'Referenced user not found' }, { status: 404 });
    }

    const grievance = await db.grievance.create({
      data: {
        schemeId: parseInt(schemeId),
        userId,
        subject,
        description,
        priority: priority || 'MEDIUM',
        status: 'PENDING',
      },
      include: {
        scheme: { select: { id: true, name: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ grievance }, { status: 201 });
  } catch (error) {
    console.error('Create grievance error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
