import { useState, useEffect, useRef } from 'react';
import { Camera, ScanLine, ArrowRight, Focus } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { AddProductDialog } from './AddProductDialog';
import { useApp } from '../context/AppContext';
import { toast } from 'sonner';
// 引入掃描庫與格式枚舉
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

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

  // --- 關鍵修正：解決閉包陷阱 ---
  // 使用 Ref 紀錄最新的 products，確保掃描器的 callback 永遠能抓到最新資料
  const productsRef = useRef(products);
  useEffect(() => {
    productsRef.current = products;
  }, [products]);
  // ---------------------------

  // 觸發手動對焦與重新對焦邏輯
  const handleRefocus = async () => {
    if (!scannerRef.current || !scannerRef.current.isScanning) return;

    try {
      const videoElement = document.querySelector(`#${SCANNER_ID} video`) as HTMLVideoElement;
      if (!videoElement) return;

      const stream = videoElement.srcObject as MediaStream;
      const track = stream.getVideoTracks()[0];

      if (track) {
        const capabilities = track.getCapabilities() as any;
        
        if (capabilities.focusMode) {
          await track.applyConstraints({
            advanced: [{ focusMode: "continuous" }]
          } as any);
          toast.info("嘗試重新對焦...", { duration: 1000 });
        }
      }
    } catch (err) {
      console.warn("此裝置不支援手動觸發對焦", err);
    }
  };

  const handleSearch = (searchTerm: string) => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) {
      toast.error('請輸入搜尋內容');
      return;
    }

    // 使用 productsRef.current 進行比對，確保抓到的是剛新增完的資料
    const product = productsRef.current.find(p =>
      p.barcode.toLowerCase().includes(term) ||
      p.internalCode?.toLowerCase().includes(term) ||
      p.name.toLowerCase().includes(term)
    );

    if (product) {
      // 優化：掃描成功時觸發震動回饋 (100毫秒)
      if (navigator.vibrate) navigator.vibrate(100);
      
      setCurrentProduct(product);
      setShowQuantityDialog(true);
      pauseScanner();
    } else {
      // 優化：掃描到未知商品時觸發兩次短震動提示
      if (navigator.vibrate) navigator.vibrate([50, 50]);
      
      setScannedBarcode(searchTerm.trim());
      setShowAddProductDialog(true);
      pauseScanner();
    }
  };

  // 啟動掃描器
  useEffect(() => {
    const html5QrCode = new Html5Qrcode(SCANNER_ID, {
      verbose: false,
      // 優化 1：精簡支援格式，移除不常用的格式，減少 CPU 負擔並提升解碼速度
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13, // 台灣藥品最常見
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.CODE_128, // 醫院/藥局藥袋常見
        Html5QrcodeSupportedFormats.CODE_39
      ]
    } as any);
    
    scannerRef.current = html5QrCode;

    const startScanner = async () => {
      try {
        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 20, // 優化 2：20 fps 即可達到好效果，避免過高導致手機發熱掉幀
            // 優化 3：限制解碼區域 (qrbox)，只掃描畫面的中間部分，大幅提升識別速度
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              return { 
                width: viewfinderWidth * 0.8, // 寬度為畫面的 80%
                height: 150 // 高度固定 150px (適合長條狀條碼)
              };
            },
            aspectRatio: window.innerWidth / window.innerHeight,
            disableFlip: true,
            // 優化 4：強制較高的相機解析度，讓細小條碼更清晰
            videoConstraints: {
              focusMode: "continuous",
              facingMode: "environment",
              width: { min: 640, ideal: 1280, max: 1920 },
              height: { min: 480, ideal: 720, max: 1080 }
            } as any
          },
          (decodedText) => {
            handleSearch(decodedText);
          },
          () => {} // 忽略掃描失敗的錯誤，避免 console 塞爆
        );
      } catch (err) {
        console.error("掃描器啟動失敗:", err);
      }
    };

    startScanner();

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(e => console.error(e));
      }
    };
  }, []);

  const pauseScanner = () => {
    if (scannerRef.current?.isScanning) {
      scannerRef.current.pause();
    }
  };

  const resumeScanner = () => {
    if (scannerRef.current?.getState() === 3) {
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
      resumeScanner();
    }
  };

  return (
    <div className="flex flex-col h-full bg-black overflow-hidden relative">
      <style>{`
        #${SCANNER_ID} {
          background-color: black !important;
          height: 100% !important;
          width: 100% !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }
        #${SCANNER_ID} video {
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          object-position: center !important;
          min-height: 100% !important;
        }
        #${SCANNER_ID} canvas {
          display: none !important;
        }
        #${SCANNER_ID} b, #${SCANNER_ID} span {
          display: none !important;
        }
      `}</style>

      {/* 相機預覽區域 - 點擊觸發對焦 */}
      <div 
        className="flex-1 relative bg-black overflow-hidden h-full w-full cursor-pointer"
        onClick={handleRefocus}
      >
        <div id={SCANNER_ID} className="w-full h-full"></div>

        {/* 點擊提示 UI */}
        <div className="absolute top-6 left-0 right-0 flex justify-center pointer-events-none z-30">
          <div className="bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-2 border border-white/20">
            <Focus className="w-4 h-4 text-[#88AA00]" />
            <span className="text-white text-xs font-medium">模糊時點擊畫面可重新對焦</span>
          </div>
        </div>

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
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-20">
          {/* 高度對應上方 qrbox 的 150px 比例 */}
          <div className="w-72 h-40 border-2 border-[#88AA00] rounded-lg relative bg-black/10 shadow-[0_0_0_1000px_rgba(0,0,0,0.5)]">
            <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-[#88AA00] -translate-x-1 -translate-y-1"></div>
            <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-[#88AA00] translate-x-1 -translate-y-1"></div>
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-[#88AA00] -translate-x-1 translate-y-1"></div>
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-[#88AA00] translate-x-1 translate-y-1"></div>
            <ScanLine className="w-full text-[#88AA00] absolute top-1/2 -translate-y-1/2 animate-pulse opacity-50" />
            
            <div className="absolute -bottom-10 left-0 right-0 text-center text-white text-sm font-bold drop-shadow-md">
              將條碼對準框內進行掃描
            </div>
          </div>
        </div>
      </div>

      {/* 手動搜尋區域 */}
      <div className="p-4 bg-white border-t z-30 shadow-[0_-4px_10px_rgba(0,0,0,0.1)] pb-safe">
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="輸入國際碼 / 店內碼 / 品名搜尋..."
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleManualSearch()}
            className="flex-1 h-12 rounded-xl border-zinc-200"
          />
          <Button onClick={handleManualSearch} size="icon" className="h-12 w-12 bg-[#88AA00] hover:bg-[#779900] rounded-xl shrink-0">
            <ArrowRight className="w-6 h-6 text-white" />
          </Button>
        </div>
        <p className="text-[10px] text-zinc-400 mt-2 text-center">
          藥局叫貨助手：支援國際條碼、店內碼、品名查詢
        </p>
      </div>

      {/* 數量輸入對話框 */}
      <Dialog open={showQuantityDialog} onOpenChange={(val) => {
        setShowQuantityDialog(val);
        if (!val) resumeScanner();
      }}>
        <DialogContent className="rounded-2xl w-[90%] mx-auto max-w-[350px]">
          <DialogHeader>
            <DialogTitle className="text-xl">加入訂貨清單</DialogTitle>
            <DialogDescription className="sr-only">輸入商品訂貨數量</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <p className="font-bold text-lg text-zinc-900 break-words">{currentProduct?.name}</p>
              <div className="flex gap-2 mt-1">
                <span className="text-[10px] bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded">
                  條碼: {currentProduct?.barcode}
                </span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-700">訂貨數量</label>
              <Input
                type="number"
                inputMode="decimal"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="h-14 text-2xl font-bold rounded-xl border-zinc-300 focus:border-[#88AA00] focus:ring-[#88AA00]"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter className="flex flex-row gap-3 mt-4">
            <Button variant="outline" className="flex-1 h-12 rounded-xl" onClick={() => {
              setShowQuantityDialog(false);
              resumeScanner();
            }}>
              取消
            </Button>
            <Button onClick={handleAddToOrder} className="flex-1 h-12 bg-[#88AA00] hover:bg-[#779900] text-white rounded-xl font-bold shadow-md shadow-[#88AA00]/20">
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