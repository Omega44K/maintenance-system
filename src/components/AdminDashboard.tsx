import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Issue, User } from '../lib/supabase';
import {
  Lightbulb,
  Zap,
  Droplet,
  Wrench,
  MoreHorizontal,
  Clock,
  CheckCircle,
  AlertCircle,
  LogOut,
  Filter,
  UserPlus,
  MessageSquare,
  X,
} from 'lucide-react';

const categoryIcons = {
  lampu: Lightbulb,
  elektrik: Zap,
  air: Droplet,
  tandas: Wrench,
  'lain-lain': MoreHorizontal,
};

const categoryLabels = {
  lampu: 'Lampu',
  elektrik: 'Elektrik',
  air: 'Air',
  tandas: 'Tandas',
  'lain-lain': 'Lain-lain',
};

const statusColors = {
  pending: 'bg-red-100 text-red-700 border-red-200',
  in_progress: 'bg-orange-100 text-orange-700 border-orange-200',
  completed: 'bg-green-100 text-green-700 border-green-200',
};

const statusLabels = {
  pending: 'Pending',
  in_progress: 'Dalam Proses',
  completed: 'Selesai',
};

const statusIcons = {
  pending: AlertCircle,
  in_progress: Clock,
  completed: CheckCircle,
};

const priorityColors = {
  low: 'bg-blue-100 text-blue-700',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-red-100 text-red-700',
};

const priorityLabels = {
  low: 'Rendah',
  medium: 'Sederhana',
  high: 'Tinggi',
};

