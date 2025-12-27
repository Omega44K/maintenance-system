import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type User = {
  id: string;
  name: string;
  student_id: string | null;
  staff_id: string | null;
  role: 'student' | 'admin' | 'technician';
  email: string | null;
  created_at: string;
};

export type Issue = {
  id: string;
  student_id: string;
  category: 'lampu' | 'elektrik' | 'air' | 'tandas' | 'lain-lain';
  description: string;
  photo_url: string | null;
  block: string;
  floor: string;
  room: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  created_at: string;
  updated_at: string;
  student?: User;
  assigned_technician?: User;
};

export type Assignment = {
  id: string;
  issue_id: string;
  technician_id: string;
  assigned_by: string;
  assigned_at: string;
  technician?: User;
};

export type Comment = {
  id: string;
  issue_id: string;
  user_id: string;
  comment: string;
  created_at: string;
  user?: User;
};

export type CompletionPhoto = {
  id: string;
  issue_id: string;
  photo_url: string;
  uploaded_by: string;
  created_at: string;
};
