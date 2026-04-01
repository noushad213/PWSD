import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/dashboard/stats - AGGREGATION queries for admin/officer dashboard
// Demonstrates: COUNT, SUM, GROUP BY, ORDER BY, LIMIT
// OFFICER: all queries scoped to their departmentId
// ADMIN: full database-wide stats
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const departmentId = searchParams.get('departmentId');

    // Build department filter for officer scoping
    const deptFilter = role === 'OFFICER' && departmentId
      ? { departmentId: parseInt(departmentId) }
      : undefined;

    // Build grievance filter for officer scoping (through scheme.departmentId)
    const grievanceDeptFilter = role === 'OFFICER' && departmentId
      ? { scheme: { departmentId: parseInt(departmentId) } }
      : undefined;

    // Build budget filter for officer scoping (through scheme.departmentId)
    const budgetYearFilter = { financialYear: '2024-25' };
    const budgetDeptFilter = role === 'OFFICER' && departmentId
      ? { ...budgetYearFilter, scheme: { departmentId: parseInt(departmentId) } }
      : budgetYearFilter;

    // Run all aggregation queries in parallel
    const [
      totalSchemes,
      totalGrievances,
      totalUsers,
      totalDepartments,
      totalStates,
      grievancesByStatus,
      schemesByCategory,
      schemesByStatus,
      topSchemesByGrievances,
      recentGrievances,
      budgetUtilization,
      budgetByCategory,
    ] = await Promise.all([
      // 1. COUNT schemes (scoped by department if officer)
      db.welfareScheme.count({ where: deptFilter }),

      // 2. COUNT grievances (scoped by department if officer)
      db.grievance.count({ where: grievanceDeptFilter }),

      // 3. COUNT total users (always global)
      db.user.count(),

      // 4. COUNT departments (scoped to 1 if officer, else all)
      departmentId && role === 'OFFICER' ? 1 : db.department.count(),

      // 5. COUNT total states (always global)
      db.stateUt.count(),

      // 6. GROUP BY grievances by status (scoped)
      db.grievance.groupBy({
        by: ['status'],
        where: grievanceDeptFilter,
        _count: { id: true },
      }),

      // 7. GROUP BY schemes by category (scoped)
      db.welfareScheme.groupBy({
        by: ['category'],
        where: deptFilter,
        _count: { id: true },
      }),

      // 8. GROUP BY schemes by status (scoped)
      db.welfareScheme.groupBy({
        by: ['status'],
        where: deptFilter,
        _count: { id: true },
      }),

      // 9. TOP 5 schemes by grievance count (scoped)
      db.welfareScheme.findMany({
        where: deptFilter,
        include: {
          _count: { select: { grievances: true } },
          department: { select: { name: true, state: { select: { name: true } } } },
        },
        orderBy: { grievances: { _count: 'desc' } },
        take: 5,
      }),

      // 10. Recent grievances (scoped)
      db.grievance.findMany({
        where: grievanceDeptFilter,
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          scheme: { select: { name: true } },
          user: { select: { name: true } },
        },
      }),

      // 11. Budget utilization SUM (scoped by department)
      db.budget.aggregate({
        _sum: { allocatedAmount: true, utilizedAmount: true },
        where: budgetDeptFilter,
      }),

      // 12. Budget per scheme (scoped)
      db.budget.findMany({
        where: budgetDeptFilter,
        include: { scheme: { select: { name: true, category: true } } },
        orderBy: { allocatedAmount: 'desc' },
      }),
    ]);

    const allocated = budgetUtilization._sum.allocatedAmount || 0;
    const utilized = budgetUtilization._sum.utilizedAmount || 0;
    const utilizationPercent = allocated > 0 ? Math.round((utilized / allocated) * 100) : 0;

    return NextResponse.json({
      overview: {
        totalSchemes,
        totalGrievances,
        totalUsers,
        totalDepartments,
        totalStates,
      },
      grievancesByStatus: grievancesByStatus.map(g => ({
        status: g.status,
        count: g._count.id,
      })),
      schemesByCategory: schemesByCategory.map(s => ({
        category: s.category,
        count: s._count.id,
      })),
      schemesByStatus: schemesByStatus.map(s => ({
        status: s.status,
        count: s._count.id,
      })),
      topSchemesByGrievances: topSchemesByGrievances.map(s => ({
        id: s.id,
        name: s.name,
        grievanceCount: s._count.grievances,
        department: s.department.name,
        state: s.department.state.name,
      })),
      recentGrievances,
      budgetUtilization: {
        totalAllocated: allocated,
        totalUtilized: utilized,
        utilizationPercent,
      },
      budgetByScheme: budgetByCategory.map(b => ({
        schemeName: b.scheme.name,
        category: b.scheme.category,
        allocatedAmount: b.allocatedAmount,
        utilizedAmount: b.utilizedAmount,
        utilizationPercent: b.allocatedAmount > 0
          ? Math.round((b.utilizedAmount / b.allocatedAmount) * 100)
          : 0,
      })),
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
