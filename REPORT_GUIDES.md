# Medication Scanning Compliance - Report Guides

This document provides guidance on which reports to pull from each pharmacy system to track medication scanning compliance (scanned vs. bypassed doses).

**Important**: These reports should contain **aggregate counts only** - no patient-identifying information (names, MRNs, DOB) is needed. If a report includes PHI, use summary/aggregate view or ignore those columns.

---

## 1. DoseEdge (BD/Baxter)

DoseEdge is your IV compounding workflow management system. It tracks when technicians scan medications during IV preparation versus when they bypass the scanning step.

### Reports You Need

#### Report 1: Dose Order Prep Statistics (Total Doses)
- **Purpose**: Shows total doses prepared by date and location
- **What it contains**: Date, location, hourly breakdown, total count
- **Use for**: Denominator (total doses prepared)

#### Report 2: Bypass Prep Statistics
- **Purpose**: Shows doses where barcode scanning was bypassed
- **What it contains**: Location, hourly breakdown, total bypasses
- **Use for**: Numerator (bypassed doses)

### How to Pull These Reports

1. **Log into DoseEdge** with administrator/reporting credentials
2. **Navigate to Reports** (usually under Administration or Reports menu)
3. **For Dose Order Prep Statistics**:
   - Select "Dose Order Prep Statistics by Date" or similar
   - Set date range (recommend pulling weekly or monthly)
   - Select all locations or specific locations (e.g., "CCHMC Main Pharmacy")
   - Export to Excel (.xlsx)

4. **For Bypass Prep Statistics**:
   - Select "Bypass Prep Statistics" report
   - Set the same date range as above
   - Select all locations
   - Export to Excel (.xlsx)

### Tips
- Pull both reports for the SAME date range
- The bypass report may aggregate data across the date range (not daily), which is fine - the dashboard will distribute proportionally
- Look for reports that include hourly breakdowns (columns like 0:00, 1:00, etc.) for time-of-day analysis
- If you can't find these exact report names, look for reports containing "prep," "bypass," "override," or "statistics"

### Alternative Reports to Look For
If you can't find the above, check for:
- "Compounding Activity Report"
- "Workflow Compliance Report"
- "Preparation Statistics"
- "User Activity Report" (may show bypasses per user)

---

## 2. Pyxis ES Online (BD Enterprise Server - Web Portal)

Pyxis ES Online is the web-based enterprise reporting portal for your Pyxis automated dispensing cabinets. It has more comprehensive reporting than the cabinet console and retains data longer.

### Why Use Pyxis ES Online vs Cabinet Console
| Feature | Cabinet Console | ES Online (Web Portal) |
|---------|----------------|------------------------|
| Data retention | 7 days | 31+ days |
| Report options | Basic | Comprehensive |
| Export formats | Limited | Excel, PDF, CSV |
| Access | Physical at cabinet | Any computer with access |
| Scheduling | Manual only | Can schedule automated reports |

### Reports You Need

#### Primary Report: Profile Override Report
- **Purpose**: Shows medications dispensed via override (bypassing pharmacy verification)
- **What it contains**: Date/time, medication, override reason, station/unit
- **Use for**: Numerator (bypassed/override doses)
- **PHI Note**: May include user names - we only need the counts

#### Secondary Report: All Activity Report (or Medication Delivery Report)
- **Purpose**: Shows all medication removals from Pyxis stations
- **What it contains**: Date/time, medication, quantity, station/unit
- **Use for**: Denominator (total doses dispensed)

### How to Access Pyxis ES Online

1. **Open your web browser** and navigate to your hospital's Pyxis ES Server URL
   - Usually something like: `https://pyxis.yourhospital.org` or `https://pyxises.yourhospital.org`
   - Ask your Pyxis admin if you don't know the URL

2. **Log in** with your Pyxis credentials
   - You need reporting permissions (Charge Nurse, Pharmacy, or Admin role)

### Step-by-Step: Running the Profile Override Report

