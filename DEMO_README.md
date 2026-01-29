# DoseEdge Compliance Dashboard
## Demo Instructions

---

## Quick Start (5 Steps)

### Prerequisites
- **Node.js** installed on your computer ([Download here](https://nodejs.org/))
- A web browser (Chrome, Firefox, Edge)

### Step 1: Open a Terminal/Command Prompt
- **Windows**: Press `Win + R`, type `cmd`, press Enter
- **Mac**: Open Terminal from Applications > Utilities

### Step 2: Navigate to the Project Folder
```bash
cd "C:\Users\jerem\Desktop\Compliance Dashboard"
```
Or navigate to wherever you've saved this folder.

### Step 3: Install Dependencies
```bash
npm install
```
This installs the required packages (Express, xlsx, multer). Only needed the first time.

### Step 4: Start the Server
```bash
npm start
```
You should see: `Server running on http://localhost:3000`

### Step 5: Open in Browser
Open your web browser and go to:
```
http://localhost:3000
```

---

## What You'll See

The dashboard displays:
- **Summary Statistics**: Total doses scanned, bypassed, and compliance percentages
- **System Breakdown**: Compliance rates for DoseEdge, Pyxis, Epic, and BD Logistics
- **Charts**: Visual representation of compliance trends
- **Alerts**: Any threshold violations

---

## Try It Out

### Option A: View Pre-Loaded Data
The dashboard comes with sample data already loaded. You can:
1. Use the date filters to view different time periods
2. Filter by location or system
3. View the hourly breakdown chart
4. Check the alerts panel

### Option B: Upload Sample Data
1. Click "Upload Data" in the navigation
2. Select a system (e.g., "DoseEdge")
3. Upload one of the sample files from the `sample_data` folder:
   - `sample_total_doses.csv` - Total dose counts
   - `sample_bypass.csv` - Bypass records
4. The dashboard will update with the new data

### Option C: Manual Entry
1. Click "Manual Entry"
2. Fill in the form with test data
3. Submit to see the dashboard update

---

## Key Features to Explore

1. **Filter Controls**: Try filtering by date range, location, or system
2. **Hourly Breakdown**: See compliance patterns throughout the day
3. **Alert Configuration**: Set custom bypass thresholds
4. **Data Export**: Export compliance data for reporting

---

## Stopping the Server

Press `Ctrl + C` in the terminal window to stop the server.

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "npm not found" | Install Node.js from nodejs.org |
| "Port 3000 in use" | Close other applications or change port in server.js |
| Page won't load | Make sure the server is running (check terminal) |

---

## About This Project

This dashboard was built to solve a real problem: manually tracking medication scanning compliance across multiple pharmacy systems is time-consuming and error-prone. By automating data collection and visualization, pharmacy teams can identify compliance gaps in real-time and take corrective action before they become patient safety issues.

**Technologies Used**: Node.js, Express.js, Chart.js, XLSX parsing

---

*Questions? Contact Jeremy for a live demonstration.*
