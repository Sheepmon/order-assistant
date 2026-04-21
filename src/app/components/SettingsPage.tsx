import { useState } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { ConfirmDialog } from './ConfirmDialog';
import { useApp } from '../context/AppContext';
import { Download, Upload, Database, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export function SettingsPage() {
  const { products, categories, vendors, statuses, importProducts } = useApp();
  const [showExportJSONConfirm, setShowExportJSONConfirm] = useState(false);
  const [showExportExcelConfirm, setShowExportExcelConfirm] = useState(false);
  const [showImportConfirm, setShowImportConfirm] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [pendingImportFile, setPendingImportFile] = useState<File | null>(null);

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

  const confirmExportExcel = () => {
    setShowExportExcelConfirm(false);
    toast.info('Excel 匯出功能（演示）');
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

  const confirmClearData = () => {
    setShowClearConfirm(false);
    localStorage.removeItem('pharmacyOrderApp');
    window.location.reload();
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
              className="w-full justify-start"
            >
              <Database className="w-4 h-4 mr-2" />
              匯出為 JSON 格式
            </Button>
            <Button
              onClick={() => setShowExportExcelConfirm(true)}
              variant="outline"
              className="w-full justify-start"
            >
              <Download className="w-4 h-4 mr-2" />
              匯出為 Excel 格式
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
              className="w-full justify-start"
            >
              <Upload className="w-4 h-4 mr-2" />
              从 JSON 資料匯入
            </Button>
            <p className="text-xs text-zinc-500 mt-2">
              ⚠️ 匯入時僅新增不存在的商品，不會覆蓋本地資料
            </p>
          </div>
        </Card>

        {/* 統計訊息 */}
        <Card className="p-4">
          <h2 className="font-medium mb-3">數據統計</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-zinc-600">商品數量</span>
              <p className="text-2xl font-semibold text-[#88AA00]">{products.length}</p>
            </div>
            <div>
              <span className="text-zinc-600">分類數量</span>
              <p className="text-2xl font-semibold text-[#88AA00]">{categories.length}</p>
            </div>
            <div>
              <span className="text-zinc-600">廠商數量</span>
              <p className="text-2xl font-semibold text-[#88AA00]">{vendors.length}</p>
            </div>
            <div>
              <span className="text-zinc-600">狀態數量</span>
              <p className="text-2xl font-semibold text-[#88AA00]">{statuses.length}</p>
            </div>
          </div>
        </Card>

        {/* 危險操作 */}
        <Card className="p-4 border-red-200">
          <h2 className="font-medium mb-3 flex items-center gap-2 text-red-600">
            <Trash2 className="w-5 h-5" />
            危險操作
          </h2>
          <Button
            onClick={() => setShowClearConfirm(true)}
            variant="destructive"
            className="w-full"
          >
            清空所有資料
          </Button>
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
          description="確定要將資料匯出為 Excel 格式嗎？"
          onConfirm={confirmExportExcel}
        />
        <ConfirmDialog
          open={showImportConfirm}
          onOpenChange={setShowImportConfirm}
          title="確認匯入資料"
          description="確定要匯入此檔案嗎？系統將僅新增不存在的商品，不會覆蓋現有資料。"
          onConfirm={confirmImport}
        />
        <ConfirmDialog
          open={showClearConfirm}
          onOpenChange={setShowClearConfirm}
          title="確認清空資料"
          description="確定要清空所有資料嗎？此操作無法復原！"
          onConfirm={confirmClearData}
          variant="destructive"
        />

        {/* 關於 */}
        <Card className="p-4">
          <h2 className="font-medium mb-2">關於</h2>
          <p className="text-sm text-zinc-600">
            叫貨助手 v1.0
          </p>
          <p className="text-xs text-zinc-500 mt-2">
            你知道嗎?每過60秒就等於你活了一分鐘。
          </p>
        </Card>
      </div>
    </div>
  );
}
