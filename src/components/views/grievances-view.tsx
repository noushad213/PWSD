'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import {
  MessageSquareWarning, Plus, Filter, Loader2, Building2, Search,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ArrowUpDown,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Scheme {
  id: number;
  name: string;
}

interface Grievance {
  id: number;
  subject: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  scheme: { id: number; name: string; departmentId: number; category?: string };
  user: { id: string; name: string; email: string };
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

const statusColors: Record<string, string> = {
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

function formatCount(n: number): string {
  if (n >= 100000) return `${(n / 100000).toFixed(1)} L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)} K`;
  return String(n);
}

export function GrievancesView() {
  const { user, setSelectedScheme } = useAuthStore();
  const { toast } = useToast();

  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState('20');
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    schemeId: '', subject: '', description: '', priority: 'MEDIUM',
  });
  const [creating, setCreating] = useState(false);

  const [updatingGrievance, setUpdatingGrievance] = useState<number | null>(null);

  const fetchGrievances = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (user?.role === 'CITIZEN' && user?.id) {
        params.set('userId', user.id);
      }
      if (user?.role === 'OFFICER') {
        params.set('role', 'OFFICER');
        if (user.departmentId) params.set('userDeptId', String(user.departmentId));
      }
      if (filterStatus !== 'all') params.set('status', filterStatus);
      if (searchQuery) params.set('search', searchQuery);
      params.set('page', String(page));
      params.set('limit', limit);

      const res = await fetch(`/api/grievances?${params}`);
      const data = await res.json();
      setGrievances(data.grievances || []);
      setPagination(data.pagination || null);
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch grievances', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [user, filterStatus, searchQuery, page, limit, toast]);

  useEffect(() => {
    fetchGrievances();
  }, [fetchGrievances]);

  // Reset page on filter/search change
  useEffect(() => { setPage(1); }, [filterStatus, searchQuery, limit]);

