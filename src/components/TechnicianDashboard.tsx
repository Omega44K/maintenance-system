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
  MapPin,
  User as UserIcon,
  MessageSquare,
} from 'lucide-react';

const categoryIcons = {
  lampu: Lightbulb,
  elektrik: Zap,
  air: Droplet,
  tandas: Wrench,
  'lain-lain': MoreHorizontal,
};

const categoryLabels = {
  lampu: 'Lampu Rosak',
  elektrik: 'Tiada Elektrik',
  air: 'Paip/Air Bocor',
  tandas: 'Tandas Rosak',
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
};

export default function TechnicianDashboard() {
  const { user, logout } = useAuth();
  const [issues, setIssues] = useState<IssueWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState<IssueWithDetails | null>(null);
  const [comment, setComment] = useState('');
  const [addingComment, setAddingComment] = useState(false);

  useEffect(() => {
    fetchAssignedIssues();
  }, []);

  async function fetchAssignedIssues() {
    try {
      const { data: assignments, error: assignmentError } = await supabase
        .from('assignments')
        .select('issue_id')
        .eq('technician_id', user?.id);

      if (assignmentError) throw assignmentError;

      const issueIds = (assignments || []).map((a) => a.issue_id);

      if (issueIds.length === 0) {
        setIssues([]);
        setLoading(false);
        return;
      }

      const { data: issuesData, error: issuesError } = await supabase
        .from('issues')
        .select(`
          *,
          student:users!issues_student_id_fkey(id, name, student_id)
        `)
        .in('id', issueIds)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });

      if (issuesError) throw issuesError;
      setIssues(issuesData || []);
    } catch (error) {
      console.error('Error fetching assigned issues:', error);
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(issueId: string, status: Issue['status']) {
    try {
      const { error } = await supabase
        .from('issues')
        .update({ status })
        .eq('id', issueId);

      if (error) throw error;
      fetchAssignedIssues();
      setSelectedIssue(null);
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Oops! Ada masalah update status. Try again?');
    }
  }

  async function addComment() {
    if (!comment.trim() || !selectedIssue) return;

    setAddingComment(true);
    try {
      const { error } = await supabase.from('comments').insert({
        issue_id: selectedIssue.id,
        user_id: user?.id,
        comment: comment.trim(),
      });

      if (error) throw error;
      setComment('');
      alert('Nota berjaya ditambah! ✅');
    } catch (error) {
      console.error('Error adding comment:', error);
      alert('Oops! Ada masalah tambah nota. Try again?');
    } finally {
      setAddingComment(false);
    }
  }

  const stats = {
    total: issues.length,
    in_progress: issues.filter((i) => i.status === 'in_progress').length,
    completed: issues.filter((i) => i.status === 'completed').length,
  };

  if (selectedIssue) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-green-600 text-white p-4 sticky top-0 z-10 shadow-lg">
          <button
            onClick={() => setSelectedIssue(null)}
            className="text-sm hover:bg-green-700 px-3 py-2 rounded-lg transition-colors mb-2"
          >
            ← Kembali
          </button>
            <h1 className="text-xl font-bold">🔧 Detail Tugasan</h1>
        </div>

        <div className="p-4 space-y-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                {(() => {
                  const Icon = categoryIcons[selectedIssue.category];
                  return <Icon className="w-6 h-6 text-green-600" />;
                })()}
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-bold text-gray-800 mb-1">
                  {categoryLabels[selectedIssue.category]}
                </h2>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[selectedIssue.priority]}`}>
                    {priorityLabels[selectedIssue.priority]}
                  </span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium border ${statusColors[selectedIssue.status]}`}>
                    {statusLabels[selectedIssue.status]}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="text-sm font-medium text-gray-700 mb-1">Keterangan</div>
                <p className="text-gray-600">{selectedIssue.description}</p>
              </div>

              <div className="flex items-center gap-2 text-sm text-gray-600">
                <MapPin className="w-4 h-4" />
                <span>
                  Blok {selectedIssue.block}, Aras {selectedIssue.floor}, Bilik {selectedIssue.room}
                </span>
              </div>

              <div className="flex items-center gap-2 text-sm text-gray-600">
                <UserIcon className="w-4 h-4" />
                <span>
                  Pelajar: {selectedIssue.student?.name} ({selectedIssue.student?.student_id})
                </span>
              </div>

              <div className="text-xs text-gray-400 pt-2 border-t border-gray-100">
                Dilaporkan: {new Date(selectedIssue.created_at).toLocaleDateString('ms-MY', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <h3 className="font-semibold text-gray-800 mb-3">Kemaskini Status</h3>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(statusLabels) as Issue['status'][]).map((status) => {
                const Icon = statusIcons[status];
                return (
                  <button
                    key={status}
                    onClick={() => updateStatus(selectedIssue.id, status)}
                    className={`py-3 px-2 rounded-lg border-2 text-sm font-medium transition-all flex flex-col items-center gap-1 ${
                      selectedIssue.status === status
                        ? 'border-green-600 bg-green-50 text-green-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{statusLabels[status]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <MessageSquare className="w-5 h-5 text-gray-600" />
              <h3 className="font-semibold text-gray-800">Tambah Nota</h3>
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tulis nota atau komen..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none resize-none mb-3"
              rows={3}
            />
            <button
              onClick={addComment}
              disabled={addingComment || !comment.trim()}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {addingComment ? 'Tengah send...' : 'Hantar Nota ✨'}
            </button>
          </div>
        </div>
        
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 py-2 px-4 z-10">
          <p className="text-xs text-gray-400 text-center">
            © luqmanz 2026
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-green-600 text-white p-4 sticky top-0 z-10 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="text-xl font-bold">🛠️ Dashboard Teknisian</h1>
            <p className="text-sm text-green-100">{user?.name}</p>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm hover:bg-green-700 px-3 py-2 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      <div className="p-4">
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
            <div className="text-sm text-gray-600 font-medium">Jumlah</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-2xl font-bold text-gray-800">{stats.in_progress}</div>
            <div className="text-sm text-orange-600 font-medium">Proses</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-2xl font-bold text-gray-800">{stats.completed}</div>
            <div className="text-sm text-green-600 font-medium">Selesai</div>
          </div>
        </div>

        <div className="mb-3">
          <h2 className="text-lg font-bold text-gray-800">📋 Tugasan Saya</h2>
          <p className="text-sm text-gray-600">{issues.length === 0 ? 'No tasks yet! Chill time 😎' : `${issues.length} tugasan ditugaskan`}</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : issues.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center shadow-sm">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-600">No tasks yet! Chill time 😎</p>
            <p className="text-sm text-gray-500 mt-1">
              Admin akan assign tasks soon, tunggu je!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {issues.map((issue) => {
              const Icon = categoryIcons[issue.category];
              const StatusIcon = statusIcons[issue.status];
              return (
                <div
                  key={issue.id}
                  onClick={() => setSelectedIssue(issue)}
                  className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5 text-green-600" />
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
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="text-gray-500 text-xs">
                      Blok {issue.block}, Aras {issue.floor}, Bilik {issue.room}
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1 ${statusColors[issue.status]}`}>
                      <StatusIcon className="w-3 h-3" />
                      <span>{statusLabels[issue.status]}</span>
                    </div>
                  </div>

                  <div className="mt-2 pt-2 border-t border-gray-100 text-xs text-gray-500">
                    Pelajar: {issue.student?.name}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 py-2 px-4 z-10">
        <p className="text-xs text-gray-400 text-center">
          © luqmanz 2026
        </p>
      </div>
    </div>
  );
}
