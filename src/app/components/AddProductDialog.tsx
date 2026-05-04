import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { useApp } from '../context/AppContext';
import { Scan, X, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Html5Qrcode } from 'html5-qrcode';

interface AddProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialBarcode?: string;
}

export function AddProductDialog({ open, onOpenChange, initialBarcode = '' }: AddProductDialogProps) {
  const { categories, vendors, statuses, addProduct, products } = useApp();
  const nameInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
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

  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const SCANNER_ID = "add-product-scanner";

  // 當初始條碼傳入或對話框開啟時，初始化資料
  useEffect(() => {
    if (open) {
      setFormData(prev => ({ 
        ...prev, 
        barcode: initialBarcode || prev.barcode 
      }));
    } else {
      // 關閉時重置掃描狀態
      setIsScanning(false);
    }
  }, [open, initialBarcode]);

  // 掃描器生命週期管理
  useEffect(() => {
    if (isScanning) {
      startScanner();
    } else {
      stopScanner();
    }
    return () => {
      stopScanner();
    };
  }, [isScanning]);

  const startScanner = async () => {
    try {
      if (scannerRef.current) {
        await stopScanner();
      }

      const html5QrCode = new Html5Qrcode(SCANNER_ID);
      scannerRef.current = html5QrCode;

      const config = { 
        fps: 20,
        qrbox: (viewfinderWidth: number, _viewfinderHeight: number) => {
          const width = viewfinderWidth * 0.8;
          const height = 150; 
          return { width, height };
        },
      };

      await html5QrCode.start(
        { facingMode: "environment" },
        config,
        (decodedText) => {
          setFormData(prev => ({ ...prev, barcode: decodedText }));
          setIsScanning(false);
          toast.success(`掃描成功: ${decodedText}`);
          // 掃描後自動聚焦到名稱欄位
          setTimeout(() => nameInputRef.current?.focus(), 300);
        },
        () => {} // 靜默偵測
      );
    } catch (err) {
      console.error("啟動掃描失敗:", err);
      toast.error("無法啟動相機，請確認已授權權限");
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
      } catch (err) {
        console.error("停止掃描失敗:", err);
      } finally {
        scannerRef.current = null;
      }
    }
  };

  const handleSubmit = () => {
    const cleanBarcode = formData.barcode.trim();
    const cleanInternalCode = formData.internalCode?.trim();
    const cleanName = formData.name.trim();

    // 1. 必填校驗
    if (!cleanBarcode) {
      toast.error('國際碼為必填項');
      return;
    }
    if (!cleanName) {
      toast.error('商品名稱為必填項');
      return;
    }

    // 2. 國際碼重複校驗
    const isBarcodeDuplicate = products.some(p => p.barcode === cleanBarcode);
    if (isBarcodeDuplicate) {
      toast.error(`新增失敗：國際碼 ${cleanBarcode} 已存在`);
      return;
    }

    // 3. 店內碼格式與重複校驗
    if (cleanInternalCode) {
      if (!/^\d{6}$/.test(cleanInternalCode)) {
        toast.error('店內碼必須為6碼數字');
        return;
      }
      const isInternalDuplicate = products.some(p => p.internalCode === cleanInternalCode);
      if (isInternalDuplicate) {
        toast.error(`新增失敗：店內碼 ${cleanInternalCode} 已被使用`);
        return;
      }
    }

    // 4. 執行新增
    try {
      addProduct({
        barcode: cleanBarcode,
        internalCode: cleanInternalCode || undefined,
        name: cleanName,
        statusId: formData.statusId || undefined,
        vendorId: formData.vendorId || undefined,
        categoryId: formData.categoryId || undefined,
        expiryDate: formData.expiryDate || undefined,
        systemStock: Number(formData.systemStock) || 0,
        actualStock: Number(formData.actualStock) || 0,
        notes: formData.notes?.trim() || undefined,
      });

      toast.success('商品已新增');
      resetForm();
      onOpenChange(false);
    } catch (error) {
      console.error('新增商品錯誤:', error);
      toast.error('新增失敗，請檢查資料格式');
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
    <Dialog open={open} onOpenChange={(val) => {
      if (!val) {
        setIsScanning(false);
        resetForm(); // 關閉時清空，避免下次開啟殘留
      }
      onOpenChange(val);
    }}>
      <DialogContent className="max-w-md max-h-[95vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl">新增商品</DialogTitle>
          <DialogDescription className="sr-only">填寫新商品的詳細資訊</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* 國際碼與掃描 */}
          <div>
            <Label className="text-[#88AA00] font-bold">國際碼 *</Label>
            <div className="flex gap-2 mt-1.5">
              <Input
                type="text"
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                placeholder="輸入或點擊右側掃描"
                className="h-12 text-lg"
              />
              <Button 
                type="button" 
                variant={isScanning ? "destructive" : "outline"} 
                className={`w-12 h-12 p-0 flex-shrink-0 ${!isScanning && 'border-[#88AA00] text-[#88AA00]'}`}
                onClick={() => setIsScanning(!isScanning)}
              >
                {isScanning ? <X className="w-6 h-6" /> : <Scan className="w-6 h-6" />}
              </Button>
            </div>
          </div>

          {/* 掃描預覽區 */}
          {isScanning && (
            <div className="relative w-full aspect-[4/3] bg-black rounded-xl overflow-hidden border-2 border-[#88AA00] shadow-lg">
              <div id={SCANNER_ID} className="w-full h-full"></div>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="w-[80%] h-[120px] border-2 border-[#88AA00] rounded-lg relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-[2px] bg-[#88AA00] shadow-[0_0_15px_#88AA00] animate-[scan_2s_linear_infinite]"></div>
                </div>
                <p className="text-white text-xs mt-3 bg-black/60 px-3 py-1 rounded-full">將條碼置於框內</p>
              </div>
              <style>{`
                @keyframes scan { 0% { top: 0; } 100% { top: 100%; } }
                #${SCANNER_ID} video { object-fit: cover !important; }
              `}</style>
            </div>
          )}

          {/* 基本資訊 */}
          <div className="grid grid-cols-1 gap-4">
            <div>
              <Label className="text-red-600 font-bold">商品名稱 *</Label>
              <Input
                ref={nameInputRef}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="請輸入商品名稱"
                className="mt-1.5 h-11"
              />
            </div>
            <div>
              <Label>店內碼（6碼數字）</Label>
              <Input
                value={formData.internalCode}
                onChange={(e) => setFormData({ ...formData, internalCode: e.target.value })}
                placeholder="例如：065822"
                maxLength={6}
                className="mt-1.5 h-11"
              />
            </div>
          </div>

          {/* 下拉選單區 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between items-center">
                <Label>廠商</Label>
                {formData.vendorId && (
                  <button 
                    type="button" 
                    onClick={() => setFormData(p => ({ ...p, vendorId: '' }))}
                    className="text-xs text-red-500 hover:text-red-600 flex items-center gap-0.5"
                  >
                    <RotateCcw className="w-3 h-3" /> 清除
                  </button>
                )}
              </div>
              <Select 
                value={formData.vendorId} 
                onValueChange={(v) => setFormData({ ...formData, vendorId: v })}
              >
                <SelectTrigger className="mt-1.5 h-11">
                  <SelectValue placeholder="選擇廠商" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="flex justify-between items-center">
                <Label>分類</Label>
                {formData.categoryId && (
                  <button 
                    type="button" 
                    onClick={() => setFormData(p => ({ ...p, categoryId: '' }))}
                    className="text-xs text-red-500 hover:text-red-600 flex items-center gap-0.5"
                  >
                    <RotateCcw className="w-3 h-3" /> 清除
                  </button>
                )}
              </div>
              <Select 
                value={formData.categoryId} 
                onValueChange={(v) => setFormData({ ...formData, categoryId: v })}
              >
                <SelectTrigger className="mt-1.5 h-11">
                  <SelectValue placeholder="選擇分類" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 狀態與期限 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between items-center">
                <Label>狀態</Label>
                {formData.statusId && (
                  <button 
                    type="button" 
                    onClick={() => setFormData(p => ({ ...p, statusId: '' }))}
                    className="text-xs text-red-500 hover:text-red-600 flex items-center gap-0.5"
                  >
                    <RotateCcw className="w-3 h-3" /> 清除
                  </button>
                )}
              </div>
              <Select 
                value={formData.statusId} 
                onValueChange={(v) => setFormData({ ...formData, statusId: v })}
              >
                <SelectTrigger className="mt-1.5 h-11">
                  <SelectValue placeholder="預設" />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.symbol} - {s.description}</SelectItem>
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
                className="mt-1.5 h-11"
              />
            </div>
          </div>

          {/* 庫存數量 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>電腦庫存</Label>
              <Input
                type="number"
                value={formData.systemStock}
                onChange={(e) => setFormData({ ...formData, systemStock: parseInt(e.target.value) || 0 })}
                className="mt-1.5 h-11"
                onFocus={(e) => e.target.select()}
              />
            </div>
            <div>
              <Label>實際庫存</Label>
              <Input
                type="number"
                value={formData.actualStock}
                onChange={(e) => setFormData({ ...formData, actualStock: parseInt(e.target.value) || 0 })}
                className="mt-1.5 h-11"
                onFocus={(e) => e.target.select()}
              />
            </div>
          </div>

          <div>
            <Label>備註</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="輸入備註..."
              className="mt-1.5"
              rows={2}
            />
          </div>
        </div>

        <DialogFooter className="mt-6 flex flex-row gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1 h-12 rounded-xl">
            取消
          </Button>
          <Button onClick={handleSubmit} className="bg-[#88AA00] hover:bg-[#779900] flex-1 h-12 rounded-xl font-bold">
            確認新增
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}