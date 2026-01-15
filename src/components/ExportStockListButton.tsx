import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

interface StockInfo {
  symbol: string;
  name: string;
  market: string;
  industry?: string;
  listDate?: string;
}

export function ExportStockListButton() {
  const [isExporting, setIsExporting] = useState(false);

  const exportToExcel = async () => {
    setIsExporting(true);
    toast.info('正在获取股票数据，请稍候...');

    try {
      // 获取A股股票列表
      const { data, error } = await supabase.functions.invoke('market-data', {
        body: { action: 'stock_list' }
      });

      if (error || data?.code !== 0) {
        throw new Error('获取A股数据失败');
      }

      const aShareStocks: StockInfo[] = data.data || [];
      console.log(`获取到 ${aShareStocks.length} 只A股股票`);

      // 准备Excel数据
      const aShareData = aShareStocks.map((stock, index) => ({
        '序号': index + 1,
        '股票代码': stock.symbol,
        '股票名称': stock.name,
        '市场': stock.market === 'SH' ? '上海' : '深圳',
        '交易所代码': stock.market === 'SH' ? `${stock.symbol}.SH` : `${stock.symbol}.SZ`,
        '行业': stock.industry || '-',
        '上市日期': stock.listDate ? formatListDate(stock.listDate) : '-',
      }));

      // 港股示例数据（由于API限制，这里提供常见港股列表）
      const hkStocks = getHKStockList();
      const hkStockData = hkStocks.map((stock, index) => ({
        '序号': index + 1,
        '股票代码': stock.symbol,
        '股票名称': stock.name,
        '市场': '香港',
        '交易所代码': `${stock.symbol}.HK`,
        '行业': stock.industry || '-',
        '备注': stock.note || '-',
      }));

      // 创建工作簿
      const workbook = XLSX.utils.book_new();

      // 添加A股工作表
      const aShareSheet = XLSX.utils.json_to_sheet(aShareData);
      setColumnWidths(aShareSheet, [8, 12, 20, 8, 15, 15, 15]);
      XLSX.utils.book_append_sheet(workbook, aShareSheet, 'A股股票列表');

      // 添加港股工作表
      const hkSheet = XLSX.utils.json_to_sheet(hkStockData);
      setColumnWidths(hkSheet, [8, 12, 25, 8, 15, 15, 20]);
      XLSX.utils.book_append_sheet(workbook, hkSheet, '港股股票列表');

      // 添加汇总工作表
      const summaryData = [
        { '类型': 'A股', '数量': aShareStocks.length, '说明': '沪深两市全部上市股票' },
        { '类型': '港股', '数量': hkStocks.length, '说明': '常见港股（完整列表需港交所API）' },
        { '类型': '合计', '数量': aShareStocks.length + hkStocks.length, '说明': '' },
      ];
      const summarySheet = XLSX.utils.json_to_sheet(summaryData);
      setColumnWidths(summarySheet, [10, 10, 30]);
      XLSX.utils.book_append_sheet(workbook, summarySheet, '数据汇总');

      // 生成文件名（包含日期）
      const today = new Date().toISOString().split('T')[0];
      const fileName = `A股港股股票列表_${today}.xlsx`;

      // 下载文件
      XLSX.writeFile(workbook, fileName);

      toast.success(`导出成功！共导出 ${aShareStocks.length} 只A股和 ${hkStocks.length} 只港股`);
    } catch (error) {
      console.error('导出失败:', error);
      toast.error('导出失败，请稍后重试');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button 
      onClick={exportToExcel} 
      disabled={isExporting}
      variant="outline"
      className="gap-2"
    >
      {isExporting ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          导出中...
        </>
      ) : (
        <>
          <Download className="h-4 w-4" />
          导出股票列表
        </>
      )}
    </Button>
  );
}

