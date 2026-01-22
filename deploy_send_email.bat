@echo off
echo ===================================
echo Deploying send-email Edge Function
echo ===================================
set SUPABASE_ACCESS_TOKEN=sbp_eccb1d36bacf62a9ad1ae1ad3d3f0bfb1936526a
cd /d "C:\Users\86151\remix-of-portfolio-guardian"
echo.
echo Deploying send-email...
npx supabase functions deploy send-email --project-ref ayjxvejaztusajdntbkh
echo.
echo ===================================
echo Deployment complete!
echo ===================================
pause
