/**
 * Creates the default Shutter Studio super admin user.
 *
 * Usage (from project root):
 *   npm run seed:admin
 *
 * Default credentials:
 *   Email:    admin@shutterstudio.com
 *   Password: ShutterStudio2026!
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@shutterstudio.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'ShutterStudio2026!';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Shutter Studio Admin';

const supabaseUrl = process.env.SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

async function main() {
  if (!supabaseUrl || !serviceRoleKey || supabaseUrl.includes('your-project')) {
    console.error('\n❌ Supabase is not configured.');
    console.error('   Update SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file first.\n');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log('\n🔧 Creating super admin user...\n');

  const { data: existingUsers } = await supabase.auth.admin.listUsers();
  const existing = existingUsers?.users?.find((user) => user.email === ADMIN_EMAIL);

  let userId = existing?.id;

  if (existing) {
    console.log(`ℹ️  User already exists: ${ADMIN_EMAIL}`);
    const { error: updateError } = await supabase.auth.admin.updateUserById(existing.id, {
      password: ADMIN_PASSWORD,
      email_confirm: true,
    });
    if (updateError) {
      console.error('❌ Failed to update user password:', updateError.message);
      process.exit(1);
    }
    console.log('✅ Password reset to default');
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: ADMIN_NAME },
    });

    if (error || !data.user) {
      console.error('❌ Failed to create user:', error?.message);
      process.exit(1);
    }

    userId = data.user.id;
    console.log(`✅ Auth user created: ${ADMIN_EMAIL}`);
  }

  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: userId,
      email: ADMIN_EMAIL,
      full_name: ADMIN_NAME,
      role: 'super_admin',
      is_active: true,
    },
    { onConflict: 'id' }
  );

  if (profileError) {
    console.error('❌ Failed to create profile:', profileError.message);
    console.error('   Make sure you ran supabase/migrations/001_initial_schema.sql first.');
    process.exit(1);
  }

  console.log('✅ Super admin profile created\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  Login credentials:');
  console.log(`  Email:    ${ADMIN_EMAIL}`);
  console.log(`  Password: ${ADMIN_PASSWORD}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('  Sign in at: http://localhost:5173/login\n');
}

main().catch((error) => {
  console.error('❌ Seed failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
