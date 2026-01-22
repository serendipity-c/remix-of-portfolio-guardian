/**
 * 邮件系统诊断组件
 * 在开发环境中添加到页面以诊断邮件系统问题
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { diagnoseEmailSystem, logDiagnosticResults, DiagnosticResult } from '@/services/diagnoseEmailTable';
import { Loader2, Bug, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

export function EmailSystemDiagnostics() {
  const [diagnosing, setDiagnosing] = useState(false);
  const [results, setResults] = useState<DiagnosticResult[]>([]);
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const runDiagnostics = async () => {
    setDiagnosing(true);
    try {
      const diagnosticResults = await diagnoseEmailSystem();
      setResults(diagnosticResults);
      logDiagnosticResults(diagnosticResults);
    } catch (error) {
      console.error('诊断过程出错:', error);
    } finally {
      setDiagnosing(false);
    }
  };

  if (!showDiagnostics) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowDiagnostics(true)}
          className="shadow-lg"
        >
          <Bug className="w-4 h-4 mr-2" />
          邮件系统诊断
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-96 max-h-[80vh] overflow-auto">
      <Card className="shadow-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Bug className="w-4 h-4" />
                邮件系统诊断
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                检查邮件系统配置和权限
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowDiagnostics(false)}
            >
              ×
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            onClick={runDiagnostics}
            disabled={diagnosing}
            className="w-full"
            size="sm"
          >
            {diagnosing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                诊断中...
              </>
            ) : (
              <>
                <Bug className="w-4 h-4 mr-2" />
                开始诊断
              </>
            )}
          </Button>

          {results.length > 0 && (
            <div className="space-y-2 mt-4">
              {results.map((result, index) => {
                const Icon = result.status === 'success' ? CheckCircle :
                  result.status === 'error' ? XCircle : AlertTriangle;
                const iconColor = result.status === 'success' ? 'text-green-500' :
                  result.status === 'error' ? 'text-red-500' : 'text-yellow-500';
                const bgColor = result.status === 'success' ? 'bg-green-50 dark:bg-green-950' :
                  result.status === 'error' ? 'bg-red-50 dark:bg-red-950' : 'bg-yellow-50 dark:bg-yellow-950';

                return (
                  <div
                    key={index}
                    className={`p-2 rounded ${bgColor} border border-${result.status === 'success' ? 'green' : result.status === 'error' ? 'red' : 'yellow'}-200 dark:border-${result.status === 'success' ? 'green' : result.status === 'error' ? 'red' : 'yellow'}-800`}
                  >
                    <div className="flex items-start gap-2">
                      <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${iconColor}`} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium">{result.step}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{result.message}</div>
                        {result.details && (
                          <details className="mt-1">
                            <summary className="text-xs cursor-pointer text-muted-foreground hover:text-foreground">
                              查看详情
                            </summary>
                            <pre className="text-xs mt-1 p-2 bg-background rounded overflow-x-auto">
                              {JSON.stringify(result.details, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {results.length > 0 && results.some(r => r.status === 'error') && (
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded">
              <p className="text-xs text-blue-800 dark:text-blue-200 font-medium mb-1">
                💡 建议
              </p>
              <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
                <li>• 确认在 Supabase Dashboard 中表已创建</li>
                <li>• 检查 RLS 策略是否正确配置</li>
                <li>• 确认用户已登录</li>
                <li>• 查看浏览器控制台的详细错误信息</li>
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
