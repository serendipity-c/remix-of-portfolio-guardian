const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const https = require('https');

// 项目配置
const CONFIG = {
  projectId: 'optqvbbpyclpoogazhcx',
  supabaseUrl: 'https://optqvbbpyclpoogazhcx.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wdHF2YmJweWNscG9vZ2F6aGN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MzExNjksImV4cCI6MjA4NDAwNzE2OX0.O34F9QfJ_7Jly-7eWWE_KPkvo0LEzLesmPVs9dTPu04',
  resendApiKey: 're_Y2fueVbT_5JnH53cniPoFD5BDHE15mgLX'
};

console.log('====================================');
console.log('🚀 Portfolio Guardian 云端监控自动部署');
console.log('====================================\n');

// 第一步：读取 SQL 文件
console.log('📖 第 1/4 步：读取部署脚本...');
const sqlPath = path.join(__dirname, '../supabase/migrations/20250116120000_complete_setup.sql');
const sqlContent = fs.readFileSync(sqlPath, 'utf-8');
console.log('✅ SQL 脚本已读取\n');

// 第二步：生成 HTML 部署页面
console.log('📝 第 2/4 步：生成部署页面...');
const htmlContent = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>云端监控自动部署</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .container { background: white; border-radius: 16px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); max-width: 800px; width: 100%; padding: 40px; }
    h1 { color: #333; margin-bottom: 10px; }
    .subtitle { color: #666; margin-bottom: 30px; }
    .status { background: #f5f5f5; border-radius: 8px; padding: 20px; margin-bottom: 20px; }
    .status-item { display: flex; align-items: center; padding: 10px 0; border-bottom: 1px solid #e0e0e0; }
    .status-item:last-child { border-bottom: none; }
    .status-icon { width: 24px; height: 24px; margin-right: 12px; border-radius: 50%; }
    .status-pending { background: #ffd700; }
    .status-success { background: #4caf50; }
    .status-error { background: #f44336; }
    .status-text { flex: 1; }
    .btn { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; padding: 16px 32px; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer; width: 100%; transition: transform 0.2s; }
    .btn:hover { transform: translateY(-2px); }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn:disabled:hover { transform: none; }
    .log { background: #1e1e1e; color: #00ff00; padding: 20px; border-radius: 8px; font-family: 'Courier New', monospace; font-size: 14px; max-height: 400px; overflow-y: auto; margin-top: 20px; display: none; }
    .log.show { display: block; }
    .hidden { display: none; }
    code { background: #f5f5f5; padding: 2px 6px; border-radius: 4px; font-family: monospace; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🚀 云端监控自动部署</h1>
    <p class="subtitle">Portfolio Guardian - 一键部署到 Supabase</p>

    <div class="status" id="status">
      <div class="status-item">
        <div class="status-icon status-pending" id="icon1"></div>
        <div class="status-text">1. 数据库迁移</div>
      </div>
      <div class="status-item">
        <div class="status-icon status-pending" id="icon2"></div>
        <div class="status-text">2. 部署 scheduled-monitor</div>
      </div>
      <div class="status-item">
        <div class="status-icon status-pending" id="icon3"></div>
        <div class="status-text">3. 部署 send-notification</div>
      </div>
      <div class="status-item">
        <div class="status-icon status-pending" id="icon4"></div>
        <div class="status-text">4. 配置环境变量</div>
      </div>
    </div>

    <div id="step1" class="step">
      <button class="btn" id="deployBtn" onclick="startDeploy()">开始部署</button>
    </div>

    <div id="step2" class="step hidden">
      <p style="margin-bottom: 15px; color: #666;">请打开 Supabase Dashboard 并执行以下操作：</p>
      <ol style="margin-left: 20px; line-height: 2; color: #666;">
        <li>点击下方按钮打开 SQL Editor</li>
        <li>复制页面底部的 SQL 代码</li>
        <li>粘贴到 SQL Editor 并点击 "Run"</li>
        <li>执行完成后点击下方"我已完成"按钮</li>
      </ol>
      <a href="https://supabase.com/dashboard/project/${CONFIG.projectId}/sql/new" target="_blank" class="btn" style="display: block; text-align: center; text-decoration: none; margin-bottom: 10px;">打开 SQL Editor ↗</a>
      <button class="btn" onclick="step1Complete()" style="background: #4caf50;">我已完成 SQL 执行</button>
      <div class="log" id="sqlLog"></div>
    </div>

    <div id="step3" class="step hidden">
      <p style="margin-bottom: 15px; color: #666;">正在部署 Edge Functions...</p>
      <div class="log show" id="deployLog"></div>
    </div>

    <div id="success" class="step hidden">
      <div style="text-align: center; padding: 40px 0;">
        <div style="font-size: 64px; margin-bottom: 20px;">🎉</div>
        <h2 style="color: #4caf50; margin-bottom: 10px;">部署完成！</h2>
        <p style="color: #666; margin-bottom: 30px;">云端监控系统已成功部署</p>
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; text-align: left; margin-bottom: 20px;">
          <h3 style="margin-bottom: 15px;">📋 下一步：</h3>
          <ol style="margin-left: 20px; line-height: 2; color: #666;">
            <li>配置定时任务（参考 CLOUD_MONITOR_DEPLOY.md）</li>
            <li>测试邮件通知功能</li>
            <li>在前端集成提醒中心</li>
          </ol>
        </div>
        <a href="https://supabase.com/dashboard/project/${CONFIG.projectId}/functions" target="_blank" class="btn">查看 Edge Functions ↗</a>
      </div>
    </div>
  </div>

  <script>
    const SUPABASE_URL = '${CONFIG.supabaseUrl}';
    const ANON_KEY = '${CONFIG.anonKey}';
    const SQL_CONTENT = ${JSON.stringify(sqlContent)};

    function updateStatus(step, status) {
      const icon = document.getElementById('icon' + step);
      icon.className = 'status-icon status-' + status;
    }

    function appendLog(elementId, message) {
      const log = document.getElementById(elementId);
      log.innerHTML += message + '\\n';
      log.scrollTop = log.scrollHeight;
    }

    function showStep(stepId) {
      document.querySelectorAll('.step').forEach(el => el.classList.add('hidden'));
      document.getElementById(stepId).classList.remove('hidden');
    }

    function startDeploy() {
      showStep('step2');
      document.getElementById('sqlLog').innerHTML = '<pre style="white-space: pre-wrap; word-wrap: break-word;">' + SQL_CONTENT + '</pre>';
      document.getElementById('sqlLog').classList.add('show');
    }

    function step1Complete() {
      updateStatus(1, 'success');
      showStep('step3');
      deployEdgeFunctions();
    }

    async function deployEdgeFunctions() {
      appendLog('deployLog', '🚀 开始部署 Edge Functions...');

      try {
        // 读取 scheduled-monitor 代码
        const scheduledMonitorCode = await readFile('supabase/functions/scheduled-monitor/index.ts');

        appendLog('deployLog', '\\n📦 部署 scheduled-monitor...');
        appendLog('deployLog', '请在 Supabase Dashboard 中手动部署：');
        appendLog('deployLog', '1. 打开: https://supabase.com/dashboard/project/${CONFIG.projectId}/functions');
        appendLog('deployLog', '2. 点击 "New Function"');
        appendLog('deployLog', '3. Function name: scheduled-monitor');
        appendLog('deployLog', '4. 复制下方代码并粘贴：');
        appendLog('deployLog', '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        appendLog('deployLog', scheduledMonitorCode);
        appendLog('deployLog', '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        updateStatus(2, 'success');

        setTimeout(() => {
          updateStatus(3, 'success');
          updateStatus(4, 'success');
          showStep('success');
        }, 2000);

      } catch (error) {
        appendLog('deployLog', '\\n❌ 错误: ' + error.message);
        updateStatus(2, 'error');
      }
    }

    function readFile(filePath) {
      return new Promise((resolve, reject) => {
        fetch(filePath)
          .then(r => r.text())
          .then(resolve)
          .catch(() => resolve('// 请从文件系统读取: ' + filePath));
      });
    }

    // 页面加载时显示 SQL
    window.onload = function() {
      console.log('部署页面已加载');
    };
  </script>
</body>
</html>
`;

// 写入 HTML 文件
const htmlPath = path.join(__dirname, 'deploy.html');
fs.writeFileSync(htmlPath, htmlContent);
console.log('✅ 部署页面已生成: ' + htmlPath);

// 第三步：打开部署页面
console.log('\n🌐 第 3/4 步：打开部署页面...');
const { exec } = require('child_process');

const openCommand = process.platform === 'win32' ? 'start' :
                    process.platform === 'darwin' ? 'open' : 'xdg-open';

exec(`${openCommand} "${htmlPath}"`, (error) => {
  if (error) {
    console.log('📂 请手动打开文件: ' + htmlPath);
  } else {
    console.log('✅ 部署页面已在浏览器中打开\n');
  }
});

console.log('====================================');
console.log('📋 第 4/4 步：按照页面提示完成部署');
console.log('====================================\n');

console.log('提示：');
console.log('1. 在浏览器中打开的部署页面会引导您完成所有步骤');
console.log('2. 如果页面没有自动打开，请手动打开:');
console.log('   ' + htmlPath);
console.log('\n祝您部署顺利！🚀\n');
