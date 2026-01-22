/**
 * 测试自定义域名邮件发送
 * 使用 noreply@chenzhaoqi.asia 发送到 QQ 邮箱
 */

const RESEND_API_KEY = 're_ZksoY88M_NfDmKrrn6JmPye9X6Kgdhuaa';
const FROM_EMAIL = 'noreply@chenzhaoqi.asia';
const TO_EMAIL = '2283161526@qq.com';

async function testCustomDomainEmail() {
  console.log('========================================');
  console.log('  测试自定义域名邮件发送');
  console.log('========================================\n');

  console.log(`📧 发件人: ${FROM_EMAIL}`);
  console.log(`📬 收件人: ${TO_EMAIL}`);
  console.log('');

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: TO_EMAIL,
        subject: '✅ 域名配置测试 - Portfolio Guardian',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px; }
              .content { background: #f9f9f9; padding: 30px; border-radius: 8px; margin-top: 20px; }
              .success { color: #16a34a; font-size: 24px; font-weight: bold; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>🎉 测试成功</h1>
            </div>
            <div class="content">
              <p class="success">✅ 自定义域名配置正确！</p>
              <p><strong>发件人:</strong> ${FROM_EMAIL}</p>
              <p><strong>收件人:</strong> ${TO_EMAIL}</p>
              <p><strong>时间:</strong> ${new Date().toLocaleString('zh-CN')}</p>
              <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
              <p style="color: #666; font-size: 14px;">
                这是一封测试邮件，确认您的自定义域名 <strong>chenzhaoqi.asia</strong> 已正确配置。
              </p>
            </div>
          </body>
          </html>
        `,
      }),
    });

    const data = await response.json();

    if (response.ok) {
      console.log('✅ 邮件发送成功！');
      console.log(`📧 Message ID: ${data.id}`);
      console.log(`\n📬 请检查邮箱 ${TO_EMAIL}（可能需要在垃圾邮件中查找）`);
      console.log('\n========================================');
      console.log('  测试完成 - 成功');
      console.log('========================================\n');
      return true;
    } else {
      console.log('❌ 邮件发送失败');
      console.log(`HTTP Status: ${response.status}`);
      console.log(`错误信息: ${data.message || JSON.stringify(data, null, 2)}`);
      console.log('\n========================================');
      console.log('  测试完成 - 失败');
      console.log('========================================\n');
      return false;
    }
  } catch (error) {
    console.log('❌ 发生错误:', error.message);
    console.log('\n========================================');
    console.log('  测试完成 - 错误');
    console.log('========================================\n');
    return false;
  }
}

testCustomDomainEmail();
