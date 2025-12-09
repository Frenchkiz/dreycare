# DreyCare System - Quick Reference & Maintenance Guide

## 🚀 Quick Start

### 1. Login Page
- Opens automatically on index.html load
- Admin email: `dreysonglobal@gmail.com`
- Password: (set during Supabase user creation)

### 2. Admin Dashboard (Staff Management)
```javascript
// Location in script.js: Line 126
function showAdminDashboard()
    - Create new staff: handleCreateStaff()
    - View staff: loadStaffList()
    - Delete staff: handleDeleteStaff()
    - Pharmacy stock: loadPharmacyStock()
```

### 3. Receptionist Dashboard (Patient Intake)
```javascript
// Location in script.js: Line 360
function showReceptionistDashboard()
    - Patient search: handlePatientSearch()
    - Create patient: handleSavePatient()
    - Send to doctor: handleSendToDoctor()
    - View online doctors: loadOnlineDoctors()
```

### 4. Doctor Dashboard (Diagnosis)
```javascript
// Location in script.js: Line 572
function showDoctorDashboard()
    - Pending patients: loadDoctorPendingPatients()
    - Write diagnosis: handleSaveDiagnosis()
    - Online status: toggleOnlineStatus()
    - Patient history: loadDoctorMyPatients()
```

### 5. Pharmacist Dashboard (Inventory & Dispensing)
```javascript
// Location in script.js: Line 877
function showPharmacistDashboard()
    - Drug inventory: loadDrugInventory()
    - Add drug: handleAddDrug()
    - Prescriptions: loadPharmacistPrescriptions()
    - Dispense: openDispenseModal() → handleDispenseMedication()
    - Sales: loadSalesRecords()
```

### 6. Lab Technician Dashboard (Testing)
```javascript
// Location in script.js: Line 1289
function showLabTechnicianDashboard()
    - Pending tests: loadLabPendingTests()
    - Submit results: openTestResultsModal() → handleSubmitTestResults()
    - Completed: loadLabCompletedTests()
```

### 7. Accountant Dashboard (Billing)
```javascript
// Location in script.js: Line 1500
function showAccountantDashboard()
    - Pending bills: loadAccountantPendingBills()
    - Record payment: openBillPaymentModal() → handleRecordPayment()
    - Paid bills: loadPaidBills()
```

---

## 🔧 Common Tasks & Fixes

### Task: Add a New User Role
1. **Database**: Add new role check in RLS policies
2. **HTML**: Add new dashboard div in index.html
3. **JavaScript**: Create `show[Role]Dashboard()` function
4. **Staff**: Create role option in staff management

### Task: Add a New Feature to Pharmacist
1. Add HTML form in pharmacist dashboard section (index.html ~line 950)
2. Add JavaScript handler function (script.js ~line 877)
3. Add database query using Supabase SDK
4. Add error handling and success messages
5. Refresh related data (e.g., loadDrugInventory())

### Task: Troubleshoot "Data Not Showing"
1. Check browser console (F12) for errors
2. Verify Supabase credentials are correct
3. Check RLS policies in Supabase dashboard
4. Verify table names in queries match database
5. Check that current user role matches RLS policy rules

### Task: Add New Drug Field
1. **Database**: Alter drugs_inventory table in Supabase
2. **HTML**: Add input field in pharmacist form
3. **JavaScript**: Add field to handleAddDrug() and loadDrugInventory()
4. **Display**: Add field to drug display in inventory table

---

## 📊 Data Flow Examples

### Complete Patient Workflow
```
Receptionist
  ↓ (creates patient visit)
Doctor  
  ↓ (writes diagnosis & prescription)
Pharmacist
  ↓ (dispenses medication)
  → Bill created automatically
  → Inventory updated automatically
  ↓
Accountant
  ↓ (records payment)
Lab Tech (optional)
  ↓ (submits test results if ordered)
```

### Message/Notification Flow
```
Function: sendMessage() or automatic on diagnosis/dispense
  ↓ Inserts to messages table
  ↓ Supabase Realtime triggers
  ↓ Other staff notified (via loadPendingXxx functions)
```

### Inventory Update Flow
```
handleAddDrug() or handleDispenseMedication()
  ↓ Update drugs_inventory table
  ↓ Create sales_record (if dispensing)
  ↓ Reload UI (loadDrugInventory, loadPharmacyStock)
```

---

## 🔍 Key Functions by Category

### Authentication Functions
- `handleLogin()` - Authenticates user and loads dashboard
- `handleLogout()` - Clears session and returns to login
- `getCurrentUser()` - Gets current authenticated user

### Staff Management
- `loadStaffList()` - Displays all staff
- `handleCreateStaff()` - Creates new staff account
- `handleDeleteStaff()` - Deletes staff
- `handleRenameStaff()` - Updates staff display name

### Patient Management
- `handlePatientSearch()` - Searches/creates patient
- `handleSavePatient()` - Saves patient info
- `handleSendToDoctor()` - Routes patient to doctor
- `loadPatientDetails()` - Displays patient info

