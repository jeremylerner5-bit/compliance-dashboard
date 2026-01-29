const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

// Data file paths
const dataFile = path.join(dataDir, 'compliance_data.json');
const hourlyFile = path.join(dataDir, 'hourly_data.json');
const alertsFile = path.join(dataDir, 'alerts.json');
const settingsFile = path.join(dataDir, 'settings.json');

// Initialize data files
function loadData(filePath, defaultValue) {
    try {
        if (fs.existsSync(filePath)) {
            return JSON.parse(fs.readFileSync(filePath, 'utf8'));
        }
    } catch (e) {
        console.error(`Error loading ${filePath}:`, e);
    }
    return defaultValue;
}

function saveData(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// Load initial data
let complianceData = loadData(dataFile, []);
let hourlyData = loadData(hourlyFile, []);
let alerts = loadData(alertsFile, []);
let settings = loadData(settingsFile, { bypass_threshold: '5', alert_email: '' });

// Configure file upload
const upload = multer({
    dest: 'uploads/',
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') {
            cb(null, true);
        } else {
            cb(new Error('Only Excel files (.xlsx, .xls) and CSV files are allowed'));
        }
    }
});

app.use(express.json());
app.use(express.static('public'));

// Helper: Generate unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Helper: Calculate derived fields
function calculateFields(record) {
    const total = record.total_doses || 0;
    const bypassed = record.bypassed_doses || 0;
    const scanned = total - bypassed;
    return {
        ...record,
        scanned_doses: scanned,
        bypass_percent: total > 0 ? parseFloat((bypassed * 100 / total).toFixed(2)) : 0,
        scanned_percent: total > 0 ? parseFloat((scanned * 100 / total).toFixed(2)) : 0
    };
}

// API: Get all compliance data
app.get('/api/compliance', (req, res) => {
    const { startDate, endDate, location, system } = req.query;
    let filtered = complianceData.map(calculateFields);

    if (startDate) filtered = filtered.filter(d => d.date >= startDate);
    if (endDate) filtered = filtered.filter(d => d.date <= endDate);
    if (location && location !== 'all') filtered = filtered.filter(d => d.location === location);
    if (system && system !== 'all') filtered = filtered.filter(d => d.system === system);

    filtered.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return a.location.localeCompare(b.location);
    });

    res.json(filtered);
});

// API: Get summary statistics
app.get('/api/summary', (req, res) => {
    const { startDate, endDate, location, system } = req.query;
    let filtered = complianceData;

    if (startDate) filtered = filtered.filter(d => d.date >= startDate);
    if (endDate) filtered = filtered.filter(d => d.date <= endDate);
    if (location && location !== 'all') filtered = filtered.filter(d => d.location === location);
    if (system && system !== 'all') filtered = filtered.filter(d => d.system === system);

    const totalDoses = filtered.reduce((sum, d) => sum + (d.total_doses || 0), 0);
    const totalBypassed = filtered.reduce((sum, d) => sum + (d.bypassed_doses || 0), 0);
    const totalScanned = totalDoses - totalBypassed;
    const uniqueDates = new Set(filtered.map(d => d.date));
    const uniqueLocations = new Set(filtered.map(d => d.location));

    res.json({
        total_days: uniqueDates.size,
        total_locations: uniqueLocations.size,
        total_doses: totalDoses,
        total_bypassed: totalBypassed,
        total_scanned: totalScanned,
        overall_bypass_percent: totalDoses > 0 ? parseFloat((totalBypassed * 100 / totalDoses).toFixed(2)) : 0,
        overall_scanned_percent: totalDoses > 0 ? parseFloat((totalScanned * 100 / totalDoses).toFixed(2)) : 0
    });
});

