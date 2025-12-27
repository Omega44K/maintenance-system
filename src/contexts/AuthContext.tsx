import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase, User } from '../lib/supabase';

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (identifier: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
  }, []);

  async function checkUser() {
    try {
      const savedUserId = localStorage.getItem('asrama_user_id');
      if (savedUserId) {
        const { data } = await supabase
          .from('users')
          .select('*')
          .eq('id', savedUserId)
          .maybeSingle();

        if (data) {
          setUser(data);
        } else {
          localStorage.removeItem('asrama_user_id');
        }
      }
    } catch (error) {
      console.error('Error checking user:', error);
    } finally {
      setLoading(false);
    }
  }

  async function login(identifier: string): Promise<{ success: boolean; error?: string }> {
    try {
      const upperIdentifier = identifier.toUpperCase().trim();

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .or(`student_id.eq.${upperIdentifier},staff_id.eq.${upperIdentifier}`)
        .maybeSingle();

      if (error) {
        return { success: false, error: 'Ralat sistem. Sila cuba lagi.' };
      }

      if (!data) {
        return { success: false, error: 'ID tidak dijumpai. Sila semak ID anda.' };
      }

      setUser(data);
      localStorage.setItem('asrama_user_id', data.id);
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Ralat tidak dijangka. Sila cuba lagi.' };
    }
  }

  async function logout() {
    setUser(null);
    localStorage.removeItem('asrama_user_id');
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
