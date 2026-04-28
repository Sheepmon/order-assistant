import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useApp } from '../context/AppContext';
import { Product } from '../types';
import { toast } from 'sonner';
import { Camera, ScanLine } from 'lucide-react';
// 引入掃描庫與格式枚舉
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

interface EditProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}

export function EditProductDialog({ open, onOpenChange, product }: EditProductDialogProps) {
  const { categories, vendors, statuses, updateProduct } = useApp();
  const [formData, setFormData] = useState<Partial<Product>>({});
  const [isScanning, setIsScanning] = useState(false);
  
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const SCANNER_ID = "edit-product-scanner";

  useEffect(() => {
    if (product && open) {
      setFormData(product);
    }
  }, [product, open]);

  useEffect(() => {
    if (!isScanning) {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
      return;
    }

    const html5QrCode = new Html5Qrcode(SCANNER_ID, {
      verbose: false,
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
        Html5QrcodeSupportedFormats.QR_CODE
      ]
    } as any);
    
    scannerRef.current = html5QrCode;

    const startScanner = async () => {
      try {
        await html5QrCode.start(
          { facingMode: "environment" },
          { 
            fps: 10, 
            qrbox: { width: 250, height: 150 },
            disableFlip: true 
          },
          (decodedText) => {
            setFormData(prev => ({ ...prev, barcode: decodedText }));
            setIsScanning(false); 
            toast.success("條碼讀取成功");
          },
          () => {}
        );
      } catch (err) {
        console.error("編輯掃描器啟動失敗:", err);
        setIsScanning(false);
      }
    };

    startScanner();

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [isScanning]);

  const handleSave = () => {
    if (product && formData.name && formData.barcode) {
      updateProduct(product.id, formData);
      toast.success('商品資訊已更新');
      onOpenChange(false);
    } else {
      toast.error('請填寫完整資訊');
    }
  };

  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={(val) => {
      onOpenChange(val);
      if (!val) setIsScanning(false);
    }}>
      <DialogContent className="w-[95%] max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">編輯商品資訊</DialogTitle>
          <DialogDescription className="sr-only">修改商品的基本資料與庫存</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <style>{`
            #${SCANNER_ID} video {
              object-fit: cover !important;
              border-radius: 0.75rem;
            }
            #${SCANNER_ID} b, #${SCANNER_ID} span { display: none !important; }
          `}</style>

          {/* 國際條碼 */}
          <div className="grid gap-2">
            <Label htmlFor="edit-barcode" className="font-bold text-zinc-700">國際條碼</Label>
            <div className="flex gap-2">
              <Input
                id="edit-barcode"
                value={formData.barcode || ''}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                className="flex-1 h-12 rounded-xl"
              />
              <Button 
                type="button"
                variant="outline" 
                className={`h-12 w-12 p-0 rounded-xl shrink-0 ${isScanning ? 'bg-red-50 text-red-500 border-red-200' : ''}`}
                onClick={() => setIsScanning(!isScanning)}
              >
                <Camera className="w-6 h-6" />
              </Button>
            </div>
            
            {isScanning && (
              <div className="relative aspect-video bg-black rounded-xl overflow-hidden mt-2 border-2 border-[#88AA00]">
                <div id={SCANNER_ID} className="w-full h-full"></div>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-24 border-2 border-[#88AA00]/50 rounded-lg relative">
                    <ScanLine className="w-full text-[#88AA00] absolute top-1/2 -translate-y-1/2 animate-pulse" />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* 店內碼 */}
            <div className="grid gap-2">
              <Label htmlFor="edit-internalCode" className="font-bold text-zinc-700">店內碼 (簡碼)</Label>
              <Input
                id="edit-internalCode"
                value={formData.internalCode || ''}
                onChange={(e) => setFormData({ ...formData, internalCode: e.target.value })}
                placeholder="例如: 123"
                className="h-12 rounded-xl"
              />
            </div>
            {/* 目前庫存 */}
            <div className="grid gap-2">
              <Label htmlFor="edit-stock" className="font-bold text-zinc-700">目前庫存</Label>
              <Input
                id="edit-stock"
                type="number"
                value={formData.actualStock || 0}
                onChange={(e) => setFormData({ ...formData, actualStock: parseInt(e.target.value) || 0 })}
                className="h-12 rounded-xl"
              />
            </div>
          </div>

          {/* 商品名稱 */}
          <div className="grid gap-2">
            <Label htmlFor="edit-name" className="font-bold text-zinc-700">商品名稱</Label>
            <Input
              id="edit-name"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="h-12 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label className="font-bold text-zinc-700">所屬廠商</Label>
              <Select 
                value={formData.vendorId} 
                onValueChange={(val) => setFormData({ ...formData, vendorId: val })}
              >
                <SelectTrigger className="h-12 rounded-xl">
                  <SelectValue placeholder="選擇廠商" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label className="font-bold text-zinc-700">商品分類</Label>
              <Select 
                value={formData.categoryId} 
                onValueChange={(val) => setFormData({ ...formData, categoryId: val })}
              >
                <SelectTrigger className="h-12 rounded-xl">
                  <SelectValue placeholder="選擇分類" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 特殊狀態 */}
          <div className="grid gap-2">
            <Label className="font-bold text-zinc-700">特殊狀態標記</Label>
            <Select 
              value={formData.statusId || 'none'} 
              onValueChange={(val) => setFormData({ ...formData, statusId: val === 'none' ? undefined : val })}
            >
              <SelectTrigger className="h-12 rounded-xl">
                <SelectValue placeholder="無特殊狀態" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">無</SelectItem>
                {statuses.map((s: any) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.symbol} {s.name || s.label || ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 備註欄位 */}
          <div className="grid gap-2">
            <Label htmlFor="edit-notes" className="font-bold text-zinc-700">備註資訊</Label>
            <textarea
              id="edit-notes"
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="輸入藥品位置、用法或其它備註..."
              className="flex min-h-[80px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#88AA00]/20 focus:border-[#88AA00]"
            />
          </div>
        </div>

        <DialogFooter className="flex flex-row gap-3 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1 h-12 rounded-xl">
            取消
          </Button>
          <Button onClick={handleSave} className="flex-1 h-12 bg-[#88AA00] hover:bg-[#779900] text-white rounded-xl font-bold shadow-md">
            儲存修改
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}