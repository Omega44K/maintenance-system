/*
  # Smart Asrama Maintenance System Schema

  ## Overview
  Complete database schema for dormitory maintenance management system supporting
  students, wardens/admins, and maintenance technicians.

  ## New Tables

  ### 1. users
  Stores all system users (students, wardens, technicians)
  - `id` (uuid, primary key) - Unique user identifier
  - `name` (text) - Full name of user
  - `student_id` (text, unique, nullable) - Student ID for students
  - `staff_id` (text, unique, nullable) - Staff ID for admin/technician
  - `role` (text) - User role: 'student', 'admin', or 'technician'
  - `email` (text, nullable) - Optional email for notifications
  - `created_at` (timestamptz) - Account creation timestamp

  ### 2. issues
  Stores all maintenance issue reports
  - `id` (uuid, primary key) - Unique issue identifier
  - `student_id` (uuid, foreign key) - References users table
  - `category` (text) - Issue type: lampu, elektrik, air, tandas, lain-lain
  - `description` (text) - Detailed issue description
  - `photo_url` (text, nullable) - URL to uploaded photo
  - `block` (text) - Dormitory block identifier
  - `floor` (text) - Floor/level number
  - `room` (text) - Room number
  - `status` (text) - Current status: pending, in_progress, completed
  - `priority` (text) - Priority level: low, medium, high
  - `created_at` (timestamptz) - Issue creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 3. assignments
  Links issues to technicians
  - `id` (uuid, primary key) - Unique assignment identifier
  - `issue_id` (uuid, foreign key) - References issues table
  - `technician_id` (uuid, foreign key) - References users table
  - `assigned_at` (timestamptz) - Assignment timestamp
  - `assigned_by` (uuid, foreign key) - Admin who made the assignment

  ### 4. comments
  Stores comments and notes on issues
  - `id` (uuid, primary key) - Unique comment identifier
  - `issue_id` (uuid, foreign key) - References issues table
  - `user_id` (uuid, foreign key) - Comment author
  - `comment` (text) - Comment content
  - `created_at` (timestamptz) - Comment creation timestamp

  ### 5. completion_photos
  Stores completion proof photos from technicians
  - `id` (uuid, primary key) - Unique photo identifier
  - `issue_id` (uuid, foreign key) - References issues table
  - `photo_url` (text) - URL to completion photo
  - `uploaded_by` (uuid, foreign key) - Technician who uploaded
  - `created_at` (timestamptz) - Upload timestamp

  ## Security
  - Row Level Security (RLS) enabled on all tables
  - Students can only view/edit their own reports
  - Admins have full access to all data
  - Technicians can view assigned tasks and update them
  - All policies require authentication
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  student_id text UNIQUE,
  staff_id text UNIQUE,
  role text NOT NULL CHECK (role IN ('student', 'admin', 'technician')),
  email text,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT user_id_check CHECK (
    (role = 'student' AND student_id IS NOT NULL AND staff_id IS NULL) OR
    (role IN ('admin', 'technician') AND staff_id IS NOT NULL AND student_id IS NULL)
  )
);

-- Create issues table
CREATE TABLE IF NOT EXISTS issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('lampu', 'elektrik', 'air', 'tandas', 'lain-lain')),
  description text NOT NULL,
  photo_url text,
  block text NOT NULL,
  floor text NOT NULL,
  room text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create assignments table
CREATE TABLE IF NOT EXISTS assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  technician_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_at timestamptz DEFAULT now(),
  UNIQUE(issue_id, technician_id)
);

-- Create comments table
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  comment text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create completion_photos table
CREATE TABLE IF NOT EXISTS completion_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  photo_url text NOT NULL,
  uploaded_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_issues_student_id ON issues(student_id);
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
CREATE INDEX IF NOT EXISTS idx_issues_category ON issues(category);
CREATE INDEX IF NOT EXISTS idx_assignments_issue_id ON assignments(issue_id);
CREATE INDEX IF NOT EXISTS idx_assignments_technician_id ON assignments(technician_id);
CREATE INDEX IF NOT EXISTS idx_comments_issue_id ON comments(issue_id);
CREATE INDEX IF NOT EXISTS idx_completion_photos_issue_id ON completion_photos(issue_id);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE completion_photos ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view all users"
  ON users FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- RLS Policies for issues table
CREATE POLICY "Students can view own issues"
  ON issues FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid() OR
    EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('admin', 'technician'))
  );

CREATE POLICY "Students can create issues"
  ON issues FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id = auth.uid() AND
    EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'student')
  );

CREATE POLICY "Students can update own issues"
  ON issues FOR UPDATE
  TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Admins can update all issues"
  ON issues FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'));

CREATE POLICY "Technicians can update assigned issues"
  ON issues FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.issue_id = issues.id
      AND assignments.technician_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.issue_id = issues.id
      AND assignments.technician_id = auth.uid()
    )
  );

-- RLS Policies for assignments table
CREATE POLICY "Users can view assignments"
  ON assignments FOR SELECT
  TO authenticated
  USING (
    technician_id = auth.uid() OR
    EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin') OR
    EXISTS (SELECT 1 FROM issues WHERE issues.id = assignments.issue_id AND issues.student_id = auth.uid())
  );

CREATE POLICY "Admins can create assignments"
  ON assignments FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'));

CREATE POLICY "Admins can delete assignments"
  ON assignments FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'));

-- RLS Policies for comments table
CREATE POLICY "Users can view comments on visible issues"
  ON comments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM issues
      WHERE issues.id = comments.issue_id
      AND (
        issues.student_id = auth.uid() OR
        EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('admin', 'technician'))
      )
    )
  );

CREATE POLICY "Authenticated users can create comments"
  ON comments FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM issues
      WHERE issues.id = comments.issue_id
      AND (
        issues.student_id = auth.uid() OR
        EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('admin', 'technician'))
      )
    )
  );

-- RLS Policies for completion_photos table
CREATE POLICY "Users can view completion photos"
  ON completion_photos FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM issues
      WHERE issues.id = completion_photos.issue_id
      AND (
        issues.student_id = auth.uid() OR
        EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role IN ('admin', 'technician'))
      )
    )
  );

CREATE POLICY "Technicians can upload completion photos"
  ON completion_photos FOR INSERT
  TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid() AND
    EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'technician')
  );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for issues table
DROP TRIGGER IF EXISTS update_issues_updated_at ON issues;
CREATE TRIGGER update_issues_updated_at
  BEFORE UPDATE ON issues
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert sample users for testing
INSERT INTO users (name, student_id, staff_id, role, email) VALUES
  ('Ahmad bin Ali', 'STU001', NULL, 'student', 'ahmad@example.com'),
  ('Siti Nurhaliza', 'STU002', NULL, 'student', 'siti@example.com'),
  ('Encik Razak', NULL, 'STF001', 'admin', 'razak@example.com'),
  ('Pak Samad', NULL, 'STF002', 'technician', 'samad@example.com')
ON CONFLICT DO NOTHING;