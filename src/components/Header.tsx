import { useState } from 'react';
import { Activity, Bell, Settings, TrendingUp, Brain, User, LogOut, LogIn, Shield, Download, Loader2, Mail } from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { AuthDialog } from './AuthDialog';
import { AdminPanel } from './admin';
import { toast } from 'sonner';

interface HeaderProps {
  unreadAlerts: number;
  isMonitoring: boolean;
  onToggleMonitoring: () => void;
  onOpenSettings: () => void;
  onOpenEmailSettings?: () => void;
  onOpenAlerts: () => void;
  isAIScanning?: boolean;
  actionableCount?: number;
}

export function Header({
  unreadAlerts,
  isMonitoring,
  onToggleMonitoring,
  onOpenSettings,
  onOpenEmailSettings,
  onOpenAlerts,
  isAIScanning = false,
  actionableCount = 0,
}: HeaderProps) {
  const { user, isAuthenticated, signOut, isLoading } = useAuth();
  const { isAdmin } = useAdmin();
  const [showAuthDialog, setShowAuthDialog] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const exportToExcel = async () => {
    setIsExporting(true);
    toast.info('正在获取股票数据，请稍候...');

    try {
      const { data, error } = await supabase.functions.invoke('market-data', {
        body: { action: 'stock_list' }
      });

      if (error || data?.code !== 0) {
        throw new Error('获取A股数据失败');
      }

      const aShareStocks = data.data || [];

      const aShareData = aShareStocks.map((stock: any, index: number) => ({
        '序号': index + 1,
        '股票代码': stock.symbol,
        '股票名称': stock.name,
        '市场': stock.market === 'SH' ? '上海' : '深圳',
        '交易所代码': stock.market === 'SH' ? `${stock.symbol}.SH` : `${stock.symbol}.SZ`,
        '行业': stock.industry || '-',
        '上市日期': stock.listDate ? `${stock.listDate.slice(0,4)}-${stock.listDate.slice(4,6)}-${stock.listDate.slice(6,8)}` : '-',
      }));

      const hkStocks = [
        { symbol: '00700', name: '腾讯控股', industry: '互联网' },
        { symbol: '09988', name: '阿里巴巴-SW', industry: '电子商务' },
        { symbol: '03690', name: '美团-W', industry: '本地生活服务' },
        { symbol: '09618', name: '京东集团-SW', industry: '电子商务' },
        { symbol: '01810', name: '小米集团-W', industry: '消费电子' },
        { symbol: '09888', name: '百度集团-SW', industry: '互联网' },
        { symbol: '00939', name: '建设银行', industry: '银行' },
        { symbol: '01398', name: '工商银行', industry: '银行' },
        { symbol: '03988', name: '中国银行', industry: '银行' },
        { symbol: '00941', name: '中国移动', industry: '电信' },
        { symbol: '00388', name: '香港交易所', industry: '金融服务' },
        { symbol: '02318', name: '中国平安', industry: '保险' },
        { symbol: '00883', name: '中国海洋石油', industry: '能源' },
        { symbol: '00005', name: '汇丰控股', industry: '银行' },
        { symbol: '01299', name: '友邦保险', industry: '保险' },
        { symbol: '02020', name: '安踏体育', industry: '体育用品' },
        { symbol: '00175', name: '吉利汽车', industry: '汽车' },
        { symbol: '01211', name: '比亚迪股份', industry: '汽车' },
        { symbol: '02269', name: '药明生物', industry: '生物科技' },
        { symbol: '00981', name: '中芯国际', industry: '半导体' },
        { symbol: '01024', name: '快手-W', industry: '社交媒体' },
        { symbol: '02015', name: '理想汽车-W', industry: '新能源汽车' },
        { symbol: '09868', name: '小鹏汽车-W', industry: '新能源汽车' },
        { symbol: '09626', name: '哔哩哔哩-SW', industry: '视频平台' },
        { symbol: '09633', name: '农夫山泉', industry: '饮料' },
        { symbol: '09961', name: '携程集团-S', industry: '在线旅游' },
        { symbol: '09999', name: '网易-S', industry: '游戏' },
        { symbol: '06618', name: '京东健康', industry: '医疗健康' },
        { symbol: '02382', name: '舜宇光学科技', industry: '光学器件' },
        { symbol: '02331', name: '李宁', industry: '体育用品' },
      ];

      const hkStockData = hkStocks.map((stock, index) => ({
        '序号': index + 1,
        '股票代码': stock.symbol,
        '股票名称': stock.name,
        '市场': '香港',
        '交易所代码': `${stock.symbol}.HK`,
        '行业': stock.industry,
      }));

      const workbook = XLSX.utils.book_new();
      const aShareSheet = XLSX.utils.json_to_sheet(aShareData);
      aShareSheet['!cols'] = [{ wch: 8 }, { wch: 12 }, { wch: 20 }, { wch: 8 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
      XLSX.utils.book_append_sheet(workbook, aShareSheet, 'A股股票列表');

      const hkSheet = XLSX.utils.json_to_sheet(hkStockData);
      hkSheet['!cols'] = [{ wch: 8 }, { wch: 12 }, { wch: 25 }, { wch: 8 }, { wch: 15 }, { wch: 15 }];
      XLSX.utils.book_append_sheet(workbook, hkSheet, '港股股票列表');

      const today = new Date().toISOString().split('T')[0];
      XLSX.writeFile(workbook, `A股港股股票列表_${today}.xlsx`);

      toast.success(`导出成功！共导出 ${aShareStocks.length} 只A股和 ${hkStocks.length} 只港股`);
    } catch (error) {
      console.error('导出失败:', error);
      toast.error('导出失败，请稍后重试');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      toast.error('登出失败');
    } else {
      toast.success('已登出');
    }
  };

  return (
    <>
      <header className="glass-card border-b border-border/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center glow-effect">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-foreground">智盯盘</h1>
                <p className="text-xs text-muted-foreground">基金经理AI助手</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* AI Scanning Status */}
            {isMonitoring && (
              <div className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                isAIScanning 
                  ? "bg-primary/20 text-primary animate-pulse" 
                  : "bg-secondary/50 text-muted-foreground"
              )}>
                <Brain className={cn("w-3.5 h-3.5", isAIScanning && "animate-spin")} />
                <span>{isAIScanning ? 'AI分析中...' : 'AI监控中'}</span>
                {actionableCount > 0 && !isAIScanning && (
                  <Badge className="ml-1 h-4 px-1.5 bg-warning text-warning-foreground text-[10px]">
                    {actionableCount}
                  </Badge>
                )}
              </div>
            )}

            {/* Monitoring Status */}
            <Button
              variant={isMonitoring ? "default" : "outline"}
              size="sm"
              onClick={onToggleMonitoring}
              className={`gap-2 ${isMonitoring ? 'glow-effect' : ''}`}
            >
              <Activity className={`w-4 h-4 ${isMonitoring ? 'animate-pulse-subtle' : ''}`} />
              {isMonitoring ? '监控中' : '已暂停'}
            </Button>

            {/* Alerts */}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={onOpenAlerts}
            >
              <Bell className="w-5 h-5" />
              {unreadAlerts > 0 && (
                <Badge 
                  className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-loss text-xs"
                >
                  {unreadAlerts}
                </Badge>
              )}
            </Button>

            {/* Export Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={exportToExcel}
              disabled={isExporting}
              title="导出股票列表"
            >
              {isExporting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Download className="w-5 h-5" />
              )}
            </Button>

            {/* Email Settings */}
            {onOpenEmailSettings && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onOpenEmailSettings}
                title="邮件设置"
              >
                <Mail className="w-5 h-5" />
              </Button>
            )}

            {/* Settings */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onOpenSettings}
            >
              <Settings className="w-5 h-5" />
            </Button>

            {/* User Auth */}
            {isLoading ? (
              <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
            ) : isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2">
                    <p className="text-sm font-medium truncate">{user?.email}</p>
                    <p className="text-xs text-muted-foreground">已登录</p>
                  </div>
                  <DropdownMenuSeparator />
                  {isAdmin && (
                    <DropdownMenuItem onClick={() => setShowAdminPanel(true)} className="cursor-pointer">
                      <Shield className="w-4 h-4 mr-2" />
                      管理员面板
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive cursor-pointer">
                    <LogOut className="w-4 h-4 mr-2" />
                    退出登录
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAuthDialog(true)}
                className="gap-2"
              >
                <LogIn className="w-4 h-4" />
                登录
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Auth Dialog */}
      <AuthDialog
        open={showAuthDialog}
        onClose={() => setShowAuthDialog(false)}
        onSuccess={() => setShowAuthDialog(false)}
      />

      {/* Admin Panel */}
      <AdminPanel
        open={showAdminPanel}
        onOpenChange={setShowAdminPanel}
      />
    </>
  );
}
