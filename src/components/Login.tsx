import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogIn } from 'lucide-react';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Sila masukkan ID anda');
      return;
    }

    setLoading(true);
    const result = await login(identifier);
    setLoading(false);

    if (!result.success) {
      setError(result.error || 'Ralat semasa log masuk. Sila cuba lagi.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-10 w-full max-w-md border border-gray-100">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl shadow-lg">
              <img 
                src="/adtec-bp-logo.png" 
                alt="ADTEC Logo" 
                className="h-24 w-auto object-contain"
              />
            </div>
          </div>
          <p className="text-gray-500 text-sm font-medium tracking-wide uppercase">
            Maintenance System
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="identifier" className="block text-sm font-semibold text-gray-700 mb-2.5">
              ID Pelajar / ID Staf
            </label>
            <input
              id="identifier"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Contoh: STU001 atau STF001"
              className="w-full px-4 py-3.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-gray-50 focus:bg-white font-medium"
              disabled={loading}
            />
          </div>

          {error && (
            <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5 disabled:transform-none"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Memproses...</span>
              </>
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                <span>Log Masuk</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-10 pt-8 border-t border-gray-200">
          <p className="text-xs text-gray-500 text-center font-medium mb-4">
            Test IDs (Demo)
          </p>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center bg-gray-50 px-4 py-2.5 rounded-lg">
              <span className="text-gray-600 font-medium">Pelajar:</span>
              <span className="font-mono font-semibold text-gray-800">STU001, STU002</span>
            </div>
            <div className="flex justify-between items-center bg-gray-50 px-4 py-2.5 rounded-lg">
              <span className="text-gray-600 font-medium">Admin:</span>
              <span className="font-mono font-semibold text-gray-800">STF001</span>
            </div>
            <div className="flex justify-between items-center bg-gray-50 px-4 py-2.5 rounded-lg">
              <span className="text-gray-600 font-medium">Teknisian:</span>
              <span className="font-mono font-semibold text-gray-800">STF002</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 text-center mt-6 font-medium">
            © luqmanz 2026
          </p>
        </div>
      </div>
    </div>
  );
}
