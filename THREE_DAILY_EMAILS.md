# 三次每日邮件系统文档

## 概述

系统现已升级为三次每日邮件通知，替代原有的单一每日简报：

1. **早上9点邮件 (morning-brief)** - 前一日新闻摘要 + AI预测
2. **中午12点邮件 (midday-review)** - 上午行情回顾
3. **下午4点半邮件 (eod-summary)** - 全天复盘

## 邮件内容详情

### 1. 早上9点邮件 (Morning Brief)

**发送时间**: 工作日 09:00 (北京时间)

**包含内容**:
- **公司新闻**: 基于用户自选股的上市公司相关新闻
- **行业新闻**: 各行业重要资讯和研报
- **美股隔夜**: 美股市场表现及对A股的影响
- **AI预测**: 基于数据和算法的当日市场预测

**AI预测包含**:
- 整体趋势 (看涨/看跌/中性)
- 关键点位
- 关注板块
- 风险因素
- 预测摘要

### 2. 中午12点邮件 (Midday Review)

**发送时间**: 工作日 12:00 (北京时间)

**包含内容**:
- **上午市场总结**:
  - 主要指数表现 (上证、深证、创业板)
  - 市场情绪
  - 成交量概况

- **自选股表现**:
  - 价格变动
  - 涨跌幅
  - 成交量

- **涨跌幅榜**:
  - 上午涨幅榜前5
  - 上午跌幅榜前5

- **下午展望**: 基于上午数据的下午走势预测

### 3. 下午4点半邮件 (EOD Summary)

**发送时间**: 工作日 16:30 (北京时间)

**包含内容**:
- **全天市场回顾**:
  - 开盘/最高/最低/收盘
  - 成交量/成交额

- **指数表现**: 各主要指数详细数据

- **板块表现**: 各行业板块涨跌情况

- **自选股总结**: 用户自选股全天表现

- **涨跌幅榜**: 全天涨幅榜和跌幅榜前10

- **成交量分析**: 成交量变化及资金流向

- **机构动向**:
  - 大宗交易
  - 融资融券
  - 股东增减持

- **明日展望**:
  - 市场预测
  - 重要事件
  - 风险提示

## 技术架构

### Edge Functions

```
supabase/functions/
├── morning-brief/index.ts   # 早上9点邮件
├── midday-review/index.ts   # 中午12点邮件
└── eod-summary/index.ts     # 下午4点半邮件
```

### 数据类型

```typescript
// 邮件类型
type EmailNotificationType =
  | 'alert'           // 预警邮件
  | 'daily_brief'     // 每日简报 (已废弃)
  | 'breaking_news'   // 突发新闻
  | 'morning_brief'   // 早上9点邮件
  | 'midday_review'   // 中午12点邮件
  | 'eod_summary';    // 下午4点半邮件

// 邮件偏好配置
interface EmailPreferences {
  enabled: boolean;
  email: string;

  // 三次邮件配置
  morningBrief: {
    enabled: boolean;
    time: string;           // 默认 "09:00"
    timezone: string;       // 默认 "Asia/Shanghai"
    includeContent: {
      companyNews: boolean;
      industryNews: boolean;
      usMarketNews: boolean;
      aiPrediction: boolean;
    };
  };

  middayReview: {
    enabled: boolean;
    time: string;           // 默认 "12:00"
    timezone: string;       // 默认 "Asia/Shanghai"
    includeContent: {
      morningPerformance: boolean;
      watchlistTrends: boolean;
      afternoonOutlook: boolean;
    };
  };

  eodSummary: {
    enabled: boolean;
    time: string;           // 默认 "16:30"
    timezone: string;       // 默认 "Asia/Shanghai"
    includeContent: {
      fullDayRecap: boolean;
      watchlistSummary: boolean;
      topGainersLosers: boolean;
      tradingVolumeAnalysis: boolean;
      tomorrowOutlook: boolean;
    };
  };
}
```

## 部署步骤

### 1. 数据库迁移

```sql
-- 运行迁移文件
-- 文件: supabase/migrations/20250123_add_three_daily_emails.sql
```

### 2. 部署 Edge Functions

```powershell
# 使用部署脚本
.\deploy-three-emails.ps1
```

或分别部署:

