const XLSX = require('xlsx');

// 读取 GPLIST.xls
console.log('Reading GPLIST.xls...');
const gplFile = 'C:\\Users\\86151\\Downloads\\GPLIST.xls';
const gplWorkbook = XLSX.readFile(gplFile);
const gplSheet = gplWorkbook.Sheets[gplWorkbook.SheetNames[0]];
const gplData = XLSX.utils.sheet_to_json(gplSheet, { header: 1 });

console.log(`GPLIST.xls has ${gplData.length} rows`);
console.log('Sample rows:', gplData.slice(0, 3));
console.log('Headers:', Object.keys(gplData[0] || {}));

// 读取 A股列表.xlsx
console.log('\nReading A股列表.xlsx...');
const aStockFile = 'C:\\Users\\86151\\Downloads\\A股列表.xlsx';
const aStockWorkbook = XLSX.readFile(aStockFile);
const aStockSheet = aStockWorkbook.Sheets[aStockWorkbook.SheetNames[0]];
const aStockData = XLSX.utils.sheet_to_json(aStockSheet, { header: 1 });

console.log(`A股列表.xlsx has ${aStockData.length} rows`);
console.log('Sample rows:', aStockData.slice(0, 3));
console.log('Headers:', Object.keys(aStockData[0] || {}));

// 合并数据
const allStocks = [...gplData, ...aStockData];
console.log(`\nTotal stocks: ${allStocks.length}`);

// 导出为 JSON 文件供后续使用
const fs = require('fs');
const outputPath = 'C:\\Users\\86151\\remix-of-portfolio-guardian\\public\\stocks-from-excel.json';
fs.writeFileSync(outputPath, JSON.stringify(allStocks, null, 2), 'utf-8');
console.log(`\nExported to: ${outputPath}`);
