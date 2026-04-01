'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Search, Filter, Eye, Plus, Loader2, ListChecks, Building2, Calendar } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Scheme {
  id: number;
  name: string;
  description: string;
  status: string;
  category: string;
  startDate: string;
  endDate: string | null;
  department: { id: number; name: string; state: { id: number; name: string; code: string } };
  _count: { grievances: number };
}

interface State { id: number; name: string; code: string; }
interface Department { id: number; name: string; stateId: number; }

const statusColors: Record<string, string> = {
  ACTIVE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  INACTIVE: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
  COMPLETED: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  DRAFT: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
};

const categoryColors: Record<string, string> = {
  EDUCATION: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  HEALTH: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
  AGRICULTURE: 'bg-lime-100 text-lime-700 dark:bg-lime-900/30 dark:text-lime-400',
  EMPLOYMENT: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400',
  HOUSING: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  SOCIAL: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
};

export function SchemesView() {
  const { user, setSelectedScheme } = useAuthStore();
  const { toast } = useToast();

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterState, setFilterState] = useState('all');

  const [states, setStates] = useState<State[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  // Create scheme dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '', description: '', departmentId: '', startDate: '',
    endDate: '', category: '', eligibility: '', benefits: '', status: 'ACTIVE',
  });
  const [creating, setCreating] = useState(false);

  const fetchSchemes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (filterStatus !== 'all') params.set('status', filterStatus);
      if (filterCategory !== 'all') params.set('category', filterCategory);
      if (filterState !== 'all') params.set('stateId', filterState);
      // Officer: scope to their assigned department
      if (user?.role === 'OFFICER') {
        params.set('role', 'OFFICER');
        if (user.departmentId) params.set('userDeptId', String(user.departmentId));
      }

      const res = await fetch(`/api/schemes?${params}`);
      const data = await res.json();
      setSchemes(data.schemes || []);
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch schemes', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [search, filterStatus, filterCategory, filterState, user, toast]);

  useEffect(() => {
    fetchSchemes();
  }, [fetchSchemes]);

  useEffect(() => {
    fetch('/api/states').then(r => r.json()).then(d => setStates(d.states || [])).catch(() => {});
    fetch('/api/departments').then(r => r.json()).then(d => setDepartments(d.departments || [])).catch(() => {});
  }, []);

  const handleCreateScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name || !createForm.description || !createForm.departmentId || !createForm.startDate || !createForm.category) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/schemes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: 'Success', description: `Scheme "${data.scheme.name}" created` });
        setCreateOpen(false);
        setCreateForm({ name: '', description: '', departmentId: '', startDate: '', endDate: '', category: '', eligibility: '', benefits: '', status: 'ACTIVE' });
        fetchSchemes();
      } else {
        toast({ title: 'Error', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to create scheme', variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const filteredDepartments = filterState !== 'all'
    ? departments.filter(d => d.stateId === parseInt(filterState))
    : departments;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ListChecks className="h-6 w-6 text-primary" />
            Welfare Schemes
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {user?.role === 'OFFICER'
              ? <>Schemes for your department: <span className="font-medium text-foreground">{user.department?.name}</span></>
              : 'Browse and search public welfare schemes from the database'}
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> New Scheme
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Scheme</DialogTitle>
                <DialogDescription>Add a new welfare scheme to the database</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateScheme} className="space-y-4">
                <div className="space-y-2">
                  <Label>Scheme Name *</Label>
                  <Input value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} placeholder="Scheme name" />
                </div>
                <div className="space-y-2">
                  <Label>Description *</Label>
                  <Textarea value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} placeholder="Detailed description" rows={3} />
                </div>
                <div className="space-y-2">
                  <Label>Department *</Label>
                  <Select value={createForm.departmentId} onValueChange={v => setCreateForm({ ...createForm, departmentId: v })}>
                    <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                    <SelectContent>
                      {departments.map(d => (
                        <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Category *</Label>
                    <Select value={createForm.category} onValueChange={v => setCreateForm({ ...createForm, category: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['EDUCATION', 'HEALTH', 'AGRICULTURE', 'EMPLOYMENT', 'HOUSING', 'SOCIAL'].map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={createForm.status} onValueChange={v => setCreateForm({ ...createForm, status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['ACTIVE', 'DRAFT', 'INACTIVE'].map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Date *</Label>
                    <Input type="date" value={createForm.startDate} onChange={e => setCreateForm({ ...createForm, startDate: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>End Date</Label>
                    <Input type="date" value={createForm.endDate} onChange={e => setCreateForm({ ...createForm, endDate: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Eligibility *</Label>
                  <Textarea value={createForm.eligibility} onChange={e => setCreateForm({ ...createForm, eligibility: e.target.value })} placeholder="Eligibility criteria" rows={2} />
                </div>
                <div className="space-y-2">
                  <Label>Benefits *</Label>
                  <Textarea value={createForm.benefits} onChange={e => setCreateForm({ ...createForm, benefits: e.target.value })} placeholder="Benefits provided" rows={2} />
                </div>
                <Button type="submit" className="w-full" disabled={creating}>
                  {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Scheme
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Filters - Officer only sees their dept, hide state filter */}
      {!loading && user?.role === 'OFFICER' && user.department && (
        <Card className="mb-6 border-primary/30 bg-primary/5">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Scoped to:</span>
              <Badge>{user.department.name}</Badge>
              <Badge variant="outline">{user.department.state.name}</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="mb-6">
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search schemes by name or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {/* State filter: only for ADMIN/CITIZEN */}
              {user?.role !== 'OFFICER' && (
                <Select value={filterState} onValueChange={setFilterState}>
                  <SelectTrigger className="w-[150px]"><Filter className="h-4 w-4 mr-2" /><SelectValue placeholder="State" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All States</SelectItem>
                    {states.map(s => (
                      <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[130px]"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {['ACTIVE', 'INACTIVE', 'COMPLETED', 'DRAFT'].map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {['EDUCATION', 'HEALTH', 'AGRICULTURE', 'EMPLOYMENT', 'HOUSING', 'SOCIAL'].map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results count */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">
          {loading ? 'Loading...' : `${schemes.length} scheme${schemes.length !== 1 ? 's' : ''} found`}
        </p>
        {(search || filterStatus !== 'all' || filterCategory !== 'all' || filterState !== 'all') && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setSearch(''); setFilterStatus('all'); setFilterCategory('all'); setFilterState('all'); }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {/* Scheme Cards */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-1/2 mt-2" /></CardHeader>
              <CardContent className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></CardContent>
            </Card>
          ))}
        </div>
      ) : schemes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ListChecks className="h-12 w-12 mx-auto text-muted-foreground/50" />
            <p className="mt-4 text-muted-foreground">No schemes found matching your filters</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {schemes.map((scheme) => (
            <Card key={scheme.id} className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => setSelectedScheme(scheme.id)}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base font-semibold leading-tight group-hover:text-primary transition-colors line-clamp-2">
                    {scheme.name}
                  </CardTitle>
                  <Badge variant="secondary" className={`text-[10px] shrink-0 ${statusColors[scheme.status] || ''}`}>
                    {scheme.status}
                  </Badge>
                </div>
                <CardDescription className="line-clamp-2">{scheme.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="text-[10px]">{scheme.category}</Badge>
                  <Badge variant="outline" className="text-[10px] gap-1">
                    <Building2 className="h-3 w-3" />
                    {scheme.department.state.name}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(scheme.startDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'short' })}
                  </span>
                  <span>{scheme._count.grievances >= 1000 ? `${(scheme._count.grievances / 1000).toFixed(1)}K` : scheme._count.grievances} grievance{scheme._count.grievances !== 1 ? 's' : ''}</span>
                </div>
                <div className="pt-1">
                  <Button variant="outline" size="sm" className="w-full gap-2 text-xs" onClick={(e) => { e.stopPropagation(); setSelectedScheme(scheme.id); }}>
                    <Eye className="h-3 w-3" /> View Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