1. **Navigate to Reports**
   - Click "Reports" in the main navigation menu
   - Select "Medication Delivery Reports" category

2. **Select Profile Override Report**
   - Find "Profile Override" in the report list
   - Click to open report parameters

3. **Set Report Parameters**
   - **Date Range**: Select your desired period (recommend 1 week or 1 month)
   - **Stations**: Select "All Stations" or specific units you want to track
   - **Format**: Choose "Summary" view if available (avoids patient details)

4. **Generate and Export**
   - Click "Run Report" or "Generate"
   - Once generated, click "Export" > "Excel" or "CSV"
   - Save the file

### Step-by-Step: Running the All Activity Report

1. **Navigate to Reports**
   - Click "Reports" in the main navigation menu
   - Select "Medication Delivery Reports" or "Activity Reports"

2. **Select Activity Report**
   - Look for "All Activity," "All Device Events," or "Remove Activity"
   - Click to open report parameters

3. **Set Report Parameters**
   - **Date Range**: Same range as your Override report
   - **Transaction Type**: "Remove" or "All" (we need removal counts)
   - **Stations**: Same stations as Override report

4. **Generate and Export**
   - Click "Run Report"
   - Export to Excel/CSV

### Available Reports in Pyxis ES Online

| Report Name | What It Tracks | Use For Compliance |
|-------------|---------------|-------------------|
| **Profile Override** | Meds dispensed before pharmacist review | Override/bypass count |
| **All Device Events** | All transactions across stations | Total activity |
| **All Discrepancies** | Count discrepancies | Quality metrics |
| **Clinical Data Category Response** | Override reasons given | Understanding WHY bypasses happen |
| **Remove Warnings** | Warnings displayed during removal | Safety alerts |
| **Return Bin Activity** | Returned medications | Returns tracking |
| **Returns and Wastes** | Waste documentation | Controlled substance tracking |
| **User Activity** | Per-user transactions | Individual compliance |

### Creating Scheduled Reports (Optional)

Pyxis ES Online can automatically run and email reports:

1. After generating a report, look for "Schedule" option
2. Set frequency (Daily, Weekly, Monthly)
3. Choose export format and email recipients
4. Save the schedule

This can automate your weekly/monthly compliance data collection.

### Tips for Pyxis ES Online
- Use **Summary** views when available to avoid PHI
- The **Profile Override** report is your primary bypass metric
- Compare Override count to Total Removals to get bypass rate
- Pull reports for the **same date range** to ensure accurate calculations
- If you see "Critical Override" - this means system was bypassed entirely (higher risk than Profile Override)

### Understanding Override Types
| Override Type | What It Means | Risk Level |
|--------------|---------------|------------|
| Profile Override | Order exists, not yet verified by pharmacist | Medium |
| Non-Profile Override | No order in system at all | High |
| Critical Override | System failure/emergency bypass | Highest |

---

## 3. Epic Slicer Dicer (Dispense Prep Compliance)

Epic's SlicerDicer is a self-service analytics tool within Hyperspace. You'll use it to track Dispense Prep compliance (barcode scanning during dose preparation).

### What We're Tracking
- **Dispense Prep Completed = Yes**: Technician scanned the medication barcode during preparation
- **Dispense Prep Completed = No**: Technician bypassed/skipped scanning

### Step-by-Step Instructions

#### Step 1: Open SlicerDicer

1. **Log into Epic Hyperspace**
2. **Open SlicerDicer** using one of these methods:
   - Type "SlicerDicer" in the Epic search bar and press Enter
   - Navigate to: Epic Button > Reports > SlicerDicer
   - Use the keyboard shortcut if your organization has one configured

#### Step 2: Select the Data Model

1. When SlicerDicer opens, you'll see a list of available data models
2. **Search for "Dispense"** in the search box
3. Select one of these (names vary by organization):
   - "Dispense"
   - "Pharmacy Dispense"
   - "Medication Dispense"
   - "Willow Dispense"
