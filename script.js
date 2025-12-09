// ===============================================
// SUPABASE CONFIGURATION
// ===============================================
const SUPABASE_URL = 'https://moupcijxcaajanzgtvcs.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1vdXBjaWp4Y2FhamFuemd0dmNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyMDc2NzAsImV4cCI6MjA4MDc4MzY3MH0.XJZgFwLLCcV2_7275zFgj3SwGUGWO3oW9lmMF3xby_4';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1vdXBjaWp4Y2FhamFuemd0dmNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NTIwNzY3MCwiZXhwIjoyMDgwNzgzNjcwfQ.BbGnYzB2dTYzUu3aP5eH3HxG9KtTiVxJ25P_caRZlV4';

// Wait for Supabase to be loaded, then initialize
let supabase = null;
let supabaseAdmin = null;

// Function to initialize Supabase clients (called after page load)
function initSupabase() {
    if (!supabase && window.supabase) {
        // Create client with localStorage for session persistence
        // This is critical for session to survive page refresh
        const options = {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true,
                storage: window.localStorage
            }
        };
        
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, options);
        supabaseAdmin = supabase;
        
        // Debug: Check localStorage
        const storedSession = localStorage.getItem('supabase.auth.token');
        console.log('Supabase client initialized with session persistence');
        console.log('localStorage available:', !!window.localStorage);
        console.log('Session in localStorage:', !!storedSession);
        
        return true;
    }
    return false;
}

// ===============================================
// GLOBAL STATE
// ===============================================
let currentUser = null;
let currentUserRole = null;
let currentUserStaffId = null;
let onlineStatus = false;
let currentPatient = null;
let currentPrescription = null;
let currentBill = null;
let currentTest = null;

// ===============================================
// AUTHENTICATION FUNCTIONS
// ===============================================
async function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorDiv = document.getElementById('loginError');

    try {
        // Login via Supabase Auth
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) throw new Error(error.message);

        currentUser = data.user;
        
        // Ensure session is saved to localStorage
        if (data.session) {
            console.log('Session obtained, should be auto-saved by Supabase');
            console.log('Session access token:', data.session.access_token ? 'Present' : 'Missing');
        }

        // Get staff details from staff table - use admin client or direct query
        try {
            const { data: staffData, error: staffError } = await supabase
                .from('staff')
                .select('*')
                .eq('email', email)
                .single();

            if (staffError || !staffData) {
                // Try alternative method - query by user_id
                const { data: staffDataByUserId, error: staffError2 } = await supabase
                    .from('staff')
                    .select('*')
                    .eq('user_id', currentUser.id)
                    .single();

                if (staffError2 || !staffDataByUserId) {
                    throw new Error('Staff record not found');
                }

                currentUserRole = staffDataByUserId.role;
                currentUserStaffId = staffDataByUserId.id;
            } else {
                currentUserRole = staffData.role;
                currentUserStaffId = staffData.id;
            }
        } catch (error) {
            console.error('Staff lookup error:', error);
            throw new Error('Could not find staff information: ' + error.message);
        }

        // Load appropriate dashboard
        showDashboard();
        errorDiv.textContent = '';
    } catch (error) {
        errorDiv.textContent = 'Login failed: ' + error.message;
        console.error('Login error:', error);
    }
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        supabase.auth.signOut();
        currentUser = null;
        currentUserRole = null;
        currentUserStaffId = null;
        onlineStatus = false;
        document.getElementById('loginPage').classList.remove('hidden');
        document.getElementById('adminDashboard').classList.add('hidden');
        document.getElementById('doctorDashboard').classList.add('hidden');
        document.getElementById('receptionistDashboard').classList.add('hidden');
        document.getElementById('pharmacistDashboard').classList.add('hidden');
        document.getElementById('labTechnicianDashboard').classList.add('hidden');
        document.getElementById('accountantDashboard').classList.add('hidden');
        document.getElementById('loginEmail').value = '';
        document.getElementById('loginPassword').value = '';
    }
}

function showDashboard() {
    document.getElementById('loginPage').classList.add('hidden');

    if (currentUserRole === 'admin') {
        showAdminDashboard();
    } else if (currentUserRole === 'doctor') {
        showDoctorDashboard();
    } else if (currentUserRole === 'receptionist') {
        showReceptionistDashboard();
    } else if (currentUserRole === 'pharmacist') {
        showPharmacistDashboard();
    } else if (currentUserRole === 'lab_technician') {
        showLabTechnicianDashboard();
    } else if (currentUserRole === 'accountant') {
        showAccountantDashboard();
    }
}

// ===============================================
// ADMIN DASHBOARD FUNCTIONS
// ===============================================
function showAdminDashboard() {
    document.getElementById('adminDashboard').classList.remove('hidden');
    document.getElementById('adminUser').textContent = `Admin: ${currentUser.email}`;
    loadStaffList();
    loadPharmacyStock();
}

async function handleCreateStaff(event) {
    event.preventDefault();
    const email = document.getElementById('staffEmail').value;
    const password = document.getElementById('staffPassword').value;
    const role = document.getElementById('staffRole').value;
    const displayName = document.getElementById('staffName').value;

    try {
        // Create auth user using service role (admin) key
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: email,
            password: password,
            email_confirm: true
        });

        if (authError) {
            console.error('Auth error:', authError);
            throw new Error(authError.message);
        }

        const userId = authData.user?.id;

        if (!userId) {
            throw new Error('No user ID returned from auth creation');
        }

        // Add to staff table using regular client
        const { data: staffData, error: staffError } = await supabase
            .from('staff')
            .insert({
                email: email,
                role: role,
                display_name: displayName || email.split('@')[0],
                user_id: userId,
                is_active: true
            })
            .select()
            .single();

        if (staffError) {
            console.error('Staff insert error:', staffError);
            throw new Error(staffError.message);
        }

        alert('Staff account created successfully!');
        document.getElementById('createStaffForm').reset();
        loadStaffList();
    } catch (error) {
        alert('Error creating staff: ' + error.message);
        console.error('Create staff error:', error);
    }
}

async function loadStaffList() {
    try {
        const { data: staffList, error } = await supabase
            .from('staff')
            .select('*')
            .neq('role', 'admin');

        if (error) throw new Error(error.message);

        const tbody = document.getElementById('staffTableBody');
        tbody.innerHTML = '';

        staffList.forEach(staff => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${staff.email}</td>
                <td>${staff.role}</td>
                <td>
                    <input type="text" value="${staff.display_name}" 
                           id="displayName_${staff.id}" style="width: 150px; padding: 5px;">
                    <button onclick="updateDisplayName('${staff.id}')" class="btn-primary" style="padding: 5px 10px; margin-left: 5px;">Update</button>
                </td>
                <td>
                    <span class="status-badge ${staff.is_active ? 'active' : 'inactive'}">
                        ${staff.is_active ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <div class="actions">
                        <button onclick="deleteStaff('${staff.id}')" class="btn-delete">Delete</button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });

        // Update report
        document.getElementById('totalStaff').textContent = staffList.length;
    } catch (error) {
        console.error('Error loading staff:', error);
    }
}

