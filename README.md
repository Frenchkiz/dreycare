# DreyCare - Hospital Management System

A comprehensive web-based hospital management system built with HTML, CSS, JavaScript, and Supabase.

## 📋 Features

### Core Functionality
- **Patient Management**: Search, create, and manage patient records
- **Staff Management**: Admin can create, update, and delete staff accounts
- **Role-Based Dashboards**: Separate, secure dashboards for each role
- **Real-Time Communication**: Messages between departments
- **Drug Inventory**: Track medication stock and automatically update on dispensing
- **Billing System**: Automated bill creation and payment tracking
- **Lab Integration**: Lab technicians can receive requests and submit results

### User Roles
1. **Admin**
   - Create and delete staff accounts
   - Assign roles and permissions
   - Rename doctor accounts (e.g., "Doctor1" → "Dr. John")
   - View pharmacy stock overview
   - Access system reports

2. **Receptionist (Front Desk)**
   - Search patients by name and phone
   - Record patient vitals (weight, BP, temperature, heart rate)
   - Add new patients
   - Send patient files to doctors

3. **Doctor**
   - Go online/offline status
   - Receive patient files from receptionist
   - Write diagnosis and prescribe medications
   - Route files to: Lab, Pharmacy, Accounts, or Front Desk

4. **Pharmacist**
   - Manage drug inventory
   - Receive prescriptions
   - Dispense medications
   - Automatic stock deduction
   - Generate patient bills
   - Track sales records

5. **Lab Technician**
   - Receive test requests from doctors
   - Submit test results
   - Route results to doctors or receptionist

6. **Accountant**
   - View pending bills
   - Record patient payments
   - Track payment history
   - View paid bills report

## 🚀 Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Supabase account (free tier available at supabase.com)
- Text editor (VS Code recommended)

### Installation Steps

1. **Prepare Your Files**
   ```
   Create a folder: hospital-app/
   Add these files:
   - index.html
   - styles.css
   - script.js
   ```

2. **Set Up Supabase Project**
   - Go to https://supabase.com
   - Create a new project
   - Note your Project URL and Anon Key
   
3. **Create Database Tables**
   - Open Supabase SQL Editor
   - Copy the entire content from `DATABASE_SETUP.sql`
   - Run all queries
   - Wait for completion

4. **Create Admin User**
   - Go to Supabase Authentication → Users
   - Click "Add User"
   - Create admin account:
     - Email: `admin@dreycare.com`
     - Password: (choose strong password)
   - Copy the User ID
   - In SQL Editor, run:
   ```sql
   INSERT INTO staff (email, role, display_name, user_id, is_active)
   VALUES (
       'admin@dreycare.com',
       'admin',
       'Administrator',
       'YOUR_USER_ID_HERE',
       true
   );
   ```

5. **Create Storage Bucket**
   - Go to Storage in Supabase
   - Create new bucket: `patient-documents`
   - Set to Private
   - Add RLS policies (see SETUP_INSTRUCTIONS.txt)

6. **Update Configuration**
   - Open `script.js` in your editor
   - Find lines 1-2:
   ```javascript
   const SUPABASE_URL = 'https://mirbvruzttwiafypcewe.supabase.co';
   const SUPABASE_KEY = 'YOUR_ANON_KEY';
   ```
   - Replace with your actual Supabase credentials
   - Save the file

7. **Test the App**
   - Open `index.html` in your browser
   - Login with admin credentials
   - Create test staff accounts

## 📊 Workflow Example

### Patient Visit Flow
```
1. Patient arrives at hospital
   ↓
2. Receptionist logs in
   ↓
3. Search or create patient record
   ↓
4. Record vitals (weight, BP, temperature, etc.)
   ↓
5. Select available doctor
   ↓
6. Send patient file to doctor
   ↓
7. Doctor reviews file
   ↓
8. Doctor writes diagnosis & prescription
   ↓
9. Doctor routes to: Lab OR Pharmacy OR Accounts
   ↓
10. Department completes task and routes accordingly
   ↓
11. Pharmacist dispenses or Accountant bills patient
```

## 🔐 Security Features

### Row Level Security (RLS)
- Each user can only see their own data
- Doctors can only see patient files assigned to them
- Pharmacists can only manage their inventory
- Accountants can only access billing data

### Authentication
- Supabase Auth with secure password hashing
- Session management
- Automatic logout on browser close

### Data Protection
- All queries filtered by user ID
- Hospital staff data isolated by role
- Patient data only visible to relevant staff

## 📁 File Structure

```
hospital-app/
├── index.html                 # Main HTML structure
├── styles.css                 # All styling
├── script.js                  # All functionality
├── DATABASE_SETUP.sql         # Supabase SQL queries
├── SETUP_INSTRUCTIONS.txt     # Detailed setup guide
└── README.md                  # This file
```

