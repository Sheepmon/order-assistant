import { useState, useEffect, useRef } from 'react';
import { Camera, ScanLine, ArrowRight } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { AddProductDialog } from './AddProductDialog';
import { useApp } from '../context/AppContext';
import { toast } from 'sonner';
// 引入掃描庫 (需先執行 npm install html5-qrcode)
import { Html5Qrcode } from 'html5-qrcode';

export function ScannerPage() {
  const { products, addToOrder } = useApp();
  const [scannedBarcode, setScannedBarcode] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [showQuantityDialog, setShowQuantityDialog] = useState(false);
  const [showAddProductDialog, setShowAddProductDialog] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<any>(null);
  const [quantity, setQuantity] = useState('1');

  // 掃描器相關實例
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const SCANNER_ID = "main-scanner-reader";

  const handleSearch = (searchTerm: string) => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) {
      toast.error('請輸入搜尋內容');
      return;
    }

    // 搜索：國際碼、店內碼、品名
    const product = products.find(p =>
      p.barcode.toLowerCase().includes(term) ||
      p.internalCode?.toLowerCase().includes(term) ||
      p.name.toLowerCase().includes(term)
    );

    if (product) {
      setCurrentProduct(product);
      setShowQuantityDialog(true);
      // 找到商品後暫停掃描，避免重複讀取
      pauseScanner();
    } else {
      // 如果找不到商品，自動導向新增商品頁面並帶入輸入值
      setScannedBarcode(searchTerm.trim());
      setShowAddProductDialog(true);
      // 開啟新增視窗時暫停掃描
      pauseScanner();
    }
  };

  // 啟動掃描器
  useEffect(() => {
    const html5QrCode = new Html5Qrcode(SCANNER_ID);
    scannerRef.current = html5QrCode;

    const startScanner = async () => {
      try {
        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0
          },
          (decodedText) => {
            // 掃描成功後的動作
            handleSearch(decodedText);
          },
          () => {
            // 掃描中的反饋，通常不處理
          }
        );
      } catch (err) {
        console.error("掃描器啟動失敗:", err);
      }
    };

    startScanner();

    // 元件卸載時務必關閉鏡頭
    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(e => console.error(e));
      }
    };
  }, []);

  // 輔助函式：暫停與恢復
  const pauseScanner = () => {
    if (scannerRef.current?.isScanning) {
      scannerRef.current.pause();
    }
  };

  const resumeScanner = () => {
    if (scannerRef.current?.getState() === 3) { // 3 代表已暫停
      scannerRef.current.resume();
    }
  };

  const handleManualSearch = () => {
    if (manualInput.trim()) {
      handleSearch(manualInput.trim());
      setManualInput('');
    }
  };

  const handleAddToOrder = () => {
    if (currentProduct && quantity) {
      addToOrder(currentProduct.id, parseInt(quantity));
      toast.success(`已加入 ${currentProduct.name} x${quantity}`);
      setShowQuantityDialog(false);
      setQuantity('1');
      setCurrentProduct(null);
      // 關閉視窗後恢復掃描
      resumeScanner();
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900">
      {/* 相機預覽區域 */}
      <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
        {/* 這裡變成了真實的相機畫面渲染區 */}
        <div id={SCANNER_ID} className="w-full h-full"></div>

        {/* 當相機還沒啟動時顯示的佔位符 */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="text-center text-zinc-400">
            {!scannerRef.current?.isScanning && (
              <>
                <Camera className="w-16 h-16 mx-auto mb-2 opacity-20" />
                <p className="text-xs opacity-40">正在啟動相機...</p>
              </>
            )}
          </div>
        </div>

        {/* 掃描框 UI 裝飾 */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="w-64 h-64 border-2 border-[#88AA00] rounded-lg relative">
            <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-[#88AA00] -translate-x-1 -translate-y-1"></div>
            <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-[#88AA00] translate-x-1 -translate-y-1"></div>
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-[#88AA00] -translate-x-1 translate-y-1"></div>
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-[#88AA00] translate-x-1 translate-y-1"></div>
            <ScanLine className="w-full text-[#88AA00] absolute top-1/2 -translate-y-1/2 animate-pulse opacity-50" />
          </div>
        </div>
      </div>

      {/* 手動搜尋區域 */}
      <div className="p-4 bg-white border-t z-30">
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="輸入國際碼 / 店內碼 / 品名搜尋..."
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleManualSearch()}
            className="flex-1"
          />
          <Button onClick={handleManualSearch} size="icon" className="bg-[#88AA00] hover:bg-[#779900]">
            <ArrowRight className="w-5 h-5" />
          </Button>
        </div>
        <p className="text-xs text-zinc-500 mt-2">
          支援：國際條碼、店內碼、商品名稱查詢
        </p>
      </div>

      {/* 數量輸入對話框 */}
      <Dialog open={showQuantityDialog} onOpenChange={(val) => {
        setShowQuantityDialog(val);
        if (!val) resumeScanner();
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>加入訂貨清單</DialogTitle>
            <DialogDescription className="sr-only">輸入商品訂貨數量</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="font-medium">{currentProduct?.name}</p>
              <p className="text-sm text-zinc-500">條碼: {currentProduct?.barcode}</p>
            </div>
            <div>
              <label className="text-sm font-medium">數量</label>
              <Input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowQuantityDialog(false);
              resumeScanner();
            }}>
              取消
            </Button>
            <Button onClick={handleAddToOrder} className="bg-[#88AA00] hover:bg-[#779900]">
              確認加入
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 新增商品對話框 */}
      <AddProductDialog
        open={showAddProductDialog}
        onOpenChange={(val) => {
          setShowAddProductDialog(val);
          if (!val) resumeScanner();
        }}
        initialBarcode={scannedBarcode}
      />
    </div>
  );
}