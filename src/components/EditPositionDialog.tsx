import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Position {
  id: string;
  symbol: string;
  name: string;
  quantity: number;
  avg_cost: number;
  current_price: number | null;
}

interface EditPositionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  position: Position;
  onPositionUpdated: () => void;
}

export function EditPositionDialog({
  open,
  onOpenChange,
  position,
  onPositionUpdated,
}: EditPositionDialogProps) {
  const [quantity, setQuantity] = useState(position.quantity.toString());
  const [avgCost, setAvgCost] = useState(position.avg_cost.toFixed(2));
  const [targetPrice, setTargetPrice] = useState('');
  const [stopLossPrice, setStopLossPrice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setQuantity(position.quantity.toString());
      setAvgCost(position.avg_cost.toFixed(2));
      setTargetPrice('');
      setStopLossPrice('');
    }
  }, [open, position]);

  const handleSave = async () => {
    const qty = parseInt(quantity);
    const cost = parseFloat(avgCost);

    if (isNaN(qty) || qty <= 0 || isNaN(cost) || cost <= 0) {
      return;
    }

    setIsSaving(true);
    try {
      const marketValue = qty * (position.current_price || cost);
      const unrealizedPnl = marketValue - (qty * cost);

      const { error } = await supabase
        .from('paper_positions')
        .update({
          quantity: qty,
          avg_cost: cost,
          market_value: marketValue,
          unrealized_pnl: unrealizedPnl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', position.id);

      if (!error) {
        onPositionUpdated();
        onOpenChange(false);
      } else {
        console.error('更新持仓失败:', error);
      }
    } catch (err) {
      console.error('更新持仓失败:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const currentPrice = position.current_price || position.avg_cost;
  const newQty = parseInt(quantity) || 0;
  const newCost = parseFloat(avgCost) || 0;
  const newMarketValue = newQty * currentPrice;
  const newPnl = newMarketValue - (newQty * newCost);
  const pnlPercent = newCost > 0 ? ((currentPrice - newCost) / newCost) * 100 : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>编辑持仓</DialogTitle>
          <DialogDescription>
            {position.name} ({position.symbol})
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 当前价格信息 */}
          <div className="p-3 rounded-lg bg-muted/30">
            <p className="text-sm text-muted-foreground">当前价格</p>
            <p className="text-lg font-mono-numbers font-medium">
              ¥{currentPrice.toFixed(2)}
            </p>
          </div>

          {/* 持仓数量和成本 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>持仓数量（股）</Label>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                min="1"
                step="100"
              />
            </div>
            <div className="space-y-2">
              <Label>买入成本（元）</Label>
              <Input
                type="number"
                value={avgCost}
                onChange={(e) => setAvgCost(e.target.value)}
                min="0.01"
                step="0.01"
              />
            </div>
          </div>

          {/* 目标价和止损价（可选） */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>目标价（可选）</Label>
              <Input
                type="number"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder="设置卖出目标"
                min="0.01"
                step="0.01"
              />
            </div>
            <div className="space-y-2">
              <Label>止损价（可选）</Label>
              <Input
                type="number"
                value={stopLossPrice}
                onChange={(e) => setStopLossPrice(e.target.value)}
                placeholder="设置止损点"
                min="0.01"
                step="0.01"
              />
            </div>
          </div>

          {/* 盈亏预览 */}
          <div className="p-3 rounded-lg bg-muted/30 space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">持仓市值</span>
              <span className="font-mono-numbers">¥{newMarketValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">浮动盈亏</span>
              <span className={`font-mono-numbers ${newPnl > 0 ? 'text-gain' : newPnl < 0 ? 'text-loss' : ''}`}>
                {newPnl >= 0 ? '+' : ''}¥{newPnl.toFixed(2)} ({pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(2)}%)
              </span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