## 🔧 Technical Details

### Technologies Used
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Supabase (PostgreSQL + Auth)
- **Real-time**: Supabase Realtime API
- **Authentication**: Supabase Auth

### Database Schema
- **staff**: Hospital staff members
- **patients**: Patient information
- **patient_visits**: Individual visit records
- **diagnosis**: Doctor diagnoses
- **drugs_inventory**: Medication inventory
- **sales_records**: Medication sales
- **lab_results**: Laboratory test results
- **bills**: Patient billing
- **payments**: Payment records
- **messages**: Inter-department communication

### Key Functions

#### Authentication
- `handleLogin()`: User login
- `handleLogout()`: User logout
- `showDashboard()`: Route to appropriate dashboard

#### Admin Functions
- `handleCreateStaff()`: Create new staff account
- `loadStaffList()`: Display all staff
- `updateDisplayName()`: Rename staff
- `deleteStaff()`: Remove staff account
- `loadPharmacyStock()`: View inventory

#### Receptionist Functions
- `handlePatientSearch()`: Find or create patient
- `loadPatientDetails()`: Load patient info
- `handleRecordVitals()`: Record vital signs
- `loadOnlineDoctors()`: Get available doctors

#### Doctor Functions
- `loadDoctorPendingPatients()`: Show pending cases
- `openPatientFile()`: View patient details
- `submitDiagnosis()`: Record diagnosis
- `toggleOnlineStatus()`: Go online/offline

#### Pharmacist Functions
- `handleAddDrug()`: Add/update inventory
- `loadDrugInventory()`: Show all drugs
- `openDispenseModal()`: Dispense medication
- `handleDispenseMedication()`: Complete dispensing
- `loadSalesRecords()`: View sales history

#### Lab Functions
- `loadLabPendingTests()`: Show pending requests
- `openTestResultsModal()`: Enter results
- `handleSubmitTestResults()`: Submit test data

#### Accountant Functions
- `loadAccountantPendingBills()`: Show unpaid bills
- `openBillPaymentModal()`: Record payment
- `handleRecordPayment()`: Complete payment

## 🎯 Common Tasks

### Creating a New Staff Account
1. Admin logs in
2. Go to "Staff Management" tab
3. Fill in email, password, role, and display name
4. Click "Create Account"
5. Staff can now login with those credentials

### Recording Patient Vitals
1. Receptionist logs in
2. Search for patient or create new
3. Enter vitals: weight, height, temperature, BP, heart rate
4. Select doctor from dropdown
5. Click "Send to Doctor"

### Dispensing Medication
1. Pharmacist logs in
2. Go to "Prescriptions" tab
3. Click "Dispense Medication"
4. Enter quantity for each prescribed drug
5. Review bill amount
6. Click "Complete Dispensing & Bill"

### Tracking Stock
1. Admin logs in
2. Go to "Pharmacy Stock" tab
3. View all drugs and quantities
4. Stock automatically updates when medicine is dispensed

## 🐛 Troubleshooting

### Issue: "Supabase client not loaded"
**Solution**: Verify the CDN script is in the HTML `<head>`:
```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
```

### Issue: Login fails
**Solution**: 
- Check SUPABASE_URL and SUPABASE_KEY are correct
- Verify user exists in Supabase Authentication
- Check staff record exists in database

### Issue: Can't see other staff's data
**Solution**: This is intentional! RLS ensures privacy. Only admins can see all staff.

### Issue: Prescriptions not showing
**Solution**: Make sure messages status is "sent" in database

### Issue: Stock not updating
**Solution**: Verify drug name matches exactly in inventory

## 📈 Future Enhancements

- Patient appointment scheduling
- Automated reminder system
- Mobile app version
- Advanced analytics dashboard
- Prescription refill system
- Insurance integration
- PDF report generation
- Email notifications
- Two-factor authentication
- Audit logging

## 📞 Support

For issues:
1. Check SETUP_INSTRUCTIONS.txt
2. Review DATABASE_SETUP.sql for schema
3. Verify Supabase configuration
4. Check browser console for errors (F12)
5. Review RLS policies in Supabase dashboard

## 📄 License

This project is provided as-is for hospital use.

## ⚠️ Important Notes

1. **Data Privacy**: Ensure HIPAA/local compliance
2. **Backups**: Regular database backups recommended
3. **SSL**: Always use HTTPS in production
4. **Credentials**: Keep Supabase keys secure
5. **Passwords**: Enforce strong password policies
6. **Testing**: Test all workflows before production use

---

**DreyCare v1.0** - Developed for efficient hospital management
