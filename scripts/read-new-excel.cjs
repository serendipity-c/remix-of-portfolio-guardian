const XLSX = require('xlsx');
const fs = require('fs');

// 读取新的 A股列表.xlsx
console.log('Reading A股列表 (1).xlsx...');
const aStockFile = 'C:\\Users\\86151\\Downloads\\A股列表 (1).xlsx';
const aStockWorkbook = XLSX.readFile(aStockFile);
const aStockSheet = aStockWorkbook.Sheets[aStockWorkbook.SheetNames[0]];
const aStockData = XLSX.utils.sheet_to_json(aStockSheet);

console.log(`A股列表 (1).xlsx has ${aStockData.length} rows`);
console.log('Sample rows:', aStockData.slice(0, 3));

// 解析数据
const stocks = [];

aStockData.forEach(row => {
  // 股票代码可能是数字或字符串
  let code = row['股票代码'] || row['代码'];
  let name = row['股票名称'] || row['名称'];
  let market = row['市场'];
  let industry = row['行业'];
  let listDate = row['上市日期'];

  // 转换代码为6位字符串
  if (typeof code === 'number') {
    code = code.toString().padStart(6, '0');
  }

  if (code && name) {
    // 标准化市场名称
    if (market) {
      if (market.includes('上海') || market === '沪市') {
        market = '沪市主板';
      } else if (market.includes('深圳') || market === '深市') {
        if (code.startsWith('002')) {
          market = '中小板';
        } else if (code.startsWith('300') || code.startsWith('688')) {
          market = '创业板';
        } else {
          market = '深市主板';
        }
      }
    } else {
      // 根据代码判断市场
      if (code.startsWith('6') || code.startsWith('9')) {
        market = '沪市主板';
      } else if (code.startsWith('002')) {
        market = '中小板';
      } else if (code.startsWith('300') || code.startsWith('688')) {
        market = '创业板';
      } else {
        market = '深市主板';
      }
    }

    stocks.push({
      symbol: code,
      name: name,
      market: market,
      industry: industry || '',
      listDate: listDate ? listDate.toString() : ''
    });
  }
});

console.log(`\n解析出 ${stocks.length} 支股票`);

// 按市场统计
const marketCount = {};
stocks.forEach(s => {
  marketCount[s.market] = (marketCount[s.market] || 0) + 1;
});
console.log('按市场分布:', marketCount);

// 导出 JSON
const outputPath = 'C:\\Users\\86151\\remix-of-portfolio-guardian\\public\\stocks-complete.json';
fs.writeFileSync(outputPath, JSON.stringify(stocks, null, 2), 'utf-8');
console.log(`\n导出至: ${outputPath}`);

// 显示前 20 个股票
console.log('\n前 20 个股票:');
stocks.slice(0, 20).forEach(s => {
  console.log(`  ${s.symbol} - ${s.name} - ${s.market} - ${s.industry}`);
});

// 检查是否有重复代码
const codeSet = new Set();
const duplicates = [];
stocks.forEach(s => {
  if (codeSet.has(s.symbol)) {
    duplicates.push(s.symbol);
  }
  codeSet.add(s.symbol);
});

if (duplicates.length > 0) {
  console.log(`\n发现重复代码: ${[...new Set(duplicates)].join(', ')}`);
}
