/**
 * 调试 Edge Function 错误
 */

const SUPABASE_URL = 'https://ayjxvejaztusajdntbkh.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_XCXJUsmHkiQTMvA1CuE6Wg_PGHMyM1J';
const TEST_EMAIL = '2283161526@qq.com';

async function testEdgeFunction() {
  console.log('========================================');
  console.log('  Edge Function 详细调试');
  console.log('========================================\n');

  const requestBody = {
    to: TEST_EMAIL,
    subject: '🔍 Edge Function 调试测试',
    type: 'alert',
    priority: 'normal',
    data: {
      alert: {
        stockSymbol: 'TEST',
        stockName: '测试股票',
        alertType: 'price_alert',
        severity: 'info',
        message: '调试信息',
        currentPrice: 100.00,
        changePercent: 1.5,
        timestamp: new Date().toISOString(),
      },
    },
  };

  console.log('📤 请求体:', JSON.stringify(requestBody, null, 2));
  console.log('');

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    console.log(`📥 HTTP Status: ${response.status}`);

    const responseText = await response.text();
    console.log('📥 响应内容:', responseText);
    console.log('');

    if (response.ok) {
      const data = JSON.parse(responseText);
      console.log('✅ 成功!');
      console.log(`Message ID: ${data.messageId}`);
    } else {
      console.log('❌ 失败');
      try {
        const errorData = JSON.parse(responseText);
        console.log('错误详情:', JSON.stringify(errorData, null, 2));
      } catch {
        console.log('无法解析响应为 JSON');
      }
    }
  } catch (error) {
    console.log('❌ 异常:', error.message);
  }

  console.log('\n========================================');
}

testEdgeFunction();
