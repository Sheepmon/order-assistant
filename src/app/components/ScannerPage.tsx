import { useState, useEffect, useRef } from 'react';
import { Camera, ScanLine, ArrowRight, Focus, CheckCircle2 } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { AddProductDialog } from './AddProductDialog';
import { useApp } from '../context/AppContext';
import { toast } from 'sonner';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

export function ScannerPage() {
  const { products } = useApp() as any;
  const [scannedBarcode, setScannedBarcode] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [showExistDialog, setShowExistDialog] = useState(false); 
  const [showAddProductDialog, setShowAddProductDialog] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<any>(null);

  // 定義掃描器實例與 ID
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const SCANNER_ID = "main-scanner-reader";

  const productsRef = useRef(products);
  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  // 對焦功能修正版
  const handleRefocus = async () => {
    if (!scannerRef.current || !scannerRef.current.isScanning) return;
    try {
      const videoElement = document.querySelector(`#${SCANNER_ID} video`) as HTMLVideoElement;
      const stream = videoElement?.srcObject as MediaStream;
      const track = stream?.getVideoTracks()[0];
      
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
    if (!term) return;

    // 比對資料庫是否已有此商品
    const product = productsRef.current.find((p: any) =>
      p.barcode.toLowerCase() === term ||
      p.internalCode?.toLowerCase() === term
    );

    if (product) {
      if (navigator.vibrate) navigator.vibrate(100);
      setCurrentProduct(product);
      setShowExistDialog(true); 
      pauseScanner();
    } else {
      if (navigator.vibrate) navigator.vibrate([50, 50]);
      setScannedBarcode(searchTerm.trim());
      setShowAddProductDialog(true);
      pauseScanner();
    }
  };

  useEffect(() => {
    const html5QrCode = new Html5Qrcode(SCANNER_ID, {
      verbose: false,
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39
      ]
    } as any);
    
    scannerRef.current = html5QrCode;

    const startScanner = async () => {
      try {
        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 20,
            qrbox: (viewfinderWidth: number, viewfinderHeight: number) => ({ 
              width: viewfinderWidth * 0.8, 
              height: 150 
            }),
            aspectRatio: window.innerWidth / window.innerHeight,
            disableFlip: true,
            videoConstraints: {
              focusMode: "continuous",
              facingMode: "environment",
              width: { min: 640, ideal: 1280 },
              height: { min: 480, ideal: 720 }
            } as any
          },
          (decodedText) => handleSearch(decodedText),
          () => {} 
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

  const pauseScanner = () => scannerRef.current?.pause();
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

  return (
    <div className="flex flex-col h-full bg-black overflow-hidden relative">
      <style>{`
        #${SCANNER_ID} { background-color: black !important; height: 100% !important; width: 100% !important; display: flex !important; align-items: center !important; justify-content: center !important; }
        #${SCANNER_ID} video { width: 100% !important; height: 100% !important; object-fit: cover !important; }
        #${SCANNER_ID} canvas, #${SCANNER_ID} b, #${SCANNER_ID} span { display: none !important; }
      `}</style>

      <div className="flex-1 relative bg-black overflow-hidden h-full w-full cursor-pointer" onClick={handleRefocus}>
        <div id={SCANNER_ID} className="w-full h-full"></div>

        <div className="absolute top-6 left-0 right-0 flex justify-center pointer-events-none z-30">
          <div className="bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-2 border border-white/20">
            <Focus className="w-4 h-4 text-[#88AA00]" />
            <span className="text-white text-xs font-medium">模糊時點擊畫面可重新對焦</span>
          </div>
        </div>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-20">
          <div className="w-72 h-40 border-2 border-[#88AA00] rounded-lg relative bg-black/10 shadow-[0_0_0_1000px_rgba(0,0,0,0.5)]">
            <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-[#88AA00] -translate-x-1 -translate-y-1"></div>
            <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-[#88AA00] translate-x-1 -translate-y-1"></div>
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-[#88AA00] -translate-x-1 translate-y-1"></div>
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-[#88AA00] translate-x-1 translate-y-1"></div>
            <ScanLine className="w-full text-[#88AA00] absolute top-1/2 -translate-y-1/2 animate-pulse opacity-50" />
          </div>
        </div>
      </div>

      <div className="p-4 bg-white border-t z-30 pb-safe">
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="搜尋條碼或輸入編號..."
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleManualSearch()}
            className="flex-1 h-12 rounded-xl"
          />
          <Button onClick={handleManualSearch} size="icon" className="h-12 w-12 bg-[#88AA00] rounded-xl shrink-0">
            <ArrowRight className="w-6 h-6 text-white" />
          </Button>
        </div>
      </div>

      {/* 已建檔提示彈窗 */}
      <Dialog open={showExistDialog} onOpenChange={(val) => {
        setShowExistDialog(val);
        if (!val) resumeScanner();
      }}>
        <DialogContent className="rounded-3xl w-[85%] mx-auto max-w-[350px] bg-white p-0 overflow-hidden border-none outline-none">
          <div className="bg-[#88AA00] p-6 flex flex-col items-center justify-center text-white">
            <div className="bg-white/20 p-3 rounded-full mb-3">
              <CheckCircle2 className="w-12 h-12 text-white" />
            </div>
            <DialogTitle className="text-xl font-bold text-white">此商品已建檔</DialogTitle>
          </div>
          
          <div className="p-6 space-y-4">
            <div className="space-y-1">
              <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider">品名</p>
              <p className="font-bold text-lg text-zinc-900 leading-tight">{currentProduct?.name}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider">店內碼</p>
                <p className="font-mono font-bold text-zinc-700">{currentProduct?.internalCode || '無'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider">國際條碼</p>
                <p className="font-mono font-bold text-zinc-700">{currentProduct?.barcode || '無'}</p>
              </div>
            </div>

            <Button 
              onClick={() => { setShowExistDialog(false); resumeScanner(); }} 
              className="w-full h-12 bg-zinc-900 hover:bg-black text-white rounded-xl font-bold mt-2"
            >
              返回掃描
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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