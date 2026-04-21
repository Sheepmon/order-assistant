import { useState, useRef, TouchEvent, forwardRef } from 'react';
import { Button } from './ui/button';
import { Edit, Trash2, Info, ShoppingCart } from 'lucide-react';

interface SwipeableCardProps {
  children: React.ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
  onInfo?: () => void;
  onAddToOrder?: () => void;
}

export const SwipeableCard = forwardRef<HTMLDivElement, SwipeableCardProps>(({
  children,
  onEdit,
  onDelete,
  onInfo,
  onAddToOrder
}, ref) => {
  const [offset, setOffset] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isSwiping, setIsSwiping] = useState(false);
  const startX = useRef(0);
  const currentX = useRef(0);

  // 計算按鈕總寬度（每個60px）
  const buttonCount = [onAddToOrder, onInfo, onEdit, onDelete].filter(Boolean).length;
  const totalWidth = buttonCount * 60;

  const handleTouchStart = (e: TouchEvent) => {
    startX.current = e.touches[0].clientX;
    setIsSwiping(true);
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!isSwiping) return;
    currentX.current = e.touches[0].clientX;
    const diff = startX.current - currentX.current;

    if (diff > 0 && diff < totalWidth + 20) {
      setOffset(diff);
    }
  };

  const handleTouchEnd = () => {
    setIsSwiping(false);

    if (offset > 40) {
      // 完全展開
      setOffset(totalWidth);
      setIsOpen(true);
    } else {
      // 收回
      setOffset(0);
      setIsOpen(false);
    }
  };

  const handleClose = () => {
    setOffset(0);
    setIsOpen(false);
  };

  const handleToggle = () => {
    if (isOpen) {
      handleClose();
    } else {
      setOffset(totalWidth);
      setIsOpen(true);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* 底層操作按鈕 - 按順序：訂貨(藍)、詳細(灰)、編輯(橘)、刪除(紅) */}
      <div className="absolute right-0 top-0 bottom-0 flex items-stretch">
        {onAddToOrder && (
          <Button
            onClick={(e) => {
              e.stopPropagation();
              onAddToOrder();
            }}
            variant="ghost"
            className="h-full w-[60px] flex items-center justify-center bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white rounded-none p-0 border-0"
          >
            <ShoppingCart className="w-5 h-5" />
          </Button>
        )}
        {onInfo && (
          <Button
            onClick={(e) => {
              e.stopPropagation();
              onInfo();
            }}
            variant="ghost"
            className="h-full w-[60px] flex items-center justify-center bg-zinc-500 hover:bg-zinc-600 active:bg-zinc-700 text-white rounded-none p-0 border-0"
          >
            <Info className="w-5 h-5" />
          </Button>
        )}
        {onEdit && (
          <Button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            variant="ghost"
            className="h-full w-[60px] flex items-center justify-center bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white rounded-none p-0 border-0"
          >
            <Edit className="w-5 h-5" />
          </Button>
        )}
        {onDelete && (
          <Button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            variant="ghost"
            className="h-full w-[60px] flex items-center justify-center bg-red-500 hover:bg-red-600 active:bg-red-700 text-white rounded-none p-0 border-0"
          >
            <Trash2 className="w-5 h-5" />
          </Button>
        )}
      </div>

      {/* 上層卡片內容 */}
      <div
        className="relative bg-white transition-transform cursor-pointer"
        style={{
          transform: `translateX(-${offset}px)`,
          transitionDuration: isSwiping ? '0ms' : '300ms',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={(e) => {
          // 檢查是否點擊了內部的按鈕或輸入框
          const target = e.target as HTMLElement;
          if (target.closest('button') || target.closest('input') || target.closest('a')) {
            return;
          }

          // 如果已展開，點擊關閉；否則點擊展開
          if (offset > 0) {
            handleClose();
          } else {
            handleToggle();
          }
        }}
      >
        {children}
      </div>
    </div>
  );
});

SwipeableCard.displayName = 'SwipeableCard';