4. Click to open the data model

#### Step 3: Set Your Population Filters

1. **Click "Add Criteria"** or the "+" button in the Population section
2. **Add Date Filter**:
   - Find "Dispense Date" or "Order Date"
   - Set to your desired date range (e.g., "Last 7 Days" or specific dates)

3. **Add Dispense Code Filter** (for Oral Syringes):
   - Find "Dispense Code" or "Dosage Form"
   - Select "Oral Syringe" or your target dispense types
   - You can select multiple types if needed

4. **Optional - Add Location Filter**:
   - Find "Dispensing Location" or "Pharmacy Location"
   - Select specific pharmacies if you want to narrow down

#### Step 4: Configure Your Metrics (Columns)

1. **Click on "Columns" or "Metrics"** section
2. **Add these fields**:
   - **Dispense Date**: Drag to columns or click to add
   - **Dispense Prep Completed**: This is the key field (Yes/No)
   - **Count**: Usually auto-added, shows number of records

3. **Group By Setup**:
   - Primary grouping: "Dispense Date" (to see daily trends)
   - Secondary grouping: "Dispense Prep Completed" (to split Yes/No)

#### Step 5: View and Verify Results

1. **Click "Run" or "Update"** to generate results
2. You should see a table like:

| Dispense Date | Dispense Prep Completed | Count |
|---------------|------------------------|-------|
| 01/13/2026 | Yes | 145 |
| 01/13/2026 | No | 8 |
| 01/12/2026 | Yes | 152 |
| 01/12/2026 | No | 5 |

3. **Verify the data looks reasonable**:
   - Dates should match your filter
   - You should see both Yes and No values
   - Counts should be realistic for your pharmacy volume

#### Step 6: Export to Excel

1. **Click the "Export" button** (usually top-right, may look like a download icon or spreadsheet icon)
2. **Select "Excel"** from export options
3. **Choose export settings**:
   - Include headers: Yes
   - Format: .xlsx preferred
4. **Click Export/Download**
5. **Save the file** to your computer

#### Alternative: Pivot Table View

If you want to see data in a different format:
1. Click "Pivot" or "Table View" option
2. Drag "Dispense Date" to Rows
3. Drag "Dispense Prep Completed" to Columns
4. "Count" will auto-populate in values

This gives you a cross-tab view:

| Date | Yes | No | Total |
|------|-----|-----|-------|
| 01/13 | 145 | 8 | 153 |
| 01/12 | 152 | 5 | 157 |

### Field Names to Look For

Your Epic system may use slightly different field names. Look for:

| What You Need | Possible Field Names |
|--------------|---------------------|
| Date | Dispense Date, Dispense Instant, Order Date |
| Scan Status | Dispense Prep Completed, Prep Scanned, Barcode Verified |
| Dispense Type | Dispense Code, Dosage Form, Med Form |
| Location | Dispensing Location, Pharmacy, Department |
| Count | Count, # of Records, Record Count |

### Troubleshooting

**"I don't see Dispense Prep Completed field"**
- It may be called "Prep Scanned," "Barcode Scan Status," or similar
- Ask your Epic analyst what field tracks pharmacy scanning compliance
- Check under "Dispense Prep" or "Verification" category of fields

**"I don't have access to SlicerDicer"**
- You need specific Epic security permissions
- Contact your Epic admin to request SlicerDicer access for "Pharmacy Dispense" data model

**"The numbers don't look right"**
- Check your date range filter
- Verify you selected the correct Dispense Code (Oral Syringe vs all)
- Make sure you're not double-filtering accidentally

### What the Dashboard Needs

Export should include these columns:
- **Date** (any date format is fine)
- **Dispense Prep Completed** (Yes/No or True/False or 1/0)
- **Count** (number)

Example export format:
```
Dispense Date | Dispense Prep Completed | Count
2026-01-13    | Yes                     | 145
2026-01-13    | No                      | 8
2026-01-12    | Yes                     | 152
2026-01-12    | No                      | 5
```

