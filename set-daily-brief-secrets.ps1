$env:SUPABASE_ACCESS_TOKEN = "sbp_800f512c0447fc5d678b158681a8483b75993caa"
Set-Location "C:\Users\86151\remix-of-portfolio-guardian"

echo "Setting DAILY_BRIEF_SUPABASE_URL..."
& "C:\Users\86151\.supabase\supabase.exe" secrets set DAILY_BRIEF_SUPABASE_URL="https://ayjxvejaztusajdntbkh.supabase.co" --project-ref ayjxvejaztusajdntbkh

echo "Setting DAILY_BRIEF_ANON_KEY..."
& "C:\Users\86151\.supabase\supabase.exe" secrets set DAILY_BRIEF_ANON_KEY="sb_publishable_XCXJUsmHkiQTMvA1CuE6Wg_PGHMyM1J" --project-ref ayjxvejaztusajdntbkh

echo "Setting DAILY_BRIEF_SERVICE_KEY..."
& "C:\Users\86151\.supabase\supabase.exe" secrets set DAILY_BRIEF_SERVICE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphem11c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQzMTE2OSwiZXhwIjoyMDg0MDA3MTY5fQ.vIQWqEXqLrIHr8wAwPPPDcyLJPdQ6z6H5DQZNFqJhVo" --project-ref ayjxvejaztusajdntbkh

echo "All secrets set successfully!"
