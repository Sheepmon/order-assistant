// 商品狀態
export interface ProductStatus {
  id: string;
  symbol: string; // 如 @, Z
  description: string;
}

// 單別（廠商）
export interface Vendor {
  id: string;
  name: string;
  returnPeriod?: number; // 退貨期限（月）
}

// 分類
export interface Category {
  id: string;
  name: string;
  returnPeriod: number; // 退貨期限（月）
  bufferPeriod: number; // 緩衝期（月）
}

// 商品
export interface Product {
  id: string;
  barcode: string; // 國際碼（必填）
  internalCode?: string; // 店內碼
  name: string;
  statusId?: string; // 狀態ID
  vendorId?: string; // 單別ID
  categoryId?: string; // 分類ID
  expiryDate?: string; // 有效期限 YYYY-MM-DD
  systemStock: number; // 電腦庫存
  actualStock: number; // 實際庫存
  notes?: string; // 備註
}

// 訂貨清單項目
export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  addedAt: string;
}

// 訂貨清單
export interface OrderList {
  id: string;
  date: string; // YYYY-MM-DD
  items: OrderItem[];
  createdAt: string;
}

// 退貨提醒商品
export interface ReturnReminderProduct {
  productId: string;
  latestReturnDate: string; // 最遲退貨日
  isChecked: boolean; // 是否以勾選處理
}

// 應用狀態
export interface AppState {
  products: Product[];
  categories: Category[];
  vendors: Vendor[];
  statuses: ProductStatus[];
  currentOrderList: OrderList;
  orderHistory: OrderList[]; // 最近3次
  returnReminders: ReturnReminderProduct[];
}
