/**
 * 邮件发送测试脚本
 */

const RESEND_API_KEY = 're_ZksoY88M_NfDmKrrn6JmPye9X6Kgdhuaa';
const TEST_EMAIL = '2283161526@qq.com';
const SUPABASE_URL = 'https://ayjxvejaztusajdntbkh.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_XCXJUsmHkiQTMvA1CuE6Wg_PGHMyM1J';

console.log('📧 测试邮件发送功能...\n');

async function testDirectEmail() {
  console.log('1️⃣ 直接测试 Resend API...');

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'onboarding@resend.dev',
        to: TEST_EMAIL,
        subject: '测试邮件 - Portfolio Guardian',
        html: '<h1>测试成功</h1><p>邮件系统配置正确！</p>',
      }),
    });

    const data = await response.json();

    if (response.ok) {
      console.log('   ✅ 邮件发送成功！');
      console.log(`   📧 Message ID: ${data.id}`);
      return true;
    } else {
      console.log('   ❌ 邮件发送失败');
      console.log(`   错误: ${data.message || JSON.stringify(data)}`);
      return false;
    }
  } catch (error) {
    console.log('   ❌ 发生错误:', error.message);
    return false;
  }
}

async function testSupabaseFunction() {
  console.log('\n2️⃣ 测试通过 Supabase Edge Function 发送...');

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: TEST_EMAIL,
        subject: '🧪 Edge Function 测试邮件',
        type: 'alert',
        priority: 'normal',
        data: {
          alert: {
            stockSymbol: 'TEST',
            stockName: '测试股票',
            alertType: 'price_alert',
            severity: 'info',
            message: '这是一封通过 Supabase Edge Function 发送的测试邮件',
            currentPrice: 100.00,
            changePercent: 1.5,
            timestamp: new Date().toISOString(),
          },
        },
      }),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      console.log('   ✅ Edge Function 调用成功！');
      console.log(`   📧 Message ID: ${data.messageId}`);
      return true;
    } else {
      console.log('   ❌ Edge Function 调用失败');
      console.log(`   错误: ${data.error || JSON.stringify(data)}`);
      return false;
    }
  } catch (error) {
    console.log('   ❌ 发生错误:', error.message);
    return false;
  }
}

async function main() {
  console.log('========================================');
  console.log('  Portfolio Guardian - 邮件系统测试');
  console.log('========================================\n');

  const directTestPassed = await testDirectEmail();

  if (directTestPassed) {
    console.log('\n⏳ 等待 3 秒后测试 Edge Function...\n');
    await new Promise(resolve => setTimeout(resolve, 3000));
  }

  const functionTestPassed = await testSupabaseFunction();

  console.log('\n========================================');
  console.log('  测试结果汇总');
  console.log('========================================');
  console.log(`直接测试 Resend API: ${directTestPassed ? '✅ 通过' : '❌ 失败'}`);
  console.log(`Edge Function 测试: ${functionTestPassed ? '✅ 通过' : '❌ 失败'}`);
  console.log('');

  if (directTestPassed && functionTestPassed) {
    console.log('✅ 所有测试通过！邮件系统配置正确。\n');
  } else if (!directTestPassed) {
    console.log('❌ Resend API 测试失败，请检查 API Key\n');
  } else {
    console.log('❌ Edge Function 测试失败，请检查配置\n');
  }
}

main().catch(console.error);
