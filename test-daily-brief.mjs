/**
 * 测试每日简报功能
 */

const SUPABASE_URL = 'https://ayjxvejaztusajdntbkh.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphem11c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQzMTE2OSwiZXhwIjoyMDg0MDA3MTY5fQ.vIQWqEXqLrIHr8wAwPPPDcyLJPdQ6z6H5DQZNFqJhVo';

console.log('🧪 测试每日简报功能...\n');

async function testDailyBrief() {
  try {
    console.log('📤 调用 daily-brief Edge Function...');

    const response = await fetch(`${SUPABASE_URL}/functions/v1/daily-brief`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      console.log('✅ 每日简报任务执行成功！\n');
      console.log(`📊 发送统计:`);
      console.log(`   - 成功: ${data.sent} 封`);
      console.log(`   - 失败: ${data.failed} 封`);

      if (data.results && data.results.length > 0) {
        console.log(`\n📋 详细结果:`);
        data.results.forEach(result => {
          const status = result.status === 'success' ? '✅' : '❌';
          console.log(`   ${status} ${result.email} - ${result.status}`);
          if (result.error) {
            console.log(`      错误: ${result.error}`);
          }
        });
      }

      console.log('\n✅ 测试完成！\n');
      return true;
    } else {
      console.log('❌ 每日简报任务执行失败');
      console.log(`   错误: ${data.error || JSON.stringify(data)}\n`);
      return false;
    }
  } catch (error) {
    console.log('❌ 发生错误:', error.message);
    console.log('');
    return false;
  }
}

async function main() {
  console.log('========================================');
  console.log('  每日简报功能测试');
  console.log('========================================\n');

  const success = await testDailyBrief();

  if (success) {
    console.log('✅ 功能正常！');
    console.log('\n📝 说明:');
    console.log('1. 每日简报功能已部署');
    console.log('2. 需要在 Supabase Dashboard 中配置 cron job');
    console.log('3. 用户需要在"邮件设置"中启用每日简报');
    console.log('4. 访问: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/daily-brief\n');
  } else {
    console.log('❌ 功能异常，请检查配置\n');
  }
}

main().catch(console.error);
