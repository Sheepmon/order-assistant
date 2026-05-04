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
import type { Category } from '../types';

interface ManageCategoriesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ManageCategoriesDialog({ open, onOpenChange }: ManageCategoriesDialogProps) {
  const { categories, addCategory, updateCategory, deleteCategory } = useApp();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    returnPeriod: 6,
    bufferPeriod: 3,
  });

  const resetForm = () => {
    setFormData({ name: '', returnPeriod: 6, bufferPeriod: 3 });
  };

  const handleAdd = () => {
    if (!formData.name.trim()) {
      toast.error('請輸入分類名稱');
      return;
    }
    addCategory(formData);
    toast.success('分類已新增');
    resetForm();
    setShowAddDialog(false);
  };

  const handleEdit = (category: Category) => {
    setSelectedCategory(category);
    setFormData({
      name: category.name,
      returnPeriod: category.returnPeriod || 6,
      bufferPeriod: category.bufferPeriod || 3,
    });
    setShowEditDialog(true);
  };

  const handleUpdateSubmitEdit = () => {
    if (!selectedCategory) return;
    if (!formData.name.trim()) {
      toast.error('請輸入分類名稱');
      return;
    }
    updateCategory(selectedCategory.id, formData);
    toast.success('分類已更新');
    resetForm();
    setShowEditDialog(false);
    setSelectedCategory(null);
  };

  const handleDelete = (category: Category) => {
    setSelectedCategory(category);
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (!selectedCategory) return;
    deleteCategory(selectedCategory.id);
    toast.success('分類已刪除');
    setShowDeleteDialog(false);
    setSelectedCategory(null);
  };

  return (
    <>
      {/* 主對話框限制最大高度及滾動範圍 */}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md max-h-[80vh] flex flex-col p-6 overflow-hidden" hideCloseButton>
          <DialogHeader className="shrink-0">
            <div className="flex items-center justify-between">
              <DialogTitle>管理分類</DialogTitle>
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
            <DialogDescription className="sr-only">管理商品分類資訊</DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto pr-1 py-2 space-y-3">
            {categories.length === 0 ? (
              <div className="text-center py-8 text-zinc-400">
                <p>暫無分類</p>
                <p className="text-sm mt-1">點擊右上角 + 新增分類</p>
              </div>
            ) : (
              categories.map((category) => (
                <SwipeableCard
                  key={category.id}
                  onEdit={() => handleEdit(category)}
                  onDelete={() => handleDelete(category)}
                >
                  <Card className="p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{category.name}</p>
                        <p className="text-sm text-zinc-600">
                          {`退貨期限: ${category.returnPeriod || 0}月 / 緩衝期: ${category.bufferPeriod || 0}月`}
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

      {/* 新增分類對話框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>新增分類</DialogTitle>
            <DialogDescription className="sr-only">新增分類資訊</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>分類名稱</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="例如：一般藥品"
                className="mt-1.5 h-10"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>退貨期限（月）</Label>
                <Input
                  type="number"
                  value={formData.returnPeriod}
                  onChange={(e) => setFormData({ ...formData, returnPeriod: parseInt(e.target.value) || 0 })}
                  className="mt-1.5 h-10"
                />
              </div>
              <div>
                <Label>緩衝期（月）</Label>
                <Input
                  type="number"
                  value={formData.bufferPeriod}
                  onChange={(e) => setFormData({ ...formData, bufferPeriod: parseInt(e.target.value) || 0 })}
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

      {/* 編輯分類對話框 */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>編輯分類</DialogTitle>
            <DialogDescription className="sr-only">編輯分類資訊</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>分類名稱</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="例如：一般藥品"
                className="mt-1.5 h-10"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>退貨期限（月）</Label>
                <Input
                  type="number"
                  value={formData.returnPeriod}
                  onChange={(e) => setFormData({ ...formData, returnPeriod: parseInt(e.target.value) || 0 })}
                  className="mt-1.5 h-10"
                />
              </div>
              <div>
                <Label>緩衝期（月）</Label>
                <Input
                  type="number"
                  value={formData.bufferPeriod}
                  onChange={(e) => setFormData({ ...formData, bufferPeriod: parseInt(e.target.value) || 0 })}
                  className="mt-1.5 h-10"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              取消
            </Button>
            <Button onClick={handleUpdateSubmitEdit} className="bg-[#88AA00] hover:bg-[#779900]">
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
        itemName={selectedCategory?.name}
      />
    </>
  );
}