// API: Get daily/weekly/monthly trends
app.get('/api/trends/daily', (req, res) => {
    const { days = 30, location, system, grouping = 'daily' } = req.query;
    let filtered = complianceData;

    // Filter out Pyxis Dispensing from trends
    filtered = filtered.filter(d => d.system !== 'Pyxis Dispensing');

    if (location && location !== 'all') filtered = filtered.filter(d => d.location === location);
    if (system && system !== 'all') filtered = filtered.filter(d => d.system === system);

    // Filter by date range
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));
    filtered = filtered.filter(d => new Date(d.date) >= cutoffDate);

    // Group data by the specified grouping
    const byPeriod = {};
    filtered.forEach(d => {
        let periodKey;
        const date = new Date(d.date + 'T00:00:00');

        if (grouping === 'weekly') {
            // Get the Monday of the week
            const day = date.getDay();
            const diff = date.getDate() - day + (day === 0 ? -6 : 1);
            const monday = new Date(date);
            monday.setDate(diff);
            periodKey = 'Week of ' + monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        } else if (grouping === 'monthly') {
            periodKey = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        } else {
            periodKey = d.date;
        }

        if (!byPeriod[periodKey]) byPeriod[periodKey] = { total_doses: 0, bypassed_doses: 0, sortKey: d.date };
        byPeriod[periodKey].total_doses += d.total_doses || 0;
        byPeriod[periodKey].bypassed_doses += d.bypassed_doses || 0;
        // Keep the earliest date for sorting
        if (d.date < byPeriod[periodKey].sortKey) byPeriod[periodKey].sortKey = d.date;
    });

    const trends = Object.entries(byPeriod)
        .map(([period, data]) => ({
            date: period,
            sortKey: data.sortKey,
            total_doses: data.total_doses,
            bypassed_doses: data.bypassed_doses,
            scanned_doses: data.total_doses - data.bypassed_doses,
            bypass_percent: data.total_doses > 0 ? parseFloat((data.bypassed_doses * 100 / data.total_doses).toFixed(2)) : 0,
            scanned_percent: data.total_doses > 0 ? parseFloat(((data.total_doses - data.bypassed_doses) * 100 / data.total_doses).toFixed(2)) : 0
        }))
        .sort((a, b) => a.sortKey.localeCompare(b.sortKey));

    res.json(trends);
});

// API: Get hourly bypass analysis
app.get('/api/trends/hourly', (req, res) => {
    const { location, system } = req.query;
    let filtered = hourlyData;

    // Filter out Pyxis Dispensing
    filtered = filtered.filter(d => d.system !== 'Pyxis Dispensing');

    if (location && location !== 'all') {
        filtered = filtered.filter(d => normalizeLocationName(d.location) === normalizeLocationName(location));
    }
    if (system && system !== 'all') {
        filtered = filtered.filter(d => d.system === system);
    }

    // Aggregate by hour
    const byHour = {};
    for (let h = 0; h < 24; h++) {
        byHour[h] = { hour: h, total_bypasses: 0, total_doses: 0 };
    }

    filtered.forEach(d => {
        if (d.hourly_bypasses) {
            Object.entries(d.hourly_bypasses).forEach(([hour, count]) => {
                const h = parseInt(hour);
                if (byHour[h]) byHour[h].total_bypasses += count;
            });
        }
        if (d.hourly_doses) {
            Object.entries(d.hourly_doses).forEach(([hour, count]) => {
                const h = parseInt(hour);
                if (byHour[h]) byHour[h].total_doses += count;
            });
        }
    });

    const hourlyTrends = Object.values(byHour).map(h => ({
        hour: h.hour,
        hour_label: formatHour(h.hour),
        total_bypasses: h.total_bypasses,
        total_doses: h.total_doses,
        bypass_percent: h.total_doses > 0 ? parseFloat((h.total_bypasses * 100 / h.total_doses).toFixed(2)) : 0
    }));

    res.json(hourlyTrends);
});

// API: Get system comparison
app.get('/api/trends/systems', (req, res) => {
    const { startDate, endDate, location } = req.query;
    let filtered = complianceData;

    if (startDate) filtered = filtered.filter(d => d.date >= startDate);
    if (endDate) filtered = filtered.filter(d => d.date <= endDate);
    if (location && location !== 'all') filtered = filtered.filter(d => d.location === location);

    const bySystem = {};
    filtered.forEach(d => {
        if (!bySystem[d.system]) {
            bySystem[d.system] = { total_doses: 0, bypassed_doses: 0, days: new Set() };
        }
        bySystem[d.system].total_doses += d.total_doses || 0;
        bySystem[d.system].bypassed_doses += d.bypassed_doses || 0;
        bySystem[d.system].days.add(d.date);
    });

    // Add placeholder systems if not present
    ['DoseEdge', 'Pyxis', 'Epic', 'BD Logistics'].forEach(sys => {
        if (!bySystem[sys]) {
            bySystem[sys] = { total_doses: 0, bypassed_doses: 0, days: new Set() };
        }
    });

    const systemData = Object.entries(bySystem)
        .map(([system, data]) => ({
            system,
            total_doses: data.total_doses,
            bypassed_doses: data.bypassed_doses,
            scanned_doses: data.total_doses - data.bypassed_doses,
            days_reported: data.days.size,
            bypass_percent: data.total_doses > 0 ? parseFloat((data.bypassed_doses * 100 / data.total_doses).toFixed(2)) : null,
            has_data: data.total_doses > 0
        }))
        .sort((a, b) => (b.bypass_percent || 0) - (a.bypass_percent || 0));

    res.json(systemData);
});

