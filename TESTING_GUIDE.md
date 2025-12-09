# 🧪 Testing Guide - Session & Inventory Fixes

## Quick Test Steps

### Test 1: Session Persistence ⏱️ (2 minutes)

**What to test**: User stays logged in after page refresh

**Steps**:
1. Open the app in your browser
2. Login with your pharmacist account
3. You should see the Pharmacist Dashboard
4. Press F5 (refresh the page)
5. ✅ Should show dashboard automatically WITHOUT asking to login again

**If successful**: You'll see no login page, just the pharmacist dashboard

**If failed**: You'll see the login page asking for credentials

---

### Test 2: Drug Inventory Display ⏱️ (3 minutes)

**What to test**: Drug inventory displays correctly in pharmacist dashboard

**Steps**:
1. Login as pharmacist (you should stay logged in from Test 1)
2. Look at the menu on the left side
3. Click "Drug Inventory" button
4. ✅ Should show a table with drugs (if any exist)
5. OR show message "No drugs in inventory. Add one using the form above."

**If successful**: You'll see either:
- A table with your drugs, OR
- A friendly message saying no drugs exist

**If failed**: You'll see blank space with no table and no message

---

### Test 3: Add Drug and See It Display ⏱️ (5 minutes)

**What to test**: Adding a new drug and seeing it appear in the inventory

**Steps**:
1. Login as pharmacist
2. Go to "Drug Inventory" tab
3. Scroll up to see the "Add New Drug" form at the top
4. Fill in the form:
   - Drug Name: `Paracetamol` (or any name)
   - Quantity: `50`
   - Purchase Price: `5.00`
   - Sales Price: `10.00`
5. Click "Add Drug" button
6. ✅ Should see success message: "Drug inventory updated successfully!"
7. ✅ Scroll down and see the new drug in the table below

**If successful**: 
- You get success message
- Drug appears in table immediately

**If failed**:
- Error message appears
- Or drug doesn't appear in table

---

## Debug with Console (F12)

If something isn't working, open the browser console:

**Steps**:
1. Press F12 on your keyboard
2. Click on "Console" tab at the top
3. Refresh the page
4. Watch for messages

**Expected messages when page loads**:
```
User session restored: pharmacist@youremail.com
Loading drug inventory...
Found tbody: true Drugs count: 5
Displaying 5 drugs
```

**If you see errors**, copy them and note what they say. This helps debug the issue.

---

## Troubleshooting

### Issue: Still logging out on refresh

**Check**: 
1. Open F12 console
2. Refresh page
3. Look for error messages

**Try**:
- Make sure cookies are enabled in browser
- Clear browser cache and try again
- Try in a different browser
- Check that SUPABASE_URL is correct in script.js

---

### Issue: Drug Inventory still not showing

**Check**:
1. Open F12 console
2. Click "Drug Inventory" tab
3. Look at console messages
4. Note any error messages

**Try**:
- Make sure you're logged in as pharmacist (not admin)
- Check that drugs exist in database (login as admin to verify)
- Try refreshing page
- Try different browser

---

### Issue: Add Drug form not working

**Check**:
1. Open F12 console
2. Fill form and click "Add Drug"
3. Look at console for errors
4. Check if error message appears

**Try**:
- Make sure all fields are filled (no empty fields)
- Make sure Purchase Price and Sales Price are numbers
- Make sure Quantity is a whole number
- Try different drug name

---

## Console Debugging Tips

### See what's happening in real-time:

1. **Open Console**: F12 → Console tab
2. **Watch as page loads**: You'll see all log messages
3. **Click tabs**: Console will show load status
4. **Fill form and submit**: Console will show if it saves

### Copy error messages:

If you see red error text in console:
1. Right-click on the error
2. Click "Copy message"
3. Share the error message for help

---

## Files to Check

If you want to verify the fixes yourself:

### Session Persistence Fix
**File**: script.js
**Lines**: 1671-1710
**Search for**: `document.addEventListener('DOMContentLoaded'`

### Drug Inventory Display Fix  
**File**: script.js
**Lines**: 1025-1070
**Search for**: `async function loadDrugInventory()`

Both should have console.log statements for debugging.

---

## Success Indicators

✅ **Session Persistence Works If**:
- No login page on refresh
- Pharmacist dashboard loads automatically
- Console shows: "User session restored: ..."

✅ **Drug Inventory Works If**:
- Table displays when clicking "Drug Inventory"
- Drugs show in the table
- Console shows: "Displaying X drugs"

✅ **Add Drug Works If**:
- Success message appears
- Drug appears in table immediately
- Console shows no errors

---

## Quick Reference

| Test | What | Expected Result |
|------|------|-----------------|
| Refresh page | Session persist | Stay logged in |
| Click Drug Inventory | Display loads | See drugs in table |
| Add drug | Form submit | Drug appears below |
| Check console | Logs | Messages show progress |

---

## Need Help?

1. **Check console** (F12) for specific error messages
2. **Verify you're logged in** as pharmacist
3. **Make sure drugs exist** in database
4. **Try different browser** if issues persist

---

**All fixes are in place. These tests should all pass!** ✅

Good luck! 🚀
