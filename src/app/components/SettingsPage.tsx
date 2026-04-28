import { useState } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { ConfirmDialog } from './ConfirmDialog';
import { useApp } from '../context/AppContext';
import { Download, Upload, Database } from 'lucide-react';
import { toast } from 'sonner';
// 引入 xlsx 庫
import * as XLSX from 'xlsx';

export function SettingsPage() {
  const { products, categories, vendors, statuses, importProducts } = useApp();
  const [showExportJSONConfirm, setShowExportJSONConfirm] = useState(false);
  const [showExportExcelConfirm, setShowExportExcelConfirm] = useState(false);
  const [showImportConfirm, setShowImportConfirm] = useState(false);
  const [pendingImportFile, setPendingImportFile] = useState<File | null>(null);

  // 匯出 JSON 邏輯
  const confirmExportJSON = () => {
    setShowExportJSONConfirm(false);
    const data = {
      products,
      categories,
      vendors,
      statuses,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pharmacy-data-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('資料已匯出為 JSON');
  };

  // 匯出 Excel 邏輯 (正式功能)
  const confirmExportExcel = () => {
    setShowExportExcelConfirm(false);
    
    try {
      // 準備要匯出的資料表內容
      const exportData = products.map(p => ({
        '國際條碼': p.barcode,
        '店內碼': p.internalCode || '',
        '商品名稱': p.name,
        '廠商': vendors.find(v => v.id === p.vendorId)?.name || '未分類',
        '分類': categories.find(c => c.id === p.categoryId)?.name || '未分類',
        '當前狀態': statuses.find(s => s.id === p.statusId)?.description || '',
        '有效期限': p.expiryDate || '',
        '電腦庫存': p.systemStock,
        '實際庫存': p.actualStock,
        '備註': p.notes || ''
      }));

      // 建立工作表
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "商品清單");

      // 產生 Excel 檔案並下載
      XLSX.writeFile(workbook, `藥局商品清單-${new Date().toLocaleDateString()}.xlsx`);
      
      toast.success('Excel 檔案匯出成功');
    } catch (error) {
      console.error(error);
      toast.error('Excel 匯出失敗');
    }
  };

  const handleImportJSON = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (!file) return;
      setPendingImportFile(file);
      setShowImportConfirm(true);
    };
    input.click();
  };

  const confirmImport = () => {
    setShowImportConfirm(false);
    if (!pendingImportFile) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.products) {
          importProducts(data.products);
          toast.success(`已匯入 ${data.products.length} 個商品（僅新增）`);
        }
      } catch (error) {
        toast.error('文件格式錯誤');
      }
    };
    reader.readAsText(pendingImportFile);
    setPendingImportFile(null);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-50">
      <div className="bg-white border-b px-4 py-3">
        <h1 className="font-semibold text-lg">設定</h1>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-4">
        {/* 資料匯出 */}
        <Card className="p-4">
          <h2 className="font-medium mb-3 flex items-center gap-2">
            <Download className="w-5 h-5 text-[#88AA00]" />
            資料匯出
          </h2>
          <div className="space-y-2">
            <Button
              onClick={() => setShowExportJSONConfirm(true)}
              variant="outline"
              className="w-full justify-start h-12 rounded-xl"
            >
              <Database className="w-4 h-4 mr-2 text-blue-500" />
              匯出為 JSON 格式 (備份用)
            </Button>
            <Button
              onClick={() => setShowExportExcelConfirm(true)}
              variant="outline"
              className="w-full justify-start h-12 rounded-xl"
            >
              <Download className="w-4 h-4 mr-2 text-green-600" />
              匯出為 Excel 表格 (列印用)
            </Button>
          </div>
        </Card>

        {/* 資料匯入 */}
        <Card className="p-4">
          <h2 className="font-medium mb-3 flex items-center gap-2">
            <Upload className="w-5 h-5 text-[#88AA00]" />
            資料匯入
          </h2>
          <div className="space-y-2">
            <Button
              onClick={handleImportJSON}
              variant="outline"
              className="w-full justify-start h-12 rounded-xl"
            >
              <Upload className="w-4 h-4 mr-2 text-orange-500" />
              從 JSON 檔案匯入
            </Button>
            <p className="text-xs text-zinc-500 mt-2 px-1">
              ⚠️ 匯入時僅新增不存在的商品，不會覆蓋本地資料
            </p>
          </div>
        </Card>

        {/* 數據統計 - 完整保留 */}
        <Card className="p-4">
          <h2 className="font-medium mb-3">數據統計</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="bg-white p-3 rounded-lg border border-zinc-100 shadow-sm">
              <span className="text-zinc-600 block mb-1">商品數量</span>
              <p className="text-2xl font-bold text-[#88AA00]">{products.length}</p>
            </div>
            <div className="bg-white p-3 rounded-lg border border-zinc-100 shadow-sm">
              <span className="text-zinc-600 block mb-1">分類數量</span>
              <p className="text-2xl font-bold text-[#88AA00]">{categories.length}</p>
            </div>
            <div className="bg-white p-3 rounded-lg border border-zinc-100 shadow-sm">
              <span className="text-zinc-600 block mb-1">廠商數量</span>
              <p className="text-2xl font-bold text-[#88AA00]">{vendors.length}</p>
            </div>
            <div className="bg-white p-3 rounded-lg border border-zinc-100 shadow-sm">
              <span className="text-zinc-600 block mb-1">狀態數量</span>
              <p className="text-2xl font-bold text-[#88AA00]">{statuses.length}</p>
            </div>
          </div>
        </Card>

        {/* 關於 */}
        <Card className="p-4 bg-zinc-100/50 border-none shadow-none">
          <h2 className="font-medium mb-2">關於系統</h2>
          <p className="text-sm text-zinc-600">
            藥局叫貨助手 v1.0
          </p>
          <p className="text-xs text-zinc-400 mt-4 text-center italic">
            "你知道嗎？每過 60 秒就等於你活了一分鐘。"
          </p>
           <p className="text-xs text-zinc-400 mt-2 text-center italic">
             "而你花了一分鐘讀完這段廢話 :D"
          </p>
         
        </Card>

        {/* 確認對話框 */}
        <ConfirmDialog
          open={showExportJSONConfirm}
          onOpenChange={setShowExportJSONConfirm}
          title="確認匯出 JSON"
          description="確定要將所有資料匯出為 JSON 格式嗎？"
          onConfirm={confirmExportJSON}
        />
        <ConfirmDialog
          open={showExportExcelConfirm}
          onOpenChange={setShowExportExcelConfirm}
          title="確認匯出 Excel"
          description="將產生 Excel 商品清單，方便在電腦上開啟與列印。"
          onConfirm={confirmExportExcel}
        />
        <ConfirmDialog
          open={showImportConfirm}
          onOpenChange={setShowImportConfirm}
          title="確認匯入資料"
          description="確定要匯入此檔案嗎？系統將僅新增不存在的商品。"
          onConfirm={confirmImport}
        />
      </div>
    </div>
  );
}