// 格式化上市日期
function formatListDate(date: string): string {
  if (date.length === 8) {
    return `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
  }
  return date;
}

// 设置列宽
function setColumnWidths(sheet: XLSX.WorkSheet, widths: number[]) {
  sheet['!cols'] = widths.map(w => ({ wch: w }));
}

// 港股常见股票列表（由于没有完整的港股API，这里提供常见港股）
function getHKStockList() {
  return [
    { symbol: '00700', name: '腾讯控股', industry: '互联网', note: '恒生指数成分股' },
    { symbol: '09988', name: '阿里巴巴-SW', industry: '电子商务', note: '恒生指数成分股' },
    { symbol: '03690', name: '美团-W', industry: '本地生活服务', note: '恒生指数成分股' },
    { symbol: '09618', name: '京东集团-SW', industry: '电子商务', note: '恒生科技指数成分股' },
    { symbol: '01810', name: '小米集团-W', industry: '消费电子', note: '恒生指数成分股' },
    { symbol: '09888', name: '百度集团-SW', industry: '互联网', note: '恒生科技指数成分股' },
    { symbol: '00939', name: '建设银行', industry: '银行', note: 'H股' },
    { symbol: '01398', name: '工商银行', industry: '银行', note: 'H股' },
    { symbol: '03988', name: '中国银行', industry: '银行', note: 'H股' },
    { symbol: '00941', name: '中国移动', industry: '电信', note: '恒生指数成分股' },
    { symbol: '00388', name: '香港交易所', industry: '金融服务', note: '恒生指数成分股' },
    { symbol: '02318', name: '中国平安', industry: '保险', note: 'H股' },
    { symbol: '00883', name: '中国海洋石油', industry: '能源', note: '恒生指数成分股' },
    { symbol: '00005', name: '汇丰控股', industry: '银行', note: '恒生指数成分股' },
    { symbol: '00027', name: '银河娱乐', industry: '博彩娱乐', note: '恒生指数成分股' },
    { symbol: '01299', name: '友邦保险', industry: '保险', note: '恒生指数成分股' },
    { symbol: '02020', name: '安踏体育', industry: '体育用品', note: '恒生指数成分股' },
    { symbol: '00016', name: '新鸿基地产', industry: '房地产', note: '恒生指数成分股' },
    { symbol: '00001', name: '长和', industry: '综合企业', note: '恒生指数成分股' },
    { symbol: '00002', name: '中电控股', industry: '电力', note: '恒生指数成分股' },
    { symbol: '00003', name: '香港中华煤气', industry: '公用事业', note: '恒生指数成分股' },
    { symbol: '00011', name: '恒生银行', industry: '银行', note: '恒生指数成分股' },
    { symbol: '00012', name: '恒基地产', industry: '房地产', note: '恒生指数成分股' },
    { symbol: '00017', name: '新世界发展', industry: '房地产', note: '恒生指数成分股' },
    { symbol: '00066', name: '港铁公司', industry: '交通运输', note: '恒生指数成分股' },
    { symbol: '00101', name: '恒隆地产', industry: '房地产', note: '恒生指数成分股' },
    { symbol: '00175', name: '吉利汽车', industry: '汽车', note: '恒生指数成分股' },
    { symbol: '00241', name: '阿里健康', industry: '医疗健康', note: '恒生科技指数成分股' },
    { symbol: '00267', name: '中信股份', industry: '综合企业', note: '恒生指数成分股' },
    { symbol: '00288', name: '万洲国际', industry: '食品', note: '恒生指数成分股' },
    { symbol: '00291', name: '华润啤酒', industry: '饮料', note: '恒生指数成分股' },
    { symbol: '00386', name: '中国石油化工股份', industry: '能源', note: 'H股' },
    { symbol: '00688', name: '中国海外发展', industry: '房地产', note: '恒生指数成分股' },
    { symbol: '00762', name: '中国联通', industry: '电信', note: 'H股' },
    { symbol: '00857', name: '中国石油股份', industry: '能源', note: 'H股' },
    { symbol: '00868', name: '信义玻璃', industry: '建材', note: '恒生指数成分股' },
    { symbol: '00960', name: '龙湖集团', industry: '房地产', note: '恒生指数成分股' },
    { symbol: '00981', name: '中芯国际', industry: '半导体', note: '恒生科技指数成分股' },
    { symbol: '01024', name: '快手-W', industry: '社交媒体', note: '恒生科技指数成分股' },
    { symbol: '01038', name: '长江基建集团', industry: '基建', note: '恒生指数成分股' },
    { symbol: '01044', name: '恒安国际', industry: '日用品', note: '恒生指数成分股' },
    { symbol: '01093', name: '石药集团', industry: '医药', note: '恒生指数成分股' },
    { symbol: '01109', name: '华润置地', industry: '房地产', note: '恒生指数成分股' },
    { symbol: '01177', name: '中国生物制药', industry: '医药', note: '恒生指数成分股' },
    { symbol: '01211', name: '比亚迪股份', industry: '汽车', note: '恒生指数成分股' },
    { symbol: '01288', name: '农业银行', industry: '银行', note: 'H股' },
    { symbol: '01347', name: '华虹半导体', industry: '半导体', note: '恒生科技指数成分股' },
    { symbol: '01378', name: '中国宏桥', industry: '有色金属', note: '恒生指数成分股' },
    { symbol: '01876', name: '百威亚太', industry: '饮料', note: '恒生指数成分股' },
    { symbol: '01928', name: '金沙中国有限公司', industry: '博彩娱乐', note: '恒生指数成分股' },
    { symbol: '01997', name: '九龙仓置业', industry: '房地产', note: '恒生指数成分股' },
    { symbol: '02007', name: '碧桂园', industry: '房地产', note: '' },
    { symbol: '02013', name: '微盟集团', industry: '软件服务', note: '恒生科技指数成分股' },
    { symbol: '02015', name: '理想汽车-W', industry: '新能源汽车', note: '恒生科技指数成分股' },
    { symbol: '02269', name: '药明生物', industry: '生物科技', note: '恒生指数成分股' },
    { symbol: '02313', name: '申洲国际', industry: '纺织', note: '恒生指数成分股' },
    { symbol: '02319', name: '蒙牛乳业', industry: '乳制品', note: '恒生指数成分股' },
    { symbol: '02331', name: '李宁', industry: '体育用品', note: '恒生指数成分股' },
    { symbol: '02382', name: '舜宇光学科技', industry: '光学器件', note: '恒生指数成分股' },
    { symbol: '02388', name: '中银香港', industry: '银行', note: '恒生指数成分股' },
    { symbol: '02628', name: '中国人寿', industry: '保险', note: 'H股' },
    { symbol: '02688', name: '新奥能源', industry: '能源', note: '恒生指数成分股' },
    { symbol: '03328', name: '交通银行', industry: '银行', note: 'H股' },
    { symbol: '03333', name: '中国恒大', industry: '房地产', note: '' },
    { symbol: '03692', name: '翰森制药', industry: '医药', note: '恒生指数成分股' },
    { symbol: '03968', name: '招商银行', industry: '银行', note: 'H股' },
    { symbol: '06030', name: '中信证券', industry: '证券', note: 'H股' },
    { symbol: '06060', name: '众安在线', industry: '保险科技', note: '恒生科技指数成分股' },
    { symbol: '06098', name: '碧桂园服务', industry: '物业服务', note: '恒生指数成分股' },
    { symbol: '06618', name: '京东健康', industry: '医疗健康', note: '恒生科技指数成分股' },
    { symbol: '06690', name: '海尔智家', industry: '家电', note: 'H股' },
    { symbol: '06862', name: '海底捞', industry: '餐饮', note: '恒生指数成分股' },
    { symbol: '09626', name: '哔哩哔哩-SW', industry: '视频平台', note: '恒生科技指数成分股' },
    { symbol: '09633', name: '农夫山泉', industry: '饮料', note: '恒生指数成分股' },
    { symbol: '09666', name: '新东方在线', industry: '教育', note: '恒生科技指数成分股' },
    { symbol: '09868', name: '小鹏汽车-W', industry: '新能源汽车', note: '恒生科技指数成分股' },
    { symbol: '09961', name: '携程集团-S', industry: '在线旅游', note: '恒生科技指数成分股' },
    { symbol: '09969', name: '网易-S', industry: '游戏', note: '恒生科技指数成分股' },
    { symbol: '09992', name: '泡泡玛特', industry: '潮玩', note: '恒生科技指数成分股' },
    { symbol: '09999', name: '网易-S', industry: '游戏', note: '恒生指数成分股' },
  ];
}
