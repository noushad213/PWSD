'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft, Building2, Calendar, Users, IndianRupee, AlertTriangle,
  Pencil, Trash2, Plus, Loader2, BarChart3,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Budget {
  id: number;
  financialYear: string;
  allocatedAmount: number;
  utilizedAmount: number;
  description: string | null;
}

interface Grievance {
  id: number;
  subject: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  user: { id: string; name: string; email: string };
}

interface Scheme {
  id: number;
  name: string;
  description: string;
  status: string;
  category: string;
  startDate: string;
  endDate: string | null;
  eligibility: string;
  benefits: string;
  department: { id: number; name: string; state: { id: number; name: string; code: string } };
  budgets: Budget[];
  grievances: Grievance[];
  _count?: { grievances: number };
}

const statusColors: Record<string, string> = {
  ACTIVE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  INACTIVE: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
  COMPLETED: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  DRAFT: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
};

const grievanceStatusColors: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  IN_PROGRESS: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400',
  RESOLVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

const priorityColors: Record<string, string> = {
  LOW: 'bg-gray-100 text-gray-600',
  MEDIUM: 'bg-blue-100 text-blue-600',
  HIGH: 'bg-orange-100 text-orange-600',
  URGENT: 'bg-red-100 text-red-600',
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

function formatCount(n: number): string {
  if (n >= 100000) return `${(n / 100000).toFixed(1)} L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)} K`;
  return n.toLocaleString('en-IN');
}

export function SchemeDetailView() {
  const { selectedSchemeId, setView, user } = useAuthStore();
  const { toast } = useToast();
  const [scheme, setScheme] = useState<Scheme | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit status
  const [editStatusOpen, setEditStatusOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Add budget
  const [addBudgetOpen, setAddBudgetOpen] = useState(false);
  const [budgetForm, setBudgetForm] = useState({ financialYear: '2024-25', allocatedAmount: '', description: '' });
  const [creatingBudget, setCreatingBudget] = useState(false);

  // Update grievance status (officer/admin)
  const [updatingGrievance, setUpdatingGrievance] = useState<number | null>(null);

  const fetchScheme = async () => {
    if (!selectedSchemeId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/schemes/${selectedSchemeId}`);
      const data = await res.json();
      setScheme(data.scheme);
      setNewStatus(data.scheme.status);
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch scheme', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScheme();
  }, [selectedSchemeId]);

  const handleUpdateStatus = async () => {
    if (!selectedSchemeId || !newStatus) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/schemes/${selectedSchemeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        toast({ title: 'Status Updated', description: `Scheme status changed to ${newStatus}` });
        setEditStatusOpen(false);
        fetchScheme();
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDeleteScheme = async () => {
    if (!selectedSchemeId || !scheme) return;
    if (!confirm(`Are you sure you want to delete "${scheme.name}"? This will also delete all related budgets and grievances.`)) return;
    try {
      const res = await fetch(`/api/schemes/${selectedSchemeId}`, { method: 'DELETE' });
      if (res.ok) {
        toast({ title: 'Deleted', description: `Scheme "${scheme.name}" deleted` });
        setView('schemes');
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to delete scheme', variant: 'destructive' });
    }
  };

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchemeId || !budgetForm.allocatedAmount) return;
    setCreatingBudget(true);
    try {
      const res = await fetch('/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schemeId: selectedSchemeId, ...budgetForm, allocatedAmount: parseFloat(budgetForm.allocatedAmount) }),
      });
      if (res.ok) {
        toast({ title: 'Budget Added', description: 'New budget record created' });
        setAddBudgetOpen(false);
        setBudgetForm({ financialYear: '2024-25', allocatedAmount: '', description: '' });
        fetchScheme();
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to add budget', variant: 'destructive' });
    } finally {
      setCreatingBudget(false);
    }
  };

  const handleUpdateGrievanceStatus = async (grievanceId: number, status: string) => {
    setUpdatingGrievance(grievanceId);
    try {
      const res = await fetch(`/api/grievances/${grievanceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        toast({ title: 'Updated', description: 'Grievance status updated' });
        fetchScheme();
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to update', variant: 'destructive' });
    } finally {
      setUpdatingGrievance(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!scheme) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
        <p className="text-muted-foreground">Scheme not found</p>
        <Button variant="outline" onClick={() => setView('schemes')} className="mt-4">Back to Schemes</Button>
      </div>
    );
  }

  const totalAllocated = scheme.budgets.reduce((sum, b) => sum + b.allocatedAmount, 0);
  const totalUtilized = scheme.budgets.reduce((sum, b) => sum + b.utilizedAmount, 0);
  const utilizationPercent = totalAllocated > 0 ? Math.round((totalUtilized / totalAllocated) * 100) : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Back button */}
      <Button variant="ghost" size="sm" onClick={() => setView('schemes')} className="mb-4 gap-2">
        <ArrowLeft className="h-4 w-4" /> Back to Schemes
      </Button>

      {/* Scheme Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="secondary" className={statusColors[scheme.status] || ''}>{scheme.status}</Badge>
            <Badge variant="outline">{scheme.category}</Badge>
          </div>
          <h1 className="text-2xl font-bold">{scheme.name}</h1>
          <p className="text-muted-foreground text-sm mt-1 flex items-center gap-3">
            <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{scheme.department.name}</span>
            <span>{scheme.department.state.name} ({scheme.department.state.code})</span>
          </p>
        </div>

        {/* Actions - ADMIN: full control. OFFICER: only for schemes in their department */}
        {(() => {
          const isAdmin = user?.role === 'ADMIN';
          const isOfficerForDept = user?.role === 'OFFICER' && user?.departmentId === scheme.departmentId;
          const canManage = isAdmin || isOfficerForDept;
          if (!canManage) return null;
          return (
            <div className="flex gap-2">
              <Dialog open={editStatusOpen} onOpenChange={setEditStatusOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2"><Pencil className="h-3.5 w-3.5" /> Edit Status</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Update Scheme Status</DialogTitle>
                    <DialogDescription>Change the status of &quot;{scheme.name}&quot;</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Select value={newStatus} onValueChange={setNewStatus}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['ACTIVE', 'INACTIVE', 'COMPLETED', 'DRAFT'].map(s => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleUpdateStatus} disabled={updatingStatus}>
                    {updatingStatus && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Update Status
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

              {user?.role === 'ADMIN' && (
              <Button variant="destructive" size="sm" className="gap-2" onClick={handleDeleteScheme}>
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            )}
            </div>
          );
        })()}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">About this Scheme</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{scheme.description}</p>
              <Separator className="my-4" />
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-muted-foreground mb-1">Eligibility</p>
                  <p className="whitespace-pre-wrap">{scheme.eligibility}</p>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground mb-1">Benefits</p>
                  <p className="whitespace-pre-wrap">{scheme.benefits}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Budget Table */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <IndianRupee className="h-4 w-4" /> Budget Allocation
                </CardTitle>
                <CardDescription>
                  Total: {formatCurrency(totalAllocated)} allocated, {formatCurrency(totalUtilized)} utilized ({utilizationPercent}%)
                </CardDescription>
              </div>
              {(user?.role === 'ADMIN' || user?.role === 'OFFICER') && (
                <Dialog open={addBudgetOpen} onOpenChange={setAddBudgetOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-1"><Plus className="h-3.5 w-3.5" /> Budget</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Budget Record</DialogTitle>
                      <DialogDescription>Add a new budget allocation for this scheme</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddBudget} className="space-y-4">
                      <div className="space-y-2">
                        <Label>Financial Year</Label>
                        <Input value={budgetForm.financialYear} onChange={e => setBudgetForm({ ...budgetForm, financialYear: e.target.value })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Allocated Amount (₹)</Label>
                        <Input type="number" value={budgetForm.allocatedAmount} onChange={e => setBudgetForm({ ...budgetForm, allocatedAmount: e.target.value })} placeholder="50000000" />
                      </div>
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <Textarea value={budgetForm.description} onChange={e => setBudgetForm({ ...budgetForm, description: e.target.value })} rows={2} />
                      </div>
                      <Button type="submit" className="w-full" disabled={creatingBudget}>
                        {creatingBudget && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Add Budget
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
            </CardHeader>
            <CardContent>
              {scheme.budgets.length === 0 ? (
                <p className="text-sm text-muted-foreground">No budget records found</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left">
                        <th className="pb-2 font-medium text-muted-foreground">Year</th>
                        <th className="pb-2 font-medium text-muted-foreground text-right">Allocated</th>
                        <th className="pb-2 font-medium text-muted-foreground text-right">Utilized</th>
                        <th className="pb-2 font-medium text-muted-foreground text-right">Usage %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scheme.budgets.map(b => {
                        const pct = b.allocatedAmount > 0 ? Math.round((b.utilizedAmount / b.allocatedAmount) * 100) : 0;
                        return (
                          <tr key={b.id} className="border-b last:border-0">
                            <td className="py-2.5">{b.financialYear}</td>
                            <td className="py-2.5 text-right">{formatCurrency(b.allocatedAmount)}</td>
                            <td className="py-2.5 text-right">{formatCurrency(b.utilizedAmount)}</td>
                            <td className="py-2.5 text-right">
                              <Badge variant={pct > 90 ? 'destructive' : pct > 70 ? 'secondary' : 'outline'} className="text-xs">
                                {pct}%
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Grievances */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" /> Grievances ({formatCount(scheme._count?.grievances || scheme.grievances.length)})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {scheme.grievances.length === 0 ? (
                <p className="text-sm text-muted-foreground">No grievances filed for this scheme</p>
              ) : (
                <div className="space-y-3">
                  {(scheme._count?.grievances || 0) > scheme.grievances.length && (
                    <p className="text-xs text-muted-foreground">Showing {scheme.grievances.length} most recent of {(scheme._count?.grievances || 0).toLocaleString('en-IN')} total</p>
                  )}
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {scheme.grievances.map(g => (
                      <div key={g.id} className="border rounded-lg p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-medium text-sm">{g.subject}</p>
                            <p className="text-xs text-muted-foreground">by {g.user.name} · {new Date(g.createdAt).toLocaleDateString('en-IN')}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Badge variant="secondary" className={`text-[10px] ${grievanceStatusColors[g.status] || ''}`}>{g.status}</Badge>
                            <Badge variant="outline" className={`text-[10px] ${priorityColors[g.priority] || ''}`}>{g.priority}</Badge>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">{g.description}</p>
                        {(user?.role === 'ADMIN' || user?.role === 'OFFICER') && (
                          <div className="flex gap-1">
                            {['PENDING', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'].filter(s => s !== g.status).map(s => (
                              <Button key={s} variant="ghost" size="sm" className="text-[10px] h-6 px-2"
                                disabled={updatingGrievance === g.id}
                                onClick={() => handleUpdateGrievanceStatus(g.id, s)}>
                                {s.replace('_', ' ')}
                              </Button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">Start Date</p>
                  <p className="font-medium">{new Date(scheme.startDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
              </div>
              {scheme.endDate && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-muted-foreground">End Date</p>
                    <p className="font-medium">{new Date(scheme.endDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                  </div>
                </div>
              )}
              <Separator />
              <div className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">Total Grievances</p>
                  <p className="font-medium text-lg">{formatCount(scheme._count?.grievances || scheme.grievances.length)}</p>
                </div>
              </div>
              <Separator />
              <div className="flex items-center gap-2 text-sm">
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">Budget Utilization</p>
                  <p className="font-medium text-lg">{utilizationPercent}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