// API: Get location breakdown
app.get('/api/trends/location', (req, res) => {
    const { startDate, endDate, system } = req.query;
    let filtered = complianceData;

    if (startDate) filtered = filtered.filter(d => d.date >= startDate);
    if (endDate) filtered = filtered.filter(d => d.date <= endDate);
    if (system && system !== 'all') filtered = filtered.filter(d => d.system === system);

    const byLocation = {};
    filtered.forEach(d => {
        if (!byLocation[d.location]) {
            byLocation[d.location] = { total_doses: 0, bypassed_doses: 0, dates: new Set() };
        }
        byLocation[d.location].total_doses += d.total_doses || 0;
        byLocation[d.location].bypassed_doses += d.bypassed_doses || 0;
        byLocation[d.location].dates.add(d.date);
    });

    const locationData = Object.entries(byLocation)
        .map(([location, data]) => ({
            location,
            days_reported: data.dates.size,
            total_doses: data.total_doses,
            bypassed_doses: data.bypassed_doses,
            bypass_percent: data.total_doses > 0 ? parseFloat((data.bypassed_doses * 100 / data.total_doses).toFixed(2)) : 0
        }))
        .sort((a, b) => b.bypass_percent - a.bypass_percent);

    res.json(locationData);
});

// API: Get locations list
app.get('/api/locations', (req, res) => {
    const locations = [...new Set(complianceData.map(d => d.location))].sort();
    res.json(locations);
});

// API: Get systems list
app.get('/api/systems', (req, res) => {
    const systems = [...new Set(complianceData.map(d => d.system))].sort();
    const allSystems = new Set([...systems, 'DoseEdge', 'Pyxis ES', 'Epic', 'BD Logistics', 'Pyxis Dispensing']);
    res.json([...allSystems].sort());
});

// API: Get combined location summary (aggregates across systems)
app.get('/api/locations/summary', (req, res) => {
    const { startDate, endDate } = req.query;
    let filtered = complianceData;

    if (startDate) filtered = filtered.filter(d => d.date >= startDate);
    if (endDate) filtered = filtered.filter(d => d.date <= endDate);

    // Group by canonical location
    const byLocation = {};
    filtered.forEach(d => {
        const loc = d.location;
        if (!byLocation[loc]) {
            byLocation[loc] = {
                location: loc,
                systems: new Set(),
                total_doses: 0,
                bypassed_doses: 0,
                dates: new Set()
            };
        }
        byLocation[loc].systems.add(d.system);
        byLocation[loc].total_doses += d.total_doses || 0;
        byLocation[loc].bypassed_doses += d.bypassed_doses || 0;
        byLocation[loc].dates.add(d.date);
    });

    const result = Object.values(byLocation).map(loc => ({
        location: loc.location,
        systems: [...loc.systems].sort(),
        total_doses: loc.total_doses,
        bypassed_doses: loc.bypassed_doses,
        bypass_percent: loc.total_doses > 0 ? parseFloat((loc.bypassed_doses * 100 / loc.total_doses).toFixed(2)) : 0,
        days_reported: loc.dates.size
    })).sort((a, b) => b.total_doses - a.total_doses);

    res.json(result);
});

// Helper to format hour
function formatHour(hour) {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    if (hour < 12) return `${hour} AM`;
    return `${hour - 12} PM`;
}

