import { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { AddProductDialog } from './AddProductDialog';
import { EditProductDialog } from './EditProductDialog';
import { ProductDetailDialog } from './ProductDetailDialog';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';
import { ManageCategoriesDialog } from './ManageCategoriesDialog';
import { ManageVendorsDialog } from './ManageVendorsDialog';
import { ManageStatusesDialog } from './ManageStatusesDialog';
import { SwipeableCard } from './SwipeableCard';
import type { Product } from '../types';
import { Globe, Plus, Search, X, Package, Layers, AlertTriangle, Store, Info, ArrowUpDown, Filter, Check } from 'lucide-react';
import { toast } from 'sonner';

type SortType = 'default' | 'code-asc' | 'code-desc' | 'expiry-near' | 'expiry-far';

export function DatabasePage({ initialEditId, onEditTargetClear }: { initialEditId?: string | null; onEditTargetClear?: () => void }) {
  const { products, categories, vendors, statuses, returnReminders, addToOrder, deleteProduct } = useApp();

  // --- 狀態管理 ---
  const [searchTerm, setSearchTerm] = useState('');
  const [sortType, setSortType] = useState<SortType>('default');
  const [showFilterDialog, setShowFilterDialog] = useState(false);
  
  // --- 篩選條件狀態 ---
  const [filterVendor, setFilterVendor] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterNegative, setFilterNegative] = useState(false);
  const [filterReturn, setFilterReturn] = useState(false);
  const [filterMismatch, setFilterMismatch] = useState(false);

  // 其他 UI 狀態
  const [showSpeedDial, setShowSpeedDial] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showEditProductDialog, setShowEditProductDialog] = useState(false);
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);
  const [showProductDetailDialog, setShowProductDetailDialog] = useState(false);
  const [showBarcodeDialog, setShowBarcodeDialog] = useState(false);
  const [selectedBarcode, setSelectedBarcode] = useState('');
  const [showAddProductDialog, setShowAddProductDialog] = useState(false);
  const [showCategoriesDialog, setShowCategoriesDialog] = useState(false);
  const [showVendorsDialog, setShowVendorsDialog] = useState(false);
  const [showStatusesDialog, setShowStatusesDialog] = useState(false);

  const returnProductIds = useMemo(() => new Set(returnReminders.map(r => r.productId)), [returnReminders]);

  // 排序顯示文字
  const sortLabels: Record<SortType, string> = {
    'default': '預設排序',
    'code-asc': '店內碼 ↑',
    'code-desc': '店內碼 ↓',
    'expiry-near': '效期_近',
    'expiry-far': '效期_遠'
  };

  // 計算目前啟用的「進階」篩選數量 (不含平鋪的異常篩選)
  const activeAdvancedFilterCount = [filterVendor, filterCategory, filterStatus].filter(Boolean).length;

  const handleSortToggle = () => {
    const sequence: SortType[] = ['default', 'code-asc', 'code-desc', 'expiry-near', 'expiry-far'];
    const nextSort = sequence[(sequence.indexOf(sortType) + 1) % sequence.length];
    setSortType(nextSort);
    toast.info(`排序：${sortLabels[nextSort]}`, { duration: 800 });
  };

  const resetFilters = () => {
    setFilterVendor(''); setFilterCategory(''); setFilterStatus('');
    setFilterNegative(false); setFilterReturn(false); setFilterMismatch(false);
  };

  // --- 核心篩選與排序邏輯 ---
  const filteredProducts = useMemo(() => {
    let list = products.filter(p => {
      const term = searchTerm.toLowerCase();
      if (term && !(p.barcode.toLowerCase().includes(term) || p.internalCode?.toLowerCase().includes(term) || p.name.toLowerCase().includes(term))) return false;
      
      if (filterVendor && p.vendorId !== filterVendor) return false;
      if (filterCategory && p.categoryId !== filterCategory) return false;
      if (filterStatus && p.statusId !== filterStatus) return false;
      
      // 平鋪篩選邏輯：如果都沒勾選則顯示全部，如果有勾選則需符合其中之一 (OR 邏輯) 或 符合所有勾選 (AND 邏輯)
      // 這裡採用 AND 邏輯，若同時勾選則需同時滿足
      if (filterNegative && !(p.actualStock < 0 || p.systemStock < 0)) return false;
      if (filterReturn && !returnProductIds.has(p.id)) return false;
      if (filterMismatch && p.actualStock === p.systemStock) return false;

      return true;
    });

    list.sort((a, b) => {
      switch (sortType) {
        case 'code-asc': return (a.internalCode || '').localeCompare(b.internalCode || '');
        case 'code-desc': return (b.internalCode || '').localeCompare(a.internalCode || '');
        case 'expiry-near': return (a.expiryDate || '9999-12').localeCompare(b.expiryDate || '9999-12');
        case 'expiry-far': return (b.expiryDate || '0000-00').localeCompare(a.expiryDate || '0000-00');
        default: return 0;
      }
    });
    return list;
  }, [products, searchTerm, filterVendor, filterCategory, filterStatus, filterNegative, filterReturn, filterMismatch, sortType, returnProductIds]);

  return (
    <div className="flex flex-col h-full bg-zinc-50">
      <div className="bg-white border-b p-4 space-y-3 shadow-sm">
        {/* 第一行：搜尋 + 進階篩選按鈕 */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <Input 
              placeholder="搜尋條碼、品名..." 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
              className="pl-10 h-11 rounded-xl bg-zinc-50 border-none focus-visible:ring-[#88AA00]" 
            />
          </div>
          <Button 
            variant="outline" 
            onClick={() => setShowFilterDialog(true)}
            className={`h-11 w-11 p-0 rounded-xl transition-all border-none shrink-0 ${activeAdvancedFilterCount > 0 ? 'bg-[#88AA00] text-white' : 'bg-zinc-100 text-zinc-500'}`}
          >
            <div className="relative">
              <Filter className="w-5 h-5" />
              {activeAdvancedFilterCount > 0 && <span className="absolute -top-2 -right-2 w-4 h-4 bg-red-500 text-[10px] text-white flex items-center justify-center rounded-full border-2 border-white">{activeAdvancedFilterCount}</span>}
            </div>
          </Button>
        </div>

        {/* 第二行：極簡排序按鈕 + 平鋪異常篩選 (不捲動) */}
        <div className="flex gap-2 items-center">
          {/* 排序按鈕：僅符號 */}
          <Button 
            variant="outline"
            onClick={handleSortToggle}
            className={`w-9 h-9 p-0 rounded-xl shrink-0 border-none transition-all ${sortType !== 'default' ? 'bg-[#88AA00] text-white' : 'bg-zinc-100 text-zinc-500'}`}
          >
            <ArrowUpDown className="w-4 h-4" />
          </Button>
          
          {/* 異常篩選平鋪區 */}
          <div className="flex flex-1 gap-1">
            <button 
              onClick={() => setFilterNegative(!filterNegative)}
              className={`flex-1 h-9 rounded-lg text-[11px] font-bold transition-all ${filterNegative ? 'bg-red-500 text-white shadow-sm' : 'bg-zinc-100 text-zinc-500'}`}
            >
              負庫存
            </button>
            <button 
              onClick={() => setFilterReturn(!filterReturn)}
              className={`flex-1 h-9 rounded-lg text-[11px] font-bold transition-all ${filterReturn ? 'bg-amber-500 text-white shadow-sm' : 'bg-zinc-100 text-zinc-500'}`}
            >
              待退貨
            </button>
            <button 
              onClick={() => setFilterMismatch(!filterMismatch)}
              className={`flex-1 h-9 rounded-lg text-[11px] font-bold transition-all ${filterMismatch ? 'bg-blue-500 text-white shadow-sm' : 'bg-zinc-100 text-zinc-500'}`}
            >
              不符
            </button>
          </div>
        </div>
      </div>

      {/* 商品列表區 */}
      <div className="flex-1 overflow-auto p-4 pb-28">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 text-zinc-400">查無相關商品</div>
        ) : (
          filteredProducts.map(p => (
            <div key={p.id} className="relative overflow-hidden rounded-xl mb-3">
              <SwipeableCard
                onEdit={() => { setSelectedProduct(p); setShowEditProductDialog(true); }}
                onDelete={() => { setSelectedProduct(p); setShowDeleteConfirmDialog(true); }}
                onInfo={() => { setSelectedProduct(p); setShowProductDetailDialog(true); }}
                onAddToOrder={() => { addToOrder(p.id, 1); toast.success(`已將 ${p.name} 加入訂貨`); }}
              >
                <Card className={`p-4 border-none shadow-none ${p.actualStock !== p.systemStock ? 'bg-amber-50/30' : 'bg-white'}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex gap-2 mb-2">
                        {vendors.find(v => v.id === p.vendorId) && <Badge variant="secondary" className="bg-blue-100 text-blue-700">{vendors.find(v => v.id === p.vendorId)?.name}</Badge>}
                        {categories.find(c => c.id === p.categoryId) && <Badge variant="secondary" className="bg-green-100 text-green-700">{categories.find(c => c.id === p.categoryId)?.name}</Badge>}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono text-zinc-500">#{p.internalCode}</span>
                          <h3 className="font-bold text-zinc-800">{p.name}</h3>
                          {statuses.find(s => s.id === p.statusId) && <span className="text-red-600 font-black">{statuses.find(s => s.id === p.statusId)?.symbol}</span>}
                        </div>
                        <div className="flex gap-4 text-sm">
                          <span className="text-zinc-500">電腦: {p.systemStock}</span>
                          <span className={`font-bold ${p.actualStock !== p.systemStock ? 'text-amber-600' : 'text-zinc-700'}`}>實際: {p.actualStock}</span>
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="text-[#88AA00]" onClick={() => { setSelectedBarcode(p.barcode); setShowBarcodeDialog(true); }}>
                      <Globe className="w-5 h-5" />
                    </Button>
                  </div>
                </Card>
              </SwipeableCard>
            </div>
          ))
        )}
      </div>

      {/* 進階篩選對話框 */}
      <Dialog open={showFilterDialog} onOpenChange={setShowFilterDialog}>
        <DialogContent className="max-w-[92vw] rounded-[2.5rem] p-6">
          <DialogHeader className="flex flex-row items-center justify-between border-b pb-4 mb-4">
            <DialogTitle className="text-xl font-black">進階篩選</DialogTitle>
            <Button variant="ghost" size="sm" onClick={resetFilters} className="text-[#88AA00] font-bold">重置</Button>
          </DialogHeader>

          <div className="space-y-6 max-h-[55vh] overflow-y-auto pr-2 no-scrollbar">
            <FilterSection title="選擇廠商" list={vendors} selectedId={filterVendor} onSelect={setFilterVendor} />
            <FilterSection title="選擇分類" list={categories} selectedId={filterCategory} onSelect={setFilterCategory} />
            <FilterSection title="選擇狀態" list={statuses} selectedId={filterStatus} onSelect={setFilterStatus} />
          </div>

          <DialogFooter className="mt-6">
            <Button className="w-full h-14 rounded-2xl bg-[#88AA00] text-lg font-bold shadow-lg shadow-[#88AA00]/20" onClick={() => setShowFilterDialog(false)}>
              查看結果
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 懸浮按鈕區 */}
      <div className="fixed bottom-24 right-6 flex flex-col items-end gap-3">
        {showSpeedDial && (
          <div className="flex flex-col gap-2 mb-2 animate-in slide-in-from-bottom-5">
            <Button onClick={() => { setShowAddProductDialog(true); setShowSpeedDial(false); }} className="rounded-full bg-white text-zinc-700 shadow-md gap-2 border border-zinc-100"><Package size={18} className="text-blue-500"/>新增商品</Button>
            <Button onClick={() => { setShowCategoriesDialog(true); setShowSpeedDial(false); }} className="rounded-full bg-white text-zinc-700 shadow-md gap-2 border border-zinc-100"><Layers size={18} className="text-green-500"/>管理分類</Button>
            <Button onClick={() => { setShowVendorsDialog(true); setShowSpeedDial(false); }} className="rounded-full bg-white text-zinc-700 shadow-md gap-2 border border-zinc-100"><Store size={18} className="text-orange-500"/>管理單別</Button>
            <Button onClick={() => { setShowStatusesDialog(true); setShowSpeedDial(false); }} className="rounded-full bg-white text-zinc-700 shadow-md gap-2 border border-zinc-100"><Info size={18} className="text-red-500"/>管理狀態</Button>
          </div>
        )}
        <Button className="w-14 h-14 rounded-full bg-[#88AA00] shadow-xl" onClick={() => setShowSpeedDial(!showSpeedDial)}>
          {showSpeedDial ? <X /> : <Plus size={28} />}
        </Button>
      </div>

      {/* 各種 Dialog 組件 */}
      <AddProductDialog open={showAddProductDialog} onOpenChange={setShowAddProductDialog} />
      <EditProductDialog open={showEditProductDialog} onOpenChange={setShowEditProductDialog} product={selectedProduct} />
      <ProductDetailDialog open={showProductDetailDialog} onOpenChange={setShowProductDetailDialog} product={selectedProduct} />
      <DeleteConfirmDialog open={showDeleteConfirmDialog} onOpenChange={setShowDeleteConfirmDialog} onConfirm={() => { if(selectedProduct){ deleteProduct(selectedProduct.id); toast.success('商品已刪除'); setShowDeleteConfirmDialog(false); } }} itemName={selectedProduct?.name} />
      <ManageCategoriesDialog open={showCategoriesDialog} onOpenChange={setShowCategoriesDialog} />
      <ManageVendorsDialog open={showVendorsDialog} onOpenChange={setShowVendorsDialog} />
      <ManageStatusesDialog open={showStatusesDialog} onOpenChange={setShowStatusesDialog} />
      
      <Dialog open={showBarcodeDialog} onOpenChange={setShowBarcodeDialog}>
        <DialogContent className="[&>button]:hidden rounded-3xl">
          <DialogHeader><DialogTitle>國際條碼</DialogTitle></DialogHeader>
          <div className="text-center py-6">
            <p className="text-3xl font-mono font-black mb-6">{selectedBarcode}</p>
            <Button onClick={() => { navigator.clipboard.writeText(selectedBarcode); toast.success('已複製'); }} className="w-full bg-[#88AA00]">複製條碼</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function FilterSection({ title, list, selectedId, onSelect }: { title: string, list: any[], selectedId: string, onSelect: (id: string) => void }) {
  return (
    <div className="space-y-3">
      <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">{title}</h4>
      <div className="flex flex-wrap gap-2">
        <button 
          onClick={() => onSelect('')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${selectedId === '' ? 'bg-[#88AA00] text-white shadow-sm shadow-[#88AA00]/20' : 'bg-zinc-100 text-zinc-500'}`}
        >
          全部
        </button>
        {list.map((item) => (
          <button 
            key={item.id}
            onClick={() => onSelect(item.id === selectedId ? '' : item.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${selectedId === item.id ? 'bg-[#88AA00] text-white shadow-sm shadow-[#88AA00]/20' : 'bg-zinc-100 text-zinc-500'}`}
          >
            {item.name || item.symbol}
          </button>
        ))}
      </div>
    </div>
  );
}