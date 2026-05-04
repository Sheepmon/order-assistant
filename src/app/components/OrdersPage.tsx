import { useState, useRef, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from './ui/dialog';
import { SwipeableCard } from './SwipeableCard';
import { useApp } from '../context/AppContext';
import { DeleteConfirmDialog } from './DeleteConfirmDialog'; 
import type { OrderList, OrderItem } from '../types';
import { 
  Trash2, Plus, ChevronDown, ChevronUp, Folder, X, Edit2
} from 'lucide-react';
import { toast } from 'sonner';

// --- 自訂義資料夾介面 ---
interface OrderFolder {
  id: string;
  name: string;
}

// --- 獨立於資料庫的訂貨項目 ---
interface StandaloneOrderItem {
  id: string;
  internalCode: string; 
  quantity: number;
  folderId: string | 'main'; 
  createdAt: number;
}

export function OrdersPage() {
  const { 
    orderHistory, 
    saveCurrentOrder, 
    deleteOrderHistory, 
    updateOrderHistory,
  } = useApp();

  const [showDeleteStandaloneDialog, setShowDeleteStandaloneDialog] = useState(false);
  const [showClearOrderDialog, setShowClearOrderDialog] = useState(false);
  const [showSaveNameDialog, setShowSaveNameDialog] = useState(false);
  const [showImportConfirmDialog, setShowImportConfirmDialog] = useState(false);
  const [showDeleteHistoryDialog, setShowDeleteHistoryDialog] = useState(false);
  const [showOverwriteDialog, setShowOverwriteDialog] = useState(false);
  const [showAddFolderDialog, setShowAddFolderDialog] = useState(false);
  const [showFolderDeleteDialog, setShowFolderDeleteDialog] = useState(false);
  const [showEditStandaloneDialog, setShowEditStandaloneDialog] = useState(false);

  const [orderTitle, setOrderTitle] = useState('');
  const [selectedStandaloneId, setSelectedStandaloneId] = useState<string | null>(null); 
  const [selectedOrderToImport, setSelectedOrderToImport] = useState<OrderList | null>(null);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const [editInternalCode, setEditInternalCode] = useState('');
  const [editQuantity, setEditQuantity] = useState('');
  const [editFolderId, setEditFolderId] = useState<string>('main');

  const [standaloneItems, setStandaloneItems] = useState<StandaloneOrderItem[]>([]);
  const [folders, setFolders] = useState<OrderFolder[]>([
    { id: 'folder_1', name: '常用藥品' },
    { id: 'folder_2', name: '保健食品' }
  ]);
  const [activeFolderId, setActiveFolderId] = useState<string>('main'); 

  const [inputInternalCode, setInputInternalCode] = useState('');
  const [inputQuantity, setInputQuantity] = useState('');
  const codeInputRef = useRef<HTMLInputElement>(null);
  const qtyInputRef = useRef<HTMLInputElement>(null);

  const [activeFolderForEdit, setActiveFolderForEdit] = useState<OrderFolder | null>(null);
  const [newFolderName, setNewFolderName] = useState('');

  useEffect(() => {
    if (codeInputRef.current) {
      codeInputRef.current.focus();
    }
  }, []);

  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return '無日期';
    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? '無效日期' : `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
  };

  const handleAddItem = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (document.activeElement === codeInputRef.current) {
        if (inputInternalCode.trim() !== '') {
          qtyInputRef.current?.focus();
        }
      } 
      else if (document.activeElement === qtyInputRef.current) {
        if (inputInternalCode.trim() && inputQuantity.trim()) {
          const newItem: StandaloneOrderItem = {
            id: Math.random().toString(36).substring(2, 9),
            internalCode: inputInternalCode.trim(),
            quantity: parseInt(inputQuantity),
            folderId: activeFolderId,
            createdAt: Date.now()
          };
          setStandaloneItems(prev => [...prev, newItem]);
          toast.success(`已加入項目：${inputInternalCode.trim()}`);
          setInputInternalCode('');
          setInputQuantity('');
          codeInputRef.current?.focus();
        }
      }
    }
  };

  const openEditStandaloneDialog = (item: StandaloneOrderItem) => {
    setSelectedStandaloneId(item.id);
    setEditInternalCode(item.internalCode);
    setEditQuantity(item.quantity.toString());
    setEditFolderId(item.folderId as string);
    setShowEditStandaloneDialog(true);
  };

  const confirmEditStandalone = () => {
    if (!selectedStandaloneId) return;
    if (!editInternalCode.trim() || !editQuantity.trim()) {
      toast.error('請填寫完整資訊');
      return;
    }
    setStandaloneItems(prev => prev.map(item => 
      item.id === selectedStandaloneId 
        ? { ...item, internalCode: editInternalCode.trim(), quantity: parseInt(editQuantity), folderId: editFolderId }
        : item
    ));
    toast.success('更新成功');
    setShowEditStandaloneDialog(false);
  };

  const confirmDeleteStandalone = () => {
    if (selectedStandaloneId) {
      setStandaloneItems(prev => prev.filter(item => item.id !== selectedStandaloneId));
      toast.success('項目已移除');
      setShowDeleteStandaloneDialog(false);
    }
  };

  const prepareItemsForHistory = (): OrderItem[] => {
    return standaloneItems.map(item => ({
      id: item.id,
      productId: '', 
      quantity: item.quantity,
      internalCode: item.internalCode,
      folderId: item.folderId,
      addedAt: new Date(item.createdAt).toISOString(),
    }));
  };

  const handlePreSave = () => {
    if (standaloneItems.length === 0) {
      toast.error('清單目前是空的');
      return;
    }
    const now = new Date();
    setOrderTitle(`${now.getMonth() + 1}/${now.getDate()} 訂貨清單`);
    setShowSaveNameDialog(true);
  };

  const handleConfirmSave = async () => {
    const trimmedTitle = orderTitle.trim();
    if (!trimmedTitle) return;
    const existingOrder = orderHistory.find(h => h.title === trimmedTitle);
    if (existingOrder) {
      setSelectedHistoryId(existingOrder.id);
      setShowOverwriteDialog(true);
      return;
    }
    try {
      const itemsToSave = prepareItemsForHistory();
      await saveCurrentOrder(trimmedTitle, itemsToSave); 
      setStandaloneItems([]);
      toast.success('清單已成功儲存至歷史紀錄');
      setShowSaveNameDialog(false);
    } catch (error) {
      toast.error('儲存失敗，請檢查網路狀態');
    }
  };

  const handleOverwrite = async () => {
    if (selectedHistoryId) {
      try {
        const itemsToUpdate = prepareItemsForHistory();
        await updateOrderHistory(selectedHistoryId, itemsToUpdate);
        setStandaloneItems([]);
        toast.success('紀錄已覆蓋更新');
        setShowOverwriteDialog(false);
        setShowSaveNameDialog(false);
      } catch (error) {
        toast.error('覆蓋失敗');
      }
    }
  };

  const confirmDeleteHistory = async () => {
    if (selectedHistoryId) {
      try {
        await deleteOrderHistory(selectedHistoryId);
        toast.success('歷史紀錄已刪除');
        setShowDeleteHistoryDialog(false);
      } catch (error) {
        toast.error('刪除失敗');
      }
    }
  };

  const confirmImport = (replace: boolean) => {
    if (selectedOrderToImport) {
      const importedStandalone: StandaloneOrderItem[] = selectedOrderToImport.items.map(item => ({
        id: item.id || Math.random().toString(36).substring(2, 9),
        internalCode: item.internalCode || '未知', 
        quantity: item.quantity,
        folderId: item.folderId || 'main',
        createdAt: Date.now()
      }));
      if (replace) {
        setStandaloneItems(importedStandalone);
      } else {
        setStandaloneItems(prev => [...prev, ...importedStandalone]);
      }
      toast.success(replace ? '已覆蓋目前清單' : '項目已合併匯入');
      setShowImportConfirmDialog(false);
      setSelectedOrderToImport(null);
    }
  };

  const handleAddFolder = () => {
    if (!newFolderName.trim()) return;
    setFolders(prev => [...prev, { id: `folder_${Date.now()}`, name: newFolderName.trim() }]);
    setNewFolderName('');
    setShowAddFolderDialog(false);
    toast.success('資料夾已建立');
  };

  const handleDeleteFolder = () => {
    if (!activeFolderForEdit) return;
    setStandaloneItems(prev => prev.map(item => item.folderId === activeFolderForEdit.id ? { ...item, folderId: 'main' } : item));
    setFolders(prev => prev.filter(f => f.id !== activeFolderForEdit.id));
    if (activeFolderId === activeFolderForEdit.id) setActiveFolderId('main');
    setShowFolderDeleteDialog(false);
    toast.success('資料夾已移除，項目移至主清單');
  };

  const confirmClearOrder = () => {
    setStandaloneItems([]);
    toast.success('目前清單已清空');
    setShowClearOrderDialog(false);
  };

  const OrderItemCardItem = ({ item }: { item: any }) => (
    <div className="p-4 border-b border-zinc-100 last:border-none bg-zinc-50/30 flex justify-between items-center">
      <div>
        <div className="text-xs font-mono text-zinc-400">#{item.internalCode || '未知'}</div>
        <div className="text-sm font-bold text-zinc-600">叫貨項目</div>
      </div>
      <div className="text-sm font-bold text-[#88AA00]">數量: {item.quantity}</div>
    </div>
  );

  return (
    <div className="flex flex-col h-screen bg-zinc-50 overflow-hidden">
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm shrink-0">
        <h1 className="font-bold text-lg text-zinc-800">訂貨管理</h1>
      </div>

      <Tabs defaultValue="current" className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 mt-4 shrink-0">
          <TabsList className="grid w-full grid-cols-2 bg-zinc-100 h-11 rounded-xl p-1">
            <TabsTrigger value="current" className="rounded-lg font-bold">目前清單 ({standaloneItems.length})</TabsTrigger>
            <TabsTrigger value="history" className="rounded-lg font-bold">歷史紀錄</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="current" className="flex-1 overflow-y-auto px-4 mt-2 focus-visible:ring-0">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-zinc-100 mb-4">
            <h2 className="text-sm font-bold text-zinc-700 mb-3">獨立輸入叫貨</h2>
            <div className="flex gap-2 mb-4 items-center bg-zinc-50 p-2 rounded-xl border border-zinc-100">
              <span className="text-xs text-zinc-400 font-bold ml-1">歸類至：</span>
              <select value={activeFolderId} onChange={(e) => setActiveFolderId(e.target.value)} className="flex-1 text-xs h-8 bg-transparent font-medium focus:outline-none">
                <option value="main">主清單 (無歸類)</option>
                {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div className="flex gap-2 items-center">
              <Input ref={codeInputRef} value={inputInternalCode} onChange={(e) => setInputInternalCode(e.target.value)} onKeyDown={handleAddItem} type="number" placeholder="店內碼" className="h-12 text-base rounded-xl text-center border-zinc-200" />
              <Input ref={qtyInputRef} value={inputQuantity} onChange={(e) => setInputQuantity(e.target.value)} onKeyDown={handleAddItem} type="number" placeholder="數量" className="h-12 text-base rounded-xl text-center border-zinc-200" />
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-3 mb-2 scrollbar-none">
            <button onClick={() => setActiveFolderId('main')} className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${activeFolderId === 'main' ? 'bg-[#88AA00] text-white' : 'bg-zinc-100 text-zinc-500'}`}>
              <Folder size={14} /> 主清單 ({standaloneItems.filter(i => i.folderId === 'main').length})
            </button>
            {folders.map(folder => (
              <div key={folder.id} onClick={() => setActiveFolderId(folder.id)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 ${activeFolderId === folder.id ? 'bg-[#88AA00] text-white' : 'bg-zinc-100 text-zinc-500'}`}>
                <Folder size={14} /> 
                <span>{folder.name} ({standaloneItems.filter(i => i.folderId === folder.id).length})</span>
                <X size={12} className="ml-1 opacity-50 hover:opacity-100" onClick={(e) => { e.stopPropagation(); setActiveFolderForEdit(folder); setShowFolderDeleteDialog(true); }} />
              </div>
            ))}
          </div>

          <div className="space-y-2 pb-36">
            {standaloneItems.filter(i => i.folderId === activeFolderId).map(item => (
              <div key={item.id} className="bg-white border border-zinc-100 p-4 rounded-xl flex items-center justify-between shadow-sm">
                <div>
                  <span className="text-xs text-zinc-400 font-mono block">#{item.internalCode}</span>
                  <span className="text-sm font-bold text-zinc-800">數量: {item.quantity}</span>
                </div>
                <div className="flex gap-1">
                  <Button onClick={() => openEditStandaloneDialog(item)} variant="ghost" size="sm" className="text-zinc-400 hover:text-[#88AA00]"><Edit2 size={16} /></Button>
                  <Button onClick={() => { setSelectedStandaloneId(item.id); setShowDeleteStandaloneDialog(true); }} variant="ghost" size="sm" className="text-zinc-400 hover:text-red-500"><Trash2 size={16} /></Button>
                </div>
              </div>
            ))}
            
            {standaloneItems.length > 0 && (
              <div className="flex gap-3 pt-6">
                <Button onClick={handlePreSave} className="flex-1 bg-[#88AA00] h-12 rounded-xl text-white font-bold">儲存清單</Button>
                <Button onClick={() => setShowClearOrderDialog(true)} variant="outline" className="flex-1 h-12 rounded-xl border-zinc-300">清空</Button>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="history" className="flex-1 overflow-y-auto px-4 focus-visible:ring-0">
          <div className="space-y-3 mt-4 pb-32">
            {(!orderHistory || orderHistory.length === 0) ? (
              <div className="text-center py-20 text-zinc-400 text-sm font-medium">目前暫無歷史紀錄</div>
            ) : (
              orderHistory.map(order => {
                const isExpanded = expandedOrderId === order.id;
                return (
                  <div key={order.id} className="rounded-xl bg-white border border-zinc-100 shadow-sm overflow-hidden">
                    {/* 🚀 關鍵修改：確保 SwipeableCard 內部的點擊與滑動完全隔離 */}
                    <SwipeableCard onDelete={() => { setSelectedHistoryId(order.id); setShowDeleteHistoryDialog(true); }}>
                      <div className="relative w-full">
                        <div 
                          className={`p-4 flex items-center justify-between cursor-pointer transition-colors ${isExpanded ? 'bg-zinc-50 border-b' : 'bg-white'}`}
                          onClick={(e) => {
                            // 點擊此區域只觸展開，不影響滑動
                            setExpandedOrderId(isExpanded ? null : order.id);
                          }}
                        >
                          <div className="flex-1">
                            <h3 className="font-bold text-zinc-800">{order.title}</h3>
                            <div className="text-xs text-zinc-400 mt-1">
                              {formatDate(order.date)} | <span className="font-bold text-[#88AA00]">共 {order.items?.length || 0} 項</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={(e) => { 
                                e.stopPropagation(); // 阻止展開/收合
                                setSelectedOrderToImport(order); 
                                setShowImportConfirmDialog(true); 
                              }} 
                              className="text-[#88AA00] font-bold z-10"
                            >
                              匯入
                            </Button>
                            {isExpanded ? <ChevronUp size={20} className="text-zinc-300" /> : <ChevronDown size={20} className="text-zinc-300" />}
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="divide-y divide-zinc-50 bg-white">
                            {order.items?.map((item, idx) => (
                              <OrderItemCardItem key={idx} item={item} />
                            ))}
                          </div>
                        )}
                      </div>
                    </SwipeableCard>
                  </div>
                );
              })
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* 對話框組件 */}
      <DeleteConfirmDialog open={showDeleteHistoryDialog} onOpenChange={setShowDeleteHistoryDialog} onConfirm={confirmDeleteHistory} title="刪除紀錄" description="確定要永久刪除這筆歷史紀錄嗎？" />
      <DeleteConfirmDialog open={showDeleteStandaloneDialog} onOpenChange={setShowDeleteStandaloneDialog} onConfirm={confirmDeleteStandalone} title="移除項目" description="確定要移除此手動輸入項目嗎？" />
      <DeleteConfirmDialog open={showClearOrderDialog} onOpenChange={setShowClearOrderDialog} onConfirm={confirmClearOrder} title="清空目前清單" description="這將移除目前畫面上所有的輸入項目。" />

      <div className="fixed bottom-24 right-6 z-50">
        <Button className="rounded-full w-14 h-14 bg-[#88AA00] shadow-xl text-white" onClick={() => setShowAddFolderDialog(true)}>
          <Plus className="w-8 h-8" />
        </Button>
      </div>

      <Dialog open={showEditStandaloneDialog} onOpenChange={setShowEditStandaloneDialog}>
        <DialogContent className="w-[90%] rounded-2xl mx-auto">
          <DialogHeader><DialogTitle>編輯項目</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label className="text-xs text-zinc-500">歸類至：</Label>
              <select value={editFolderId} onChange={(e) => setEditFolderId(e.target.value)} className="w-full h-11 border border-zinc-200 rounded-xl px-3 bg-white text-sm focus:outline-none mt-1">
                <option value="main">主清單 (無歸類)</option>
                {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs text-zinc-500">店內碼：</Label>
              <Input type="number" value={editInternalCode} onChange={(e) => setEditInternalCode(e.target.value)} className="h-11 rounded-xl mt-1" />
            </div>
            <div>
              <Label className="text-xs text-zinc-500">數量：</Label>
              <Input type="number" value={editQuantity} onChange={(e) => setEditQuantity(e.target.value)} className="h-11 rounded-xl mt-1" />
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setShowEditStandaloneDialog(false)} className="w-full h-11 rounded-xl">取消</Button>
            <Button onClick={confirmEditStandalone} className="bg-[#88AA00] text-white w-full h-11 rounded-xl">儲存變更</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddFolderDialog} onOpenChange={setShowAddFolderDialog}>
        <DialogContent className="w-[90%] rounded-2xl mx-auto">
          <DialogHeader><DialogTitle>建立新資料夾</DialogTitle></DialogHeader>
          <div className="py-4"><Input value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} placeholder="資料夾名稱" className="h-11 rounded-xl" /></div>
          <DialogFooter><Button onClick={handleAddFolder} className="bg-[#88AA00] text-white w-full h-11 rounded-xl">確認建立</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showFolderDeleteDialog} onOpenChange={setShowFolderDeleteDialog}>
        <DialogContent className="w-[90%] rounded-2xl mx-auto">
          <DialogHeader><DialogTitle>刪除資料夾</DialogTitle><DialogDescription>刪除後，該資料夾內的項目將自動移回主清單。</DialogDescription></DialogHeader>
          <DialogFooter className="flex gap-2 mt-4">
            <Button variant="outline" onClick={() => setShowFolderDeleteDialog(false)} className="w-full h-11 rounded-xl">取消</Button>
            <Button onClick={handleDeleteFolder} className="bg-red-600 text-white w-full h-11 rounded-xl">確認刪除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showSaveNameDialog} onOpenChange={setShowSaveNameDialog}>
        <DialogContent className="w-[90%] rounded-2xl mx-auto">
          <DialogHeader><DialogTitle>清單命名</DialogTitle></DialogHeader>
          <div className="py-4"><Input value={orderTitle} onChange={(e) => setOrderTitle(e.target.value)} className="h-12 rounded-xl" placeholder="請輸入清單名稱" /></div>
          <DialogFooter><Button onClick={handleConfirmSave} className="bg-[#88AA00] text-white h-12 rounded-xl w-full font-bold">確認保存至歷史</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showOverwriteDialog} onOpenChange={setShowOverwriteDialog}>
        <DialogContent className="w-[90%] rounded-2xl mx-auto">
          <DialogHeader><DialogTitle>名稱重複</DialogTitle><DialogDescription>歷史紀錄中已存在相同名稱的清單，要直接覆蓋嗎？</DialogDescription></DialogHeader>
          <DialogFooter><Button onClick={handleOverwrite} className="w-full bg-amber-600 text-white h-11 rounded-xl">確定覆蓋舊紀錄</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showImportConfirmDialog} onOpenChange={setShowImportConfirmDialog}>
        <DialogContent className="w-[90%] rounded-2xl mx-auto">
          <DialogHeader><DialogTitle>匯入歷史清單</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <Button onClick={() => confirmImport(true)} className="bg-[#88AA00] h-12 rounded-xl text-white font-bold">覆蓋目前清單</Button>
            <Button variant="outline" onClick={() => confirmImport(false)} className="h-12 rounded-xl font-bold">合併至目前清單</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}