  // Fetch schemes for the create-grievance dropdown
  useEffect(() => {
    const params = new URLSearchParams();
    if (user?.role === 'OFFICER' && user.departmentId) {
      params.set('role', 'OFFICER');
      params.set('userDeptId', String(user.departmentId));
    }
    fetch(`/api/schemes?${params}`).then(r => r.json()).then(d => {
      setSchemes((d.schemes || []).map((s: { id: number; name: string }) => ({ id: s.id, name: s.name })));
    }).catch(() => {});
  }, [user]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  const handleCreateGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.schemeId || !createForm.subject || !createForm.description) {
      toast({ title: 'Error', description: 'Please fill all fields', variant: 'destructive' });
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/grievances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...createForm, schemeId: parseInt(createForm.schemeId), userId: user?.id }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: 'Grievance Filed', description: 'Your grievance has been submitted successfully' });
        setCreateOpen(false);
        setCreateForm({ schemeId: '', subject: '', description: '', priority: 'MEDIUM' });
        fetchGrievances();
      } else {
        toast({ title: 'Error', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to submit grievance', variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateStatus = async (grievanceId: number, status: string) => {
    setUpdatingGrievance(grievanceId);
    try {
      const res = await fetch(`/api/grievances/${grievanceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        toast({ title: 'Updated', description: `Grievance marked as ${status.replace('_', ' ')}` });
        fetchGrievances();
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to update', variant: 'destructive' });
    } finally {
      setUpdatingGrievance(null);
    }
  };

  const isAdmin = user?.role === 'ADMIN';
  const isOfficer = user?.role === 'OFFICER';
  const canManage = isAdmin || isOfficer;

  // Page numbers to show
  const getPageNumbers = () => {
    if (!pagination) return [];
    const { page: p, totalPages: tp } = pagination;
    const pages: (number | string)[] = [];
    if (tp <= 7) {
      for (let i = 1; i <= tp; i++) pages.push(i);
    } else {
      pages.push(1);
      if (p > 3) pages.push('...');
      for (let i = Math.max(2, p - 1); i <= Math.min(tp - 1, p + 1); i++) pages.push(i);
      if (p < tp - 2) pages.push('...');
      pages.push(tp);
    }
    return pages;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <MessageSquareWarning className="h-6 w-6 text-primary" />
            Grievances
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {user?.role === 'CITIZEN' && 'Track and manage your submitted grievances'}
            {user?.role === 'OFFICER' && <>Grievances for: <span className="font-medium text-foreground">{user.department?.name}</span></>}
            {user?.role === 'ADMIN' && 'View and manage all grievances across departments'}
          </p>
        </div>

        {/* Only citizens can file grievances */}
        {user?.role === 'CITIZEN' && (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" /> File Grievance</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>File New Grievance</DialogTitle>
                <DialogDescription>Submit a grievance against a welfare scheme</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateGrievance} className="space-y-4">
                <div className="space-y-2">
                  <Label>Scheme *</Label>
                  <Select value={createForm.schemeId} onValueChange={v => setCreateForm({ ...createForm, schemeId: v })}>
                    <SelectTrigger><SelectValue placeholder="Select a scheme" /></SelectTrigger>
                    <SelectContent>
                      {schemes.map(s => (
                        <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Subject *</Label>
                  <Input value={createForm.subject} onChange={e => setCreateForm({ ...createForm, subject: e.target.value })} placeholder="Brief description of the issue" />
                </div>
                <div className="space-y-2">
                  <Label>Description *</Label>
                  <Textarea value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} placeholder="Detailed description of your grievance" rows={4} />
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select value={createForm.priority} onValueChange={v => setCreateForm({ ...createForm, priority: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map(p => (
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={creating}>
                  {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Submit Grievance
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Officer department scope banner */}
      {!loading && isOfficer && user.department && (
        <Card className="mb-4 border-primary/30 bg-primary/5">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Showing grievances for:</span>
              <Badge>{user.department.name}</Badge>
              <Badge variant="outline">{user.department.state.name}</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters & Search Bar */}
      <Card className="mb-4">
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <form onSubmit={handleSearch} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  placeholder="Search grievances by subject..."
                  className="pl-9"
                />
              </div>
              <Button type="submit" variant="secondary" size="sm">Search</Button>
            </form>

            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {['PENDING', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'].map(s => (
                    <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={limit} onValueChange={setLimit}>
                <SelectTrigger className="w-[80px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Total count */}
          <div className="flex items-center justify-between mt-3">
            <p className="text-sm text-muted-foreground">
              {loading ? 'Loading...' : pagination
                ? `Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(pagination.page * pagination.limit, pagination.total)} of ${pagination.total.toLocaleString('en-IN')} grievances`
                : 'No data'
              }
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-xs"
              onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            >
              <ArrowUpDown className="h-3 w-3" />
              {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Grievances List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Card key={i}><CardContent className="py-4"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-1/2 mt-2" /></CardContent></Card>
          ))}
        </div>
      ) : grievances.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <MessageSquareWarning className="h-12 w-12 mx-auto text-muted-foreground/50" />
            <p className="mt-4 text-muted-foreground">No grievances found</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {grievances.map(g => (
              <Card key={g.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="py-4">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                    <div className="hidden sm:block w-1 rounded-full self-stretch bg-primary/20" />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-muted-foreground font-mono">#{g.id}</span>
                            <h3 className="font-medium text-sm truncate">{g.subject}</h3>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {canManage && (
                              <span className="mr-2">by {g.user.name}</span>
                            )}
                            <button onClick={() => setSelectedScheme(g.scheme.id)} className="text-primary hover:underline">{g.scheme.name}</button>
                            <span className="mx-1.5">·</span>
                            {new Date(g.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge variant="secondary" className={`text-[10px] ${statusColors[g.status] || ''}`}>{g.status.replace('_', ' ')}</Badge>
                          <Badge variant="outline" className={`text-[10px] ${priorityColors[g.priority] || ''}`}>{g.priority}</Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">{g.description}</p>

                      {/* ADMIN/OFFICER: status update actions */}
                      {canManage && (
                        <div className="flex gap-1 mt-2">
                          {['PENDING', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'].filter(s => s !== g.status).map(s => (
                            <Button key={s} variant="ghost" size="sm" className="text-[10px] h-6 px-2"
                              disabled={updatingGrievance === g.id}
                              onClick={() => handleUpdateStatus(g.id, s)}>
                              {updatingGrievance === g.id ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                              {s.replace('_', ' ')}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <Card className="mt-4">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm text-muted-foreground hidden sm:block">
                    Page {pagination.page} of {pagination.totalPages.toLocaleString()}
                  </p>

                  <div className="flex items-center gap-1 mx-auto sm:mx-0">
                    <Button
                      variant="outline" size="icon" className="h-8 w-8"
                      disabled={!pagination.hasPrev}
                      onClick={() => setPage(1)}
                    >
                      <ChevronsLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline" size="icon" className="h-8 w-8"
                      disabled={!pagination.hasPrev}
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>

                    {getPageNumbers().map((p, i) =>
                      typeof p === 'string' ? (
                        <span key={`dots-${i}`} className="px-1 text-muted-foreground">…</span>
                      ) : (
                        <Button
                          key={p}
                          variant={p === pagination.page ? 'default' : 'outline'}
                          size="icon" className="h-8 w-8"
                          onClick={() => setPage(p)}
                        >
                          {p}
                        </Button>
                      )
                    )}

                    <Button
                      variant="outline" size="icon" className="h-8 w-8"
                      disabled={!pagination.hasNext}
                      onClick={() => setPage(p => p + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline" size="icon" className="h-8 w-8"
                      disabled={!pagination.hasNext}
                      onClick={() => setPage(pagination.totalPages)}
                    >
                      <ChevronsRight className="h-4 w-4" />
                    </Button>
                  </div>

                  <p className="text-sm text-muted-foreground hidden sm:block">
                    {pagination.total.toLocaleString('en-IN')} total
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
