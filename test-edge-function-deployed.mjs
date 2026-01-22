/**
 * 测试已部署的 Edge Function
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ayjxvejaztusajdntbkh.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_XCXJUsmHkiQTMvA1CuE6Wg_PGHMyM1J';
const TEST_EMAIL = '2283161526@qq.com';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testEdgeFunction() {
  console.log('========================================');
  console.log('  测试 Edge Function (已部署)');
  console.log('========================================\n');

  console.log('📧 调用 send-email Edge Function...');
  console.log(`📬 目标邮箱: ${TEST_EMAIL}\n`);

  try {
    const { data, error } = await supabase.functions.invoke('send-email', {
      body: {
        to: TEST_EMAIL,
        subject: '🚀 Edge Function 部署测试 - Portfolio Guardian',
        type: 'alert',
        priority: 'normal',
        data: {
          alert: {
            stockSymbol: 'TEST',
            stockName: '测试股票',
            alertType: 'price_alert',
            severity: 'info',
            message: 'Edge Function 已成功部署，使用自定义域名 noreply@chenzhaoqi.asia',
            currentPrice: 100.00,
            changePercent: 1.5,
            timestamp: new Date().toISOString(),
          },
        },
      },
    });

    if (error) {
      console.log('❌ Edge Function 调用失败');
      console.log(`错误: ${error.message || JSON.stringify(error)}`);
      return false;
    }

    if (data && data.success) {
      console.log('✅ Edge Function 调用成功！');
      console.log(`📧 Message ID: ${data.messageId}`);
      console.log(`\n📬 请检查邮箱 ${TEST_EMAIL}`);
      console.log('\n========================================');
      console.log('  测试完成 - 成功');
      console.log('========================================\n');
      return true;
    } else {
      console.log('❌ 邮件发送失败');
      console.log(`响应: ${JSON.stringify(data, null, 2)}`);
      return false;
    }
  } catch (error) {
    console.log('❌ 发生错误:', error.message);
    return false;
  }
}

testEdgeFunction();
