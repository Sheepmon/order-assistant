import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { SwipeableCard } from './SwipeableCard';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';
import { useApp } from '../context/AppContext';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import type { Vendor } from '../types';

interface ManageVendorsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ManageVendorsDialog({ open, onOpenChange }: ManageVendorsDialogProps) {
  const { vendors, addVendor, updateVendor, deleteVendor } = useApp();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  
  // 為了讓 bufferPeriod 能夠使用，我們暫時將 formData 設定為帶有寬鬆型別的物件
  const [formData, setFormData] = useState<any>({
    name: '',
    returnPeriod: 0,
    bufferPeriod: 0,
  });

  const resetForm = () => {
    setFormData({ name: '', returnPeriod: 0, bufferPeriod: 0 });
  };

  const handleAdd = () => {
    if (!formData.name.trim()) {
      toast.error('請輸入廠商名稱');
      return;
    }

    addVendor({
      ...formData,
      returnPeriod: formData.returnPeriod > 0 ? formData.returnPeriod : undefined,
      bufferPeriod: formData.bufferPeriod > 0 ? formData.bufferPeriod : undefined,
    } as any);

    toast.success('廠商已新增');
    resetForm();
    setShowAddDialog(false);
  };

  const handleEdit = (vendor: Vendor) => {
    setSelectedVendor(vendor);
    setFormData({
      name: vendor.name,
      returnPeriod: vendor.returnPeriod || 0,
      bufferPeriod: (vendor as any).bufferPeriod || 0,
    });
    setShowEditDialog(true);
  };

  const handleUpdateSubmit = () => {
    if (!selectedVendor) return;
    if (!formData.name.trim()) {
      toast.error('請輸入廠商名稱');
      return;
    }

    updateVendor(selectedVendor.id, {
      ...formData,
      returnPeriod: formData.returnPeriod > 0 ? formData.returnPeriod : undefined,
      bufferPeriod: formData.bufferPeriod > 0 ? formData.bufferPeriod : undefined,
    } as any);

    toast.success('廠商已更新');
    resetForm();
    setShowEditDialog(false);
    setSelectedVendor(null);
  };

  const handleDeleteClick = (vendor: Vendor) => {
    setSelectedVendor(vendor);
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (!selectedVendor) return;
    deleteVendor(selectedVendor.id);
    toast.success('廠商已刪除');
    setShowDeleteDialog(false);
    setSelectedVendor(null);
  };

  return (
    <>
      {/* 主對話框，加上了 max-h-[80vh] 及 overflow-y-auto 避免過長 */}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md max-h-[80vh] flex flex-col p-6 overflow-hidden" hideCloseButton>
          <DialogHeader className="shrink-0">
            <div className="flex items-center justify-between">
              <DialogTitle>管理單別（廠商）</DialogTitle>
              <Button
                onClick={() => {
                  resetForm();
                  setShowAddDialog(true);
                }}
                size="sm"
                className="bg-[#88AA00] hover:bg-[#779900] h-8 w-8 p-0"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <DialogDescription className="sr-only">管理廠商資訊</DialogDescription>
          </DialogHeader>

          {/* 滾動內容區域 */}
          <div className="flex-1 overflow-y-auto pr-1 py-2 space-y-3">
            {vendors.length === 0 ? (
              <div className="text-center py-8 text-zinc-400">
                <p>暫無廠商</p>
                <p className="text-sm mt-1">點擊右上角 + 新增廠商</p>
              </div>
            ) : (
              vendors.map((vendor) => (
                <SwipeableCard
                  key={vendor.id}
                  onEdit={() => handleEdit(vendor)}
                  onDelete={() => handleDeleteClick(vendor)}
                >
                  <Card className="p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{vendor.name}</p>
                        <p className="text-sm text-zinc-600">
                          {`退貨期限: ${vendor.returnPeriod || 0}月 / 緩衝期: ${(vendor as any).bufferPeriod || 0}月`}
                        </p>
                      </div>
                    </div>
                  </Card>
                </SwipeableCard>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 新增廠商對話框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>新增廠商</DialogTitle>
            <DialogDescription className="sr-only">新增廠商資訊</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>廠商名稱</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="例如：杏豐"
                className="mt-1.5 h-10"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>退貨期限（月）</Label>
                <Input
                  type="number"
                  value={formData.returnPeriod === 0 ? '' : formData.returnPeriod}
                  onChange={(e) => setFormData({ ...formData, returnPeriod: parseInt(e.target.value) || 0 })}
                  onFocus={(e) => {
                    if (formData.returnPeriod === 0) setFormData({ ...formData, returnPeriod: '' as any });
                  }}
                  onBlur={(e) => {
                    if (e.target.value === '') setFormData({ ...formData, returnPeriod: 0 });
                  }}
                  placeholder="選填"
                  className="mt-1.5 h-10"
                />
              </div>
              <div>
                <Label>緩衝期（月）</Label>
                <Input
                  type="number"
                  value={formData.bufferPeriod === 0 ? '' : formData.bufferPeriod}
                  onChange={(e) => setFormData({ ...formData, bufferPeriod: parseInt(e.target.value) || 0 })}
                  onFocus={(e) => {
                    if (formData.bufferPeriod === 0) setFormData({ ...formData, bufferPeriod: '' as any });
                  }}
                  onBlur={(e) => {
                    if (e.target.value === '') setFormData({ ...formData, bufferPeriod: 0 });
                  }}
                  placeholder="選填"
                  className="mt-1.5 h-10"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              取消
            </Button>
            <Button onClick={handleAdd} className="bg-[#88AA00] hover:bg-[#779900]">
              新增
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 編輯廠商對話框 */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>編輯廠商</DialogTitle>
            <DialogDescription className="sr-only">編輯廠商資訊</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>廠商名稱</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="例如：杏豐"
                className="mt-1.5 h-10"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>退貨期限（月）</Label>
                <Input
                  type="number"
                  value={formData.returnPeriod === 0 ? '' : formData.returnPeriod}
                  onChange={(e) => setFormData({ ...formData, returnPeriod: parseInt(e.target.value) || 0 })}
                  onFocus={(e) => {
                    if (formData.returnPeriod === 0) setFormData({ ...formData, returnPeriod: '' as any });
                  }}
                  onBlur={(e) => {
                    if (e.target.value === '') setFormData({ ...formData, returnPeriod: 0 });
                  }}
                  placeholder="選填"
                  className="mt-1.5 h-10"
                />
              </div>
              <div>
                <Label>緩衝期（月）</Label>
                <Input
                  type="number"
                  value={formData.bufferPeriod === 0 ? '' : formData.bufferPeriod}
                  onChange={(e) => setFormData({ ...formData, bufferPeriod: parseInt(e.target.value) || 0 })}
                  onFocus={(e) => {
                    if (formData.bufferPeriod === 0) setFormData({ ...formData, bufferPeriod: '' as any });
                  }}
                  onBlur={(e) => {
                    if (e.target.value === '') setFormData({ ...formData, bufferPeriod: 0 });
                  }}
                  placeholder="選填"
                  className="mt-1.5 h-10"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              取消
            </Button>
            <Button onClick={handleUpdateSubmit} className="bg-[#88AA00] hover:bg-[#779900]">
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 刪除確認對話框 */}
      <DeleteConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        onConfirm={confirmDelete}
        itemName={selectedVendor?.name}
      />
    </>
  );
}