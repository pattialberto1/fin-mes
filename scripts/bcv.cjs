// El Excel se procesa con el mismo lector que usa la importación manual.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
global.window = {};
global.XLSX = require('../app/lib/xlsx.full.min.js');
require('../app/parsers.js');
require('../app/tasas-bcv.js');
const file = 'app/bcv.json';
const rates = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { ...window.TASAS_BCV };
const today = new Date(Date.now() - 4*3600000);
const quarter = Math.floor(today.getUTCMonth()/3);
const year = today.getUTCFullYear();
function importar(y, q, local) {
  const name = '2_1_2' + 'abcd'[q] + String(y).slice(-2) + '_smc.xls';
  const url = 'https://www.bcv.org.ve/sites/default/files/EstadisticasGeneral/' + name;
  const buf = local ? fs.readFileSync(local) : execFileSync('curl', [
    '-fsSL','--proto','=https','--retry','3','--max-time','45',url
  ], {maxBuffer: 20*1024*1024});
  const data = window.Extractos.leerTasasBCV(buf);
  const entries = Object.entries(data).filter(([day, value]) => {
    const d = new Date(day);
    return Number.isFinite(value) && value > 1 && d.getUTCFullYear() === y &&
      Math.floor(d.getUTCMonth()/3) === q && d.toISOString().slice(0,10) === day;
  });
  if (!entries.length) throw Error('Sin datos válidos en ' + name);
  console.log(name, entries.length, 'fechas');
  for (const [day, value] of entries) {
    if (rates[day] && rates[day] !== value) throw Error('Revisar cambio del BCV en ' + day);
    rates[day] = value;
  }
}
if (process.argv[2]) importar(year,quarter,process.argv[2]);
else {
  if (today.getUTCMonth()%3 === 0 && today.getUTCDate() <= 7)
    importar(quarter ? year : year-1, (quarter+3)%4);
  importar(year,quarter);
}
const sorted = Object.fromEntries(Object.entries(rates).sort(([a],[b])=>a.localeCompare(b)));
fs.writeFileSync(file, JSON.stringify(sorted,null,2)+'\n');
console.log('Última fecha valor',Object.keys(sorted).at(-1));
