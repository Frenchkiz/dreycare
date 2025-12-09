-- ===============================================
-- SUPABASE SQL SETUP FOR DREYCARE
-- Run these commands in your Supabase SQL Editor
-- ===============================================

-- ===============================================
-- 1. CREATE TABLES
-- ===============================================

-- Staff Table
CREATE TABLE staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL,
    display_name VARCHAR(255),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    is_online BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT now()
);

-- Patients Table
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    gender VARCHAR(20),
    address TEXT,
    weight DECIMAL(5, 2),
    height DECIMAL(5, 2),
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- Patient Visits Table
CREATE TABLE patient_visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    receptionist_id UUID REFERENCES staff(id),
    doctor_id UUID REFERENCES staff(id),
    weight DECIMAL(5, 2),
    height DECIMAL(5, 2),
    temperature DECIMAL(5, 2),
    blood_pressure VARCHAR(20),
    heart_rate INTEGER,
    chief_complaint TEXT,
    visit_date TIMESTAMP NOT NULL,
    status VARCHAR(50) DEFAULT 'pending_doctor',
    created_at TIMESTAMP DEFAULT now()
);

-- Diagnosis Table
CREATE TABLE diagnosis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_visit_id UUID NOT NULL REFERENCES patient_visits(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES staff(id),
    diagnosis_text TEXT,
    prescribed_drugs TEXT,
    created_date TIMESTAMP DEFAULT now()
);

-- Drugs Inventory Table
CREATE TABLE drugs_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    quantity INTEGER NOT NULL DEFAULT 0,
    purchase_price DECIMAL(10, 2) NOT NULL,
    sales_price DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- Sales Records Table
CREATE TABLE sales_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_visit_id UUID NOT NULL REFERENCES patient_visits(id) ON DELETE CASCADE,
    drug_name VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    sale_date TIMESTAMP DEFAULT now()
);

-- Lab Results Table
CREATE TABLE lab_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_visit_id UUID NOT NULL REFERENCES patient_visits(id) ON DELETE CASCADE,
    lab_tech_id UUID NOT NULL REFERENCES staff(id),
    results TEXT,
    test_date TIMESTAMP DEFAULT now()
);

-- Bills Table
CREATE TABLE bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_visit_id UUID NOT NULL REFERENCES patient_visits(id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    bill_date TIMESTAMP DEFAULT now(),
    status VARCHAR(50) DEFAULT 'pending'
);

-- Payments Table
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_id UUID NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
    amount_paid DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50),
    notes TEXT,
    payment_date TIMESTAMP DEFAULT now()
);

-- Messages Table (for communication between staff)
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_staff_id UUID NOT NULL REFERENCES staff(id),
    to_staff_id UUID NOT NULL REFERENCES staff(id),
    patient_visit_id UUID REFERENCES patient_visits(id),
    message TEXT,
    status VARCHAR(50) DEFAULT 'sent',
    created_date TIMESTAMP DEFAULT now()
);

-- ===============================================
-- 2. CREATE INDEXES FOR BETTER PERFORMANCE
-- ===============================================

CREATE INDEX idx_staff_email ON staff(email);
CREATE INDEX idx_staff_role ON staff(role);
CREATE INDEX idx_staff_is_online ON staff(is_online);
CREATE INDEX idx_patients_name ON patients(name);
CREATE INDEX idx_patients_phone ON patients(phone);
CREATE INDEX idx_patient_visits_patient_id ON patient_visits(patient_id);
CREATE INDEX idx_patient_visits_doctor_id ON patient_visits(doctor_id);
CREATE INDEX idx_patient_visits_status ON patient_visits(status);
CREATE INDEX idx_diagnosis_patient_visit_id ON diagnosis(patient_visit_id);
CREATE INDEX idx_sales_patient_visit_id ON sales_records(patient_visit_id);
CREATE INDEX idx_lab_results_patient_visit_id ON lab_results(patient_visit_id);
CREATE INDEX idx_bills_patient_visit_id ON bills(patient_visit_id);
CREATE INDEX idx_bills_status ON bills(status);
CREATE INDEX idx_messages_to_staff_id ON messages(to_staff_id);
CREATE INDEX idx_messages_status ON messages(status);

-- ===============================================
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ===============================================

-- Enable RLS on all tables
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnosis ENABLE ROW LEVEL SECURITY;
ALTER TABLE drugs_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Staff RLS Policies
CREATE POLICY "Users can view their own staff record" 
    ON staff FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Admin can view all staff" 
    ON staff FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admin can insert staff" 
    ON staff FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admin can update staff" 
    ON staff FOR UPDATE 
    USING (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admin can delete staff" 
    ON staff FOR DELETE 
    USING (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- Patients RLS Policies
CREATE POLICY "All authenticated users can read patients" 
    ON patients FOR SELECT 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Receptionist can create patients" 
    ON patients FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('receptionist', 'admin')
        )
    );

CREATE POLICY "Receptionist and doctors can update patients" 
    ON patients FOR UPDATE 
    USING (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('receptionist', 'doctor', 'admin')
        )
    );

-- Patient Visits RLS Policies
CREATE POLICY "Receptionist can create patient visits" 
    ON patient_visits FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('receptionist', 'admin')
        )
    );

