import { useState, useRef } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from './ui/dialog';
import { Label } from './ui/label';
import { SwipeableCard } from './SwipeableCard';
import { AddProductDialog } from './AddProductDialog';
// 修正：確保導入方式與組件匯出方式一致
import { EditProductDialog } from './EditProductDialog';
import { ProductDetailDialog } from './ProductDetailDialog';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';
import { useApp } from '../context/AppContext';
import type { Product, OrderList, OrderItem } from '../types';
import { FileDown, Trash2, Edit, Info, Plus, ChevronDown, ChevronUp, Import, ArrowDownToLine, SortAsc, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

export function OrdersPage() {
  const {
    currentOrderList,
    orderHistory,
    products,
    categories,
    vendors,
    statuses,
    updateOrderQuantity,
    removeFromOrder,
    saveCurrentOrder,
    clearCurrentOrder,
    deleteOrderHistory,
    importOrderToCurrent,
  } = useApp();

  // 滾動引用
  const bottomRef = useRef<HTMLDivElement>(null);

  // 對話框狀態
  const [showAddProductDialog, setShowAddProductDialog] = useState(false);
  const [showEditProductDialog, setShowEditProductDialog] = useState(false);
  const [showProductDetailDialog, setShowProductDetailDialog] = useState(false);
  const [showDeleteOrderItemDialog, setShowDeleteOrderItemDialog] = useState(false);
  const [showClearOrderDialog, setShowClearOrderDialog] = useState(false);
  const [showSaveNameDialog, setShowSaveNameDialog] = useState(false);
  const [showImportConfirmDialog, setShowImportConfirmDialog] = useState(false);
  const [showDeleteHistoryDialog, setShowDeleteHistoryDialog] = useState(false);
  // 新增：重複名稱覆蓋詢問窗
  const [showOverwriteDialog, setShowOverwriteDialog] = useState(false);
  
  // 數據狀態
  const [orderTitle, setOrderTitle] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOrderItemId, setSelectedOrderItemId] = useState<string | null>(null);
  const [selectedOrderToImport, setSelectedOrderToImport] = useState<OrderList | null>(null);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [sortByVendor, setSortByVendor] = useState(false);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
  };

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleExport = () => {
    toast.success('Excel 匯出功能準備中');
  };

  // --- 排序後的清單 ---
  const getSortedItems = () => {
    const items = [...currentOrderList.items];
    if (!sortByVendor) return items;

    return items.sort((a, b) => {
      const prodA = products.find(p => p.id === a.productId);
      const prodB = products.find(p => p.id === b.productId);
      const vendorA = vendors.find(v => v.id === prodA?.vendorId)?.name || '未指定';
      const vendorB = vendors.find(v => v.id === prodB?.vendorId)?.name || '未指定';
      return vendorA.localeCompare(vendorB, 'zh-Hant');
    });
  };

  // --- 保存流程 ---
  const handlePreSave = () => {
    if (currentOrderList.items.length === 0) {
      toast.error('清單為空，無法保存');
      return;
    }
    const now = new Date();
    const dateTag = `${now.getMonth() + 1}/${now.getDate()}`;
    setOrderTitle(`${dateTag} 訂貨清單`);
    setShowSaveNameDialog(true);
  };

  // 執行最終保存動作
  const executeSave = async (title: string, deleteExistingId?: string) => {
    try {
      if (deleteExistingId) {
        await deleteOrderHistory(deleteExistingId);
      }
      await saveCurrentOrder(title);
      toast.success(deleteExistingId ? '清單已覆蓋保存' : '清單已保存');
      setShowSaveNameDialog(false);
      setShowOverwriteDialog(false);
    } catch (error) {
      toast.error('保存失敗');
    }
  };

  const handleConfirmSave = () => {
    const trimmedTitle = orderTitle.trim();
    if (!trimmedTitle) {
      toast.error('請輸入清單名稱');
      return;
    }

    // 檢查是否有重複名稱
    const existingOrder = orderHistory.find(h => h.title === trimmedTitle);
    
    if (existingOrder) {
      // 發現重複，跳出覆蓋詢問
      setSelectedHistoryId(existingOrder.id);
      setShowOverwriteDialog(true);
    } else {
      // 無重複，直接保存
      executeSave(trimmedTitle);
    }
  };

  const handleOverwrite = () => {
    if (selectedHistoryId) {
      executeSave(orderTitle.trim(), selectedHistoryId);
      setSelectedHistoryId(null);
    }
  };

  // --- 匯入流程 ---
  const handleImportClick = (order: OrderList) => {
    setSelectedOrderToImport(order);
    setShowImportConfirmDialog(true);
  };

  const confirmImport = (replace: boolean) => {
    if (selectedOrderToImport) {
      importOrderToCurrent(selectedOrderToImport.items, replace);
      toast.success(replace ? '已覆蓋目前清單' : '已累加至清單');
      setShowImportConfirmDialog(false);
      setSelectedOrderToImport(null);
    }
  };

  // --- 刪除歷史紀錄流程 ---
  const handleHistoryDeleteClick = (id: string) => {
    setSelectedHistoryId(id);
    setShowDeleteHistoryDialog(true);
  };

  const confirmDeleteHistory = async () => {
    if (selectedHistoryId) {
      try {
        await deleteOrderHistory(selectedHistoryId);
        toast.success('歷史紀錄已刪除');
      } catch (error) {
        toast.error('刪除失敗');
      } finally {
        setShowDeleteHistoryDialog(false);
        setSelectedHistoryId(null);
      }
    }
  };

  const confirmDeleteOrderItem = () => {
    if (selectedOrderItemId) {
      removeFromOrder(selectedOrderItemId);
      toast.success('已移除項目');
      setShowDeleteOrderItemDialog(false);
      setSelectedOrderItemId(null);
    }
  };

  const confirmClearOrder = () => {
    clearCurrentOrder();
    toast.success('已清空清單');
    setShowClearOrderDialog(false);
  };

  // --- 商品卡片組件 ---
  const OrderItemCard = ({ item, isReadOnly = false }: { item: OrderItem, isReadOnly?: boolean }) => {
    const product = products.find(p => p.id === item.productId);
    const [inputValue, setInputValue] = useState(item.quantity.toString());

    if (!product) return null;

    const category = categories.find(c => c.id === product.categoryId);
    const vendor = vendors.find(v => v.id === product.vendorId);
    const status = statuses.find(s => s.id === product.statusId);

    const handleQtyChange = (val: string) => {
      setInputValue(val);
      const num = parseInt(val);
      if (!isNaN(num) && num >= 0) {
        updateOrderQuantity(item.id, num);
      }
    };

    const handleBlur = () => {
      if (inputValue === '' || parseInt(inputValue) < 1) {
        setInputValue('1');
        updateOrderQuantity(item.id, 1);
      }
    };

    const content = (
      <Card className={`p-4 border-none shadow-none ${isReadOnly ? 'bg-zinc-50/50' : 'bg-white'}`}>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            {vendor && <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-[10px] py-0">{vendor.name}</Badge>}
            {category && <Badge variant="secondary" className="bg-green-100 text-green-700 text-[10px] py-0">{category.name}</Badge>}
          </div>

          <div className="flex items-center gap-2">
            {product.internalCode && <span className="text-xs font-mono text-zinc-400">{product.internalCode}</span>}
            <h3 className="font-bold text-zinc-800 text-sm truncate">{product.name}</h3>
            {status && <span className="text-red-600 font-black text-xs shrink-0">{status.symbol}</span>}
          </div>

          <div className="flex items-center justify-between mt-1">
            <div className="flex items-center gap-2 bg-zinc-100 px-3 py-1 rounded-lg">
              <span className="text-xs font-bold text-zinc-500">數量:</span>
              {isReadOnly ? (
                <span className="font-bold text-sm text-[#88AA00]">{item.quantity}</span>
              ) : (
                <Input
                  type="number"
                  inputMode="decimal"
                  value={inputValue}
                  onChange={(e) => handleQtyChange(e.target.value)}
                  onBlur={handleBlur}
                  onFocus={(e) => e.target.select()}
                  className="w-16 h-6 border-none bg-transparent text-center font-bold text-sm focus-visible:ring-0 p-0"
                />
              )}
            </div>
            {!isReadOnly && <div className="text-[10px] text-zinc-400">庫存: {product.actualStock}</div>}
          </div>
        </div>
      </Card>
    );

    if (isReadOnly) return <div className="border-b border-zinc-100 last:border-none">{content}</div>;

    return (
      <div className="relative overflow-hidden rounded-xl mb-3 border border-zinc-100 shadow-sm bg-white">
        <SwipeableCard
          onEdit={() => { setSelectedProduct(product); setShowEditProductDialog(true); }}
          onDelete={() => { setSelectedOrderItemId(item.id); setShowDeleteOrderItemDialog(true); }}
          onInfo={() => { setSelectedProduct(product); setShowProductDetailDialog(true); }}
        >
          {content}
        </SwipeableCard>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-zinc-50 overflow-hidden">
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm shrink-0">
        <h1 className="font-bold text-lg text-zinc-800">訂貨管理</h1>
        <Button onClick={handleExport} size="sm" variant="outline" className="gap-2 rounded-lg h-9">
          <FileDown className="w-4 h-4" />
          匯出 Excel
        </Button>
      </div>

      <Tabs defaultValue="current" className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 mt-4 shrink-0">
          <TabsList className="grid w-full grid-cols-2 bg-zinc-100 h-11 rounded-xl p-1">
            <TabsTrigger value="current" className="rounded-lg font-bold">目前清單</TabsTrigger>
            <TabsTrigger value="history" className="rounded-lg font-bold">歷史紀錄</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="current" className="flex-1 overflow-y-auto px-4 mt-2 focus-visible:ring-0">
          {currentOrderList.items.length === 0 ? (
            <div className="text-center py-24 text-zinc-400">
              <div className="bg-zinc-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="w-8 h-8" />
              </div>
              <p className="text-lg font-bold text-zinc-500">目前沒有商品</p>
              <p className="text-sm mt-1">請從資料庫加入或匯入歷史清單</p>
            </div>
          ) : (
            <div className="space-y-1 mt-2 pb-36">
              <div className="flex justify-end mb-2">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setSortByVendor(!sortByVendor)}
                  className={`text-xs gap-1 h-7 rounded-full ${sortByVendor ? 'text-[#88AA00] font-bold bg-[#88AA00]/10' : 'text-zinc-400'}`}
                >
                  <SortAsc className="w-3 h-3" /> {sortByVendor ? '依廠商排序' : '預設排序'}
                </Button>
              </div>

              {getSortedItems().map(item => (
                <OrderItemCard key={item.id} item={item} />
              ))}

              <div ref={bottomRef} className="flex gap-3 pt-6 pb-10">
                <Button onClick={handlePreSave} className="flex-1 bg-[#88AA00] hover:bg-[#779900] h-12 rounded-xl text-lg font-bold shadow-lg text-white">
                  保存清單
                </Button>
                <Button onClick={() => setShowClearOrderDialog(true)} variant="outline" className="flex-1 h-12 rounded-xl text-lg font-medium border-zinc-300 bg-white">
                  清空
                </Button>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="flex-1 overflow-y-auto px-4 focus-visible:ring-0">
          {orderHistory.length === 0 ? (
            <div className="text-center py-24 text-zinc-400">尚無保存紀錄</div>
          ) : (
            <div className="space-y-4 mt-4 pb-32">
              {orderHistory.map(order => {
                const isExpanded = expandedOrderId === order.id;
                return (
                  <Card key={order.id} className="overflow-hidden rounded-xl border-zinc-200 shadow-sm bg-white">
                    <div 
                      className={`p-4 flex items-center justify-between cursor-pointer ${isExpanded ? 'bg-zinc-50 border-b' : ''}`}
                      onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                    >
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-zinc-800 truncate">{order.title || '未命名清單'}</h3>
                        <div className="flex items-center gap-3 mt-1 text-xs">
                           <span className="text-zinc-400 font-mono">{formatDate(order.date)}</span>
                           <span className="font-bold text-[#88AA00]">共 {order.items.length} 項</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleImportClick(order); }} className="text-blue-600 h-9 px-2 gap-1 font-bold">
                          <Import className="w-4 h-4" /> 匯入
                        </Button>
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleHistoryDeleteClick(order.id); }} className="text-zinc-300 hover:text-red-500 h-9 w-9 p-0">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                        {isExpanded ? <ChevronUp className="w-5 h-5 text-zinc-300" /> : <ChevronDown className="w-5 h-5 text-zinc-300" />}
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="bg-white divide-y divide-zinc-50">
                        {order.items.map(item => (
                          <OrderItemCard key={item.id} item={item} isReadOnly={true} />
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* 浮動按鈕 */}
      <div className="fixed bottom-24 right-6 flex flex-col gap-3 z-50">
        {currentOrderList.items.length > 4 && (
          <Button 
            className="rounded-full w-12 h-12 bg-white/90 backdrop-blur-sm text-zinc-500 shadow-lg border border-zinc-200 hover:bg-zinc-50 transition-all" 
            onClick={scrollToBottom}
          >
            <ArrowDownToLine className="w-6 h-6" />
          </Button>
        )}
        <Button className="rounded-full w-14 h-14 bg-[#88AA00] hover:bg-[#779900] shadow-xl active:scale-95 transition-all text-white" onClick={() => setShowAddProductDialog(true)}>
          <Plus className="w-8 h-8" />
        </Button>
      </div>

      {/* Dialogs */}
      <Dialog open={showImportConfirmDialog} onOpenChange={setShowImportConfirmDialog}>
        <DialogContent className="w-[90%] rounded-2xl mx-auto">
          <DialogHeader>
            <DialogTitle>匯入歷史清單</DialogTitle>
            <DialogDescription>要把「{selectedOrderToImport?.title}」匯入到目前清單嗎？</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <Button onClick={() => confirmImport(true)} className="bg-[#88AA00] hover:bg-[#779900] h-12 rounded-xl text-white font-bold">
              覆蓋現有清單
            </Button>
            <Button variant="outline" onClick={() => confirmImport(false)} className="h-12 rounded-xl border-zinc-300 font-bold">
              合併至目前清單
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 1. 命名對話框 */}
      <Dialog open={showSaveNameDialog} onOpenChange={setShowSaveNameDialog}>
        <DialogContent className="w-[90%] rounded-2xl mx-auto">
          <DialogHeader>
            <DialogTitle>清單命名</DialogTitle>
            <DialogDescription>請為這筆訂貨清單設定一個名稱</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label className="text-xs text-zinc-500 font-bold">存檔名稱</Label>
            <Input 
              value={orderTitle} 
              onChange={(e) => setOrderTitle(e.target.value)} 
              className="mt-2 h-12 rounded-xl border-zinc-200 focus:border-[#88AA00] focus:ring-[#88AA00]" 
              placeholder="例如：廠商A叫貨、補貨清單..."
              autoFocus 
            />
          </div>
          <DialogFooter className="flex flex-row gap-3">
            <Button variant="outline" onClick={() => setShowSaveNameDialog(false)} className="flex-1 h-12 rounded-xl">取消</Button>
            <Button onClick={handleConfirmSave} className="bg-[#88AA00] hover:bg-[#779900] flex-1 h-12 rounded-xl text-white font-bold">確認保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2. 名稱衝突覆蓋詢問窗 */}
      <Dialog open={showOverwriteDialog} onOpenChange={setShowOverwriteDialog}>
        <DialogContent className="w-[90%] rounded-2xl mx-auto">
          <DialogHeader className="flex flex-col items-center pt-4">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mb-2">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>
            <DialogTitle>名稱重複</DialogTitle>
            <DialogDescription className="text-center">
              已經有名為 「<span className="font-bold text-zinc-900">{orderTitle}</span>」 的紀錄，要直接覆蓋它嗎？
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 mt-4">
            <Button onClick={handleOverwrite} className="w-full h-12 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold">
              是的，覆蓋舊檔案
            </Button>
            <Button variant="outline" onClick={() => setShowOverwriteDialog(false)} className="w-full h-12 rounded-xl border-zinc-300 font-medium">
              返回修改名稱
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AddProductDialog open={showAddProductDialog} onOpenChange={setShowAddProductDialog} />
      <EditProductDialog open={showEditProductDialog} onOpenChange={setShowEditProductDialog} product={selectedProduct} />
      <ProductDetailDialog open={showProductDetailDialog} onOpenChange={setShowProductDetailDialog} product={selectedProduct} />
      <DeleteConfirmDialog open={showDeleteOrderItemDialog} onOpenChange={setShowDeleteOrderItemDialog} onConfirm={confirmDeleteOrderItem} title="移除項目" description="確定要從目前訂貨清單中移除此商品嗎？" />
      <DeleteConfirmDialog open={showClearOrderDialog} onOpenChange={setShowClearOrderDialog} onConfirm={confirmClearOrder} title="清空清單" description="此動作將移除目前所有項目，且無法復原。" />
      <DeleteConfirmDialog open={showDeleteHistoryDialog} onOpenChange={setShowDeleteHistoryDialog} onConfirm={confirmDeleteHistory} title="刪除歷史紀錄" description="確定要永久刪除這筆歷史紀錄嗎？此動作無法復原。" />
    </div>
  );
}