async function updateDisplayName(staffId) {
    const displayName = document.getElementById(`displayName_${staffId}`).value;

    try {
        const { error } = await supabase
            .from('staff')
            .update({ display_name: displayName })
            .eq('id', staffId);

        if (error) throw new Error(error.message);

        alert('Display name updated successfully!');
        loadStaffList();
    } catch (error) {
        alert('Error updating display name: ' + error.message);
    }
}

async function deleteStaff(staffId) {
    if (!confirm('Are you sure you want to delete this staff account?')) return;

    try {
        // Get staff email and user_id
        const { data: staff, error: fetchError } = await supabase
            .from('staff')
            .select('user_id, email')
            .eq('id', staffId)
            .single();

        if (fetchError) throw new Error(fetchError.message);

        // Delete from staff table
        const { error: deleteError } = await supabase
            .from('staff')
            .delete()
            .eq('id', staffId);

        if (deleteError) throw new Error(deleteError.message);

        // Delete auth user
        if (staff.user_id) {
            await supabase.auth.admin.deleteUser(staff.user_id);
        }

        alert('Staff account deleted successfully!');
        loadStaffList();
    } catch (error) {
        alert('Error deleting staff: ' + error.message);
    }
}

async function loadPharmacyStock() {
    try {
        const { data: drugs, error } = await supabase
            .from('drugs_inventory')
            .select('*')
            .order('name');

        if (error) {
            console.error('Error loading pharmacy stock:', error);
            const tbody = document.getElementById('stockTableBody');
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 20px;">Error loading pharmacy stock. Please try again.</td></tr>';
            }
            return;
        }

        const tbody = document.getElementById('stockTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';
        let totalValue = 0;
        let totalDrugs = 0;

        if (!drugs || drugs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 20px;">No drugs in inventory.</td></tr>';
            document.getElementById('totalDrugs').textContent = '0';
            document.getElementById('stockValue').textContent = '$0.00';
            return;
        }

        drugs.forEach(drug => {
            const stockValue = drug.quantity * parseFloat(drug.purchase_price);
            totalValue += stockValue;
            totalDrugs += drug.quantity;
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${drug.name}</td>
                <td>${drug.quantity}</td>
                <td>$${parseFloat(drug.purchase_price).toFixed(2)}</td>
                <td>$${parseFloat(drug.sales_price).toFixed(2)}</td>
                <td>$${stockValue.toFixed(2)}</td>
            `;
            tbody.appendChild(row);
        });

        document.getElementById('totalDrugs').textContent = drugs.length;
        document.getElementById('stockValue').textContent = '$' + totalValue.toFixed(2);
    } catch (error) {
        console.error('Error loading pharmacy stock:', error);
        const tbody = document.getElementById('stockTableBody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 20px;">Error loading pharmacy stock.</td></tr>';
        }
    }
}

function switchAdminTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.classList.add('hidden');
    });
    // Hide all menu buttons active state
    document.querySelectorAll('.admin-menu .menu-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(tabName).classList.remove('hidden');

    // Activate button
    event.target.classList.add('active');

    if (tabName === 'pharmacyStock') {
        loadPharmacyStock();
    } else if (tabName === 'reports') {
        loadAdminReports();
    }
}

async function loadAdminReports() {
    try {
        // Load total staff
        const { data: staffList, error: staffError } = await supabase
            .from('staff')
            .select('*')
            .neq('role', 'admin');
        
        if (!staffError) {
            document.getElementById('totalStaff').textContent = staffList ? staffList.length : 0;
        }

        // Load pharmacy data
        const { data: drugs, error: drugsError } = await supabase
            .from('drugs_inventory')
            .select('*');
        
        if (!drugsError && drugs) {
            let totalValue = 0;
            let totalQuantity = 0;
            
            drugs.forEach(drug => {
                totalValue += drug.quantity * parseFloat(drug.purchase_price);
                totalQuantity += drug.quantity;
            });
            
            document.getElementById('totalDrugs').textContent = drugs.length;
            document.getElementById('stockValue').textContent = '$' + totalValue.toFixed(2);
        }
    } catch (error) {
        console.error('Error loading admin reports:', error);
    }
}

// ===============================================
// RECEPTIONIST DASHBOARD FUNCTIONS
// ===============================================
function showReceptionistDashboard() {
    document.getElementById('receptionistDashboard').classList.remove('hidden');
    document.getElementById('receptionistUser').textContent = `Front Desk: ${currentUser.email}`;
    loadOnlineDoctors();
}

async function handlePatientSearch(event) {
    event.preventDefault();
    const name = document.getElementById('patientName').value;
    const phone = document.getElementById('patientPhone').value;

    try {
        const { data: patients, error } = await supabase
            .from('patients')
            .select('*')
            .ilike('name', `%${name}%`)
            .ilike('phone', `%${phone}%`);

        if (error) throw new Error(error.message);

        if (patients.length === 0) {
            // Create new patient record
            currentPatient = {
                name: name,
                phone: phone,
                created_date: new Date().toISOString()
            };
        } else {
            currentPatient = patients[0];
        }

        // Load patient details
        loadPatientDetails();
        document.getElementById('patientDetailsSection').classList.remove('hidden');
    } catch (error) {
        alert('Error searching patient: ' + error.message);
    }
}

function loadPatientDetails() {
    if (!currentPatient) return;

    document.getElementById('patientFullName').value = currentPatient.name || '';
    document.getElementById('patientPhone').value = currentPatient.phone || '';
    document.getElementById('patientDateOfBirth').value = currentPatient.date_of_birth || '';
    document.getElementById('patientGender').value = currentPatient.gender || '';
    document.getElementById('patientAddress').value = currentPatient.address || '';
    document.getElementById('patientWeight').value = currentPatient.weight || '';
    document.getElementById('patientHeight').value = currentPatient.height || '';
    
    // Reload online doctors list when patient details are shown
    loadOnlineDoctors();
}

async function loadOnlineDoctors() {
    try {
        const { data: doctors, error } = await supabase
            .from('staff')
            .select('*')
            .eq('role', 'doctor')
            .eq('is_online', true);

        if (error) throw new Error(error.message);

        console.log('Online doctors found:', doctors?.length || 0);
        if (doctors) {
            doctors.forEach(doc => {
                console.log('  -', doc.display_name || doc.email, '(ID:', doc.id + ')');
            });
        }

        const select = document.getElementById('selectDoctor');
        if (!select) {
            console.error('selectDoctor dropdown not found in DOM');
            return;
        }
        
        const options = '<option value="">Select Doctor</option>';
        select.innerHTML = options;

        if (doctors && doctors.length > 0) {
            doctors.forEach(doctor => {
                const option = document.createElement('option');
                option.value = doctor.id;
                option.textContent = doctor.display_name || doctor.email;
                select.appendChild(option);
            });
        } else {
            console.warn('No online doctors found');
        }
    } catch (error) {
        console.error('Error loading doctors:', error);
    }
}

async function handleRecordVitals(event) {
    event.preventDefault();
    const doctorId = document.getElementById('selectDoctor').value;

    if (!doctorId) {
        alert('Please select a doctor');
        return;
    }

    try {
        // Create or update patient
        let patientId = currentPatient.id;

        if (!patientId) {
            const { data: newPatient, error: createError } = await supabase
                .from('patients')
                .insert({
                    name: document.getElementById('patientFullName').value,
                    phone: document.getElementById('patientPhone').value,
                    date_of_birth: document.getElementById('patientDateOfBirth').value,
                    gender: document.getElementById('patientGender').value,
                    address: document.getElementById('patientAddress').value
                })
                .select()
                .single();

            if (createError) throw new Error(createError.message);
            patientId = newPatient.id;
            currentPatient = newPatient;
        }

        // Create patient visit with vitals
        const { data: visit, error: visitError } = await supabase
            .from('patient_visits')
            .insert({
                patient_id: patientId,
                receptionist_id: currentUserStaffId,
                weight: document.getElementById('patientWeight').value,
                height: document.getElementById('patientHeight').value,
                temperature: document.getElementById('patientTemperature').value,
                blood_pressure: document.getElementById('patientBloodPressure').value,
                heart_rate: document.getElementById('patientHeartRate').value,
                chief_complaint: document.getElementById('patientChiefComplaint').value,
                visit_date: new Date().toISOString(),
                status: 'pending_doctor'
            })
            .select()
            .single();

        if (visitError) throw new Error(visitError.message);

        // Create message to doctor
        const { error: messageError } = await supabase
            .from('messages')
            .insert({
                from_staff_id: currentUserStaffId,
                to_staff_id: doctorId,
                patient_visit_id: visit.id,
                message: 'New patient visit awaiting diagnosis',
                status: 'sent',
                created_date: new Date().toISOString()
            });

        if (messageError) throw new Error(messageError.message);

        alert('Patient vitals recorded and sent to doctor!');
        document.getElementById('patientSearchForm').reset();
        document.getElementById('patientDetailsSection').classList.add('hidden');
        document.getElementById('patientVitalsForm').reset();
    } catch (error) {
        alert('Error recording vitals: ' + error.message);
        console.error('Vitals error:', error);
    }
}

function switchReceptionistTab(tabName) {
    document.querySelectorAll('.dashboard-tab').forEach(tab => {
        tab.classList.add('hidden');
    });
    document.querySelectorAll('.dashboard-menu .menu-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName).classList.remove('hidden');
    event.target.classList.add('active');

    if (tabName === 'activeMessages') {
        loadReceptionistMessages();
    }
}

async function loadReceptionistMessages() {
    try {
        const { data: messages, error } = await supabase
            .from('messages')
            .select(`
                *,
                patient_visits(
                    patients(name, phone),
                    chief_complaint
                )
            `)
            .eq('to_staff_id', currentUserStaffId)
            .order('created_date', { ascending: false });

        if (error) throw new Error(error.message);

        const container = document.getElementById('messagesList');
        container.innerHTML = '';

        if (messages.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No messages</h3></div>';
            return;
        }

        messages.forEach(msg => {
            const div = document.createElement('div');
            div.className = 'message-item';
            div.innerHTML = `
                <h4>Patient: ${msg.patient_visits?.patients?.name || 'Unknown'}</h4>
                <p><strong>Phone:</strong> ${msg.patient_visits?.patients?.phone || 'N/A'}</p>
                <p><strong>Complaint:</strong> ${msg.patient_visits?.chief_complaint || 'N/A'}</p>
                <p><strong>Message:</strong> ${msg.message}</p>
                <p><strong>Date:</strong> ${new Date(msg.created_date).toLocaleString()}</p>
                <p><strong>Status:</strong> ${msg.status}</p>
            `;
            container.appendChild(div);
        });
    } catch (error) {
        console.error('Error loading messages:', error);
    }
}

// ===============================================
// DOCTOR DASHBOARD FUNCTIONS
// ===============================================
function showDoctorDashboard() {
    document.getElementById('doctorDashboard').classList.remove('hidden');
    document.getElementById('doctorUser').textContent = `Doctor: ${currentUser.email}`;
    loadDoctorPendingPatients();
    loadDoctorMyPatients();
}

function toggleOnlineStatus() {
    onlineStatus = !onlineStatus;
    const btn = document.getElementById('onlineToggle');

    if (onlineStatus) {
        btn.textContent = 'Go Offline';
        btn.classList.remove('offline');
        updateDoctorOnlineStatus(true);
    } else {
        btn.textContent = 'Go Online';
        btn.classList.add('offline');
        updateDoctorOnlineStatus(false);
    }
}

async function updateDoctorOnlineStatus(status) {
    try {
        const { error } = await supabase
            .from('staff')
            .update({ is_online: status })
            .eq('id', currentUserStaffId);

        if (error) throw new Error(error.message);
        
        console.log('Doctor online status updated to:', status);
    } catch (error) {
        console.error('Error updating online status:', error);
        alert('Error updating online status: ' + error.message);
    }
}

async function loadDoctorPendingPatients() {
    try {
        const { data: messages, error } = await supabase
            .from('messages')
            .select(`
                *,
                patient_visits(
                    id,
                    patients(name, phone),
                    weight,
                    height,
                    blood_pressure,
                    temperature,
                    heart_rate,
                    chief_complaint,
                    visit_date
                )
            `)
            .eq('to_staff_id', currentUserStaffId)
            .eq('status', 'sent')
            .order('created_date', { ascending: false });

        if (error) throw new Error(error.message);

        const container = document.getElementById('pendingPatientsList');
        container.innerHTML = '';

        if (messages.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No pending patients</h3></div>';
            return;
        }

        messages.forEach(msg => {
            const visit = msg.patient_visits;
            const div = document.createElement('div');
            div.className = 'patient-card';
            div.innerHTML = `
                <h4>${visit.patients.name}</h4>
                <p><strong>Phone:</strong> ${visit.patients.phone}</p>
                <p><strong>Complaint:</strong> ${visit.chief_complaint}</p>
                <p><strong>BP:</strong> ${visit.blood_pressure} | <strong>Temp:</strong> ${visit.temperature}°C</p>
                <p><strong>Time:</strong> ${new Date(visit.visit_date).toLocaleString()}</p>
                <div class="patient-card-actions">
                    <button onclick="openPatientFile(${visit.id}, '${visit.patients.name}')" class="btn-view">View & Diagnose</button>
                </div>
            `;
            container.appendChild(div);
        });
    } catch (error) {
        console.error('Error loading pending patients:', error);
    }
}

async function loadDoctorMyPatients() {
    try {
        const { data: visits, error } = await supabase
            .from('patient_visits')
            .select(`
                *,
                patients(name, phone),
                diagnosis(id, diagnosis_text)
            `)
            .eq('doctor_id', currentUserStaffId)
            .not('diagnosis.id', 'is', null)
            .order('visit_date', { ascending: false });

        if (error) throw new Error(error.message);

        const container = document.getElementById('myPatientsList');
        container.innerHTML = '';

        if (visits.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No diagnosed patients</h3></div>';
            return;
        }

        visits.forEach(visit => {
            const div = document.createElement('div');
            div.className = 'patient-card';
            div.innerHTML = `
                <h4>${visit.patients.name}</h4>
                <p><strong>Phone:</strong> ${visit.patients.phone}</p>
                <p><strong>Date:</strong> ${new Date(visit.visit_date).toLocaleString()}</p>
                <p><strong>Status:</strong> ${visit.status}</p>
                <div class="patient-card-actions">
                    <button onclick="openPatientFile(${visit.id}, '${visit.patients.name}')" class="btn-view">View Details</button>
                </div>
            `;
            container.appendChild(div);
        });
    } catch (error) {
        console.error('Error loading my patients:', error);
    }
}

async function openPatientFile(visitId, patientName) {
    try {
        const { data: visit, error: visitError } = await supabase
            .from('patient_visits')
            .select(`
                *,
                patients(name, phone, date_of_birth, gender, address),
                diagnosis(diagnosis_text, prescribed_drugs)
            `)
            .eq('id', visitId)
            .single();

        if (visitError) throw new Error(visitError.message);

        currentPatient = visit;

        const modal = document.getElementById('patientFileModal');
        const details = document.getElementById('modalPatientDetails');

        details.innerHTML = `
            <h3>${visit.patients.name}</h3>
            <p><strong>Phone:</strong> ${visit.patients.phone}</p>
            <p><strong>DOB:</strong> ${visit.patients.date_of_birth || 'N/A'}</p>
            <p><strong>Gender:</strong> ${visit.patients.gender || 'N/A'}</p>
            <p><strong>Address:</strong> ${visit.patients.address || 'N/A'}</p>
            <hr>
            <p><strong>Weight:</strong> ${visit.weight || 'N/A'} kg</p>
            <p><strong>Height:</strong> ${visit.height || 'N/A'} cm</p>
            <p><strong>Temperature:</strong> ${visit.temperature || 'N/A'}°C</p>
            <p><strong>Blood Pressure:</strong> ${visit.blood_pressure || 'N/A'}</p>
            <p><strong>Heart Rate:</strong> ${visit.heart_rate || 'N/A'} bpm</p>
            <p><strong>Chief Complaint:</strong> ${visit.chief_complaint || 'N/A'}</p>
        `;

        if (visit.diagnosis && visit.diagnosis.length > 0) {
            document.getElementById('diagnosisText').value = visit.diagnosis[0].diagnosis_text || '';
            document.getElementById('prescribedDrugs').value = visit.diagnosis[0].prescribed_drugs || '';
            document.getElementById('diagnosisSection').style.display = 'block';
        } else {
            document.getElementById('diagnosisText').value = '';
            document.getElementById('prescribedDrugs').value = '';
            document.getElementById('diagnosisSection').style.display = 'block';
        }

        modal.classList.remove('hidden');
    } catch (error) {
        alert('Error loading patient file: ' + error.message);
        console.error('Patient file error:', error);
    }
}

function closePatientModal() {
    document.getElementById('patientFileModal').classList.add('hidden');
}

async function submitDiagnosis() {
    const diagnosis = document.getElementById('diagnosisText').value;
    const drugs = document.getElementById('prescribedDrugs').value;
    const nextAction = document.getElementById('nextAction').value;

    if (!diagnosis) {
        alert('Please enter a diagnosis');
        return;
    }

    if (!nextAction) {
        alert('Please select where to send the file');
        return;
    }

    try {
        const visitId = currentPatient.id;

        // Update patient visit
        const { error: visitError } = await supabase
            .from('patient_visits')
            .update({
                doctor_id: currentUserStaffId,
                status: 'diagnosed'
            })
            .eq('id', visitId);

        if (visitError) throw new Error(visitError.message);

        // Create or update diagnosis record
        const { error: diagError } = await supabase
            .from('diagnosis')
            .upsert({
                patient_visit_id: visitId,
                doctor_id: currentUserStaffId,
                diagnosis_text: diagnosis,
                prescribed_drugs: drugs,
                created_date: new Date().toISOString()
            });

        if (diagError) throw new Error(diagError.message);

        // Create message to next department
        let toStaffId = null;
        let toRole = nextAction;

        if (nextAction === 'lab') {
            const { data: labTech } = await supabase
                .from('staff')
                .select('id')
                .eq('role', 'lab_technician')
                .limit(1)
                .single();
            toStaffId = labTech?.id;
        } else if (nextAction === 'pharmacy') {
            const { data: pharma } = await supabase
                .from('staff')
                .select('id')
                .eq('role', 'pharmacist')
                .limit(1)
                .single();
            toStaffId = pharma?.id;
        } else if (nextAction === 'accountant') {
            const { data: acc } = await supabase
                .from('staff')
                .select('id')
                .eq('role', 'accountant')
                .limit(1)
                .single();
            toStaffId = acc?.id;
        } else if (nextAction === 'front_desk') {
            const { data: reception } = await supabase
                .from('staff')
                .select('id')
                .eq('role', 'receptionist')
                .limit(1)
                .single();
            toStaffId = reception?.id;
        }

        if (toStaffId) {
            const { error: msgError } = await supabase
                .from('messages')
                .insert({
                    from_staff_id: currentUserStaffId,
                    to_staff_id: toStaffId,
                    patient_visit_id: visitId,
                    message: `Diagnosis: ${diagnosis.substring(0, 50)}...`,
                    status: 'sent',
                    created_date: new Date().toISOString()
                });

            if (msgError) throw new Error(msgError.message);
        }

        alert('Diagnosis submitted successfully!');
        closePatientModal();
        loadDoctorPendingPatients();
        loadDoctorMyPatients();
    } catch (error) {
        alert('Error submitting diagnosis: ' + error.message);
        console.error('Diagnosis error:', error);
    }
}

function switchDoctorTab(tabName) {
    document.querySelectorAll('.dashboard-tab').forEach(tab => {
        tab.classList.add('hidden');
    });
    document.querySelectorAll('.dashboard-menu .menu-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName).classList.remove('hidden');
    event.target.classList.add('active');

    // Load data when switching tabs
    if (tabName === 'pendingPatients') {
        loadDoctorPendingPatients();
    } else if (tabName === 'myPatients') {
        loadDoctorMyPatients();
    }
}

// ===============================================
// PHARMACIST DASHBOARD FUNCTIONS
// ===============================================
function showPharmacistDashboard() {
    document.getElementById('pharmacistDashboard').classList.remove('hidden');
    document.getElementById('pharmacistUser').textContent = `Pharmacist: ${currentUser.email}`;
    loadPharmacistPrescriptions();
    loadDrugInventory();
    loadSalesRecords();
}

async function loadPharmacistPrescriptions() {
    try {
        const { data: messages, error } = await supabase
            .from('messages')
            .select(`
                *,
                patient_visits(
                    id,
                    patients(name, phone),
                    diagnosis(prescribed_drugs, diagnosis_text)
                )
            `)
            .eq('to_staff_id', currentUserStaffId)
            .eq('status', 'sent')
            .order('created_date', { ascending: false });

        if (error) throw new Error(error.message);

        const container = document.getElementById('prescriptionsList');
        container.innerHTML = '';

        if (messages.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No prescriptions</h3></div>';
            return;
        }

        messages.forEach(msg => {
            if (msg.patient_visits?.diagnosis) {
                const div = document.createElement('div');
                div.className = 'message-item';
                div.innerHTML = `
                    <h4>${msg.patient_visits.patients.name}</h4>
                    <p><strong>Phone:</strong> ${msg.patient_visits.patients.phone}</p>
                    <p><strong>Diagnosis:</strong> ${msg.patient_visits.diagnosis[0]?.diagnosis_text || 'N/A'}</p>
                    <p><strong>Drugs:</strong> ${msg.patient_visits.diagnosis[0]?.prescribed_drugs || 'N/A'}</p>
                    <div class="message-item-actions">
                        <button onclick="openDispenseModal(${msg.patient_visits.id}, '${msg.patient_visits.patients.name}')" class="btn-dispense">Dispense Medication</button>
                    </div>
                `;
                container.appendChild(div);
            }
        });
    } catch (error) {
        console.error('Error loading prescriptions:', error);
    }
}

async function handleAddDrug(event) {
    event.preventDefault();
    const name = document.getElementById('drugName')?.value?.trim();
    const quantity = parseInt(document.getElementById('drugQuantity')?.value || 0);
    const purchasePrice = parseFloat(document.getElementById('purchasePrice')?.value || 0);
    const salesPrice = parseFloat(document.getElementById('salesPrice')?.value || 0);

    // Validation
    if (!name || quantity <= 0 || purchasePrice <= 0 || salesPrice <= 0) {
        alert('Please fill all fields with valid values');
        return;
    }

    try {
        // Check if drug exists (case-insensitive)
        const { data: existing, error: checkError } = await supabase
            .from('drugs_inventory')
            .select('id, quantity, purchase_price, sales_price')
            .ilike('name', name);

        if (checkError) {
            console.error('Error checking existing drug:', checkError);
        }

        if (existing && existing.length > 0) {
            // Update existing drug
            const drug = existing[0];
            const { error } = await supabase
                .from('drugs_inventory')
                .update({
                    quantity: drug.quantity + quantity,
                    purchase_price: purchasePrice,
                    sales_price: salesPrice,
                    updated_at: new Date().toISOString()
                })
                .eq('id', drug.id);

            if (error) {
                console.error('Update error:', error);
                throw new Error(`Failed to update drug: ${error.message}`);
            }
        } else {
            // Create new drug
            const { error } = await supabase
                .from('drugs_inventory')
                .insert({
                    name: name,
                    quantity: quantity,
                    purchase_price: purchasePrice,
                    sales_price: salesPrice,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                });

            if (error) {
                console.error('Insert error:', error);
                throw new Error(`Failed to add drug: ${error.message}`);
            }
        }

        alert('Drug inventory updated successfully!');
        document.getElementById('addDrugForm').reset();
        await loadDrugInventory();
        await loadPharmacyStock();
    } catch (error) {
        console.error('Add drug error:', error);
        alert('Error: ' + error.message);
    }
}

async function loadDrugInventory() {
    try {
        console.log('Loading drug inventory...');
        const { data: drugs, error } = await supabase
            .from('drugs_inventory')
            .select('*')
            .order('name');

        if (error) {
            console.error('Error loading inventory:', error);
            const tbody = document.getElementById('inventoryTableBody');
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px;">Error loading inventory. Please try again.</td></tr>';
            }
            return;
        }

        const tbody = document.getElementById('inventoryTableBody');
        console.log('Found tbody:', !!tbody, 'Drugs count:', drugs?.length || 0);
        if (!tbody) {
            console.error('Could not find inventoryTableBody element');
            return;
        }

        tbody.innerHTML = '';

        if (!drugs || drugs.length === 0) {
            console.log('No drugs found in inventory');
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px; color: #666;">No drugs in inventory. Add one using the form above.</td></tr>';
            return;
        }

        console.log('Displaying', drugs.length, 'drugs');
        drugs.forEach(drug => {
            const stockValue = drug.quantity * drug.purchase_price;
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${drug.name}</td>
                <td>${drug.quantity}</td>
                <td>$${parseFloat(drug.purchase_price).toFixed(2)}</td>
                <td>$${parseFloat(drug.sales_price).toFixed(2)}</td>
                <td>$${stockValue.toFixed(2)}</td>
                <td>
                    <div class="actions">
                        <button onclick="editDrug('${drug.id}')" class="btn-edit">Edit</button>
                        <button onclick="deleteDrug('${drug.id}')" class="btn-delete">Delete</button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        console.error('Error loading inventory:', error);
    }
}

async function deleteDrug(drugId) {
    if (!confirm('Are you sure you want to delete this drug?')) return;

    try {
        const { error } = await supabase
            .from('drugs_inventory')
            .delete()
            .eq('id', drugId);

        if (error) throw new Error(error.message);

        alert('Drug deleted successfully!');
        loadDrugInventory();
    } catch (error) {
        alert('Error deleting drug: ' + error.message);
    }
}

async function loadSalesRecords() {
    try {
        const { data: sales, error } = await supabase
            .from('sales_records')
            .select(`
                *,
                patient_visits(
                    patients(name)
                )
            `)
            .order('sale_date', { ascending: false });

        if (error) {
            console.error('Error loading sales:', error);
            const tbody = document.getElementById('salesTableBody');
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px;">No sales records yet.</td></tr>';
            }
            return;
        }

        const tbody = document.getElementById('salesTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (!sales || sales.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px;">No sales records yet.</td></tr>';
            return;
        }

        sales.forEach(sale => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${new Date(sale.sale_date).toLocaleString()}</td>
                <td>${sale.patient_visits?.patients?.name || 'Unknown'}</td>
                <td>${sale.drug_name}</td>
                <td>${sale.quantity}</td>
                <td>$${parseFloat(sale.unit_price).toFixed(2)}</td>
                <td>$${(sale.quantity * parseFloat(sale.unit_price)).toFixed(2)}</td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        console.error('Error loading sales:', error);
    }
}

async function openDispenseModal(visitId, patientName) {
    try {
        const { data: visit, error } = await supabase
            .from('patient_visits')
            .select(`
                *,
                diagnosis(prescribed_drugs),
                patients(name, phone)
            `)
            .eq('id', visitId)
            .single();

        if (error) throw new Error(error.message);

        currentPrescription = visit;

        const modal = document.getElementById('dispenseModal');
        const details = document.getElementById('modalPrescriptionDetails');
        const itemsContainer = document.getElementById('dispenseItemsContainer');

        details.innerHTML = `
            <h3>${visit.patients.name}</h3>
            <p><strong>Phone:</strong> ${visit.patients.phone}</p>
            <p><strong>Prescribed Drugs:</strong> ${visit.diagnosis[0]?.prescribed_drugs || 'None'}</p>
        `;

        // Parse drugs list and create input fields
        const drugs = visit.diagnosis[0]?.prescribed_drugs?.split(',') || [];
        itemsContainer.innerHTML = '';

        drugs.forEach((drug, index) => {
            const drugName = drug.trim();
            const div = document.createElement('div');
            div.className = 'form-group';
            div.innerHTML = `
                <label>${drugName}</label>
                <div style="display: flex; gap: 10px;">
                    <input type="number" placeholder="Qty" id="qty_${index}" min="1" style="flex: 1;">
                    <input type="text" placeholder="Drug ID" value="${drugName}" style="flex: 1; background: #f0f0f0;" disabled>
                </div>
            `;
            itemsContainer.appendChild(div);
        });

        modal.classList.remove('hidden');
    } catch (error) {
        alert('Error opening dispense modal: ' + error.message);
        console.error('Dispense modal error:', error);
    }
}

function closeDispenseModal() {
    document.getElementById('dispenseModal').classList.add('hidden');
}

async function handleDispenseMedication(event) {
    event.preventDefault();

    try {
        const drugs = currentPrescription.diagnosis[0]?.prescribed_drugs?.split(',') || [];
        let totalBill = 0;

        // Get all dispensed drugs
        for (let i = 0; i < drugs.length; i++) {
            const qty = parseInt(document.getElementById(`qty_${i}`)?.value) || 0;
            if (qty === 0) continue;

            const drugName = drugs[i].trim();

            // Get drug info
            const { data: drug, error: drugError } = await supabase
                .from('drugs_inventory')
                .select('*')
                .ilike('name', drugName)
                .single();

            if (!drug) continue;

            // Update stock
            const { error: updateError } = await supabase
                .from('drugs_inventory')
                .update({
                    quantity: drug.quantity - qty
                })
                .eq('id', drug.id);

            if (updateError) throw new Error(updateError.message);

            // Record sale
            const { error: saleError } = await supabase
                .from('sales_records')
                .insert({
                    patient_visit_id: currentPrescription.id,
                    drug_name: drugName,
                    quantity: qty,
                    unit_price: drug.sales_price,
                    sale_date: new Date().toISOString()
                });

            if (saleError) throw new Error(saleError.message);

            totalBill += qty * drug.sales_price;
        }

        // Create bill
        const { error: billError } = await supabase
            .from('bills')
            .insert({
                patient_visit_id: currentPrescription.id,
                amount: totalBill,
                bill_date: new Date().toISOString(),
                status: 'pending'
            });

        if (billError) throw new Error(billError.message);

        // Send to accounts
        const { data: accountant } = await supabase
            .from('staff')
            .select('id')
            .eq('role', 'accountant')
            .limit(1)
            .single();

        if (accountant) {
            await supabase
                .from('messages')
                .insert({
                    from_staff_id: currentUserStaffId,
                    to_staff_id: accountant.id,
                    patient_visit_id: currentPrescription.id,
                    message: `Medication dispensed. Bill amount: $${totalBill.toFixed(2)}`,
                    status: 'sent',
                    created_date: new Date().toISOString()
                });
        }

        alert('Medication dispensed and bill created!');
        closeDispenseModal();
        loadPharmacistPrescriptions();
        loadDrugInventory();
        loadSalesRecords();
    } catch (error) {
        alert('Error dispensing medication: ' + error.message);
        console.error('Dispense error:', error);
    }
}

function switchPharmacistTab(tabName) {
    document.querySelectorAll('.dashboard-tab').forEach(tab => {
        tab.classList.add('hidden');
    });
    document.querySelectorAll('.dashboard-menu .menu-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName).classList.remove('hidden');
    event.target.classList.add('active');

    // Load data when switching tabs
    if (tabName === 'inventory') {
        loadDrugInventory();
    } else if (tabName === 'sales') {
        loadSalesRecords();
    } else if (tabName === 'prescriptions') {
        loadPharmacistPrescriptions();
    }
}

// ===============================================
// LAB TECHNICIAN DASHBOARD FUNCTIONS
// ===============================================
function showLabTechnicianDashboard() {
    document.getElementById('labTechnicianDashboard').classList.remove('hidden');
    document.getElementById('labUser').textContent = `Lab Technician: ${currentUser.email}`;
    loadLabPendingTests();
    loadLabCompletedTests();
}

async function loadLabPendingTests() {
    try {
        const { data: messages, error } = await supabase
            .from('messages')
            .select(`
                *,
                patient_visits(
                    id,
                    patients(name, phone),
                    chief_complaint
                )
            `)
            .eq('to_staff_id', currentUserStaffId)
            .eq('status', 'sent')
            .order('created_date', { ascending: false });

        if (error) throw new Error(error.message);

        const container = document.getElementById('pendingTestsList');
        container.innerHTML = '';

        if (messages.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No pending tests</h3></div>';
            return;
        }

        messages.forEach(msg => {
            const div = document.createElement('div');
            div.className = 'message-item';
            div.innerHTML = `
                <h4>${msg.patient_visits?.patients?.name || 'Unknown'}</h4>
                <p><strong>Phone:</strong> ${msg.patient_visits?.patients?.phone || 'N/A'}</p>
                <p><strong>Request:</strong> ${msg.message}</p>
                <p><strong>Date:</strong> ${new Date(msg.created_date).toLocaleString()}</p>
                <div class="message-item-actions">
                    <button onclick="openTestResultsModal(${msg.patient_visits.id}, '${msg.patient_visits.patients.name}')" class="btn-primary">Enter Results</button>
                </div>
            `;
            container.appendChild(div);
        });
    } catch (error) {
        console.error('Error loading pending tests:', error);
    }
}

async function loadLabCompletedTests() {
    try {
        const { data: results, error } = await supabase
            .from('lab_results')
            .select(`
                *,
                patient_visits(
                    patients(name, phone)
                )
            `)
            .order('test_date', { ascending: false });

        if (error) throw new Error(error.message);

        const container = document.getElementById('completedTestsList');
        container.innerHTML = '';

        if (results.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No completed tests</h3></div>';
            return;
        }

        results.forEach(result => {
            const div = document.createElement('div');
            div.className = 'message-item';
            div.innerHTML = `
                <h4>${result.patient_visits?.patients?.name || 'Unknown'}</h4>
                <p><strong>Phone:</strong> ${result.patient_visits?.patients?.phone || 'N/A'}</p>
                <p><strong>Results:</strong> ${result.results}</p>
                <p><strong>Date:</strong> ${new Date(result.test_date).toLocaleString()}</p>
            `;
            container.appendChild(div);
        });
    } catch (error) {
        console.error('Error loading completed tests:', error);
    }
}

async function openTestResultsModal(visitId, patientName) {
    try {
        const { data: visit, error } = await supabase
            .from('patient_visits')
            .select(`
                *,
                patients(name, phone),
                diagnosis(diagnosis_text)
            `)
            .eq('id', visitId)
            .single();

        if (error) throw new Error(error.message);

        currentTest = visit;

        const modal = document.getElementById('testResultsModal');
        const details = document.getElementById('modalTestDetails');

        details.innerHTML = `
            <h3>${visit.patients.name}</h3>
            <p><strong>Phone:</strong> ${visit.patients.phone}</p>
            <p><strong>Diagnosis:</strong> ${visit.diagnosis[0]?.diagnosis_text || 'N/A'}</p>
        `;

        document.getElementById('testResults').value = '';
        modal.classList.remove('hidden');
    } catch (error) {
        alert('Error opening test modal: ' + error.message);
    }
}

function closeTestModal() {
    document.getElementById('testResultsModal').classList.add('hidden');
}

async function handleSubmitTestResults(event) {
    event.preventDefault();

    const results = document.getElementById('testResults').value;
    const sendTo = document.getElementById('sendTestResultsTo').value;

    if (!results) {
        alert('Please enter test results');
        return;
    }

    try {
        // Save lab results
        const { error: resultError } = await supabase
            .from('lab_results')
            .insert({
                patient_visit_id: currentTest.id,
                lab_tech_id: currentUserStaffId,
                results: results,
                test_date: new Date().toISOString()
            });

        if (resultError) throw new Error(resultError.message);

        // Send message to next person
        let toStaffId = null;

        if (sendTo === 'doctor') {
            const { data: doctor } = await supabase
                .from('staff')
                .select('id')
                .eq('role', 'doctor')
                .limit(1)
                .single();
            toStaffId = doctor?.id;
        } else if (sendTo === 'front_desk') {
            const { data: reception } = await supabase
                .from('staff')
                .select('id')
                .eq('role', 'receptionist')
                .limit(1)
                .single();
            toStaffId = reception?.id;
        }

        if (toStaffId) {
            const { error: msgError } = await supabase
                .from('messages')
                .insert({
                    from_staff_id: currentUserStaffId,
                    to_staff_id: toStaffId,
                    patient_visit_id: currentTest.id,
                    message: `Lab results: ${results.substring(0, 50)}...`,
                    status: 'sent',
                    created_date: new Date().toISOString()
                });

            if (msgError) throw new Error(msgError.message);
        }

        alert('Test results submitted successfully!');
        closeTestModal();
        loadLabPendingTests();
        loadLabCompletedTests();
    } catch (error) {
        alert('Error submitting results: ' + error.message);
        console.error('Results error:', error);
    }
}

function switchLabTab(tabName) {
    document.querySelectorAll('.dashboard-tab').forEach(tab => {
        tab.classList.add('hidden');
    });
    document.querySelectorAll('.dashboard-menu .menu-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName).classList.remove('hidden');
    event.target.classList.add('active');

    // Load data when switching tabs
    if (tabName === 'pendingTests') {
        loadLabPendingTests();
    } else if (tabName === 'completedTests') {
        loadLabCompletedTests();
    }
}

// ===============================================
// ACCOUNTANT DASHBOARD FUNCTIONS
// ===============================================
function showAccountantDashboard() {
    document.getElementById('accountantDashboard').classList.remove('hidden');
    document.getElementById('accountantUser').textContent = `Accountant: ${currentUser.email}`;
    loadAccountantPendingBills();
    loadPaidBills();
}

async function loadAccountantPendingBills() {
    try {
        const { data: bills, error } = await supabase
            .from('bills')
            .select(`
                *,
                patient_visits(
                    patients(name, phone)
                )
            `)
            .eq('status', 'pending')
            .order('bill_date', { ascending: false });

        if (error) throw new Error(error.message);

        const container = document.getElementById('pendingBillsList');
        container.innerHTML = '';

        if (bills.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No pending bills</h3></div>';
            return;
        }

        bills.forEach(bill => {
            const div = document.createElement('div');
            div.className = 'message-item';
            div.innerHTML = `
                <h4>${bill.patient_visits?.patients?.name || 'Unknown'}</h4>
                <p><strong>Phone:</strong> ${bill.patient_visits?.patients?.phone || 'N/A'}</p>
                <p><strong>Amount:</strong> $${bill.amount.toFixed(2)}</p>
                <p><strong>Date:</strong> ${new Date(bill.bill_date).toLocaleString()}</p>
                <p><strong>Status:</strong> ${bill.status}</p>
                <div class="message-item-actions">
                    <button onclick="openBillPaymentModal(${bill.id}, '${bill.patient_visits?.patients?.name || 'Unknown'}', ${bill.amount})" class="btn-primary">Record Payment</button>
                </div>
            `;
            container.appendChild(div);
        });
    } catch (error) {
        console.error('Error loading pending bills:', error);
    }
}

async function loadPaidBills() {
    try {
        const { data: bills, error } = await supabase
            .from('bills')
            .select(`
                *,
                patient_visits(
                    patients(name)
                ),
                payments(payment_method)
            `)
            .eq('status', 'paid')
            .order('bill_date', { ascending: false });

        if (error) throw new Error(error.message);

        const tbody = document.getElementById('paidBillsTableBody');
        tbody.innerHTML = '';

        bills.forEach(bill => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${new Date(bill.bill_date).toLocaleString()}</td>
                <td>${bill.patient_visits?.patients?.name || 'Unknown'}</td>
                <td>$${bill.amount.toFixed(2)}</td>
                <td>${bill.payments && bill.payments.length > 0 ? bill.payments[0].payment_method : 'N/A'}</td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        console.error('Error loading paid bills:', error);
    }
}

async function openBillPaymentModal(billId, patientName, amount) {
    currentBill = { id: billId, patientName: patientName, amount: amount };

    const modal = document.getElementById('billPaymentModal');
    const details = document.getElementById('modalBillDetails');

    details.innerHTML = `
        <h3>${patientName}</h3>
        <p><strong>Bill Amount:</strong> $${amount.toFixed(2)}</p>
    `;

    document.getElementById('amountPaid').value = amount;
    document.getElementById('billPaymentForm').reset();
    document.getElementById('amountPaid').value = amount;
    modal.classList.remove('hidden');
}

function closeBillModal() {
    document.getElementById('billPaymentModal').classList.add('hidden');
}

async function handleRecordPayment(event) {
    event.preventDefault();

    const amountPaid = parseFloat(document.getElementById('amountPaid').value);
    const paymentMethod = document.getElementById('paymentMethod').value;
    const notes = document.getElementById('paymentNotes').value;

    if (!paymentMethod) {
        alert('Please select payment method');
        return;
    }

    try {
        // Record payment
        const { error: paymentError } = await supabase
            .from('payments')
            .insert({
                bill_id: currentBill.id,
                amount_paid: amountPaid,
                payment_method: paymentMethod,
                notes: notes,
                payment_date: new Date().toISOString()
            });

        if (paymentError) throw new Error(paymentError.message);

        // Update bill status to paid
        const { error: billError } = await supabase
            .from('bills')
            .update({ status: 'paid' })
            .eq('id', currentBill.id);

        if (billError) throw new Error(billError.message);

        alert('Payment recorded successfully!');
        closeBillModal();
        loadAccountantPendingBills();
        loadPaidBills();
    } catch (error) {
        alert('Error recording payment: ' + error.message);
        console.error('Payment error:', error);
    }
}

function switchAccountantTab(tabName) {
    document.querySelectorAll('.dashboard-tab').forEach(tab => {
        tab.classList.add('hidden');
    });
    document.querySelectorAll('.dashboard-menu .menu-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName).classList.remove('hidden');
    event.target.classList.add('active');

    // Load data when switching tabs
    if (tabName === 'pendingBills') {
        loadAccountantPendingBills();
    } else if (tabName === 'paidBills') {
        loadPaidBills();
    }
}

// ===============================================
// INITIALIZATION
// ===============================================
document.addEventListener('DOMContentLoaded', function() {
    // Initialize Supabase clients first
    if (!initSupabase()) {
        console.error('Failed to initialize Supabase');
        return;
    }

    // Check if user is already logged in and restore session
    if (!supabase || !supabase.auth) {
        console.error('Supabase auth not available');
        return;
    }

    // First, try to get the current session synchronously
    // This helps restore session immediately on page load
    console.log('Attempting to restore session...');
    supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
            console.log('✓ Session found on page load:', session.user.email);
            console.log('  Access token:', session.access_token ? 'Present' : 'Missing');
            console.log('  Refresh token:', session.refresh_token ? 'Present' : 'Missing');
            currentUser = session.user;
            // Will be fully processed by onAuthStateChange listener below
        } else {
            console.log('✗ No session found on page load');
        }
    }).catch(err => {
        console.error('Error getting session:', err);
    });

    // Use auth.onAuthStateChange (v2 syntax) to listen for auth changes
    const unsubscribe = supabase.auth.onAuthStateChange(async (event, session) => {
        console.log('Auth state changed. Event:', event);
        const user = session?.user;
        console.log('User:', user?.email || 'None');
        console.log('Session:', session ? 'Present' : 'Missing');
        
        if (user && session) {
            currentUser = user;
            console.log('✓ User session restored:', user.email);
            
            // Get staff details
            try {
                const { data: staffData, error } = await supabase
                    .from('staff')
                    .select('*')
                    .eq('user_id', user.id)
                    .single();
                
                if (error) {
                    console.error('Error fetching staff data:', error);
                    return;
                }
                
                if (staffData) {
                    currentUserRole = staffData.role;
                    currentUserStaffId = staffData.id;
                    console.log('Staff loaded. Role:', staffData.role, 'ID:', staffData.id);
                    
                    // Hide login page
                    document.getElementById('loginPage').classList.add('hidden');
                    
                    // Show appropriate dashboard
                    if (staffData.role === 'admin') showAdminDashboard();
                    else if (staffData.role === 'receptionist') showReceptionistDashboard();
                    else if (staffData.role === 'doctor') showDoctorDashboard();
                    else if (staffData.role === 'pharmacist') showPharmacistDashboard();
                    else if (staffData.role === 'lab_technician') showLabTechnicianDashboard();
                    else if (staffData.role === 'accountant') showAccountantDashboard();
                }
            } catch (error) {
                console.error('Error restoring user session:', error);
            }
        } else {
            // No user logged in, show login page
            if (event !== 'INITIAL_SESSION') {
                console.log('✗ No active session. Showing login page.');
            }
            document.getElementById('loginPage').classList.remove('hidden');
            // Hide all dashboards
            document.querySelectorAll('[id$="Dashboard"]').forEach(el => {
                el.classList.add('hidden');
            });
        }
    });
    
    // Return unsubscribe function for cleanup
    return unsubscribe;
});

// Ensure Supabase client is loaded
if (typeof supabase === 'undefined') {
    console.error('Supabase client not loaded. Make sure to include the Supabase CDN script.');
}