type IssueWithDetails = Issue & {
  student?: User;
  assigned_technician?: User;
};

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [issues, setIssues] = useState<IssueWithDetails[]>([]);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState<IssueWithDetails | null>(null);

  const [filters, setFilters] = useState({
    category: 'all',
    status: 'all',
    block: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [issuesResult, techniciansResult] = await Promise.all([
        supabase
          .from('issues')
          .select(`
            *,
            student:users!issues_student_id_fkey(id, name, student_id)
          `)
          .order('created_at', { ascending: false }),
        supabase
          .from('users')
          .select('*')
          .eq('role', 'technician'),
      ]);

      if (issuesResult.error) throw issuesResult.error;
      if (techniciansResult.error) throw techniciansResult.error;

      const issuesWithTech = await Promise.all(
        (issuesResult.data || []).map(async (issue) => {
          const { data: assignment } = await supabase
            .from('assignments')
            .select('technician:users!assignments_technician_id_fkey(id, name, staff_id)')
            .eq('issue_id', issue.id)
            .maybeSingle();

          return {
            ...issue,
            assigned_technician: assignment?.technician as User | undefined,
          };
        })
      );

      setIssues(issuesWithTech);
      setTechnicians(techniciansResult.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function assignTechnician(issueId: string, technicianId: string) {
    try {
      const { error: deleteError } = await supabase
        .from('assignments')
        .delete()
        .eq('issue_id', issueId);

      if (deleteError) throw deleteError;

      const { error: insertError } = await supabase.from('assignments').insert({
        issue_id: issueId,
        technician_id: technicianId,
        assigned_by: user?.id,
      });

      if (insertError) throw insertError;

      await supabase
        .from('issues')
        .update({ status: 'in_progress' })
        .eq('id', issueId);

      fetchData();
      setSelectedIssue(null);
    } catch (error) {
      console.error('Error assigning technician:', error);
      alert('Oops! Ada masalah assign technician. Try again?');
    }
  }

  async function updatePriority(issueId: string, priority: Issue['priority']) {
    try {
      const { error } = await supabase
        .from('issues')
        .update({ priority })
        .eq('id', issueId);

      if (error) throw error;
      fetchData();
    } catch (error) {
      console.error('Error updating priority:', error);
    }
  }

  async function updateStatus(issueId: string, status: Issue['status']) {
    try {
      const { error } = await supabase
        .from('issues')
        .update({ status })
        .eq('id', issueId);

      if (error) throw error;
      fetchData();
      setSelectedIssue(null);
    } catch (error) {
      console.error('Error updating status:', error);
    }
  }

  const filteredIssues = issues.filter((issue) => {
    if (filters.category !== 'all' && issue.category !== filters.category) return false;
    if (filters.status !== 'all' && issue.status !== filters.status) return false;
    if (filters.block && !issue.block.toLowerCase().includes(filters.block.toLowerCase()))
      return false;
    return true;
  });

  const stats = {
    total: issues.length,
    pending: issues.filter((i) => i.status === 'pending').length,
    in_progress: issues.filter((i) => i.status === 'in_progress').length,
    completed: issues.filter((i) => i.status === 'completed').length,
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="text-xl font-bold">👑 Dashboard Admin</h1>
            <p className="text-sm text-blue-100">{user?.name}</p>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm hover:bg-blue-700 px-3 py-2 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      <div className="p-4">
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-2xl font-bold text-gray-800">{stats.pending}</div>
            <div className="text-sm text-red-600 font-medium">Pending</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-2xl font-bold text-gray-800">{stats.in_progress}</div>
            <div className="text-sm text-orange-600 font-medium">Dalam Proses</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-2xl font-bold text-gray-800">{stats.completed}</div>
            <div className="text-sm text-green-600 font-medium">Selesai</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
            <div className="text-sm text-gray-600 font-medium">Jumlah</div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="w-5 h-5 text-gray-600" />
            <h2 className="font-semibold text-gray-800">Tapis</h2>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
              >
                <option value="all">Semua Kategori</option>
                {Object.entries(categoryLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
              >
                <option value="all">Semua Status</option>
                {Object.entries(statusLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Blok</label>
              <input
                type="text"
                value={filters.block}
                onChange={(e) => setFilters({ ...filters, block: e.target.value })}
                placeholder="Cari blok..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
              />
            </div>
          </div>
        </div>

        <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-800">
            📊 Laporan ({filteredIssues.length})
          </h2>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center shadow-sm">
            <p className="text-gray-600">No reports found! All clear 🎉</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredIssues.map((issue) => {
              const Icon = categoryIcons[issue.category];
              const StatusIcon = statusIcons[issue.status];
              return (
                <div
                  key={issue.id}
                  onClick={() => setSelectedIssue(issue)}
                  className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-semibold text-gray-800">
                          {categoryLabels[issue.category]}
                        </h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[issue.priority]}`}>
                          {priorityLabels[issue.priority]}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                        {issue.description}
                      </p>
                      <div className="text-xs text-gray-500">
                        Pelajar: {issue.student?.name} ({issue.student?.student_id})
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-sm flex-wrap">
                    <div className="text-gray-500 text-xs">
                      Blok {issue.block}, Aras {issue.floor}, Bilik {issue.room}
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1 ${statusColors[issue.status]}`}>
                      <StatusIcon className="w-3 h-3" />
                      <span>{statusLabels[issue.status]}</span>
                    </div>
                  </div>

                  {issue.assigned_technician && (
                    <div className="mt-2 pt-2 border-t border-gray-100 flex items-center gap-2 text-xs text-gray-600">
                      <UserPlus className="w-3 h-3" />
                      <span>Ditugaskan: {issue.assigned_technician.name}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedIssue && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end z-50">
          <div className="bg-white rounded-t-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-800">📄 Detail Laporan</h2>
              <button
                onClick={() => setSelectedIssue(null)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(statusLabels) as Issue['status'][]).map((status) => (
                    <button
                      key={status}
                      onClick={() => updateStatus(selectedIssue.id, status)}
                      className={`py-2 px-3 rounded-lg border-2 text-sm font-medium transition-all ${
                        selectedIssue.status === status
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {statusLabels[status]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Keutamaan</label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(priorityLabels) as Issue['priority'][]).map((priority) => (
                    <button
                      key={priority}
                      onClick={() => updatePriority(selectedIssue.id, priority)}
                      className={`py-2 px-3 rounded-lg border-2 text-sm font-medium transition-all ${
                        selectedIssue.priority === priority
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {priorityLabels[priority]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tugaskan Teknisian
                </label>
                <select
                  value={selectedIssue.assigned_technician?.id || ''}
                  onChange={(e) => assignTechnician(selectedIssue.id, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                >
                  <option value="">Pilih teknisian...</option>
                  {technicians.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.name} ({tech.staff_id})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 py-2 px-4 z-10">
        <p className="text-xs text-gray-400 text-center">
          © luqmanz 2026
        </p>
      </div>
    </div>
  );
}
