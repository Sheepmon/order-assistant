import { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ScannerPage } from './components/ScannerPage';
import { OrdersPage } from './components/OrdersPage';
import { DatabasePage } from './components/DatabasePage';
import { SettingsPage } from './components/SettingsPage';
import { Toaster } from './components/ui/sonner';
import { ScanBarcode, ClipboardList, Database, Settings, AlertTriangle, ChevronRight, CalendarClock } from 'lucide-react';
// 引入 Sheet (抽屜) 元件來顯示清單
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "./components/ui/sheet";

type Tab = 'scanner' | 'orders' | 'database' | 'settings';

function AppContent() {
  const [activeTab, setActiveTab] = useState<Tab>('scanner');
  const { returnReminders, products } = useApp();
  const [showList, setShowList] = useState(false);
  
  // 新增：紀錄準備要開啟編輯卡片的商品 ID
  const [targetProductId, setTargetProductId] = useState<string | null>(null);

  // 只顯示未處理（未改效期且未勾選）的提醒
  const activeReminders = returnReminders.filter(r => !r.isChecked);

  // 當使用者點擊清單商品去修改時
  const handleGoToEdit = (productId: string) => {
    setTargetProductId(productId); // 設定要開啟的商品ID
    setShowList(false);           // 關閉清單抽屜
    setActiveTab('database');    // 切換到資料庫分頁
  };

  return (
    <div className="size-full flex flex-col bg-white">
      {/* 1. 頂部橫幅公告 (Banner) */}
      {activeReminders.length > 0 && (
        <div 
          onClick={() => setShowList(true)}
          className="bg-amber-50 border-b border-amber-200 px-4 py-3 flex items-center justify-between cursor-pointer active:bg-amber-100 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="bg-amber-500 p-1.5 rounded-full">
              <AlertTriangle className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900">退貨預警：{activeReminders.length} 件商品待處理</p>
              <p className="text-xs text-amber-700">點擊查看清單並更新效期</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-amber-400" />
        </div>
      )}

      {/* 主內容區域 */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'scanner' && <ScannerPage />}
        {activeTab === 'orders' && <OrdersPage />}
        {activeTab === 'database' && (
          <DatabasePage 
            initialEditId={targetProductId} 
            onEditTargetClear={() => setTargetProductId(null)} 
          />
        )}
        {activeTab === 'settings' && <SettingsPage />}
      </div>

      {/* 2. 待退貨清單抽屜 (Sheet) */}
      <Sheet open={showList} onOpenChange={setShowList}>
        <SheetContent side="top" className="h-[80vh] rounded-b-xl">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-[#88AA00]" />
              待退貨商品清單
            </SheetTitle>
            <SheetDescription>
              請點擊商品直接修改「效期」。修改完成後，該商品將自動從此清單移除。
            </SheetDescription>
          </SheetHeader>
          
          <div className="mt-4 space-y-3 overflow-y-auto max-h-[60vh] pb-10">
            {activeReminders.map(reminder => {
              const product = products.find(p => p.id === reminder.productId);
              return (
                <div 
                  key={reminder.productId}
                  onClick={() => handleGoToEdit(reminder.productId)} // 傳入當前商品的 ID
                  className="p-4 border rounded-xl bg-zinc-50 flex justify-between items-center active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-zinc-900">{product?.name || '未知商品'}</div>
                    <div className="text-xs text-zinc-500 font-mono">{product?.barcode}</div>
                    <div className="inline-block px-2 py-0.5 bg-red-100 text-red-700 text-[10px] rounded font-bold">
                      最晚退貨日期：{reminder.latestReturnDate}
                    </div>
                  </div>
                  <div className="text-[#88AA00] text-xs font-medium flex items-center gap-1">
                    編輯效期 <ChevronRight className="w-3 h-3" />
                  </div>
                </div>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>

      {/* 3. 底部導航欄 */}
      <nav className="bg-white border-t shadow-lg">
        <div className="grid grid-cols-4 h-16">
          <button
            onClick={() => setActiveTab('scanner')}
            className={`flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'scanner' ? 'text-[#88AA00] bg-[#88AA00]/10' : 'text-zinc-500'
            }`}
          >
            <ScanBarcode className="w-6 h-6" />
            <span className="text-xs">掃描</span>
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'orders' ? 'text-[#88AA00] bg-[#88AA00]/10' : 'text-zinc-500'
            }`}
          >
            <ClipboardList className="w-6 h-6" />
            <span className="text-xs">訂貨</span>
          </button>

          <button
            onClick={() => setActiveTab('database')}
            className={`flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'database' ? 'text-[#88AA00] bg-[#88AA00]/10' : 'text-zinc-500'
            }`}
          >
            <Database className="w-6 h-6" />
            <span className="text-xs">資料庫</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'settings' ? 'text-[#88AA00] bg-[#88AA00]/10' : 'text-zinc-500'
            }`}
          >
            <Settings className="w-6 h-6" />
            <span className="text-xs">設定</span>
          </button>
        </div>
      </nav>

      <Toaster position="top-center" />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}