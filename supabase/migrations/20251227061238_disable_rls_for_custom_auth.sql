/*
  # Disable RLS for Custom Authentication

  ## Overview
  This migration disables Row Level Security to work with custom authentication
  logic that doesn't use Supabase Auth. This is appropriate for internal applications
  with trusted users where authentication is handled at the application level.

  ## Changes
  - Disable RLS on all tables to allow direct access with anon key
  - Keep the existing table structure and data intact
  - Remove restrictive RLS policies that depend on auth.uid()

  ## Security Notes
  - This approach is suitable for internal/demo applications
  - For production, consider implementing Supabase Auth integration
  - Access control is now handled at the application layer
*/

-- Disable Row Level Security on all tables
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE issues DISABLE ROW LEVEL SECURITY;
ALTER TABLE assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE comments DISABLE ROW LEVEL SECURITY;
ALTER TABLE completion_photos DISABLE ROW LEVEL SECURITY;

-- Drop all existing RLS policies
DROP POLICY IF EXISTS "Users can view all users" ON users;
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;

DROP POLICY IF EXISTS "Students can view own issues" ON issues;
DROP POLICY IF EXISTS "Students can create issues" ON issues;
DROP POLICY IF EXISTS "Students can update own issues" ON issues;
DROP POLICY IF EXISTS "Admins can update all issues" ON issues;
DROP POLICY IF EXISTS "Technicians can update assigned issues" ON issues;

DROP POLICY IF EXISTS "Users can view assignments" ON assignments;
DROP POLICY IF EXISTS "Admins can create assignments" ON assignments;
DROP POLICY IF EXISTS "Admins can delete assignments" ON assignments;

DROP POLICY IF EXISTS "Users can view comments on visible issues" ON comments;
DROP POLICY IF EXISTS "Authenticated users can create comments" ON comments;

DROP POLICY IF EXISTS "Users can view completion photos" ON completion_photos;
DROP POLICY IF EXISTS "Technicians can upload completion photos" ON completion_photos;