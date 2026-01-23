@echo off
SETLOCAL
SET "SUPABASE_ACCESS_TOKEN=sbp_800f512c0447fc5d678b158681a8483b75993caa"
cd /d "C:\Users\86151\remix-of-portfolio-guardian"

echo Linking project...
"C:\Users\86151\.supabase\supabase.exe" link --project-ref ayjxvejaztusajdntbkh

echo.
echo Running migration...
"C:\Users\86151\.supabase\supabase.exe" migration up --linked

ENDLOCAL
