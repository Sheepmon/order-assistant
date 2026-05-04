// 商品狀態
export interface ProductStatus {
  id: string; 
  symbol: string; 
  description: string;
}

// 單別（廠商）
export interface Vendor {
  id: string; 
  name: string;
  returnPeriod?: number; 
  bufferPeriod?: number;
}

// 分類
export interface Category {
  id: string; 
  name: string;
  returnPeriod: number; 
  bufferPeriod: number; 
}

// 商品
export interface Product {
  id: string; 
  barcode: string; 
  internalCode?: string; 
  name: string;
  statusId?: string;
  vendorId?: string;
  categoryId?: string;
  expiryDate?: string;
  systemStock: number; 
  actualStock: number; 
  notes?: string;
}

// 訂貨清單項目 (已加入 internalCode 與 folderId)
export interface OrderItem {
  id: string; 
  productId: string;
  quantity: number;
  addedAt: string;
  internalCode?: string; 
  folderId?: string;     
}

// 訂貨清單 (包含自定義名稱 title)
export interface OrderList {
  id: string; 
  title?: string; 
  date: string; 
  items: OrderItem[]; 
  createdAt: string;
}

// 退貨提醒商品
export interface ReturnReminderProduct {
  productId: string;
  latestReturnDate: string;
  isChecked: boolean;
}

// 應用狀態
export interface AppState {
  products: Product[];
  categories: Category[];
  vendors: Vendor[];
  statuses: ProductStatus[];
  currentOrderList: OrderList;
  orderHistory: OrderList[];
  returnReminders: ReturnReminderProduct[];
}