import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { SwipeableCard } from './SwipeableCard';
import { AddProductDialog } from './AddProductDialog';
import { EditProductDialog } from './EditProductDialog';
import { ProductDetailDialog } from './ProductDetailDialog';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';
import { useApp } from '../context/AppContext';
import type { Product } from '../types';
import { FileDown, Trash2, Edit, Info, Globe, Plus } from 'lucide-react';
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
  } = useApp();

  const [showAddProductDialog, setShowAddProductDialog] = useState(false);
  const [showEditProductDialog, setShowEditProductDialog] = useState(false);
  const [showProductDetailDialog, setShowProductDetailDialog] = useState(false);
  const [showDeleteOrderItemDialog, setShowDeleteOrderItemDialog] = useState(false);
  const [showClearOrderDialog, setShowClearOrderDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOrderItemId, setSelectedOrderItemId] = useState<string | null>(null);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
  };

  const handleExport = () => {
    toast.success('Excel 匯出完成');
  };

  const handleSaveOrder = () => {
    if (currentOrderList.items.length === 0) {
      toast.error('清單為空，無法保存');
      return;
    }
    saveCurrentOrder();
    toast.success('訂貨清單已保存');
  };

  const confirmDeleteOrderItem = () => {
    if (selectedOrderItemId) {
      removeFromOrder(selectedOrderItemId);
      toast.success('商品已從訂貨清單移除');
      setShowDeleteOrderItemDialog(false);
      setSelectedOrderItemId(null);
    }
  };

  const confirmClearOrder = () => {
    clearCurrentOrder();
    toast.success('訂貨清單已清空');
    setShowClearOrderDialog(false);
  };

  const OrderItemCard = ({ item, onQuantityChange }: any) => {
    const product = products.find(p => p.id === item.productId);
    if (!product) return null;

    const category = categories.find(c => c.id === product.categoryId);
    const vendor = vendors.find(v => v.id === product.vendorId);
    const status = statuses.find(s => s.id === product.statusId);

    return (
      <div className="relative overflow-hidden rounded-xl mb-3 border border-zinc-100 shadow-sm">
        <SwipeableCard
          onEdit={() => { setSelectedProduct(product); setShowEditProductDialog(true); }}
          onDelete={() => { setSelectedOrderItemId(item.id); setShowDeleteOrderItemDialog(true); }}
          onInfo={() => { setSelectedProduct(product); setShowProductDetailDialog(true); }}
        >
          <Card className="p-4 border-none shadow-none bg-white">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex gap-2 mb-2">
                  {vendor && <Badge variant="secondary" className="bg-blue-100 text-blue-700">{vendor.name}</Badge>}
                  {category && <Badge variant="secondary" className="bg-green-100 text-green-700">{category.name}</Badge>}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {product.internalCode && <span className="text-sm font-mono text-zinc-500">{product.internalCode}</span>}
                    <h3 className="font-bold text-zinc-800">{product.name}</h3>
                    {status && <span className="text-red-600 font-black">{status.symbol}</span>}
                  </div>

                  <div className="flex gap-4 text-sm text-zinc-500">
                    <span>電腦庫存: {product.systemStock}</span>
                    <span>實際庫存: {product.actualStock}</span>
                  </div>

                  <div className="flex items-center gap-3 mt-3 bg-zinc-50 p-2 rounded-lg w-fit">
                    <span className="text-sm font-bold text-[#88AA00]">訂貨數量:</span>
                    <Input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => onQuantityChange(item.id, parseInt(e.target.value) || 0)}
                      // 當點擊輸入框時，如果是 0 則清空方便輸入
                      onFocus={(e) => {
                        if (item.quantity === 0) {
                          onQuantityChange(item.id, '' as any);
                        }
                      }}
                      // 離開輸入框時，如果是空白則補回預設值 1
                      onBlur={(e) => {
                        if (e.target.value === '' || parseInt(e.target.value) <= 0) {
                          onQuantityChange(item.id, 1);
                        }
                      }}
                      className="w-20 h-8 border-zinc-300 focus:ring-[#88AA00]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </SwipeableCard>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-zinc-50">
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm">
        <h1 className="font-bold text-lg text-zinc-800">
          訂貨清單 ({formatDate(currentOrderList.date)})
        </h1>
        <Button onClick={handleExport} size="sm" variant="outline" className="gap-2 rounded-lg">
          <FileDown className="w-4 h-4" />
          匯出
        </Button>
      </div>

      <Tabs defaultValue="current" className="flex-1 flex flex-col">
        <div className="px-4 mt-4">
          <TabsList className="grid w-full grid-cols-2 bg-zinc-100 h-10 rounded-xl p-1">
            <TabsTrigger value="current" className="rounded-lg font-medium">訂貨清單</TabsTrigger>
            <TabsTrigger value="history" className="rounded-lg font-medium">訂貨紀錄</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="current" className="flex-1 overflow-auto px-4 pb-20 mt-2">
          {currentOrderList.items.length === 0 ? (
            <div className="text-center py-20 text-zinc-400">
              <p className="text-lg font-medium">清單為空</p>
              <p className="text-sm mt-2">請使用掃描功能或從資料庫添加商品</p>
            </div>
          ) : (
            <div className="space-y-1 mt-2">
              {currentOrderList.items.map(item => (
                <OrderItemCard
                  key={item.id}
                  item={item}
                  onQuantityChange={updateOrderQuantity}
                />
              ))}

              <div className="flex gap-3 pt-6 pb-10">
                <Button onClick={handleSaveOrder} className="flex-1 bg-[#88AA00] hover:bg-[#779900] h-12 rounded-xl text-lg font-bold">
                  保存清單
                </Button>
                <Button onClick={() => setShowClearOrderDialog(true)} variant="outline" className="flex-1 h-12 rounded-xl text-lg font-medium border-zinc-300">
                  清空清單
                </Button>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="flex-1 overflow-auto px-4 pb-4">
          {orderHistory.length === 0 ? (
            <div className="text-center py-20 text-zinc-400">
              <p>暫無歷史紀錄</p>
            </div>
          ) : (
            <div className="space-y-4 mt-4">
              {orderHistory.map(order => (
                <Card key={order.id} className="p-4 rounded-xl border-zinc-200 shadow-sm">
                  <div className="flex items-center justify-between mb-3 border-b pb-2">
                    <h3 className="font-bold text-zinc-700">{formatDate(order.date)}</h3>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium bg-zinc-100 px-2 py-1 rounded text-zinc-500">
                        共 {order.items.length} 項
                      </span>
                      <Button variant="ghost" size="sm" onClick={() => deleteOrderHistory(order.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0 rounded-full">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {order.items.slice(0, 3).map(item => {
                      const product = products.find(p => p.id === item.productId);
                      return product ? (
                        <div key={item.id} className="flex justify-between text-sm text-zinc-600">
                          <span>{product.name}</span>
                          <span className="font-mono font-bold">x{item.quantity}</span>
                        </div>
                      ) : null;
                    })}
                    {order.items.length > 3 && (
                      <p className="text-zinc-400 text-xs text-center mt-2 italic">
                        ...及其他 {order.items.length - 3} 項
                      </p>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="fixed bottom-24 right-6">
        <Button className="rounded-full w-14 h-14 bg-[#88AA00] hover:bg-[#779900] shadow-xl" onClick={() => setShowAddProductDialog(true)}>
          <Plus className="w-7 h-7 text-white" />
        </Button>
      </div>

      <AddProductDialog open={showAddProductDialog} onOpenChange={setShowAddProductDialog} />
      <EditProductDialog open={showEditProductDialog} onOpenChange={setShowEditProductDialog} product={selectedProduct} />
      <ProductDetailDialog open={showProductDetailDialog} onOpenChange={setShowProductDetailDialog} product={selectedProduct} />
      
      <DeleteConfirmDialog
        open={showDeleteOrderItemDialog}
        onOpenChange={setShowDeleteOrderItemDialog}
        onConfirm={confirmDeleteOrderItem}
        title="移除訂貨商品"
        description="確定要從訂貨清單中移除此商品嗎？"
      />
      
      <DeleteConfirmDialog
        open={showClearOrderDialog}
        onOpenChange={setShowClearOrderDialog}
        onConfirm={confirmClearOrder}
        title="確定要清空目前清單嗎？"
        description="此動作將移除目前所有已加入的商品項目，且無法復原。"
      />
    </div>
  );
}