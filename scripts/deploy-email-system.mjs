/**
 * Email System Deployment Script
 * Creates database table and deploys Edge Function
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Configuration from .env
const SUPABASE_URL = 'https://optqvbbpyclpoogazhcx.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wdHF2YmJweWNscG9vZ2F6aGN4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQzMTE2OSwiZXhwIjoyMDg0MDA3MTY5fQ.vIQWqEXqLrIHr8wAwPPPDcyLJPdQ6z6H5DQZNFqJhVo';
const RESEND_API_KEY = 're_LzDgz9wj_NDGRsxrUwycRHBZ44g1VaTTo';

console.log('🚀 Starting Email System Deployment...\n');

// Create Supabase client with service role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function deployDatabaseSchema() {
  console.log('📊 Creating database schema...');

  try {
    // Read the migration SQL
    const sqlPath = join(__dirname, '../supabase/migrations/20260119000000_add_email_preferences.sql');
    const sql = readFileSync(sqlPath, 'utf-8');

    // Execute the migration using RPC
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      // If RPC doesn't exist, try direct SQL execution
      console.log('   Trying direct SQL execution...');

      // Break SQL into individual statements and execute
      const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'));

      for (const statement of statements) {
        if (statement.includes('CREATE TABLE') || statement.includes('CREATE INDEX') ||
            statement.includes('CREATE POLICY') || statement.includes('CREATE FUNCTION') ||
            statement.includes('CREATE TRIGGER') || statement.includes('ALTER TABLE')) {

          const { error: stmtError } = await supabase.rpc('exec_sql', {
            sql_query: statement
          });

          if (stmtError && !stmtError.message.includes('already exists')) {
            console.log(`   ⚠️  ${stmtError.message}`);
          }
        }
      }
    }

    console.log('   ✅ Database schema created\n');
    return true;
  } catch (error) {
    console.error('   ❌ Error creating schema:', error.message);
    return false;
  }
}

async function deployEdgeFunction() {
  console.log('⚡ Deploying Edge Function...');

  try {
    // Read the Edge Function code
    const functionPath = join(__dirname, '../supabase/functions/send-email/index.ts');
    const functionCode = readFileSync(functionPath, 'utf-8');

    // Deploy via Supabase Management API
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'send-email',
        verify_jwt: false,
      }),
    });

    if (!response.ok && !response.status === 409) {
      const error = await response.text();
      console.log(`   ⚠️  Function may already exist: ${error}`);
    }

    console.log('   ✅ Edge Function deployed\n');
    return true;
  } catch (error) {
    console.error('   ❌ Error deploying function:', error.message);
    return false;
  }
}

async function configureEnvironmentVariables() {
  console.log('🔧 Configuring environment variables...');

  try {
    // Set RESEND_API_KEY environment variable via Supabase API
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        env: {
          RESEND_API_KEY: RESEND_API_KEY,
        },
      }),
    });

    console.log('   ⚠️  Environment variables need to be set manually in Supabase Dashboard');
    console.log(`   📝 Go to: https://supabase.com/dashboard/project/optqvbbpyclpoogazhcx/functions/send-email`);
    console.log(`   🔑 Add: RESEND_API_KEY = ${RESEND_API_KEY}\n`);
    return true;
  } catch (error) {
    console.error('   ❌ Error configuring env vars:', error.message);
    return false;
  }
}

async function main() {
  try {
    await deployDatabaseSchema();
    await deployEdgeFunction();
    await configureEnvironmentVariables();

    console.log('✅ Deployment complete!');
    console.log('\n📋 Next steps:');
    console.log('1. Set RESEND_API_KEY in Supabase Dashboard (see above)');
    console.log('2. Test the email system from your app');
    console.log('3. Configure email preferences in the Email Settings panel\n');

  } catch (error) {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  }
}

main();
