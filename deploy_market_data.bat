@echo off
set SUPABASE_ACCESS_TOKEN=sbp_eccb1d36bacf62a9ad1ae1ad3d3f0bfb1936526a
cd /d "C:\Users\86151\remix-of-portfolio-guardian"
npx supabase functions deploy market-data --project-ref ayjxvejaztusajdntbkh
pause
