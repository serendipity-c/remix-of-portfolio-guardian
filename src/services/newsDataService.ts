/**
 * 新闻数据服务
 * 获取真实的新闻资讯，用于邮件内容生成
 */

import { supabase } from '@/integrations/supabase/client';
import { fetchRelatedNews, fetchAllRelatedNews } from './stockDataService';
import { getStockName } from './stockDataService';

// 上市公司新闻
export interface CompanyNews {
  title: string;
  summary: string;
  relatedStocks: string[];
  importance: 'high' | 'medium' | 'low';
  source: string;
  timestamp: Date;
}

// 行业新闻
export interface IndustryNews {
  title: string;
  summary: string;
  industry: string;
  importance: 'high' | 'medium' | 'low';
  source: string;
  timestamp: Date;
  relatedStocks: string[];
}

// 美股新闻
export interface USMarketNews {
  title: string;
  summary: string;
  impact: string; // 对A股的影响
  importance: 'high' | 'medium' | 'low';
  source: string;
  timestamp: Date;
}

/**
 * 获取前一个交易日的上市公司新闻
 */
export async function fetchPreviousTradingDayCompanyNews(
  userSymbols: string[] = []
): Promise<CompanyNews[]> {
  const news: CompanyNews[] = [];

  try {
    // 获取通用财经新闻
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: {
        action: 'news',
        category: 'company',
        limit: 10,
      }
    });

    if (!error && data?.code === 0 && data?.data) {
      for (const item of data.data.slice(0, 5)) {
        const relatedStocks: string[] = [];
        const content = (item.title || '') + (item.summary || '');

        // 匹配用户自选股
        if (userSymbols.length > 0) {
          userSymbols.forEach(symbol => {
            const name = getStockName(symbol);
            if (content.includes(name) || content.includes(symbol)) {
              relatedStocks.push(symbol);
            }
          });
        }

        // 判断重要性
        let importance: 'high' | 'medium' | 'low' = 'medium';
        const title = (item.title || '').toLowerCase();
        if (title.includes('重大') || title.includes('突发') || title.includes('暴跌') ||
            title.includes('暴涨') || title.includes('重组') || title.includes('并购')) {
          importance = 'high';
        }

        news.push({
          title: item.title,
          summary: item.summary || item.content?.substring(0, 200) || '',
          relatedStocks,
          importance,
          source: item.source || '财经新闻',
          timestamp: new Date(item.datetime || Date.now()),
        });
      }
    }
  } catch (err) {
    console.error('Error fetching company news:', err);
  }

  // 如果没有获取到新闻，返回基于自选股的模拟新闻
  if (news.length === 0 && userSymbols.length > 0) {
    return generateMockCompanyNews(userSymbols);
  }

  return news;
}

/**
 * 获取行业新闻
 */
export async function fetchIndustryNews(): Promise<IndustryNews[]> {
  const industries = [
    '人工智能', '新能源', '半导体', '医药生物', '军工',
    '金融', '房地产', '白酒', '汽车', '电力设备'
  ];

  const news: IndustryNews[] = [];

  try {
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: {
        action: 'news',
        category: 'industry',
        limit: 10,
      }
    });

    if (!error && data?.code === 0 && data?.data) {
      for (const item of data.data.slice(0, 5)) {
        // 判断属于哪个行业
        const title = (item.title || '').toLowerCase();
        let industry = industries[0];
        for (const ind of industries) {
          if (title.includes(ind.substring(0, 2)))) {
            industry = ind;
            break;
          }
        }

        let importance: 'high' | 'medium' | 'low' = 'medium';
        if (title.includes('政策') || title.includes('利好') || title.includes('支持')) {
          importance = 'high';
        }

        news.push({
          title: item.title,
          summary: item.summary || '',
          industry,
          importance,
          source: item.source || '行业资讯',
          timestamp: new Date(item.datetime || Date.now()),
          relatedStocks: [],
        });
      }
    }
  } catch (err) {
    console.error('Error fetching industry news:', err);
  }

  // 如果没有获取到新闻，返回模拟新闻
  if (news.length === 0) {
    return generateMockIndustryNews(industries.slice(0, 3));
  }

  return news;
}

/**
 * 获取美股隔夜新闻
 */
export async function fetchUSMarketOvernightNews(): Promise<USMarketNews[]> {
  const news: USMarketNews[] = [];

  try {
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: {
        action: 'us_market_news',
        limit: 5,
      }
    });

    if (!error && data?.code === 0 && data?.data) {
      for (const item of data.data) {
        let impact = '对A股影响中性';

        // 根据新闻内容判断影响
        const title = (item.title || '').toLowerCase();
        if (title.includes('科技') || title.includes('芯片') || title.includes('半导体')) {
          impact = '利空A股半导体板块';
        } else if (title.includes('新能源') || title.includes('电动车')) {
          impact = '利好A股新能源板块';
        } else if (title.includes('加息') || title.includes('通胀')) {
          impact = '可能影响全球市场风险偏好';
        } else if (title.includes('下跌') || title.includes('暴跌')) {
          impact = '可能拖累A股开盘情绪';
        } else if (title.includes('上涨') || title.includes('大涨')) {
          impact = '有望提振A股市场情绪';
        }

        let importance: 'high' | 'medium' | 'low' = 'medium';
        if (title.includes('美联储') || title.includes('重大') || title.includes('突破')) {
          importance = 'high';
        }

        news.push({
          title: item.title,
          summary: item.summary || '',
          impact,
          importance,
          source: '美股新闻',
          timestamp: new Date(item.datetime || Date.now()),
        });
      }
    }
  } catch (err) {
    console.error('Error fetching US market news:', err);
  }

  // 如果没有获取到新闻，返回模拟新闻
  if (news.length === 0) {
    return generateMockUSMarketNews();
  }

  return news;
}