CREATE POLICY "Staff can read patient visits related to them" 
    ON patient_visits FOR SELECT 
    USING (
        receptionist_id = (SELECT id FROM staff WHERE user_id = auth.uid())
        OR doctor_id = (SELECT id FROM staff WHERE user_id = auth.uid())
        OR EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Doctor can update patient visits" 
    ON patient_visits FOR UPDATE 
    USING (
        doctor_id = (SELECT id FROM staff WHERE user_id = auth.uid())
        OR EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- Diagnosis RLS Policies
CREATE POLICY "Doctor can create diagnosis" 
    ON diagnosis FOR INSERT 
    WITH CHECK (
        doctor_id = (SELECT id FROM staff WHERE user_id = auth.uid())
        OR EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Staff can read diagnosis for their patients" 
    ON diagnosis FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM patient_visits pv
            WHERE pv.id = diagnosis.patient_visit_id
            AND (
                pv.doctor_id = (SELECT id FROM staff WHERE user_id = auth.uid())
                OR pv.receptionist_id = (SELECT id FROM staff WHERE user_id = auth.uid())
            )
        )
        OR EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('pharmacist', 'lab_technician', 'accountant', 'admin')
        )
    );

-- Drugs Inventory RLS Policies
CREATE POLICY "Pharmacist can manage drugs" 
    ON drugs_inventory FOR ALL 
    USING (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('pharmacist', 'admin')
        )
    );

CREATE POLICY "All staff can read drugs inventory" 
    ON drugs_inventory FOR SELECT 
    USING (auth.role() = 'authenticated');

-- Sales Records RLS Policies
CREATE POLICY "Pharmacist can create sales records" 
    ON sales_records FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('pharmacist', 'admin')
        )
    );

CREATE POLICY "Relevant staff can read sales" 
    ON sales_records FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('pharmacist', 'accountant', 'admin')
        )
    );

-- Lab Results RLS Policies
CREATE POLICY "Lab technician can create results" 
    ON lab_results FOR INSERT 
    WITH CHECK (
        lab_tech_id = (SELECT id FROM staff WHERE user_id = auth.uid())
        OR EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Doctor can read lab results" 
    ON lab_results FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM patient_visits pv
            WHERE pv.id = lab_results.patient_visit_id
            AND pv.doctor_id = (SELECT id FROM staff WHERE user_id = auth.uid())
        )
        OR EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('lab_technician', 'admin')
        )
    );

-- Bills RLS Policies
CREATE POLICY "Pharmacist and accountant can create bills" 
    ON bills FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('pharmacist', 'accountant', 'admin')
        )
    );

CREATE POLICY "Accountant can read bills" 
    ON bills FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('accountant', 'admin')
        )
    );

CREATE POLICY "Accountant can update bills" 
    ON bills FOR UPDATE 
    USING (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('accountant', 'admin')
        )
    );

-- Payments RLS Policies
CREATE POLICY "Accountant can manage payments" 
    ON payments FOR ALL 
    USING (
        EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid() AND role IN ('accountant', 'admin')
        )
    );

-- Messages RLS Policies
CREATE POLICY "Staff can read their messages" 
    ON messages FOR SELECT 
    USING (
        to_staff_id = (SELECT id FROM staff WHERE user_id = auth.uid())
        OR from_staff_id = (SELECT id FROM staff WHERE user_id = auth.uid())
    );

CREATE POLICY "Staff can create messages" 
    ON messages FOR INSERT 
    WITH CHECK (
        from_staff_id = (SELECT id FROM staff WHERE user_id = auth.uid())
    );

-- ===============================================
-- 4. CREATE ADMIN USER (Run this after setup)
-- ===============================================
-- Note: This should be run through Supabase dashboard or after the initial setup
-- The admin email and password should be set through Supabase Auth UI
-- After creating the admin user in Auth, run:
/*
INSERT INTO staff (email, role, display_name, user_id, is_active)
VALUES (
    'admin@dreycare.com',
    'admin',
    'Administrator',
    (SELECT id FROM auth.users WHERE email = 'admin@dreycare.com'),
    true
);
*/

-- ===============================================
-- 5. CREATE STORAGE BUCKET FOR DOCUMENTS
-- ===============================================
-- This should be done via the Supabase Dashboard:
-- 1. Go to Storage in your Supabase project
-- 2. Create a new bucket called "patient-documents"
-- 3. Make it Private
-- 4. Add the following RLS policy:

-- After creating the bucket, add RLS policies in the dashboard:
/*
CREATE POLICY "Staff can upload patient documents" 
    ON storage.objects FOR INSERT 
    WITH CHECK (
        bucket_id = 'patient-documents'
        AND EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Staff can view patient documents" 
    ON storage.objects FOR SELECT 
    USING (
        bucket_id = 'patient-documents'
        AND EXISTS (
            SELECT 1 FROM staff 
            WHERE user_id = auth.uid()
        )
    );
*/

-- ===============================================
-- NOTES
-- ===============================================
-- 1. After creating tables, create an admin user through Supabase Authentication
-- 2. Then manually insert the admin staff record using the SQL above
-- 3. All other staff accounts will be created by the admin through the app
-- 4. RLS is enabled to ensure users can only access their data
-- 5. The app uses Supabase client library for real-time updates
