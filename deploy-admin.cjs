#!/usr/bin/env node

/**
 * 管理员系统部署脚本
 *
 * 使用方法:
 * node scripts/deploy-admin.cjs
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ANSI_GREEN = '\x1b[32m';
const ANSI_BLUE = '\x1b[34m';
const ANSI_YELLOW = '\x1b[33m';
const ANSI_RED = '\x1b[31m';
const ANSI_RESET = '\x1b[0m';

function log(message, color = ANSI_RESET) {
  console.log(`${color}${message}${ANSI_RESET}`);
}

function exec(command, description) {
  log(`\n📋 ${description}...`, ANSI_BLUE);
  log(`   命令: ${command}`, ANSI_RESET);

  try {
    const result = execSync(command, {
      cwd: path.resolve(__dirname, '..'),
      stdio: 'inherit',
      shell: true,
    });
    return { success: true, result };
  } catch (error) {
    log(`   ❌ 失败: ${error.message}`, ANSI_RED);
    return { success: false, error };
  }
}

function checkFileExists(filePath) {
  const fullPath = path.resolve(__dirname, '..', filePath);
  return fs.existsSync(fullPath);
}

async function main() {
  log('\n========================================', ANSI_GREEN);
  log('   管理员系统部署脚本', ANSI_GREEN);
  log('========================================\n', ANSI_GREEN);

  // 1. 检查文件是否存在
  log('📁 检查必要文件...', ANSI_YELLOW);

  const requiredFiles = [
    'supabase/migrations/20250115153000_add_user_profiles.sql',
    'supabase/functions/admin-api/index.ts',
    'src/types/admin.ts',
    'src/hooks/useAdmin.ts',
    'src/components/admin/AdminPanel.tsx',
  ];

  let allFilesExist = true;
  for (const file of requiredFiles) {
    if (checkFileExists(file)) {
      log(`   ✓ ${file}`, ANSI_GREEN);
    } else {
      log(`   ✗ ${file}`, ANSI_RED);
      allFilesExist = false;
    }
  }

  if (!allFilesExist) {
    log('\n❌ 缺少必要文件，请检查代码是否完整', ANSI_RED);
    process.exit(1);
  }

  // 2. 检查 Supabase CLI
  log('\n🔧 检查 Supabase CLI...', ANSI_YELLOW);
  const supabaseCheck = exec('npx supabase --version', '检查 Supabase CLI 版本');

  if (!supabaseCheck.success) {
    log('\n❌ Supabase CLI 未安装或无法运行', ANSI_RED);
    log('   请安装 Supabase CLI: npm install -g supabase', ANSI_YELLOW);
    process.exit(1);
  }

  // 3. 检查项目配置
  log('\n⚙️  检查项目配置...', ANSI_YELLOW);
  if (!checkFileExists('supabase/config.toml')) {
    log('   ⚠️  未找到 supabase/config.toml', ANSI_YELLOW);
    log('   请先运行: npx supabase init', ANSI_YELLOW);
    process.exit(1);
  }
  log('   ✓ 找到项目配置', ANSI_GREEN);

  // 4. 链接 Supabase 项目
  log('\n🔗 检查 Supabase 项目链接...', ANSI_YELLOW);
  const linkCheck = exec('npx supabase db remote --db-url ""', '检查远程数据库连接');

  // 5. 应用数据库迁移
  log('\n💾 应用数据库迁移...', ANSI_YELLOW);
  log('   这将创建 user_profiles 和 app_usage_stats 表', ANSI_RESET);

  const migrateResult = exec('npx supabase db push', '应用数据库迁移');

  if (!migrateResult.success) {
    log('\n⚠️  数据库迁移失败，可能需要手动执行', ANSI_YELLOW);
    log('   请登录 Supabase Dashboard 手动运行 SQL:', ANSI_YELLOW);
    log('   文件位置: supabase/migrations/20250115153000_add_user_profiles.sql', ANSI_YELLOW);
  }

  // 6. 部署 Edge Function
  log('\n⚡ 部署 admin-api Edge Function...', ANSI_YELLOW);

  const deployResult = exec(
    'npx supabase functions deploy admin-api --no-verify-jwt',
    '部署 Edge Function'
  );

  if (!deployResult.success) {
    log('\n⚠️  Edge Function 部署失败，可能需要手动执行', ANSI_YELLOW);
    log('   请登录 Supabase Dashboard 手动部署 Edge Function', ANSI_YELLOW);
  }

  // 7. 完成信息
  log('\n========================================', ANSI_GREEN);
  log('   部署完成！', ANSI_GREEN);
  log('========================================\n', ANSI_GREEN);

  log('📝 下一步:', ANSI_YELLOW);
  log('   1. 登录 Supabase Dashboard 验证表已创建', ANSI_RESET);
  log('   2. 使用 2283161526@qq.com 登录应用', ANSI_RESET);
  log('   3. 在用户菜单中查找"管理员面板"选项', ANSI_RESET);
  log('   4. 如果没有显示，检查 user_profiles 表中的角色设置\n', ANSI_RESET);

  log('📚 详细文档请查看: DEPLOY_ADMIN.md\n', ANSI_BLUE);
}

main().catch((error) => {
  log(`\n❌ 发生错误: ${error.message}`, ANSI_RED);
  console.error(error);
  process.exit(1);
});
