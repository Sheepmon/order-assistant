import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Badge } from './ui/badge';
import { useApp } from '../context/AppContext';
import { Product } from '../types';
import { addMonths, format, parseISO, subMonths } from 'date-fns'; // 建議使用 date-fns 處理日期

interface ProductDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}

export function ProductDetailDialog({ open, onOpenChange, product }: ProductDetailDialogProps) {
  const { categories, vendors, statuses } = useApp();

  if (!product) return null;

  const category = categories.find(c => c.id === product.categoryId);
  const vendor = vendors.find(v => v.id === product.vendorId);
  const status = statuses.find(s => s.id === product.statusId);

  // --- 新增日期計算邏輯 ---
  const calculateReturnDates = () => {
    if (!product.expiryDate || !category) return null;
    try {
      const expiry = parseISO(product.expiryDate);
      // 最遲退貨日：有效期限 - 退貨期限月數
      const deadline = subMonths(expiry, category.returnPeriod || 0);
      // 退貨開始日：最遲退貨日 - 緩衝期月數
      const startDate = subMonths(deadline, category.bufferPeriod || 0);
      
      return {
        start: format(startDate, 'yyyy-MM-dd'),
        deadline: format(deadline, 'yyyy-MM-dd')
      };
    } catch (e) {
      return null;
    }
  };

  const returnDates = calculateReturnDates();

  const DetailRow = ({ label, value }: { label: string; value: string | number | undefined }) => (
    <div className="flex justify-between py-2 border-b">
      <span className="text-zinc-600 text-sm">{label}</span>
      <span className="font-medium text-sm">{value || '-'}</span>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* 修正：DialogContent 內的 [X] 通常是內建的，若要完全隱藏需透過 CSS 或是使用的 UI 套件設定 */}
      <DialogContent className="max-w-md [&>button]:hidden"> 
        <DialogHeader>
          <DialogTitle>商品詳細資訊</DialogTitle>
          <DialogDescription className="sr-only">查看商品的完整資訊</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            {vendor && <Badge variant="secondary" className="bg-blue-100 text-blue-700">{vendor.name}</Badge>}
            {category && <Badge variant="secondary" className="bg-green-100 text-green-700">{category.name}</Badge>}
            {status && (
              <Badge variant="secondary" className="bg-red-100 text-red-700">
                {status.symbol} - {status.description}
              </Badge>
            )}
          </div>

          <div className="space-y-0">
            <DetailRow label="商品名稱" value={product.name} />
            <DetailRow label="國際條碼" value={product.barcode} />
            <DetailRow label="店內碼" value={product.internalCode} />
            <DetailRow label="單別（廠商）" value={vendor?.name} />
            <DetailRow label="分類" value={category?.name} />
            <DetailRow label="狀態" value={status ? `${status.symbol} - ${status.description}` : undefined} />
            <DetailRow label="有效期限" value={product.expiryDate} />
            <DetailRow label="電腦庫存" value={product.systemStock} />
            <DetailRow label="實際庫存" value={product.actualStock} />
            <DetailRow label="庫存差異" value={product.actualStock - product.systemStock} />
          </div>

          {/* 退貨資訊：已修改為日期顯示 */}
          {returnDates && (
            <div className="bg-orange-50 p-3 rounded-md border border-orange-200">
              <p className="text-sm font-medium text-orange-800 mb-1">退貨資訊</p>
              <p className="text-xs text-orange-700">
                退貨期間：{returnDates.start} 至 {returnDates.deadline}
              </p>
              <p className="text-[10px] text-orange-600 mt-1">
                (依分類設定：退貨限期 {category?.returnPeriod} 個月，緩衝 {category?.bufferPeriod} 個月計算)
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}