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
import type { ProductStatus } from '../types';

interface ManageStatusesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ManageStatusesDialog({ open, onOpenChange }: ManageStatusesDialogProps) {
  const { statuses, addStatus, updateStatus, deleteStatus } = useApp();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<ProductStatus | null>(null);
  const [formData, setFormData] = useState({
    symbol: '',
    description: '',
  });

  const resetForm = () => {
    setFormData({ symbol: '', description: '' });
  };

  const handleAdd = () => {
    if (!formData.symbol.trim() || !formData.description.trim()) {
      toast.error('請填寫完整資訊');
      return;
    }

    addStatus(formData);
    toast.success('狀態已新增');
    resetForm();
    setShowAddDialog(false);
  };

  const handleEdit = (status: ProductStatus) => {
    setSelectedStatus(status);
    setFormData({
      symbol: status.symbol,
      description: status.description,
    });
    setShowEditDialog(true);
  };

  const handleUpdateSubmit = () => {
    if (!selectedStatus) return;
    if (!formData.symbol.trim() || !formData.description.trim()) {
      toast.error('請填寫完整資訊');
      return;
    }

    updateStatus(selectedStatus.id, formData);
    toast.success('狀態已更新');
    resetForm();
    setShowEditDialog(false);
    setSelectedStatus(null);
  };

  const handleDeleteClick = (status: ProductStatus) => {
    setSelectedStatus(status);
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (!selectedStatus) return;
    deleteStatus(selectedStatus.id);
    toast.success('狀態已刪除');
    setShowDeleteDialog(false);
    setSelectedStatus(null);
  };

  return (
    <>
      {/* 主對話框，加上了 max-h-[80vh] 及 overflow-hidden 與 flex-col，確保內容可滾動且能點擊外部關閉 */}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md max-h-[80vh] flex flex-col p-6 overflow-hidden" hideCloseButton>
          <DialogHeader className="shrink-0">
            <div className="flex items-center justify-between">
              <DialogTitle>管理狀態</DialogTitle>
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
            <DialogDescription className="sr-only">管理商品狀態</DialogDescription>
          </DialogHeader>

          {/* 滾動內容區域 */}
          <div className="flex-1 overflow-y-auto pr-1 py-2 space-y-3">
            {statuses.length === 0 ? (
              <div className="text-center py-8 text-zinc-400">
                <p>暫無狀態</p>
                <p className="text-sm mt-1">點擊右上角 + 新增狀態</p>
              </div>
            ) : (
              statuses.map(status => (
                <SwipeableCard
                  key={status.id}
                  onEdit={() => handleEdit(status)}
                  onDelete={() => handleDeleteClick(status)}
                >
                  <Card className="p-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-bold text-red-600">{status.symbol}</span>
                      <p className="text-sm">{status.description}</p>
                    </div>
                  </Card>
                </SwipeableCard>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 新增狀態對話框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>新增狀態</DialogTitle>
            <DialogDescription className="sr-only">新增商品狀態</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>狀態符號</Label>
              <Input
                value={formData.symbol}
                onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                placeholder="例如：@, Z"
                maxLength={2}
                className="mt-1.5 h-10"
              />
            </div>
            <div>
              <Label>狀態說明</Label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="例如：缺貨待補"
                className="mt-1.5 h-10"
              />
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

      {/* 編輯狀態對話框 */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>編輯狀態</DialogTitle>
            <DialogDescription className="sr-only">編輯商品狀態</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>狀態符號</Label>
              <Input
                value={formData.symbol}
                onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                placeholder="例如：@, Z"
                maxLength={2}
                className="mt-1.5 h-10"
              />
            </div>
            <div>
              <Label>狀態說明</Label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="例如：缺貨待補"
                className="mt-1.5 h-10"
              />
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
        itemName={selectedStatus ? `${selectedStatus.symbol} - ${selectedStatus.description}` : undefined}
      />
    </>
  );
}