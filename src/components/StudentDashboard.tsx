import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Issue } from '../lib/supabase';
import {
  Plus,
  Lightbulb,
  Zap,
  Droplet,
  Wrench,
  MoreHorizontal,
  Clock,
  CheckCircle,
  AlertCircle,
  LogOut,
  Home,
  Send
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

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    category: 'lampu' as Issue['category'],
    description: '',
    block: '',
    floor: '',
    room: '',
  });

  useEffect(() => {
    fetchIssues();
  }, []);

  async function fetchIssues() {
    try {
      const { data, error } = await supabase
        .from('issues')
        .select('*')
        .eq('student_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setIssues(data || []);
    } catch (error) {
      console.error('Error fetching issues:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!formData.description.trim() || !formData.block || !formData.floor || !formData.room) {
      alert('Hey! Jangan lupa isi semua fields ya 😊');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('issues').insert({
        student_id: user?.id,
        category: formData.category,
        description: formData.description,
        block: formData.block,
        floor: formData.floor,
        room: formData.room,
        status: 'pending',
        priority: 'medium',
      });

      if (error) throw error;

      setFormData({
        category: 'lampu',
        description: '',
        block: '',
        floor: '',
        room: '',
      });
      setShowForm(false);
      fetchIssues();
    } catch (error) {
      console.error('Error submitting issue:', error);
      alert('Oops! Ada masalah. Try again? 😐');
    } finally {
      setSubmitting(false);
    }
  }

  if (showForm) {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        <div className="bg-blue-600 text-white p-4 sticky top-0 z-10 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={() => setShowForm(false)}
              className="flex items-center gap-2 text-sm hover:bg-blue-700 px-3 py-2 rounded-lg transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Kembali</span>
            </button>
            <button
              onClick={logout}
              className="flex items-center gap-2 text-sm hover:bg-blue-700 px-3 py-2 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <h1 className="text-xl font-bold">📝 Laporan Baru</h1>
          <p className="text-sm text-blue-100">{user?.name}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="bg-white rounded-xl p-4 shadow-sm space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kategori Masalah
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(categoryLabels) as Issue['category'][]).map((cat) => {
                  const Icon = categoryIcons[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFormData({ ...formData, category: cat })}
                      className={`flex items-center gap-2 p-3 rounded-lg border-2 transition-all ${
                        formData.category === cat
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-sm font-medium">{categoryLabels[cat]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Keterangan Masalah
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Terangkan masalah dengan lebih terperinci..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                rows={4}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Blok
                </label>
                <input
                  type="text"
                  value={formData.block}
                  onChange={(e) => setFormData({ ...formData, block: e.target.value })}
                  placeholder="A"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Aras
                </label>
                <input
                  type="text"
                  value={formData.floor}
                  onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                  placeholder="3"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bilik
                </label>
                <input
                  type="text"
                  value={formData.room}
                  onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                  placeholder="301"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-4 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          >
            {submitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Tengah submit...</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                <span>Submit! ✨</span>
              </>
            )}
          </button>
        </form>
        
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
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="text-xl font-bold">✨ Dashboard Pelajar</h1>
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
        <button
          onClick={() => setShowForm(true)}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-4 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg mb-6"
        >
          <Plus className="w-5 h-5" />
          <span>+ Laporan Baru</span>
        </button>

        <div className="mb-4">
          <h2 className="text-lg font-bold text-gray-800 mb-1">📋 Laporan Saya</h2>
          <p className="text-sm text-gray-600">
            {issues.length === 0 ? 'No issues yet, you\'re all good! 🎉' : `${issues.length} laporan dijumpai`}
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : issues.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center shadow-sm">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-600">No issues yet! 🎉</p>
            <p className="text-sm text-gray-500 mt-1">
              Click button di atas untuk buat laporan baru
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
                  className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-800 mb-1">
                        {categoryLabels[issue.category]}
                      </h3>
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {issue.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <div className="text-gray-500">
                      Blok {issue.block}, Aras {issue.floor}, Bilik {issue.room}
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1 ${statusColors[issue.status]}`}>
                      <StatusIcon className="w-3 h-3" />
                      <span>{statusLabels[issue.status]}</span>
                    </div>
                  </div>

                  <div className="mt-2 pt-2 border-t border-gray-100 text-xs text-gray-400">
                    {new Date(issue.created_at).toLocaleDateString('ms-MY', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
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
