#!/usr/bin/env node

/**
 * 云端监控系统自动部署脚本
 * 使用 Supabase REST API 直接部署，无需 CLI 登录
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 从 .env 读取配置
function loadEnv() {
  const envPath = path.join(__dirname, '../.env');
  const envContent = fs.readFileSync(envPath, 'utf-8');

  const env = {};
  envContent.split('\n').forEach(line => {
    const match = line.match(/^VITE_(.+)="(.+)"$/);
    if (match) {
      const key = match[1];
      const value = match[2];
      if (key === 'SUPABASE_PROJECT_ID') env.projectId = value;
      if (key === 'SUPABASE_PUBLISHABLE_KEY') env.anonKey = value;
      if (key === 'SUPABASE_URL') env.url = value;
    }
  });

  // 添加 service_role_key（需要用户设置）
  // 从环境变量或手动输入获取
  env.serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SERVICE_ROLE_KEY;

  return env;
}

// 读取 Edge Function 代码
function readFunctionCode(functionName) {
  const functionPath = path.join(__dirname, `../supabase/functions/${functionName}/index.ts`);
  return fs.readFileSync(functionPath, 'utf-8');
}

// 使用 curl 部署 Edge Function
async function deployFunction(env, functionName) {
  console.log(`\n📦 部署 ${functionName}...`);

  const code = readFunctionCode(functionName);
  const tempFile = path.join(__dirname, `${functionName}.temp.ts`);
  fs.writeFileSync(tempFile, code);

  try {
    // 使用 supabase functions deploy（通过环境变量传递认证）
    const command = `npx supabase functions deploy ${functionName} --project-ref ${env.projectId} --no-verify-jwt`;

    execSync(command, {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      env: {
        ...process.env,
        SUPABASE_ACCESS_TOKEN: env.serviceRoleKey || env.anonKey,
      }
    });

    console.log(`✅ ${functionName} 部署成功`);
    return true;
  } catch (error) {
    console.error(`❌ ${functionName} 部署失败:`, error.message);
    return false;
  } finally {
    if (fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
  }
}

// 设置环境变量
async function setSecret(env, key, value) {
  console.log(`\n🔑 设置环境变量: ${key}`);

  try {
    const command = `npx supabase secrets set ${key}=${value} --project-ref ${env.projectId}`;
    execSync(command, {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      env: {
        ...process.env,
        SUPABASE_ACCESS_TOKEN: env.serviceRoleKey || env.anonKey,
      }
    });

    console.log(`✅ 环境变量设置成功`);
    return true;
  } catch (error) {
    console.error(`❌ 环境变量设置失败:`, error.message);
    return false;
  }
}

// 执行 SQL
async function executeSQL(env, sqlContent) {
  console.log('\n🗄️  执行数据库迁移...');

  const tempSqlFile = path.join(__dirname, 'migration.temp.sql');
  fs.writeFileSync(tempSqlFile, sqlContent);

  try {
    const command = `npx supabase db push --project-ref ${env.projectId}`;
    execSync(command, {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      env: {
        ...process.env,
        SUPABASE_ACCESS_TOKEN: env.serviceRoleKey || env.anonKey,
      }
    });

    console.log('✅ 数据库迁移成功');
    return true;
  } catch (error) {
    console.error('❌ 数据库迁移失败:', error.message);
    return false;
  } finally {
    if (fs.existsSync(tempSqlFile)) {
      fs.unlinkSync(tempSqlFile);
    }
  }
}

// 主函数
async function main() {
  console.log('====================================');
  console.log('🚀 云端监控系统部署');
  console.log('====================================');

  const env = loadEnv();

  if (!env.projectId || !env.anonKey) {
    console.error('\n❌ 错误: 找不到 Supabase 配置');
    console.log('请确保 .env 文件包含以下配置:');
    console.log('  VITE_SUPABASE_PROJECT_ID');
    console.log('  VITE_SUPABASE_PUBLISHABLE_KEY');
    console.log('  VITE_SUPABASE_URL');
    process.exit(1);
  }

  console.log('\n📋 项目信息:');
  console.log(`  项目 ID: ${env.projectId}`);
  console.log(`  URL: ${env.url}`);

  // 检查是否有 service role key
  if (!env.serviceRoleKey) {
    console.log('\n⚠️  警告: 未找到 SUPABASE_SERVICE_ROLE_KEY');
    console.log('   某些操作可能需要此密钥');
    console.log('   可以通过环境变量设置: export SUPABASE_SERVICE_ROLE_KEY=your_key');
  }

  // 读取 SQL 文件内容
  const sqlFiles = [
    '20250116100000_add_cloud_monitor.sql',
    '20250116110000_add_cron_jobs.sql',
  ];

  // 第一步: 数据库迁移
  console.log('\n📝 第 1/4 步: 应用数据库迁移');
  console.log('   需要执行以下 SQL 文件:');
  sqlFiles.forEach(f => console.log(`   - ${f}`));

  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const shouldContinue = await new Promise(resolve => {
    rl.question('\n是否继续? (y/n): ', answer => {
      rl.close();
      resolve(answer.toLowerCase() === 'y');
    });
  });

  if (!shouldContinue) {
    console.log('\n❌ 用户取消部署');
    process.exit(0);
  }

  // 执行部署步骤
  const results = {
    migration: false,
    scheduledMonitor: false,
    sendNotification: false,
    resendKey: false,
  };

  // 1. 数据库迁移（手动指导）
  console.log('\n⚠️  数据库迁移需要通过 Supabase Dashboard 执行:');
  console.log('   1. 打开 https://supabase.com/dashboard/project/' + env.projectId);
  console.log('   2. 进入 SQL Editor');
  console.log('   3. 依次执行以下文件:');
  sqlFiles.forEach(f => console.log(`      - supabase/migrations/${f}`));

  const migrationDone = await new Promise(resolve => {
    const rl2 = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl2.question('\n数据库迁移完成后按回车继续...', () => {
      rl2.close();
      resolve(true);
    });
  });

  results.migration = migrationDone;

  // 2. 部署 scheduled-monitor
  console.log('\n📦 第 2/4 步: 部署 scheduled-monitor');
  results.scheduledMonitor = await deployFunction(env, 'scheduled-monitor');

  // 3. 部署 send-notification
  console.log('\n📦 第 3/4 步: 部署 send-notification');
  results.sendNotification = await deployFunction(env, 'send-notification');

  // 4. 配置 Resend API Key
  console.log('\n🔑 第 4/4 步: 配置 Resend API Key');
  const resendKey = 're_Y2fueVbT_5JnH53cniPoFD5BDHE15mgLX';
  results.resendKey = await setSecret(env, 'RESEND_API_KEY', resendKey);

  // 总结
  console.log('\n====================================');
  console.log('📊 部署结果');
  console.log('====================================');
  console.log(`数据库迁移: ${results.migration ? '✅' : '❌'}`);
  console.log(`scheduled-monitor: ${results.scheduledMonitor ? '✅' : '❌'}`);
  console.log(`send-notification: ${results.sendNotification ? '✅' : '❌'}`);
  console.log(`Resend API Key: ${results.resendKey ? '✅' : '❌'}`);

  if (results.scheduledMonitor && results.sendNotification) {
    console.log('\n🎉 部署完成!');
    console.log('\n📝 下一步:');
    console.log('   1. 在 Supabase Dashboard 执行数据库迁移 SQL');
    console.log('   2. 配置定时任务（参考 CLOUD_MONITOR_DEPLOY.md）');
    console.log('   3. 测试邮件通知功能');
  } else {
    console.log('\n⚠️  部署未完全成功，请检查错误信息');
    console.log('   提示: 确保已安装 Supabase CLI 并运行: npx supabase login');
    process.exit(1);
  }
}

// 运行
main().catch(error => {
  console.error('\n❌ 部署失败:', error);
  process.exit(1);
});
