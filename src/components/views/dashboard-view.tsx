'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard, ListChecks, MessageSquareWarning, Users, Building2, Database,
  TrendingUp, IndianRupee, AlertCircle, Clock, CheckCircle2, XCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

interface DashboardData {
  overview: {
    totalSchemes: number;
    totalGrievances: number;
    totalUsers: number;
    totalDepartments: number;
    totalStates: number;
  };
  grievancesByStatus: { status: string; count: number }[];
  schemesByCategory: { category: string; count: number }[];
  schemesByStatus: { status: string; count: number }[];
  topSchemesByGrievances: { id: number; name: string; grievanceCount: number; department: string; state: string }[];
  recentGrievances: { id: number; subject: string; status: string; priority: string; createdAt: string; scheme: { name: string }; user: { name: string } }[];
  budgetUtilization: { totalAllocated: number; totalUtilized: number; utilizationPercent: number };
  budgetByScheme: { schemeName: string; category: string; allocatedAmount: number; utilizedAmount: number; utilizationPercent: number }[];
}

const COLORS = ['#f97316', '#06b6d4', '#8b5cf6', '#10b981', '#f43f5e', '#eab308'];

const statusColors: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  IN_PROGRESS: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400',
  RESOLVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)} L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)} K`;
  return `₹${amount}`;
}

function formatCount(n: number): string {
  if (n >= 100000) return `${(n / 100000).toFixed(1)} L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)} K`;
  return n.toLocaleString('en-IN');
}

export function DashboardView() {
  const { user } = useAuthStore();
  const { toast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (user?.role === 'OFFICER' && user?.departmentId) {
      params.set('role', 'OFFICER');
      params.set('departmentId', String(user.departmentId));
    }
    fetch(`/api/dashboard/stats?${params}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => {
        toast({ title: 'Error', description: 'Failed to load dashboard', variant: 'destructive' });
        setLoading(false);
      });
  }, [user, toast]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!data) return null;

  const grievancePieData = data.grievancesByStatus.map(g => ({
    name: g.status.replace('_', ' '),
    value: g.count,
  }));

  const categoryBarData = data.schemesByCategory.map(c => ({
    name: c.category.charAt(0) + c.category.slice(1).toLowerCase(),
    count: c.count,
  }));

  const statusSummary = data.grievancesByStatus.reduce((acc, g) => {
    acc[g.status] = g.count;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <LayoutDashboard className="h-6 w-6 text-primary" />
          Dashboard
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {user?.role === 'ADMIN' && 'Full database statistics and analytics across all departments'}
          {user?.role === 'OFFICER' && <>Department statistics for: <span className="font-medium text-foreground">{user.department?.name}</span></>}
        </p>
        <div className="flex items-center gap-2 mt-2">
          <Badge variant="outline" className="text-[10px] gap-1">
            <Database className="h-3 w-3" /> SQL Aggregation Queries
          </Badge>
          {user?.role === 'OFFICER' && user.department && (
            <Badge className="text-[10px] gap-1">
              <Building2 className="h-3 w-3" />
              {user.department.name} · {user.department.state.name}
            </Badge>
          )}
        </div>
      </div>

      {/* Officer department scope banner */}
      {user?.role === 'OFFICER' && user.department && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-muted-foreground">
              Your dashboard shows stats <span className="font-medium text-foreground">only for your assigned department</span>.
              Admins have access to all departments.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-100 dark:bg-orange-900/20">
                <ListChecks className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{data.overview.totalSchemes}</p>
                <p className="text-xs text-muted-foreground">Total Schemes</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/20">
                <MessageSquareWarning className="h-4 w-4 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{formatCount(data.overview.totalGrievances)}</p>
                <p className="text-xs text-muted-foreground">Grievances</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/20">
                <Users className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{formatCount(data.overview.totalUsers)}</p>
                <p className="text-xs text-muted-foreground">Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-violet-100 dark:bg-violet-900/20">
                <Building2 className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{data.overview.totalDepartments}</p>
                <p className="text-xs text-muted-foreground">Departments</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-sky-100 dark:bg-sky-900/20">
                <TrendingUp className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{data.budgetUtilization.utilizationPercent}%</p>
                <p className="text-xs text-muted-foreground">Budget Used</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Grievance Status Pie */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Grievances by Status</CardTitle>
            <CardDescription>GROUP BY status with COUNT aggregation</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={grievancePieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="value">
                    {grievancePieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Schemes by Category Bar */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Schemes by Category</CardTitle>
            <CardDescription>GROUP BY category with COUNT aggregation</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBarData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#f97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Budget Utilization Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <IndianRupee className="h-4 w-4" /> Budget Utilization (2024-25)
          </CardTitle>
          <CardDescription>SUM aggregation on allocated_amount and utilized_amount</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-2 font-medium text-muted-foreground">Scheme</th>
                  <th className="pb-2 font-medium text-muted-foreground">Category</th>
                  <th className="pb-2 font-medium text-muted-foreground text-right">Allocated</th>
                  <th className="pb-2 font-medium text-muted-foreground text-right">Utilized</th>
                  <th className="pb-2 font-medium text-muted-foreground text-right">Usage</th>
                </tr>
              </thead>
              <tbody>
                {data.budgetByScheme.map((b, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-2.5 font-medium">{b.schemeName}</td>
                    <td className="py-2.5"><Badge variant="outline" className="text-[10px]">{b.category}</Badge></td>
                    <td className="py-2.5 text-right">{formatCurrency(b.allocatedAmount)}</td>
                    <td className="py-2.5 text-right">{formatCurrency(b.utilizedAmount)}</td>
                    <td className="py-2.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${b.utilizationPercent > 90 ? 'bg-red-500' : b.utilizationPercent > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                            style={{ width: `${Math.min(b.utilizationPercent, 100)}%` }} />
                        </div>
                        <span className="text-xs w-10 text-right">{b.utilizationPercent}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 font-bold">
                  <td className="pt-2.5" colSpan={2}>Total</td>
                  <td className="pt-2.5 text-right">{formatCurrency(data.budgetUtilization.totalAllocated)}</td>
                  <td className="pt-2.5 text-right">{formatCurrency(data.budgetUtilization.totalUtilized)}</td>
                  <td className="pt-2.5 text-right">{data.budgetUtilization.utilizationPercent}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Bottom Row: Top Grievances + Recent */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Schemes by Grievance Count */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top Schemes by Grievances</CardTitle>
            <CardDescription>GROUP BY + ORDER BY + LIMIT 5</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.topSchemesByGrievances.map((s, i) => (
                <div key={s.id} className="flex items-center gap-3">
                  <span className="text-lg font-bold text-muted-foreground/50 w-6">#{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.department}, {s.state}</p>
                  </div>
                  <Badge variant={s.grievanceCount >= 100 ? 'destructive' : 'secondary'} className="shrink-0">
                    {formatCount(s.grievanceCount)} grievances
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Grievances */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Recent Grievances</CardTitle>
            <CardDescription>ORDER BY created_at DESC LIMIT 10</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {data.recentGrievances.map(g => (
                <div key={g.id} className="flex items-start gap-2 text-sm">
                  <div className="mt-0.5">
                    {g.status === 'PENDING' && <AlertCircle className="h-4 w-4 text-amber-500" />}
                    {g.status === 'IN_PROGRESS' && <Clock className="h-4 w-4 text-sky-500" />}
                    {g.status === 'RESOLVED' && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                    {g.status === 'REJECTED' && <XCircle className="h-4 w-4 text-red-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{g.subject}</p>
                    <p className="text-xs text-muted-foreground">
                      {g.user.name} · {g.scheme.name} · {new Date(g.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <Badge variant="secondary" className={`text-[10px] shrink-0 ${statusColors[g.status] || ''}`}>
                    {g.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Scheme Status Summary */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Schemes by Status</CardTitle>
          <CardDescription>COUNT with GROUP BY on status column</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {data.schemesByStatus.map(s => (
              <div key={s.status} className="flex items-center gap-2 bg-muted rounded-lg px-4 py-2.5">
                <div className={`w-3 h-3 rounded-full ${
                  s.status === 'ACTIVE' ? 'bg-emerald-500' :
                  s.status === 'INACTIVE' ? 'bg-gray-400' :
                  s.status === 'COMPLETED' ? 'bg-blue-500' : 'bg-amber-500'
                }`} />
                <span className="text-sm font-medium">{s.status}</span>
                <Badge variant="outline" className="text-xs">{s.count}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
