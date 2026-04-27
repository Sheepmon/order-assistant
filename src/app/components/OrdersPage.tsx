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
import { EditProductDialog } from './EditProductDialog';
import { ProductDetailDialog } from './ProductDetailDialog';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';
import { useApp } from '../context/AppContext';
import type { Product, OrderList, OrderItem } from '../types';
import { FileDown, Trash2, Edit, Info, Plus, ChevronDown, ChevronUp, Import, ArrowDownToLine, SortAsc } from 'lucide-react';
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
  
  // 數據狀態
  const [orderTitle, setOrderTitle] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOrderItemId, setSelectedOrderItemId] = useState<string | null>(null);
  const [selectedOrderToImport, setSelectedOrderToImport] = useState<OrderList | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [sortByVendor, setSortByVendor] = useState(false); // 廠商排序狀態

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
    const today = new Date().toISOString().split('T')[0].replace(/-/g, '/');
    setOrderTitle(`${today} 訂貨清單`);
    setShowSaveNameDialog(true);
  };

  const handleConfirmSave = async () => {
    try {
      await saveCurrentOrder(orderTitle);
      toast.success('訂貨清單已成功保存並清空目前清單');
      setShowSaveNameDialog(false);
    } catch (error) {
      toast.error('保存失敗，請重試');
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
      toast.success(replace ? '已覆蓋目前清單' : '已將商品累加至清單');
      setShowImportConfirmDialog(false);
      setSelectedOrderToImport(null);
    }
  };

  const confirmDeleteOrderItem = () => {
    if (selectedOrderItemId) {
      removeFromOrder(selectedOrderItemId);
      toast.success('已移除商品');
      setShowDeleteOrderItemDialog(false);
      setSelectedOrderItemId(null);
    }
  };

  const confirmClearOrder = () => {
    clearCurrentOrder();
    toast.success('目前清單已清空');
    setShowClearOrderDialog(false);
  };

  // --- 商品卡片組件 ---
  const OrderItemCard = ({ item, onQuantityChange, isReadOnly = false }: { item: OrderItem, onQuantityChange?: any, isReadOnly?: boolean }) => {
    const product = products.find(p => p.id === item.productId);
    if (!product) return null;

    const category = categories.find(c => c.id === product.categoryId);
    const vendor = vendors.find(v => v.id === product.vendorId);
    const status = statuses.find(s => s.id === product.statusId);

    const content = (
      <Card className={`p-4 border-none shadow-none ${isReadOnly ? 'bg-zinc-50/50' : 'bg-white'}`}>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            {vendor && <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-[10px]">{vendor.name}</Badge>}
            {category && <Badge variant="secondary" className="bg-green-100 text-green-700 text-[10px]">{category.name}</Badge>}
          </div>

          <div className="flex items-center gap-2">
            {product.internalCode && <span className="text-xs font-mono text-zinc-400">{product.internalCode}</span>}
            <h3 className="font-bold text-zinc-800 text-sm">{product.name}</h3>
            {status && <span className="text-red-600 font-black text-xs">{status.symbol}</span>}
          </div>

          <div className="flex items-center gap-3 mt-1">
            <div className="flex items-center gap-2 bg-zinc-100 px-3 py-1 rounded-lg">
              <span className="text-xs font-bold text-zinc-500">數量:</span>
              {isReadOnly ? (
                <span className="font-bold text-sm text-[#88AA00]">{item.quantity}</span>
              ) : (
                <Input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => onQuantityChange(item.id, parseInt(e.target.value) || 0)}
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
      <div className="relative overflow-hidden rounded-xl mb-3 border border-zinc-100 shadow-sm">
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
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm flex-shrink-0">
        <h1 className="font-bold text-lg text-zinc-800">訂貨管理</h1>
        <Button onClick={handleExport} size="sm" variant="outline" className="gap-2 rounded-lg h-9">
          <FileDown className="w-4 h-4" />
          匯出 Excel
        </Button>
      </div>

      <Tabs defaultValue="current" className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 mt-4 flex-shrink-0">
          <TabsList className="grid w-full grid-cols-2 bg-zinc-100 h-11 rounded-xl p-1">
            <TabsTrigger value="current" className="rounded-lg font-bold">目前清單</TabsTrigger>
            <TabsTrigger value="history" className="rounded-lg font-bold">歷史紀錄</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="current" className="flex-1 overflow-y-auto px-4 mt-2 focus-visible:ring-0 scroll-smooth">
          {currentOrderList.items.length === 0 ? (
            <div className="text-center py-24 text-zinc-400">
              <div className="bg-zinc-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="w-8 h-8" />
              </div>
              <p className="text-lg font-bold">目前沒有商品</p>
              <p className="text-sm mt-1">請從資料庫加入或匯入歷史清單</p>
            </div>
          ) : (
            <div className="space-y-1 mt-2 pb-32">
              <div className="flex justify-end mb-2">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setSortByVendor(!sortByVendor)}
                  className={`text-xs gap-1 h-7 ${sortByVendor ? 'text-[#88AA00] font-bold bg-[#88AA00]/10' : 'text-zinc-400'}`}
                >
                  <SortAsc className="w-3 h-3" /> {sortByVendor ? '依廠商排序中' : '預設排序'}
                </Button>
              </div>

              {getSortedItems().map(item => (
                <OrderItemCard key={item.id} item={item} onQuantityChange={updateOrderQuantity} />
              ))}

              <div ref={bottomRef} className="flex gap-3 pt-6">
                <Button onClick={handlePreSave} className="flex-1 bg-[#88AA00] hover:bg-[#779900] h-12 rounded-xl text-lg font-bold shadow-lg">
                  存檔並清空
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
                  <Card key={order.id} className="overflow-hidden rounded-xl border-zinc-200 shadow-sm">
                    <div 
                      className={`p-4 flex items-center justify-between cursor-pointer ${isExpanded ? 'bg-zinc-50 border-b' : 'bg-white hover:bg-zinc-50'}`}
                      onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                    >
                      <div className="flex-1">
                        <h3 className="font-bold text-zinc-800">{order.title || '未命名清單'}</h3>
                        <div className="flex items-center gap-3 mt-1 text-xs">
                           <span className="text-zinc-400 font-mono">{formatDate(order.date)}</span>
                           <span className="font-bold text-[#88AA00]">共 {order.items.length} 項</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleImportClick(order); }} className="text-blue-600 h-9 px-2 gap-1">
                          <Import className="w-4 h-4" /> <span className="text-xs">匯入</span>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); deleteOrderHistory(order.id); }} className="text-zinc-400 hover:text-red-500 h-9 w-9 p-0">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                        {isExpanded ? <ChevronUp className="w-5 h-5 text-zinc-300" /> : <ChevronDown className="w-5 h-5 text-zinc-300" />}
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="bg-white">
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

      {/* 浮動按鈕群組 */}
      <div className="fixed bottom-24 right-6 flex flex-col gap-3 z-50">
        {currentOrderList.items.length > 4 && (
          <Button 
            className="rounded-full w-12 h-12 bg-white/90 backdrop-blur-sm text-zinc-500 shadow-lg border border-zinc-200 hover:bg-zinc-50 active:scale-95 transition-transform" 
            onClick={scrollToBottom}
          >
            <ArrowDownToLine className="w-6 h-6" />
          </Button>
        )}
        <Button className="rounded-full w-14 h-14 bg-[#88AA00] hover:bg-[#779900] shadow-xl active:scale-95 transition-transform" onClick={() => setShowAddProductDialog(true)}>
          <Plus className="w-8 h-8 text-white" />
        </Button>
      </div>

      {/* 匯入選項 Dialog */}
      <Dialog open={showImportConfirmDialog} onOpenChange={setShowImportConfirmDialog}>
        <DialogContent className="w-[90%] rounded-2xl">
          <DialogHeader>
            <DialogTitle>匯入歷史清單</DialogTitle>
            <DialogDescription>
              要把「{selectedOrderToImport?.title}」匯入到目前的訂貨清單嗎？
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <Button onClick={() => confirmImport(true)} className="bg-[#88AA00] hover:bg-[#779900] h-12 rounded-xl">
              覆蓋現有內容 (清除目前清單)
            </Button>
            <Button variant="outline" onClick={() => confirmImport(false)} className="h-12 rounded-xl border-zinc-300">
              累加到現有內容 (合併商品)
            </Button>
            <Button variant="ghost" onClick={() => setShowImportConfirmDialog(false)} className="h-10 text-zinc-400">取消</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 保存名稱 Dialog */}
      <Dialog open={showSaveNameDialog} onOpenChange={setShowSaveNameDialog}>
        <DialogContent className="w-[90%] rounded-2xl">
          <DialogHeader>
            <DialogTitle>清單命名</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="orderTitle" className="text-xs text-zinc-500">清單名稱</Label>
            <Input id="orderTitle" value={orderTitle} onChange={(e) => setOrderTitle(e.target.value)} className="mt-2 h-12 rounded-xl border-zinc-200 focus:ring-[#88AA00]" />
          </div>
          <DialogFooter className="flex flex-row gap-3">
            <Button variant="outline" onClick={() => setShowSaveNameDialog(false)} className="flex-1 h-11 rounded-xl">取消</Button>
            <Button onClick={handleConfirmSave} className="bg-[#88AA00] hover:bg-[#779900] flex-1 h-11 rounded-xl text-white">存檔</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AddProductDialog open={showAddProductDialog} onOpenChange={setShowAddProductDialog} />
      <EditProductDialog open={showEditProductDialog} onOpenChange={setShowEditProductDialog} product={selectedProduct} />
      <ProductDetailDialog open={showProductDetailDialog} onOpenChange={setShowProductDetailDialog} product={selectedProduct} />
      <DeleteConfirmDialog open={showDeleteOrderItemDialog} onOpenChange={setShowDeleteOrderItemDialog} onConfirm={confirmDeleteOrderItem} title="移除商品" description="確定要從目前訂貨清單中移除此商品嗎？" />
      <DeleteConfirmDialog open={showClearOrderDialog} onOpenChange={setShowClearOrderDialog} onConfirm={confirmClearOrder} title="清空清單" description="此動作將移除目前所有項目，且無法復原。" />
    </div>
  );
}