import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { useApp } from '../context/AppContext';
import { Product } from '../types';
import { toast } from 'sonner';

interface EditProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}

export function EditProductDialog({ open, onOpenChange, product }: EditProductDialogProps) {
  const { categories, vendors, statuses, updateProduct } = useApp();

  const [formData, setFormData] = useState({
    barcode: '',
    internalCode: '',
    name: '',
    statusId: '',
    vendorId: '',
    categoryId: '',
    expiryDate: '',
    systemStock: 0,
    actualStock: 0,
    notes: '',
  });

  useEffect(() => {
    if (product) {
      setFormData({
        barcode: product.barcode,
        internalCode: product.internalCode || '',
        name: product.name,
        statusId: product.statusId || '',
        vendorId: product.vendorId || '',
        categoryId: product.categoryId || '',
        expiryDate: product.expiryDate || '',
        systemStock: product.systemStock,
        actualStock: product.actualStock,
        notes: product.notes || '',
      });
    }
  }, [product]);

  const handleSubmit = () => {
    if (!product) return;

    try {
      if (!formData.name.trim()) {
        toast.error('商品名稱為必填項');
        return;
      }

      if (formData.internalCode && formData.internalCode.trim() && !/^\d{6}$/.test(formData.internalCode.trim())) {
        toast.error('店內碼必須為6碼數字');
        return;
      }

      updateProduct(product.id, {
        ...formData,
        internalCode: formData.internalCode?.trim() || undefined,
        statusId: formData.statusId || undefined,
        vendorId: formData.vendorId || undefined,
        categoryId: formData.categoryId || undefined,
        expiryDate: formData.expiryDate || undefined,
        notes: formData.notes?.trim() || undefined,
        // 修正重點：確保數值被正確轉換，避免因清空造成的型別問題
        systemStock: Number(formData.systemStock) || 0,
        actualStock: Number(formData.actualStock) || 0,
      });

      toast.success('商品已更新');
      onOpenChange(false);
    } catch (error) {
      console.error('更新商品錯誤:', error);
      toast.error('更新商品失敗，請稍後再試');
    }
  };

  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>編輯商品</DialogTitle>
          <DialogDescription className="sr-only">編輯商品的詳細資訊</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 國際碼 - 唯讀 */}
          <div>
            <Label>國際碼</Label>
            <Input
              type="text"
              value={formData.barcode}
              disabled
              className="mt-1 bg-zinc-100"
            />
          </div>

          {/* 店內碼 */}
          <div>
            <Label>店內碼（6碼數字）</Label>
            <Input
              type="text"
              value={formData.internalCode}
              onChange={(e) => setFormData({ ...formData, internalCode: e.target.value })}
              placeholder="例如：065822"
              maxLength={6}
              className="mt-1"
            />
          </div>

          {/* 商品名稱 */}
          <div>
            <Label className="text-red-600">商品名稱 *</Label>
            <Input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="請輸入商品名稱"
              required
              className="mt-1"
            />
          </div>

          {/* 單別 */}
          <div>
            <Label>單別（廠商）</Label>
            <Select
              value={formData.vendorId}
              onValueChange={(value) => setFormData({ ...formData, vendorId: value })}
            >
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="選擇廠商..." />
              </SelectTrigger>
              <SelectContent>
                {vendors.map(vendor => (
                  <SelectItem key={vendor.id} value={vendor.id}>
                    {vendor.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 分類 */}
          <div>
            <Label>分類</Label>
            <Select
              value={formData.categoryId}
              onValueChange={(value) => setFormData({ ...formData, categoryId: value })}
            >
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="選擇分類..." />
              </SelectTrigger>
              <SelectContent>
                {categories.map(category => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 狀態 */}
          <div>
            <Label>狀態（選填）</Label>
            <Select
              value={formData.statusId}
              onValueChange={(value) => setFormData({ ...formData, statusId: value })}
            >
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="無狀態" />
              </SelectTrigger>
              <SelectContent>
                {statuses.map(status => (
                  <SelectItem key={status.id} value={status.id}>
                    {status.symbol} - {status.description}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 有效期限 */}
          <div>
            <Label>有效期限</Label>
            <Input
              type="date"
              value={formData.expiryDate}
              onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
              className="mt-1"
            />
          </div>

          {/* 庫存 - 確保點擊時自動清空 0 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>電腦庫存</Label>
              <Input
                type="number"
                value={formData.systemStock}
                onChange={(e) => setFormData({ ...formData, systemStock: parseInt(e.target.value) || 0 })}
                onFocus={(e) => { if (formData.systemStock === 0) setFormData({ ...formData, systemStock: '' as any }) }}
                onBlur={(e) => { if (e.target.value === '') setFormData({ ...formData, systemStock: 0 }) }}
                className="mt-1"
              />
            </div>
            <div>
              <Label>實際庫存</Label>
              <Input
                type="number"
                value={formData.actualStock}
                onChange={(e) => setFormData({ ...formData, actualStock: parseInt(e.target.value) || 0 })}
                onFocus={(e) => { if (formData.actualStock === 0) setFormData({ ...formData, actualStock: '' as any }) }}
                onBlur={(e) => { if (e.target.value === '') setFormData({ ...formData, actualStock: 0 }) }}
                className="mt-1"
              />
            </div>
          </div>

          {/* 備註 */}
          <div>
            <Label>備註</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="其他備註信息..."
              className="mt-1"
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSubmit} className="bg-[#88AA00] hover:bg-[#779900]">
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}