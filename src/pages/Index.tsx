import { useState, useCallback, useEffect } from 'react';
import { Header } from '@/components/Header';
import { MessagePushPanel } from '@/components/MessagePushPanel';
import { WatchlistPanel } from '@/components/WatchlistPanel';
import { SettingsDialog } from '@/components/SettingsDialog';
import { EmailPreferencesPanel } from '@/components/EmailPreferencesPanel';
import { EmailSystemDiagnostics } from '@/components/EmailSystemDiagnostics';
import { Alert, MonitoringSettings } from '@/types/stock';
import { toast } from 'sonner';
import { useWatchlist } from '@/hooks/useWatchlist';

const Index = () => {
  const {
    stocks,
    isLoading,
    isAuthenticated,
    addStock,
    removeStock,
    refreshQuotes,
    reload
  } = useWatchlist();

  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showEmailSettings, setShowEmailSettings] = useState(false);
  const [settings, setSettings] = useState<MonitoringSettings>({
    interval: 300,
    enableNews: true,
    enablePriceAlerts: true,
    enableVolumeAlerts: true,
    priceChangeThreshold: 3,
    volumeChangeThreshold: 150,
  });

  const unreadAlerts = alerts.filter(a => !a.read).length;

  const handleToggleMonitoring = () => {
    setIsMonitoring(prev => !prev);
    toast(isMonitoring ? '监控已暂停' : '监控已启动', {
      description: isMonitoring ? '您可以随时恢复监控' : '开始跟踪自选股关键信息',
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header
        unreadAlerts={unreadAlerts}
        isMonitoring={isMonitoring}
        onToggleMonitoring={handleToggleMonitoring}
        onOpenSettings={() => setShowSettings(true)}
        onOpenEmailSettings={() => setShowEmailSettings(true)}
        onOpenAlerts={() => {}}
        isAIScanning={false}
        actionableCount={0}
      />

      {/* 核心功能区域 */}
      <main className="p-4 md:p-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 左侧：自选股管理 */}
            <div className="lg:col-span-1">
              <WatchlistPanel
                stocks={stocks}
                isLoading={isLoading}
                isAuthenticated={isAuthenticated}
                onAddStock={addStock}
                onRemoveStock={removeStock}
                onRefresh={refreshQuotes}
              />
            </div>
            
            {/* 右侧：消息推送面板 */}
            <div className="lg:col-span-2">
              <MessagePushPanel watchlistStocks={stocks} />
            </div>
          </div>
        </div>
      </main>
      
      <SettingsDialog
        settings={settings}
        open={showSettings}
        onClose={() => setShowSettings(false)}
        onUpdate={setSettings}
      />

      <EmailPreferencesPanel
        open={showEmailSettings}
        onOpenChange={setShowEmailSettings}
      />

      {/* 邮件系统诊断工具 */}
      <EmailSystemDiagnostics />
    </div>
  );
};

export default Index;
