const data = require('./data/compliance_data.json');
const summary = {};
data.forEach(d => {
  const key = d.system + ' | ' + d.location;
  if (!summary[key]) summary[key] = {total: 0, bypassed: 0};
  summary[key].total += d.total_doses;
  summary[key].bypassed += d.bypassed_doses;
});
Object.entries(summary)
  .sort((a,b) => a[0].localeCompare(b[0]))
  .forEach(([k, v]) => {
    const rate = (v.bypassed * 100 / v.total).toFixed(1);
    console.log(k.padEnd(55) + v.total.toString().padStart(6) + ' doses  ' + rate + '% bypass');
  });
