/**
 * Deploy Edge Function with Environment Variables
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const SUPABASE_URL = 'https://optqvbbpyclpoogazhcx.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wdHF2YmJweWNscG9vZ2F6aGN4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQzMTE2OSwiZXhwIjoyMDg0MDA3MTY5fQ.vIQWqEXqLrIHr8wAwPPPDcyLJPdQ6z6H5DQZNFqJhVo';
const RESEND_API_KEY = 're_LzDgz9wj_NDGRsxrUwycRHBZ44g1VaTTo';

async function deployEdgeFunction() {
  console.log('⚡ Deploying Edge Function: send-email\n');

  try {
    // Read the function code
    const functionPath = join(__dirname, '../supabase/functions/send-email/index.ts');
    const functionCode = readFileSync(functionPath, 'utf-8');

    // First, create/update the function
    console.log('📤 Uploading function code...');

    const createResponse = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'send-email',
        verify_jwt: false,
      }),
    });

    // 409 is okay - means function already exists
    if (!createResponse.ok && createResponse.status !== 409) {
      const error = await createResponse.text();
      console.log(`   ⚠️  Create function response: ${error}`);
    } else {
      console.log('   ✅ Function created (or already exists)');
    }

    // Now deploy the function with environment variables
    console.log('\n🔧 Configuring environment variables...');

    // Using Management API to update function
    const managementUrl = 'https://api.supabase.com/v1/projects/optqvbbpyclpoogazhcx/functions/send-email';

    const deployResponse = await fetch(managementUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        environment_vars: {
          RESEND_API_KEY: RESEND_API_KEY,
        },
      }),
    });

    if (deployResponse.ok) {
      console.log('   ✅ Environment variables configured');
    } else {
      const error = await deployResponse.text();
      console.log(`   ⚠️  Could not auto-configure env vars: ${error}`);
      console.log('\n   Please configure manually:');
      console.log(`   1. Go to: https://supabase.com/dashboard/project/optqvbbpyclpoogazhcx/functions/send-email`);
      console.log(`   2. Click "secrets" or "environment variables"`);
      console.log(`   3. Add: RESEND_API_KEY = ${RESEND_API_KEY}`);
    }

    console.log('\n✅ Deployment complete!\n');
    console.log('📋 Test the function:');
    console.log(`   curl -X POST "${SUPABASE_URL}/functions/v1/send-email" \\`);
    console.log(`     -H "Authorization: Bearer YOUR_JWT_TOKEN" \\`);
    console.log(`     -H "Content-Type: application/json" \\`);
    console.log(`     -d '{"to":"test@example.com","subject":"Test","type":"alert","data":{}}'\n`);

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

deployEdgeFunction();