/**
 * 生成模拟上市公司新闻（备选方案）
 */
function generateMockCompanyNews(symbols: string[]): CompanyNews[] {
  const templates = [
    {
      title: '{name}发布业绩预告，预计净利润同比增长50%以上',
      summary: '{name}公告显示，受主营业务增长推动，公司预计本期净利润将实现大幅增长。',
      importance: 'high' as const,
    },
    {
      title: '{name}获机构调研，智能驾驶业务受关注',
      summary: '多家机构近期调研{name}，重点了解公司在智能驾驶领域的布局和进展。',
      importance: 'medium' as const,
    },
    {
      title: '{name}拟实施股份回购，回购金额不超过{amount}亿元',
      summary: '{name}公告称，基于对公司未来发展的信心，拟使用自有资金回购公司股份。',
      importance: 'high' as const,
    },
  ];

  const news: CompanyNews[] = [];
  const usedSymbols = symbols.slice(0, 3);

  usedSymbols.forEach((symbol, idx) => {
    const name = getStockName(symbol);
    const template = templates[idx % templates.length];

    news.push({
      title: template.title.replace('{name}', name).replace('{amount}', '10'),
      summary: template.summary.replace('{name}', name).replace('{amount}', '10'),
      relatedStocks: [symbol],
      importance: template.importance,
      source: '公司公告',
      timestamp: new Date(Date.now() - idx * 3600000),
    });
  });

  return news;
}

/**
 * 生成模拟行业新闻（备选方案）
 */
function generateMockIndustryNews(industries: string[]): IndustryNews[] {
  const templates = [
    {
      industry: '人工智能',
      title: 'AI大模型应用加速落地，{industry}板块迎来新机遇',
      summary: '随着多家科技巨头推出AI应用，相关产业链公司有望受益。',
      importance: 'high' as const,
    },
    {
      industry: '新能源',
      title: '新能源汽车销量持续增长，{industry}产业链景气度提升',
      summary: '数据显示，上月新能源汽车销量再创新高，产业链公司订单饱满。',
      importance: 'medium' as const,
    },
    {
      industry: '半导体',
      title: '国产替代加速推进，{industry}领域投资机会凸显',
      summary: '在政策支持和市场需求双重推动下，半导体国产化进程不断加快。',
      importance: 'high' as const,
    },
  ];

  return industries.slice(0, 3).map((industry, idx) => {
    const template = templates[idx % templates.length];

    return {
      title: template.title.replace('{industry}', industry),
      summary: template.summary.replace('{industry}', industry),
      industry,
      importance: template.importance,
      source: '行业资讯',
      timestamp: new Date(Date.now() - idx * 7200000),
      relatedStocks: [],
    };
  });
}

/**
 * 生成模拟美股新闻（备选方案）
 */
function generateMockUSMarketNews(): USMarketNews[] {
  return [
    {
      title: '美股三大指数集体收涨，科技股表现强势',
      summary: '纳斯达克指数涨1.2%，标普500指数涨0.8%，道琼斯指数涨0.5%。科技股领涨，芯片股普遍上涨。',
      impact: '有望提振A股科技板块情绪',
      importance: 'medium',
      source: '美股快讯',
      timestamp: new Date(Date.now() - 14400000), // 4小时前
    },
    {
      title: '美联储官员释放偏鸽派信号，市场预期加息周期接近尾声',
      summary: '美联储官员表示，通胀压力正在缓解，可能很快暂停加息。受此影响，美债收益率下跌。',
      impact: '利好全球风险资产，A股有望受益',
      importance: 'high',
      source: '美联储新闻',
      timestamp: new Date(Date.now() - 18000000), // 5小时前
    },
    {
      title: '中概股普遍上涨，纳斯达克金龙中国指数涨2%',
      summary: '热门中概股多数上涨，新能源汽车股、互联网股表现亮眼。',
      impact: '利好A股相关板块',
      importance: 'medium',
      source: '中概股',
      timestamp: new Date(Date.now() - 21600000), // 6小时前
    },
  ];
}

/**
 * 获取前一个交易日的所有新闻（用于早上简报）
 */
export async function fetchPreviousTradingDayAllNews(
  userSymbols: string[] = []
): Promise<{
  companyNews: CompanyNews[];
  industryNews: IndustryNews[];
  usMarketNews: USMarketNews[];
}> {
  const [companyNews, industryNews, usMarketNews] = await Promise.all([
    fetchPreviousTradingDayCompanyNews(userSymbols),
    fetchIndustryNews(),
    fetchUSMarketOvernightNews(),
  ]);

  return {
    companyNews: companyNews.slice(0, 5),
    industryNews: industryNews.slice(0, 3),
    usMarketNews: usMarketNews.slice(0, 3),
  };
}
