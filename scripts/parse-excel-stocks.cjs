const XLSX = require('xlsx');
const fs = require('fs');

// 读取 GPLIST.xls
console.log('Reading GPLIST.xls...');
const gplFile = 'C:\\Users\\86151\\Downloads\\GPLIST.xls';
const gplWorkbook = XLSX.readFile(gplFile);
const gplSheet = gplWorkbook.Sheets[gplWorkbook.SheetNames[0]];
const gplData = XLSX.utils.sheet_to_json(gplSheet, { header: 1 });

console.log(`GPLIST.xls has ${gplData.length} rows (excluding header)`);

// 读取 A股列表.xlsx
console.log('\nReading A股列表.xlsx...');
const aStockFile = 'C:\\Users\\86151\\Downloads\\A股列表.xlsx';
const aStockWorkbook = XLSX.readFile(aStockFile);
const aStockSheet = aStockWorkbook.Sheets[aStockWorkbook.SheetNames[0]];
const aStockData = XLSX.utils.sheet_to_json(aStockSheet, { header: 1 });

console.log(`A股列表.xlsx has ${aStockData.length} rows (excluding header)`);

// 解析 GPLIST.xls 数据
const gplStocks = [];
for (let i = 1; i < gplData.length; i++) {
  const row = gplData[i];
  const code = row[0]; // A股代码
  const name = row[2]; // 证券简称

  if (code && code !== '-' && code.length === 6) {
    gplStocks.push({
      code,
      name,
      source: 'GPLIST'
    });
  }
}

// 解析 A股列表.xlsx 数据
const aListStocks = [];
for (let i = 1; i < aStockData.length; i++) {
  const row = aStockData[i];
  const code = row[4]; // A股代码
  const name = row[5]; // A股简称
  const company = row[1]; // 公司全称
  const industry = row[18]; // 所属行业

  if (code && code.length === 6) {
    aListStocks.push({
      code,
      name,
      company,
      industry,
      source: 'A股列表'
    });
  }
}

console.log(`\nGPLIST: ${gplStocks.length} valid stocks`);
console.log(`A股列表: ${aListStocks.length} valid stocks`);

// 合并并去重
const stockMap = new Map();

// 先添加 GPLIST 的数据
gplStocks.forEach(stock => {
  stockMap.set(stock.code, stock);
});

// 添加 A股列表的数据（如果不存在）
aListStocks.forEach(stock => {
  if (!stockMap.has(stock.code)) {
    stockMap.set(stock.code, stock);
  } else {
    // 如果已存在，使用更完整的信息
    const existing = stockMap.get(stock.code);
    if (!existing.company || (stock.company && stock.company.length > existing.company.length)) {
      stockMap.set(stock.code, stock);
    }
  }
});

// 转换为目标格式
const stocks = [];
stockMap.forEach((stock, code) => {
  // 确定市场
  let market = '深市主板';
  if (code.startsWith('6') || code.startsWith('9')) {
    market = '沪市主板';
  } else if (code.startsWith('002')) {
    market = '中小板';
  } else if (code.startsWith('300') || code.startsWith('688')) {
    market = '创业板';
  }

  stocks.push({
    symbol: code,
    name: stock.name || company,
    market: market,
    industry: stock.industry || '',
    listDate: stock.listDate || ''
  });
});

console.log(`\nTotal unique stocks: ${stocks.length}`);

// 按市场统计
const marketCount = {};
stocks.forEach(s => {
  marketCount[s.market] = (marketCount[s.market] || 0) + 1;
});
console.log('\nBy market:', marketCount);

// 导出 JSON
const outputPath = 'C:\\Users\\86151\\remix-of-portfolio-guardian\\public\\stocks-merged.json';
fs.writeFileSync(outputPath, JSON.stringify(stocks, null, 2), 'utf-8');
console.log(`\nExported to: ${outputPath}`);