// API: Upload Excel file (DoseEdge format)
app.post('/api/upload', upload.fields([
    { name: 'totalDosesFile', maxCount: 1 },
    { name: 'bypassFile', maxCount: 1 }
]), (req, res) => {
    try {
        const { system = 'DoseEdge' } = req.body;
        const results = { added: 0, updated: 0, errors: [], debug: [] };

        // Parse total doses file
        let totalDosesData = {};
        let hourlyDosesData = {};

        if (req.files['totalDosesFile']) {
            const file = req.files['totalDosesFile'][0];
            const workbook = XLSX.readFile(file.path);
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const rawData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

            let currentLocation = null;
            let totalColumnIndex = -1;
            let hourColumns = [];

            for (let i = 0; i < rawData.length; i++) {
                const row = rawData[i];
                if (!row || row.length === 0) continue;

                const firstCell = String(row[0] || '').trim();

                if (firstCell.startsWith('Report Name:') || firstCell.startsWith('Description:') ||
                    firstCell === '' || firstCell.startsWith('Report Parameters')) continue;

                // Location header row
                if (firstCell && !firstCell.includes('EntryDate') &&
                    (firstCell.toLowerCase().includes('pharmacy') || firstCell.toLowerCase().includes('cchmc') ||
                     firstCell.toLowerCase().includes('hospital')) &&
                    (row.length === 1 || !row[1] || row[1] === '')) {
                    currentLocation = firstCell;
                    continue;
                }

                // Header row with EntryDate and hours
                if (firstCell === 'EntryDate' || firstCell.toLowerCase() === 'entrydate') {
                    hourColumns = [];
                    for (let j = 1; j < row.length; j++) {
                        const val = row[j];
                        if (typeof val === 'number' && val >= 0 && val < 1) {
                            const hour = Math.round(val * 24) % 24;
                            hourColumns.push({ index: j, hour });
                        } else if (String(val).toUpperCase() === 'TOTAL') {
                            totalColumnIndex = j;
                        }
                    }
                    continue;
                }

                // Data row
                if (currentLocation && totalColumnIndex >= 0) {
                    const dateValue = row[0];
                    const totalValue = row[totalColumnIndex];

                    if (typeof dateValue === 'number' && dateValue > 40000 && dateValue < 60000) {
                        const date = excelDateToISO(dateValue);
                        const total = parseInt(totalValue) || 0;

                        if (date && total > 0) {
                            const canonicalLoc = getCanonicalLocation(currentLocation);
                            const key = `${date}|${canonicalLoc}`;
                            if (!totalDosesData[key]) {
                                totalDosesData[key] = { date, location: canonicalLoc, total: 0 };
                            }
                            totalDosesData[key].total += total;

                            // Extract hourly data
                            if (!hourlyDosesData[key]) {
                                hourlyDosesData[key] = { date, location: canonicalLoc, hourly: {} };
                            }
                            hourColumns.forEach(({ index, hour }) => {
                                const hourVal = parseInt(row[index]) || 0;
                                if (!hourlyDosesData[key].hourly[hour]) hourlyDosesData[key].hourly[hour] = 0;
                                hourlyDosesData[key].hourly[hour] += hourVal;
                            });
                        }
                    }
                }
            }
            fs.unlinkSync(file.path);
            results.debug.push(`Parsed ${Object.keys(totalDosesData).length} total dose records`);
        }

        // Parse bypass file with hourly data
        let bypassData = {};
        let hourlyBypassData = {};
        let bypassDateRange = null;

        if (req.files['bypassFile']) {
            const file = req.files['bypassFile'][0];
            const workbook = XLSX.readFile(file.path);
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const rawData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

            let totalColumnIndex = -1;
            let hourColumns = [];

            for (let i = 0; i < rawData.length; i++) {
                const row = rawData[i];
                if (!row || row.length === 0) continue;

                const firstCell = String(row[0] || '').trim();

                // Date range
                if (firstCell.toLowerCase().includes('date from')) {
                    const dateMatch = firstCell.match(/(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})/);
                    if (dateMatch) {
                        bypassDateRange = { start: dateMatch[1], end: dateMatch[2] };
                        results.debug.push(`Bypass date range: ${bypassDateRange.start} to ${bypassDateRange.end}`);
                    }
                    continue;
                }

                if (firstCell.startsWith('Report Name:') || firstCell.startsWith('Description:') ||
                    firstCell === '' || firstCell.startsWith('Report Parameters')) continue;

                // Header row
                if (firstCell === 'Location' || firstCell.toLowerCase() === 'location') {
                    hourColumns = [];
                    for (let j = 1; j < row.length; j++) {
                        const val = row[j];
                        if (typeof val === 'number' && val >= 0 && val < 1) {
                            const hour = Math.round(val * 24) % 24;
                            hourColumns.push({ index: j, hour });
                        } else if (String(val).toUpperCase() === 'TOTAL') {
                            totalColumnIndex = j;
                        }
                    }
                    results.debug.push(`Found ${hourColumns.length} hour columns in bypass file`);
                    continue;
                }

                // Data row
                if (totalColumnIndex >= 0 && firstCell && !firstCell.startsWith('Report') && firstCell !== 'Location') {
                    const location = firstCell;
                    const bypassCount = parseInt(row[totalColumnIndex]) || 0;
                    // Use canonical location name to match totalDosesData
                    const canonicalLocation = getCanonicalLocation(location);
                    const normalizedLocation = normalizeLocationName(canonicalLocation);

                    if (!bypassData[normalizedLocation]) {
                        bypassData[normalizedLocation] = { location: canonicalLocation, originalLocation: location, bypassed: 0 };
                    }
                    bypassData[normalizedLocation].bypassed += bypassCount;

                    // Extract hourly bypass data
                    if (!hourlyBypassData[normalizedLocation]) {
                        hourlyBypassData[normalizedLocation] = { location: canonicalLocation, hourly: {} };
                    }
                    hourColumns.forEach(({ index, hour }) => {
                        const hourVal = parseInt(row[index]) || 0;
                        if (!hourlyBypassData[normalizedLocation].hourly[hour]) {
                            hourlyBypassData[normalizedLocation].hourly[hour] = 0;
                        }
                        hourlyBypassData[normalizedLocation].hourly[hour] += hourVal;
                    });
                }
            }
            fs.unlinkSync(file.path);
            results.debug.push(`Parsed ${Object.keys(bypassData).length} bypass records`);
            results.debug.push(`Parsed ${Object.keys(hourlyBypassData).length} hourly bypass records`);
        }

        // Combine data
        const threshold = parseFloat(settings.bypass_threshold || '5');
        const datesByLocation = {};

        Object.values(totalDosesData).forEach(d => {
            const normLoc = normalizeLocationName(d.location);
            if (!datesByLocation[normLoc]) datesByLocation[normLoc] = [];
            datesByLocation[normLoc].push(d);
        });

        // Distribute bypass across dates
        Object.entries(bypassData).forEach(([normLocation, bypassInfo]) => {
            const matchingTotals = datesByLocation[normLocation] || [];

            if (matchingTotals.length > 0) {
                const totalAllDays = matchingTotals.reduce((sum, d) => sum + d.total, 0);
                matchingTotals.forEach(totalInfo => {
                    const proportion = totalAllDays > 0 ? totalInfo.total / totalAllDays : 1 / matchingTotals.length;
                    const bypassedForDay = Math.round(bypassInfo.bypassed * proportion);
                    const key = `${totalInfo.date}|${totalInfo.location}`;
                    if (totalDosesData[key]) {
                        totalDosesData[key].bypassed = bypassedForDay;
                    }
                });
            }
        });

        // Save compliance data
        Object.values(totalDosesData).forEach(data => {
            const { date, location, total, bypassed = 0 } = data;

            if (total > 0 || bypassed > 0) {
                const existingIndex = complianceData.findIndex(
                    d => d.date === date && normalizeLocationName(d.location) === normalizeLocationName(location) && d.system === system
                );

                const record = {
                    id: existingIndex >= 0 ? complianceData[existingIndex].id : generateId(),
                    date, location, system,
                    total_doses: total,
                    bypassed_doses: bypassed,
                    created_at: existingIndex >= 0 ? complianceData[existingIndex].created_at : new Date().toISOString()
                };

                if (existingIndex >= 0) {
                    complianceData[existingIndex] = record;
                    results.updated++;
                } else {
                    complianceData.push(record);
                    results.added++;
                }

                // Check for alert
                const bypassPercent = total > 0 ? (bypassed * 100.0 / total) : 0;
                if (bypassPercent > threshold) {
                    alerts.push({
                        id: generateId(), date, location, system,
                        bypass_percent: parseFloat(bypassPercent.toFixed(2)),
                        threshold, acknowledged: false,
                        created_at: new Date().toISOString()
                    });
                }
            }
        });

        // Save hourly data - aggregate by location
        Object.entries(hourlyBypassData).forEach(([normLoc, bypassInfo]) => {
            const existingIndex = hourlyData.findIndex(
                h => normalizeLocationName(h.location) === normLoc && h.system === system
            );

            // Aggregate hourly doses across all dates for this location
            const hourlyDoses = {};
            Object.values(hourlyDosesData).forEach(d => {
                if (normalizeLocationName(d.location) === normLoc) {
                    Object.entries(d.hourly).forEach(([hour, count]) => {
                        if (!hourlyDoses[hour]) hourlyDoses[hour] = 0;
                        hourlyDoses[hour] += count;
                    });
                }
            });

            const record = {
                id: existingIndex >= 0 ? hourlyData[existingIndex].id : generateId(),
                location: bypassInfo.location,
                system,
                hourly_bypasses: bypassInfo.hourly,
                hourly_doses: hourlyDoses,
                updated_at: new Date().toISOString()
            };

            results.debug.push(`Saving hourly for ${bypassInfo.location}: ${JSON.stringify(bypassInfo.hourly)}`);

            if (existingIndex >= 0) {
                hourlyData[existingIndex] = record;
            } else {
                hourlyData.push(record);
            }
        });

        saveData(dataFile, complianceData);
        saveData(hourlyFile, hourlyData);
        saveData(alertsFile, alerts);

        console.log('Upload results:', results);
        res.json({ success: true, results });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// API: Upload Epic Oral Syringe data (Slicer Dicer format)
app.post('/api/upload/epic', upload.single('epicFile'), (req, res) => {
    try {
        const results = { added: 0, updated: 0, errors: [], debug: [] };

        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No file uploaded' });
        }

        const workbook = XLSX.readFile(req.file.path);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rawData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        results.debug.push(`Found ${rawData.length} rows in Epic file`);

        // Find the header row (contains "Order ID" or "Prepared Date")
        let headerRowIndex = -1;
        let prepCompletedColIndex = -1;
        let preparedDateColIndex = -1;
        let locationColIndex = -1;
        let pharmacyColIndex = -1;

        for (let i = 0; i < Math.min(20, rawData.length); i++) {
            const row = rawData[i];
            if (!row) continue;

            for (let j = 0; j < row.length; j++) {
                const cell = String(row[j] || '').toLowerCase();
                if (cell.includes('order id') || cell === 'order id') {
                    headerRowIndex = i;
                }
                if (cell.includes('slices by dispense preparation') || cell.includes('dispense preparation completed')) {
                    prepCompletedColIndex = j;
                }
                if (cell.includes('prepared date') || cell === 'prepared date & time') {
                    preparedDateColIndex = j;
                }
                if (cell === 'location') {
                    locationColIndex = j;
                }
                if (cell === 'pharmacy') {
                    pharmacyColIndex = j;
                }
            }
            if (headerRowIndex >= 0) break;
        }

        results.debug.push(`Header row: ${headerRowIndex}, Prep col: ${prepCompletedColIndex}, Date col: ${preparedDateColIndex}`);

        if (headerRowIndex < 0 || prepCompletedColIndex < 0) {
            // Try alternative: maybe it's already aggregated data
            fs.unlinkSync(req.file.path);
            return res.status(400).json({
                success: false,
                error: 'Could not find required columns. Need "Slices by Dispense Preparation Completed?" column.'
            });
        }

        // Parse data rows
        // Group by date and location, count completed vs not completed
        const dataByDateLocation = {};
        const epicHourlyData = {};

        for (let i = headerRowIndex + 1; i < rawData.length; i++) {
            const row = rawData[i];
            if (!row || row.length === 0) continue;

            const prepStatus = String(row[prepCompletedColIndex] || '').trim();
            const preparedDateVal = row[preparedDateColIndex];
            const location = row[locationColIndex] || 'Unknown';
            const pharmacy = row[pharmacyColIndex] || 'Unknown';

            // Skip header-like rows
            if (prepStatus === 'Slices by Dispense Preparation Completed?') continue;

            // Parse date (Excel serial number with time)
            // For "Not completed" rows, Prepared Date may be empty - use Ready for Dispense date instead
            let date = null;
            let hour = null;
            let dateVal = preparedDateVal;

            // If prepared date is empty/undefined, try Ready for Dispense column (index 5)
            if (!dateVal || (typeof dateVal !== 'number')) {
                dateVal = row[5]; // Ready for Dispense for Date & Time
            }

            if (typeof dateVal === 'number' && dateVal > 40000) {
                date = excelDateToISO(Math.floor(dateVal));
                // Extract hour from decimal part
                const timePart = dateVal - Math.floor(dateVal);
                hour = Math.floor(timePart * 24);
            }

            if (!date) continue;

            // Determine if completed or not
            // "Dispense Preparation Completed?" = Yes (scanned)
            // "Not Dispense Preparation Completed?" = No (bypassed)
            const isCompleted = prepStatus === 'Dispense Preparation Completed?';
            const isBypassed = prepStatus === 'Not Dispense Preparation Completed?';

            if (!isCompleted && !isBypassed) continue;

            // Skip non-pharmacy data:
            // - PYXIS locations are nurse dispensing from cabinets (different workflow)
            // - SwissLog Robot is automated robot
            // Note: CCM LOGISTICS is kept as user wants that data
            const pharmacyUpper = pharmacy.toUpperCase();
            if (pharmacyUpper.includes('PYXIS') ||
                pharmacyUpper.includes('SWISSLOG')) {
                continue; // Skip non-pharmacy prep data
            }

            const systemType = 'Epic';

            // Use canonical location name
            const canonicalLocation = getCanonicalLocation(pharmacy);

            // Group by date and location
            const key = `${date}|${canonicalLocation}|${systemType}`;
            if (!dataByDateLocation[key]) {
                dataByDateLocation[key] = {
                    date,
                    location: canonicalLocation,
                    system: systemType,
                    total: 0,
                    bypassed: 0,
                    hourly_total: {},
                    hourly_bypassed: {}
                };
            }

            dataByDateLocation[key].total++;
            if (isBypassed) {
                dataByDateLocation[key].bypassed++;
            }

            // Track hourly data
            if (hour !== null) {
                if (!dataByDateLocation[key].hourly_total[hour]) {
                    dataByDateLocation[key].hourly_total[hour] = 0;
                }
                dataByDateLocation[key].hourly_total[hour]++;

                if (isBypassed) {
                    if (!dataByDateLocation[key].hourly_bypassed[hour]) {
                        dataByDateLocation[key].hourly_bypassed[hour] = 0;
                    }
                    dataByDateLocation[key].hourly_bypassed[hour]++;
                }
            }
        }

        results.debug.push(`Parsed ${Object.keys(dataByDateLocation).length} date/location combinations`);

        // Save compliance data
        const threshold = parseFloat(settings.bypass_threshold || '5');

        Object.values(dataByDateLocation).forEach(data => {
            const { date, location, system, total, bypassed } = data;

            const existingIndex = complianceData.findIndex(
                d => d.date === date && d.location === location && d.system === system
            );

            const record = {
                id: existingIndex >= 0 ? complianceData[existingIndex].id : generateId(),
                date,
                location,
                system,
                total_doses: total,
                bypassed_doses: bypassed,
                created_at: existingIndex >= 0 ? complianceData[existingIndex].created_at : new Date().toISOString()
            };

            if (existingIndex >= 0) {
                complianceData[existingIndex] = record;
                results.updated++;
            } else {
                complianceData.push(record);
                results.added++;
            }

            // Check for alert
            const bypassPercent = total > 0 ? (bypassed * 100.0 / total) : 0;
            if (bypassPercent > threshold) {
                alerts.push({
                    id: generateId(), date, location, system,
                    bypass_percent: parseFloat(bypassPercent.toFixed(2)),
                    threshold, acknowledged: false,
                    created_at: new Date().toISOString()
                });
            }
        });

        // Aggregate and save hourly data by location
        const hourlyByLocation = {};
        Object.values(dataByDateLocation).forEach(data => {
            const loc = data.location;
            if (!hourlyByLocation[loc]) {
                hourlyByLocation[loc] = { hourly_bypasses: {}, hourly_doses: {} };
            }
            Object.entries(data.hourly_total).forEach(([hour, count]) => {
                if (!hourlyByLocation[loc].hourly_doses[hour]) hourlyByLocation[loc].hourly_doses[hour] = 0;
                hourlyByLocation[loc].hourly_doses[hour] += count;
            });
            Object.entries(data.hourly_bypassed).forEach(([hour, count]) => {
                if (!hourlyByLocation[loc].hourly_bypasses[hour]) hourlyByLocation[loc].hourly_bypasses[hour] = 0;
                hourlyByLocation[loc].hourly_bypasses[hour] += count;
            });
        });

        // Save to global hourlyData array
        Object.entries(hourlyByLocation).forEach(([location, data]) => {
            // All data at this point is pharmacy prep (Pyxis/robot data was filtered out)
            const locSystem = 'Epic';

            const existingIndex = hourlyData.findIndex(
                h => h.location === location && h.system === locSystem
            );

            const record = {
                id: existingIndex >= 0 ? hourlyData[existingIndex].id : generateId(),
                location,
                system: locSystem,
                hourly_bypasses: data.hourly_bypasses,
                hourly_doses: data.hourly_doses,
                updated_at: new Date().toISOString()
            };

            if (existingIndex >= 0) {
                hourlyData[existingIndex] = record;
            } else {
                hourlyData.push(record);
            }
        });

        fs.unlinkSync(req.file.path);
        saveData(dataFile, complianceData);
        saveData(hourlyFile, hourlyData);
        saveData(alertsFile, alerts);

        // Summary for debug
        let totalDoses = 0, totalBypassed = 0;
        Object.values(dataByDateLocation).forEach(d => {
            totalDoses += d.total;
            totalBypassed += d.bypassed;
        });
        results.debug.push(`Total: ${totalDoses} doses, ${totalBypassed} bypassed (${(totalBypassed*100/totalDoses).toFixed(1)}%)`);

        res.json({ success: true, results });
    } catch (error) {
        console.error('Epic upload error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Helper functions
function excelDateToISO(serial) {
    const utcDays = Math.floor(serial - 25569);
    const utcValue = utcDays * 86400 * 1000;
    const date = new Date(utcValue);
    return date.toISOString().split('T')[0];
}

function normalizeLocationName(name) {
    if (!name) return '';
    return String(name).toUpperCase().replace(/[^A-Z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
}

// Map location names to canonical names (for combining same locations across systems)
function getCanonicalLocation(location) {
    const normalized = normalizeLocationName(location);

    // Map variations to canonical names
    const locationMap = {
        'CCHMC MAIN PHARMACY': 'Main Pharmacy',
        'MAIN PHARMACY': 'Main Pharmacy',
        'LIBERTY MAIN PHARMACY': 'Liberty Main Pharmacy',
        'LIB MAIN PHARMACY': 'Liberty Main Pharmacy',
        'ED PHARMACY': 'ED Pharmacy',
        'ED IP PHARMACY': 'ED Pharmacy',
        'HEM ONC PHARMACY': 'Hem/Onc Pharmacy',
        'OR MAIN PHARMACY': 'OR Pharmacy',
        'CRITICAL CARE PHARMACY': 'Critical Care Pharmacy'
    };

    return locationMap[normalized] || location;
}

function normalizeDate(value) {
    if (!value) return null;

    // Already ISO format
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return value;
    }

    // Excel serial date
    if (typeof value === 'number' && value > 40000 && value < 60000) {
        return excelDateToISO(value);
    }

    // Try to parse as date
    const date = new Date(value);
    if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0];
    }

    return null;
}

// API: Manual data entry
app.post('/api/compliance', (req, res) => {
    try {
        const { date, location, system = 'DoseEdge', total_doses, bypassed_doses } = req.body;

        if (!date || !location || total_doses === undefined || bypassed_doses === undefined) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const existingIndex = complianceData.findIndex(
            d => d.date === date && d.location === location && d.system === system
        );

        const record = {
            id: existingIndex >= 0 ? complianceData[existingIndex].id : generateId(),
            date, location, system,
            total_doses: parseInt(total_doses),
            bypassed_doses: parseInt(bypassed_doses),
            created_at: existingIndex >= 0 ? complianceData[existingIndex].created_at : new Date().toISOString()
        };

        if (existingIndex >= 0) {
            complianceData[existingIndex] = record;
        } else {
            complianceData.push(record);
        }

        saveData(dataFile, complianceData);

        const threshold = parseFloat(settings.bypass_threshold || '5');
        const bypassPercent = total_doses > 0 ? (bypassed_doses * 100.0 / total_doses) : 0;

        if (bypassPercent > threshold) {
            alerts.push({
                id: generateId(), date, location, system,
                bypass_percent: parseFloat(bypassPercent.toFixed(2)),
                threshold, acknowledged: false,
                created_at: new Date().toISOString()
            });
            saveData(alertsFile, alerts);
        }

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Delete data entry
app.delete('/api/compliance/:id', (req, res) => {
    try {
        const index = complianceData.findIndex(d => d.id === req.params.id);
        if (index >= 0) {
            complianceData.splice(index, 1);
            saveData(dataFile, complianceData);
        }
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Get alerts
app.get('/api/alerts', (req, res) => {
    const { unacknowledged } = req.query;
    let filtered = alerts;
    if (unacknowledged === 'true') {
        filtered = alerts.filter(a => !a.acknowledged);
    }
    filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json(filtered);
});

// API: Acknowledge alert
app.post('/api/alerts/:id/acknowledge', (req, res) => {
    try {
        const alert = alerts.find(a => a.id === req.params.id);
        if (alert) {
            alert.acknowledged = true;
            saveData(alertsFile, alerts);
        }
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Get/Update settings
app.get('/api/settings', (req, res) => {
    res.json(settings);
});

app.post('/api/settings', (req, res) => {
    try {
        Object.entries(req.body).forEach(([key, value]) => {
            settings[key] = String(value);
        });
        saveData(settingsFile, settings);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Export data to CSV
app.get('/api/export', (req, res) => {
    const data = complianceData.map(calculateFields);
    data.sort((a, b) => b.date.localeCompare(a.date));

    const headers = ['Date', 'Location', 'System', 'Total Doses', 'Bypassed Doses', 'Scanned Doses', 'Bypass %', 'Scanned %'];
    const rows = data.map(row => [
        row.date, row.location, row.system, row.total_doses,
        row.bypassed_doses, row.scanned_doses, row.bypass_percent, row.scanned_percent
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=compliance_data.csv');
    res.send(csv);
});

// Start server
app.listen(PORT, () => {
    console.log(`\n${'='.repeat(60)}`);
    console.log('  Medication Scanning Compliance Dashboard');
    console.log(`${'='.repeat(60)}`);
    console.log(`\n  Dashboard is running at: http://localhost:${PORT}`);
    console.log(`\n${'='.repeat(60)}\n`);
});