---

## 4. BD Logistics (Pyxis Logistics)

BD Pyxis Logistics manages central pharmacy inventory, picking, and restocking with barcode verification.

### Reports You Need

#### Pick/Restock Verification Report
- **Purpose**: Shows if items were scanned during picking/restocking
- **What it contains**: Transaction type, item, scanned (yes/no), user, timestamp

### How to Access Reports

1. **Log into BD Pyxis Logistics** software
2. **Navigate to Reports** section
3. **Look for**:
   - "Pick Verification Report"
   - "Restock Verification Report"
   - "Transaction Activity Report"
   - "Barcode Scan Compliance Report"

### If Using BD HealthSight Platform

BD HealthSight provides analytics dashboards that may include:
- Pick accuracy rates
- Scan compliance percentages
- User compliance metrics

1. Log into BD HealthSight Viewer
2. Navigate to Inventory or Logistics dashboards
3. Export compliance metrics

### Key Metrics to Track
| Metric | Description |
|--------|-------------|
| Pick Scan Rate | % of picks verified by barcode scan |
| Restock Scan Rate | % of restocks verified by barcode scan |
| Bypass Rate | % of transactions without scan verification |

### Note
BD Logistics compliance data may be less standardized than the other systems. You may need to work with your BD representative to identify the best reports for your setup.

---

## Summary: What to Bring Tomorrow

| System | Report 1 | Report 2 |
|--------|----------|----------|
| **DoseEdge** | Dose Order Prep Statistics (totals) | Bypass Prep Statistics |
| **Pyxis ES Online** | Profile Override Report | All Activity/Device Events Report |
| **Epic Slicer Dicer** | Dispense Prep export (Date, Prep Completed, Count) | - |
| **BD Logistics** | Pick/Restock Verification Report | (or HealthSight export) |

### Export Settings
- **Format**: Excel (.xlsx) preferred, CSV also works
- **Date Range**: At least 1 week of data for testing
- **Include**: Headers/column names in first row
- **View**: Use Summary/Aggregate views to avoid PHI when possible

---

## Quick Reference: Where to Find Each Report

### DoseEdge
`DoseEdge App > Reports > Dose Order Prep Statistics / Bypass Prep Statistics`

### Pyxis ES Online
`https://[your-pyxis-server] > Reports > Medication Delivery Reports > Profile Override`

### Epic SlicerDicer
`Hyperspace > SlicerDicer > Dispense data model > Filter by Dispense Code, Group by Date & Dispense Prep Completed > Export`

### BD Logistics
`BD Pyxis Logistics > Reports > Pick/Restock Verification`
or
`BD HealthSight > Inventory Dashboard > Compliance Metrics`

---

## Questions to Ask Your System Admins

If you can't find these reports, ask:

### DoseEdge Admin:
- "Where can I find bypass statistics for IV compounding?"
- "Is there a report showing scan compliance rates?"

### Pyxis Admin:
- "What's the URL for Pyxis ES Online web portal?"
- "Do I have permissions to run Override reports?"
- "Can I get a summary view without patient names?"

### Epic Analyst:
- "Do I have SlicerDicer access for Pharmacy Dispense data?"
- "What's the field name for barcode scanning compliance in Dispense Prep?"
- "Is there an existing report for pharmacy scanning rates?"

### BD Logistics Admin:
- "Where can I find pick/restock scan verification reports?"
- "Do we have BD HealthSight access for compliance dashboards?"

---

## Dashboard Upload Format

Once you have the reports, I'll configure the dashboard to parse each format. The key data points needed are:

1. **Date** (when the activity occurred)
2. **Total Count** (denominator - all doses/activities)
3. **Bypassed/Override Count** (numerator - non-scanned)
4. **Location/Unit** (optional - for breakdown)
5. **Hour** (optional - for time-of-day analysis)

Bring me sample exports from each system and I'll configure the parsers to match your exact file formats.
