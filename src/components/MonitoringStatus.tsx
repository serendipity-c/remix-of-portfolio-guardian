import { useEffect, useState } from 'react';
import { Activity, Clock, RefreshCw } from 'lucide-react';
import { MonitoringSettings } from '@/types/stock';
import { cn } from '@/lib/utils';

interface MonitoringStatusProps {
  isMonitoring: boolean;
  settings: MonitoringSettings;
  lastScan: Date | null;
  onManualScan: () => void;
}

export function MonitoringStatus({ 
  isMonitoring, 
  settings, 
  lastScan,
  onManualScan 
}: MonitoringStatusProps) {
  const [countdown, setCountdown] = useState(settings.interval);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (!isMonitoring) {
      setCountdown(settings.interval);
      return;
    }

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          // Trigger scan animation
          setIsScanning(true);
          setTimeout(() => setIsScanning(false), 1000);
          return settings.interval;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isMonitoring, settings.interval]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleManualScan = () => {
    setIsScanning(true);
    onManualScan();
    setTimeout(() => setIsScanning(false), 1000);
  };

  return (
    <div className="glass-card rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300",
            isMonitoring ? "bg-primary/20" : "bg-muted",
            isScanning && "animate-pulse"
          )}>
            <Activity className={cn(
              "w-6 h-6 transition-colors",
              isMonitoring ? "text-primary" : "text-muted-foreground"
            )} />
          </div>
          
          <div>
            <div className="flex items-center gap-2">
              <span className={cn(
                "w-2 h-2 rounded-full",
                isMonitoring ? "bg-gain animate-pulse" : "bg-muted-foreground"
              )} />
              <span className="font-medium text-foreground">
                {isMonitoring ? '监控运行中' : '监控已暂停'}
              </span>
            </div>
            
            {lastScan && (
              <p className="text-xs text-muted-foreground mt-1">
                上次扫描: {lastScan.toLocaleTimeString('zh-CN')}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {isMonitoring && (
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg px-3 py-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="font-mono text-lg text-primary">
                {formatCountdown(countdown)}
              </span>
            </div>
          )}
          
          <button
            onClick={handleManualScan}
            className={cn(
              "p-2 rounded-lg transition-all duration-300",
              "bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground",
              isScanning && "animate-spin"
            )}
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>
      
      {/* Progress bar */}
      {isMonitoring && (
        <div className="mt-4 h-1 bg-secondary rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary transition-all duration-1000 ease-linear"
            style={{ 
              width: `${((settings.interval - countdown) / settings.interval) * 100}%` 
            }}
          />
        </div>
      )}
    </div>
  );
}