```powershell
# 部署早上9点邮件
supabase functions deploy morning-brief --project-ref YOUR_PROJECT_REF

# 部署中午12点邮件
supabase functions deploy midday-review --project-ref YOUR_PROJECT_REF

# 部署下午4点半邮件
supabase functions deploy eod-summary --project-ref YOUR_PROJECT_REF
```

### 3. 配置 Cron Jobs

在 Supabase Dashboard 中配置定时任务:

#### Morning Brief
- **Cron**: `0 9 * * 1-5` (工作日早上9点)
- **环境变量**:
  - `MORNING_BRIEF_SUPABASE_URL`
  - `MORNING_BRIEF_ANON_KEY`
  - `MORNING_BRIEF_SERVICE_KEY`

#### Midday Review
- **Cron**: `0 12 * * 1-5` (工作日中午12点)
- **环境变量**:
  - `MIDDAY_REVIEW_SUPABASE_URL`
  - `MIDDAY_REVIEW_ANON_KEY`
  - `MIDDAY_REVIEW_SERVICE_KEY`

#### EOD Summary
- **Cron**: `30 16 * * 1-5` (工作日下午4点半)
- **环境变量**:
  - `EOD_SUMMARY_SUPABASE_URL`
  - `EOD_SUMMARY_ANON_KEY`
  - `EOD_SUMMARY_SERVICE_KEY`

### 4. 配置环境变量

在 Supabase Dashboard -> Edge Functions -> [Function Name] -> Environment Variables 中添加:

```
# Supabase 项目配置
MORNING_BRIEF_SUPABASE_URL=https://xxx.supabase.co
MORNING_BRIEF_ANON_KEY=your_anon_key
MORNING_BRIEF_SERVICE_KEY=your_service_role_key

MIDDAY_REVIEW_SUPABASE_URL=https://xxx.supabase.co
MIDDAY_REVIEW_ANON_KEY=your_anon_key
MIDDAY_REVIEW_SERVICE_KEY=your_service_role_key

EOD_SUMMARY_SUPABASE_URL=https://xxx.supabase.co
EOD_SUMMARY_ANON_KEY=your_anon_key
EOD_SUMMARY_SERVICE_KEY=your_service_role_key
```

## 用户设置

用户可以在应用中配置各自的邮件偏好:

### 启用/禁用各类邮件
- 总开关 (`enabled`)
- 早上9点邮件开关 (`morningBrief.enabled`)
- 中午12点邮件开关 (`middayReview.enabled`)
- 下午4点半邮件开关 (`eodSummary.enabled`)

### 自定义内容
- 选择要包含的内容类型
- 设置发送时间 (默认时间已优化)
- 设置时区 (默认 Asia/Shanghai)

### 频率限制
- 每日最大邮件数 (`maxPerDay`)
- 每小时最大邮件数 (`maxPerHour`)

## Cron 表达式参考

```
# 格式: 分 时 日 月 星期
0 9 * * 1-5     # 工作日早上9点
0 12 * * 1-5    # 工作日中午12点
30 16 * * 1-5   # 工日下午4点半
```

## API 调用示例

### 手动触发邮件发送 (用于测试)

```typescript
// 触发早上简报
const { data } = await supabase.functions.invoke('morning-brief', {
  headers: {
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`
  }
});

// 触发中午简报
const { data } = await supabase.functions.invoke('midday-review', {
  headers: {
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`
  }
});

// 触发收盘简报
const { data } = await supabase.functions.invoke('eod-summary', {
  headers: {
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`
  }
});
```

## 故障排查

### 邮件未发送

1. 检查 cron job 是否正确配置
2. 检查环境变量是否设置
3. 查看 Edge Function 日志

### 数据不准确

1. 检查 market-data Edge Function 是否正常
2. 检查自选股数据是否同步
3. 查看是否有 API 调用失败

### 性能问题

1. 用户数量较多时，邮件发送时间会较长
2. 每封邮件之间有500ms延迟，避免请求过快
3. 可以调整批次大小优化性能

## 更新日志

- **2025-01-23**: 新增三次每日邮件系统
  - 添加 morning-brief Edge Function
  - 添加 midday-review Edge Function
  - 添加 eod-summary Edge Function
  - 更新邮件类型定义
  - 更新邮件偏好配置