### Diagnosis & Prescription
- `loadDoctorPendingPatients()` - Shows pending patients
- `handleSaveDiagnosis()` - Saves diagnosis
- `updateDoctorOnlineStatus()` - Sets doctor availability

### Pharmacy Management
- `loadDrugInventory()` - Displays drugs
- `handleAddDrug()` - Adds/updates drugs
- `loadPharmacistPrescriptions()` - Shows prescriptions
- `openDispenseModal()` - Shows dispense form
- `handleDispenseMedication()` - Dispenses drugs
- `loadSalesRecords()` - Shows sales history
- `loadPharmacyStock()` - Admin inventory view

### Lab Management
- `loadLabPendingTests()` - Shows test requests
- `openTestResultsModal()` - Shows results form
- `handleSubmitTestResults()` - Submits results
- `loadLabCompletedTests()` - Shows history

### Billing Management
- `loadAccountantPendingBills()` - Shows unpaid bills
- `openBillPaymentModal()` - Shows payment form
- `handleRecordPayment()` - Records payment
- `loadPaidBills()` - Shows paid history

---

## 🐛 Debugging Tips

### Check Console Errors
```javascript
// Open browser DevTools (F12)
// All errors are logged to console
console.error('Function name:', error);
```

### Check Supabase Data
1. Go to Supabase Dashboard
2. Browse data in SQL Editor or Tables view
3. Verify data exists and has correct structure
4. Check RLS policies are allowing queries

### Test Queries in Supabase
```sql
-- Example: Check staff table
SELECT * FROM staff WHERE role = 'doctor' AND is_online = true;

-- Example: Check messages
SELECT * FROM messages WHERE to_staff_id = 'user-id';

-- Example: Check inventory
SELECT * FROM drugs_inventory ORDER BY name;
```

### Common Issues & Fixes

**Issue: "User not allowed" error**
- Fix: Ensure SUPABASE_SERVICE_KEY is in script.js
- Verify handleCreateStaff uses supabaseAdmin, not supabase

**Issue: "No data showing" in tables**
- Fix: Check RLS policies allow `auth.role() = 'authenticated'`
- Verify current user has correct role
- Check table name spelling in query

**Issue: Tab switching not loading data**
- Fix: Verify switchAdminTab/switchPharmacistTab calls load functions
- Check function names match (e.g., loadDrugInventory)

**Issue: Inventory not updating after dispense**
- Fix: Verify handleDispenseMedication updates quantity
- Check drugs_inventory table has quantity field
- Ensure loadDrugInventory called after update

**Issue: Can't create staff from admin panel**
- Fix: Add SERVICE_ROLE_KEY to script.js
- Use supabaseAdmin.auth.admin.createUser() not regular supabase

---

## 📱 Responsive Design Notes

### Breakpoints (in styles.css)
- Mobile: < 768px
- Tablet: 768px - 1024px
- Desktop: > 1024px

### Mobile Considerations
- All tables switch to card layout on mobile
- Forms stack vertically
- Navigation becomes compact menu
- Touch-friendly button sizes (44px minimum)

---

## 🔐 Security Checklist

- [ ] All database tables have RLS policies enabled
- [ ] Service role key is kept secure (not exposed in frontend HTML)
- [ ] Authentication tokens are managed by Supabase
- [ ] User sessions timeout appropriately
- [ ] Staff can only see relevant patients/data
- [ ] Passwords are hashed by Supabase Auth
- [ ] API calls use authenticated requests

---

## 📈 Performance Notes

### Database Indexes
- Created on: staff.id, patients.id, drugs_inventory.name
- Query optimization: Use select() to get only needed fields
- Pagination: Consider adding LIMIT clause for large tables

### Caching Strategies
- Patient data cached in currentPatient variable
- Doctor online status cached in memory
- Refresh data after modifications

### Loading Optimization
- Load dashboard data in showXxxDashboard()
- Reload only modified data after operations
- Use select() with specific fields instead of *

---

## 🎨 UI/UX Updates

### To Change Colors
Edit in styles.css:
```css
:root {
  --primary: #007bff;
  --danger: #dc3545;
  --success: #28a745;
  /* Update these color values */
}
```

### To Add New Form Fields
1. HTML: Add input field in form
2. JavaScript: Add field to function handling
3. Database: Add column if needed
4. RLS: Update policies if new table

### To Add New Table Columns
1. Create table migration in SQL
2. Update load functions to include column in select()
3. Update display to show new column
4. Update forms to accept new values

---

## 📞 Contact & Support

For issues or questions:
1. Check browser console (F12) for error messages
2. Review Supabase logs in project dashboard
3. Verify all credentials and URLs are correct
4. Check network requests in DevTools Network tab
5. Review RLS policies for permission issues

---

## 📝 Documentation Files

- `COMPLETION_REPORT.md` - Full system documentation
- `README.md` - Project overview
- `QUICK_START.txt` - Quick setup guide
- `SETUP_INSTRUCTIONS.txt` - Detailed setup
- `DATABASE_SETUP.sql` - Database schema
- This file - Quick reference guide

---

**System Version**: 1.0 (Production Ready)
**Last Updated**: 2024
**Status**: ✅ All dashboards complete and functional
