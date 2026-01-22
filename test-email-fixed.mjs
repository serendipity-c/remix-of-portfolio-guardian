/**
 * 修复后的邮件测试脚本
 * 不携带 JWT token，直接调用 Edge Function
 */

const RESEND_API_KEY = 're_ZksoY88M_NfDmKrrn6JmPye9X6Kgdhuaa';
const TEST_EMAIL = '2283161526@qq.com';
const SUPABASE_URL = 'https://ayjxvejaztusajdntbkh.supabase.co';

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

async function testEdgeFunctionNoAuth() {
  console.log('\n2️⃣ 测试 Edge Function (无认证)...');

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        // 不携带 Authorization 头
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: TEST_EMAIL,
        subject: '🧪 Edge Function 测试邮件 (无认证)',
        type: 'alert',
        priority: 'normal',
        data: {
          alert: {
            stockSymbol: 'TEST',
            stockName: '测试股票',
            alertType: 'price_alert',
            severity: 'info',
            message: '这是一封通过 Supabase Edge Function 发送的测试邮件（无认证）',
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
      console.log(`   HTTP Status: ${response.status}`);
      console.log(`   响应: ${JSON.stringify(data, null, 2)}`);
      return false;
    }
  } catch (error) {
    console.log('   ❌ 发生错误:', error.message);
    return false;
  }
}

async function testEdgeFunctionWithApiKey() {
  console.log('\n3️⃣ 测试 Edge Function (使用 ApiKey)...');

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`, // 使用 Resend API Key
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: TEST_EMAIL,
        subject: '🧪 Edge Function 测试邮件 (ApiKey)',
        type: 'alert',
        priority: 'normal',
        data: {
          alert: {
            stockSymbol: 'TEST',
            stockName: '测试股票',
            alertType: 'price_alert',
            severity: 'info',
            message: '这是一封通过 Supabase Edge Function 发送的测试邮件（ApiKey）',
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
      console.log(`   HTTP Status: ${response.status}`);
      console.log(`   响应: ${JSON.stringify(data, null, 2)}`);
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

  const noAuthTestPassed = await testEdgeFunctionNoAuth();

  if (!noAuthTestPassed) {
    console.log('\n⏳ 等待 2 秒后尝试 ApiKey 方式...\n');
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  const apikeyTestPassed = await testEdgeFunctionWithApiKey();

  console.log('\n========================================');
  console.log('  测试结果汇总');
  console.log('========================================');
  console.log(`直接测试 Resend API: ${directTestPassed ? '✅ 通过' : '❌ 失败'}`);
  console.log(`Edge Function (无认证): ${noAuthTestPassed ? '✅ 通过' : '❌ 失败'}`);
  console.log(`Edge Function (ApiKey): ${apikeyTestPassed ? '✅ 通过' : '❌ 失败'}`);
  console.log('');

  if (directTestPassed && (noAuthTestPassed || apikeyTestPassed)) {
    console.log('✅ 测试通过！邮件系统配置正确。\n');
  } else if (!directTestPassed) {
    console.log('❌ Resend API 测试失败，请检查 API Key\n');
  } else {
    console.log('❌ Edge Function 测试失败');
    console.log('   可能原因：');
    console.log('   1. Edge Function 未部署');
    console.log('   2. Edge Function 缺少 RESEND_API_KEY 环境变量');
    console.log('   3. Supabase 项目配置问题\n');
  }
}

main().catch(console.error);
