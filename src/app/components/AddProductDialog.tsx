import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { useApp } from '../context/AppContext';
import { Scan, X } from 'lucide-react';
import { toast } from 'sonner';
// 引入掃描庫 (需先執行 npm install html5-qrcode)
import { Html5Qrcode } from 'html5-qrcode';

interface AddProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialBarcode?: string;
}

export function AddProductDialog({ open, onOpenChange, initialBarcode = '' }: AddProductDialogProps) {
  const { categories, vendors, statuses, addProduct, products } = useApp(); // 從 useApp 取得現有 products

  const [formData, setFormData] = useState({
    barcode: initialBarcode,
    internalCode: '',
    name: '',
    statusId: '',
    vendorId: '',
    categoryId: '',
    expiryDate: '',
    systemStock: 0,
    actualStock: 0,
    notes: '',
  });

  // 控制掃描介面顯示
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const SCANNER_ID = "add-product-scanner";

  useEffect(() => {
    if (initialBarcode) {
      setFormData(prev => ({ ...prev, barcode: initialBarcode }));
    }
  }, [initialBarcode]);

  // 監控掃描狀態，開啟時啟動相機
  useEffect(() => {
    if (isScanning) {
      startScanner();
    } else {
      stopScanner();
    }
    return () => { stopScanner(); };
  }, [isScanning]);

  const startScanner = async () => {
    try {
      const html5QrCode = new Html5Qrcode(SCANNER_ID);
      scannerRef.current = html5QrCode;

      const config = { 
        fps: 10, 
        qrbox: { width: 250, height: 150 },
        aspectRatio: 1.0 
      };

      await html5QrCode.start(
        { facingMode: "environment" }, // 優先使用後置鏡頭
        config,
        (decodedText) => {
          // 掃描成功
          setFormData(prev => ({ ...prev, barcode: decodedText }));
          setIsScanning(false);
          toast.success(`掃描成功: ${decodedText}`);
        },
        () => {
          // 掃描中（持續偵測中，不需動作）
        }
      );
    } catch (err) {
      console.error("啟動掃描失敗:", err);
      toast.error("無法啟動相機，請檢查權限設定");
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
        scannerRef.current = null;
      } catch (err) {
        console.error("停止掃描失敗:", err);
      }
    }
  };

  const handleSubmit = () => {
    try {
      const cleanBarcode = formData.barcode.trim();
      const cleanInternalCode = formData.internalCode?.trim();

      if (!cleanBarcode) {
        toast.error('國際碼為必填項');
        return;
      }

      if (!formData.name.trim()) {
        toast.error('商品名稱為必填項');
        return;
      }

      // --- 重複檢查邏輯 ---
      const isBarcodeDuplicate = products.some(p => p.barcode === cleanBarcode);
      if (isBarcodeDuplicate) {
        toast.error(`新增失敗：國際碼 ${cleanBarcode} 已存在於資料庫中`);
        return;
      }

      if (cleanInternalCode) {
        if (!/^\d{6}$/.test(cleanInternalCode)) {
          toast.error('店內碼必須為6碼數字');
          return;
        }
        
        const isInternalDuplicate = products.some(p => p.internalCode === cleanInternalCode);
        if (isInternalDuplicate) {
          toast.error(`新增失敗：店內碼 ${cleanInternalCode} 已被其他商品使用`);
          return;
        }
      }
      // ------------------

      addProduct({
        barcode: cleanBarcode,
        internalCode: cleanInternalCode || undefined,
        name: formData.name.trim(),
        statusId: formData.statusId || undefined,
        vendorId: formData.vendorId || undefined,
        categoryId: formData.categoryId || undefined,
        expiryDate: formData.expiryDate || undefined,
        systemStock: Number(formData.systemStock),
        actualStock: Number(formData.actualStock),
        notes: formData.notes?.trim() || undefined,
      });

      toast.success('商品已新增');
      onOpenChange(false);
      resetForm();
    } catch (error) {
      console.error('新增商品錯誤:', error);
      toast.error('新增商品失敗，請稍後再試');
    }
  };

  const resetForm = () => {
    setFormData({
      barcode: '',
      internalCode: '',
      name: '',
      statusId: '',
      vendorId: '',
      categoryId: '',
      expiryDate: '',
      systemStock: 0,
      actualStock: 0,
      notes: '',
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(val) => {
        if (!val) setIsScanning(false);
        onOpenChange(val);
      }}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>新增商品</DialogTitle>
            <DialogDescription className="sr-only">填寫新商品的詳細資訊</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label className="text-red-600">國際碼 *</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  type="text"
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  placeholder="手動輸入或掃描..."
                  required
                />
                <Button 
                  type="button" 
                  variant={isScanning ? "destructive" : "outline"} 
                  size="icon" 
                  onClick={() => setIsScanning(!isScanning)}
                >
                  {isScanning ? <X className="w-4 h-4" /> : <Scan className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {/* 掃描預覽區塊 - 只在點擊掃描按鈕後出現 */}
            {isScanning && (
              <div className="relative w-full aspect-square bg-black rounded-lg overflow-hidden border-2 border-[#88AA00]">
                <div id={SCANNER_ID} className="w-full h-full"></div>
                <div className="absolute inset-0 border-2 border-[#88AA00] opacity-20 pointer-events-none animate-pulse"></div>
                <div className="absolute top-2 left-2 bg-black/50 text-white text-[10px] px-2 py-1 rounded">
                  正在讀取條碼...
                </div>
              </div>
            )}

            <div>
              <Label>店內碼（6碼數字）</Label>
              <Input
                type="text"
                value={formData.internalCode}
                onChange={(e) => setFormData({ ...formData, internalCode: e.target.value })}
                placeholder="例如：065822"
                maxLength={6}
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-red-600">商品名稱 *</Label>
              <Input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="請輸入商品名稱"
                required
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>單別（廠商）</Label>
                <Select value={formData.vendorId} onValueChange={(value) => setFormData({ ...formData, vendorId: value })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="選擇廠商..." />
                  </SelectTrigger>
                  <SelectContent>
                    {vendors.map(vendor => (
                      <SelectItem key={vendor.id} value={vendor.id}>{vendor.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>分類</Label>
                <Select value={formData.categoryId} onValueChange={(value) => setFormData({ ...formData, categoryId: value })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="選擇分類..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(category => (
                      <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>狀態（選填）</Label>
              <Select value={formData.statusId} onValueChange={(value) => setFormData({ ...formData, statusId: value })}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="無狀態" />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map(status => (
                    <SelectItem key={status.id} value={status.id}>
                      {status.symbol} - {status.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>有效期限</Label>
              <Input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>電腦庫存</Label>
                <Input
                  type="number"
                  value={formData.systemStock}
                  onChange={(e) => setFormData({ ...formData, systemStock: parseInt(e.target.value) || 0 })}
                  onFocus={(e) => { if (formData.systemStock === 0) setFormData({ ...formData, systemStock: '' as any }) }}
                  onBlur={(e) => { if (e.target.value === '') setFormData({ ...formData, systemStock: 0 }) }}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>實際庫存</Label>
                <Input
                  type="number"
                  value={formData.actualStock}
                  onChange={(e) => setFormData({ ...formData, actualStock: parseInt(e.target.value) || 0 })}
                  onFocus={(e) => { if (formData.actualStock === 0) setFormData({ ...formData, actualStock: '' as any }) }}
                  onBlur={(e) => { if (e.target.value === '') setFormData({ ...formData, actualStock: 0 }) }}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label>備註</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="其他備註信息..."
                className="mt-1"
                rows={2}
              />
            </div>
          </div>

          <DialogFooter className="mt-6 gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">取消</Button>
            <Button onClick={handleSubmit} className="bg-[#88AA00] hover:bg-[#779900] flex-1">新增商品</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}