/**
 * 测试邮件发送脚本
 * 发送各种类型的测试邮件到指定邮箱
 */

const SUPABASE_URL = 'https://ayjxvejaztusajdntbkh.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_XCXJUsmHkiQTMvA1CuE6Wg_PGHMyM1J';

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function sendTestEmail(type, toEmail) {
  const templates = {
    alert: {
      to: toEmail,
      subject: '🔔 股票预警通知 - 测试邮件',
      type: 'alert',
      priority: 'high',
      data: {
        alert: {
          stockSymbol: '600519',
          stockName: '贵州茅台',
          alertType: 'price_surge',
          severity: 'critical',
          message: '价格快速上涨 5%，突破关键阻力位 ¥1850',
          currentPrice: 1856.00,
          changePercent: 5.2,
          timestamp: new Date().toISOString(),
        },
      },
    },
    dailyBrief: {
      to: toEmail,
      subject: '📊 每日市场简报 - 测试邮件',
      type: 'daily_brief',
      priority: 'normal',
      data: {
        dailyBrief: {
          date: new Date(),
          watchlistSummary: [
            {
              symbol: '600519',
              name: '贵州茅台',
              price: 1856.00,
              change: 92.00,
              changePercent: 5.22,
            },
            {
              symbol: '000858',
              name: '五粮液',
              price: 158.30,
              change: 3.20,
              changePercent: 2.06,
            },
            {
              symbol: '000811',
              name: '烟台冰轮',
              price: 15.68,
              change: -0.52,
              changePercent: -3.21,
            },
          ],
          alerts: {
            count: 2,
            items: [
              {
                stockSymbol: '600519',
                message: '价格快速上涨 5%，突破关键阻力位',
                severity: 'critical',
              },
              {
                stockSymbol: '000811',
                message: '成交量激增，是平均成交量的 3 倍',
                severity: 'warning',
              },
            ],
          },
          marketSummary:
            '今日三大指数集体收涨，上证指数上涨 1.2%，深证成指上涨 1.5%，创业板指上涨 1.8%。北向资金净流入超 100 亿元，市场情绪普遍乐观。白酒板块领涨，贵州茅台涨超 5%。',
        },
      },
    },
    breakingNews: {
      to: toEmail,
      subject: '🚨 突发新闻 - 测试邮件',
      type: 'breaking_news',
      priority: 'urgent',
      data: {
        breakingNews: {
          title: '央行宣布降准 0.25 个百分点',
          content: `中国人民银行宣布，将于近期下调金融机构存款准备金率 0.25 个百分点。

此次降准将释放长期资金约 5000 亿元，旨在保持银行体系流动性合理充裕，支持实体经济发展。

市场预计此举将有利于降低银行资金成本，促进银行加大信贷投放力度，对股市形成利好支撑。

受此消息影响，银行、地产等板块有望受益。`,
          category: 'macro_policy',
          relatedStocks: ['600519', '000858', '601398'],
          timestamp: new Date().toISOString(),
          priority: 'urgent',
        },
      },
    },
  };

  const template = templates[type];

  log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`, 'cyan');
  log(`📧 发送测试邮件: ${type.toUpperCase()}`, 'cyan');
  log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`, 'cyan');
  log(`📮 收件人: ${toEmail}`, 'blue');
  log(`📋 标题: ${template.subject}`, 'blue');
  log(`📦 类型: ${template.type}`, 'blue');
  log(`⚡ 优先级: ${template.priority}\n`, 'blue');

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(template),
    });

    const result = await response.json();

    if (response.ok) {
      log('✅ 发送成功！', 'green');
      log(`📬 消息 ID: ${result.messageId}`, 'green');
      log(`\n💡 请检查邮箱 ${toEmail} 查收邮件`, 'yellow');
      log(`   发件人: noreply@chenzhaoqi.asia\n`, 'yellow');
      return true;
    } else {
      log('❌ 发送失败！', 'red');
      log(`错误: ${result.error || '未知错误'}`, 'red');
      if (result.error && result.error.includes('邮件服务未配置')) {
        log('\n💡 提示: 请在 Supabase Dashboard 中配置 RESEND_API_KEY', 'yellow');
        log(`   路径: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/send-email`, 'yellow');
      }
      return false;
    }
  } catch (error) {
    log('❌ 发送失败！', 'red');
    log(`错误: ${error.message}`, 'red');
    return false;
  }
}

async function main() {
  console.log('\n');
  log('╔════════════════════════════════════════╗', 'cyan');
  log('║      Portfolio Guardian 邮件测试      ║', 'cyan');
  log('╚════════════════════════════════════════╝', 'cyan');
  console.log('\n');

  // 获取收件人邮箱
  const args = process.argv.slice(1);
  const emailFlagIndex = args.indexOf('--email');
  const emailIndex = emailFlagIndex !== -1 ? emailFlagIndex + 1 : -1;
  const toEmail = emailIndex !== -1 && args[emailIndex] ? args[emailIndex] : '2283161526@qq.com';

  // 获取邮件类型
  const typeFlagIndex = args.indexOf('--type');
  const typeIndex = typeFlagIndex !== -1 ? typeFlagIndex + 1 : -1;
  const type = typeIndex !== -1 && args[typeIndex] ? args[typeIndex] : null;

  log(`💡 使用方法: node test-send-email.mjs --type <类型> --email <邮箱>`, 'yellow');
  log(`   类型: alert | dailyBrief | breakingNews`, 'yellow');
  log(`   邮箱: 默认为 2283161526@qq.com\n`, 'yellow');

  if (type && ['alert', 'dailyBrief', 'breakingNews'].includes(type)) {
    await sendTestEmail(type, toEmail);
  } else if (type) {
    log(`❌ 无效的邮件类型: ${type}`, 'red');
    log(`   有效类型: alert, dailyBrief, breakingNews\n`, 'yellow');
  } else {
    // 默认发送所有类型
    log(`📮 收件人: ${toEmail}`, 'blue');
    log(`\n🚀 将依次发送 3 种类型的测试邮件...\n`, 'cyan');

    await sendTestEmail('alert', toEmail);
    await new Promise((resolve) => setTimeout(resolve, 2000));

    await sendTestEmail('dailyBrief', toEmail);
    await new Promise((resolve) => setTimeout(resolve, 2000));

    await sendTestEmail('breakingNews', toEmail);

    log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`, 'cyan');
    log('✅ 所有测试邮件发送完成！', 'green');
    log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n', 'cyan');
  }
}

main();
