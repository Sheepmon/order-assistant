import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { AppState, Product, Category, Vendor, ProductStatus, OrderList, OrderItem, ReturnReminderProduct } from '../types';

interface AppContextType extends AppState {
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, product: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  addCategory: (category: Omit<Category, 'id'>) => void;
  updateCategory: (id: string, category: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  addVendor: (vendor: Omit<Vendor, 'id'>) => void;
  updateVendor: (id: string, vendor: Partial<Vendor>) => void;
  deleteVendor: (id: string) => void;
  addStatus: (status: Omit<ProductStatus, 'id'>) => void;
  updateStatus: (id: string, status: Partial<ProductStatus>) => void;
  deleteStatus: (id: string) => void;
  addToOrder: (productId: string, quantity: number) => void;
  updateOrderQuantity: (itemId: string, quantity: number) => void;
  removeFromOrder: (itemId: string) => void;
  saveCurrentOrder: () => void;
  clearCurrentOrder: () => void;
  deleteOrderHistory: (orderId: string) => void;
  updateReturnReminderCheck: (productId: string, checked: boolean) => void;
  importProducts: (products: Product[]) => void;
  getProduct: (id: string) => Product | undefined;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const generateId = () => Math.random().toString(36).substring(2, 11);

const getCurrentDate = () => {
  const now = new Date();
  return now.toISOString().split('T')[0];
};

// 修改計算邏輯：包含「過期顯示」與「提早預警」
const calculateReturnReminders = (products: Product[], categories: Category[], vendors: Vendor[]): ReturnReminderProduct[] => {
  const reminders: ReturnReminderProduct[] = [];
  const today = new Date();
  const currentTotalMonths = today.getFullYear() * 12 + today.getMonth();

  products.forEach(product => {
    if (!product.expiryDate) return;

    const category = categories.find(c => c.id === product.categoryId);
    const vendor = vendors.find(v => v.id === product.vendorId);

    // 優先權：廠商設定 > 分類設定
    const returnPeriod = vendor?.returnPeriod ?? category?.returnPeriod;
    // 緩衝預警期：預設 1 個月
    const bufferPeriod = category?.bufferPeriod ?? 1;

    if (returnPeriod === undefined || returnPeriod === null) return;

    const expiryDate = new Date(product.expiryDate);
    // 計算「最晚退貨月份」
    const latestReturnMonthDate = new Date(expiryDate);
    latestReturnMonthDate.setMonth(latestReturnMonthDate.getMonth() - returnPeriod);
    
    const returnTotalMonths = latestReturnMonthDate.getFullYear() * 12 + latestReturnMonthDate.getMonth();
    
    // 觸發條件：
    // 1. 當前月份 >= (最晚退貨月 - 緩衝期) -> 開始預警
    // 或是
    // 2. 當前月份 >= 最晚退貨月 -> 已經過期，更要顯示
    if (currentTotalMonths >= (returnTotalMonths - bufferPeriod)) {
      reminders.push({
        productId: product.id,
        latestReturnDate: latestReturnMonthDate.toISOString().split('T')[0],
        isChecked: false,
      });
    }
  });

  return reminders;
};

// 初始資料定義 (保持不變)
const categoryId1 = generateId();
const categoryId2 = generateId();
const categoryId3 = generateId();
const vendorId1 = generateId();
const vendorId2 = generateId();
const vendorId3 = generateId();
const statusId1 = generateId();

const initialState: AppState = {
  products: [
    {
      id: generateId(),
      barcode: '4710801065822',
      internalCode: '065822',
      name: '測試商品',
      statusId: statusId1,
      vendorId: vendorId3,
      categoryId: categoryId3,
      expiryDate: '2028-09-18',
      systemStock: 2,
      actualStock: 2,
      notes: '09/14-0928 缺貨',
    },
    {
      id: generateId(),
      barcode: '4710801010011',
      internalCode: '000001',
      name: '普拿疼 500mg',
      statusId: undefined,
      vendorId: vendorId1,
      categoryId: categoryId1,
      expiryDate: '2027-12-31',
      systemStock: 50,
      actualStock: 48,
      notes: '',
    },
  ],
  categories: [
    { id: categoryId1, name: '一般藥品', returnPeriod: 6, bufferPeriod: 3 },
    { id: categoryId2, name: '保健食品', returnPeriod: 3, bufferPeriod: 1 },
    { id: categoryId3, name: '化工材料', returnPeriod: 4, bufferPeriod: 1 },
  ],
  vendors: [
    { id: vendorId1, name: '好自在', returnPeriod: 5 },
    { id: vendorId2, name: '蘇菲', returnPeriod: 8 },
    { id: vendorId3, name: '貨單', returnPeriod: undefined },
  ],
  statuses: [
    { id: statusId1, symbol: '@', description: '售完為止' },
    { id: generateId(), symbol: 'Z', description: '缺貨商品' },
  ],
  currentOrderList: {
    id: generateId(),
    date: getCurrentDate(),
    items: [],
    createdAt: new Date().toISOString(),
  },
  orderHistory: [],
  returnReminders: [],
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('pharmacyOrderApp');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return initialState;
      }
    }
    return initialState;
  });

  useEffect(() => {
    localStorage.setItem('pharmacyOrderApp', JSON.stringify(state));
  }, [state]);

  // 同時監聽產品、分類、廠商的變化
  useEffect(() => {
    const reminders = calculateReturnReminders(state.products, state.categories, state.vendors);
    setState(prev => ({ ...prev, returnReminders: reminders }));
  }, [state.products, state.categories, state.vendors]);

  const addProduct = (product: Omit<Product, 'id'>) => {
    setState(prev => ({
      ...prev,
      products: [...prev.products, { ...product, id: generateId() }],
    }));
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setState(prev => ({
      ...prev,
      products: prev.products.map(p => p.id === id ? { ...p, ...updates } : p),
    }));
  };

  const deleteProduct = (id: string) => {
    setState(prev => ({
      ...prev,
      products: prev.products.filter(p => p.id !== id),
    }));
  };

  const addCategory = (category: Omit<Category, 'id'>) => {
    setState(prev => ({
      ...prev,
      categories: [...prev.categories, { ...category, id: generateId() }],
    }));
  };

  const updateCategory = (id: string, updates: Partial<Category>) => {
    setState(prev => ({
      ...prev,
      categories: prev.categories.map(c => c.id === id ? { ...c, ...updates } : c),
    }));
  };

  const deleteCategory = (id: string) => {
    setState(prev => ({
      ...prev,
      categories: prev.categories.filter(c => c.id !== id),
    }));
  };

  const addVendor = (vendor: Omit<Vendor, 'id'>) => {
    setState(prev => ({
      ...prev,
      vendors: [...prev.vendors, { ...vendor, id: generateId() }],
    }));
  };

  const updateVendor = (id: string, updates: Partial<Vendor>) => {
    setState(prev => ({
      ...prev,
      vendors: prev.vendors.map(v => v.id === id ? { ...v, ...updates } : v),
    }));
  };

  const deleteVendor = (id: string) => {
    setState(prev => ({
      ...prev,
      vendors: prev.vendors.filter(v => v.id !== id),
    }));
  };

  const addStatus = (status: Omit<ProductStatus, 'id'>) => {
    setState(prev => ({
      ...prev,
      statuses: [...prev.statuses, { ...status, id: generateId() }],
    }));
  };

  const updateStatus = (id: string, updates: Partial<ProductStatus>) => {
    setState(prev => ({
      ...prev,
      statuses: prev.statuses.map(s => s.id === id ? { ...s, ...updates } : s),
    }));
  };

  const deleteStatus = (id: string) => {
    setState(prev => ({
      ...prev,
      statuses: prev.statuses.filter(s => s.id !== id),
    }));
  };

  const addToOrder = (productId: string, quantity: number) => {
    setState(prev => {
      const existingItem = prev.currentOrderList.items.find(item => item.productId === productId);
      if (existingItem) {
        return {
          ...prev,
          currentOrderList: {
            ...prev.currentOrderList,
            items: prev.currentOrderList.items.map(item =>
              item.productId === productId ? { ...item, quantity: item.quantity + quantity } : item
            ),
          },
        };
      } else {
        return {
          ...prev,
          currentOrderList: {
            ...prev.currentOrderList,
            items: [...prev.currentOrderList.items, { id: generateId(), productId, quantity, addedAt: new Date().toISOString() }],
          },
        };
      }
    });
  };

  const updateOrderQuantity = (itemId: string, quantity: number) => {
    setState(prev => ({
      ...prev,
      currentOrderList: {
        ...prev.currentOrderList,
        items: prev.currentOrderList.items.map(item => item.id === itemId ? { ...item, quantity } : item),
      },
    }));
  };

  const removeFromOrder = (itemId: string) => {
    setState(prev => ({
      ...prev,
      currentOrderList: {
        ...prev.currentOrderList,
        items: prev.currentOrderList.items.filter(item => item.id !== itemId),
      },
    }));
  };

  const saveCurrentOrder = () => {
    setState(prev => {
      const newHistory = [prev.currentOrderList, ...prev.orderHistory];
      if (newHistory.length > 3) newHistory.pop();
      return {
        ...prev,
        orderHistory: newHistory,
        currentOrderList: { id: generateId(), date: getCurrentDate(), items: [], createdAt: new Date().toISOString() },
      };
    });
  };

  const clearCurrentOrder = () => {
    setState(prev => ({
      ...prev,
      currentOrderList: { id: generateId(), date: getCurrentDate(), items: [], createdAt: new Date().toISOString() },
    }));
  };

  const deleteOrderHistory = (orderId: string) => {
    setState(prev => ({
      ...prev,
      orderHistory: prev.orderHistory.filter(order => order.id !== orderId),
    }));
  };

  const updateReturnReminderCheck = (productId: string, checked: boolean) => {
    setState(prev => ({
      ...prev,
      returnReminders: prev.returnReminders.map(r => r.productId === productId ? { ...r, isChecked: checked } : r),
    }));
  };

  const importProducts = (products: Product[]) => {
    setState(prev => {
      const existingBarcodes = new Set(prev.products.map(p => p.barcode));
      const newProducts = products.filter(p => !existingBarcodes.has(p.barcode));
      return {
        ...prev,
        products: [...prev.products, ...newProducts.map(p => ({ ...p, id: generateId() }))],
      };
    });
  };

  const getProduct = (id: string) => state.products.find(p => p.id === id);

  return (
    <AppContext.Provider
      value={{
        ...state,
        addProduct,
        updateProduct,
        deleteProduct,
        addCategory,
        updateCategory,
        deleteCategory,
        addVendor,
        updateVendor,
        deleteVendor,
        addStatus,
        updateStatus,
        deleteStatus,
        addToOrder,
        updateOrderQuantity,
        removeFromOrder,
        saveCurrentOrder,
        clearCurrentOrder,
        deleteOrderHistory,
        updateReturnReminderCheck,
        importProducts,
        getProduct,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}