import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { AppState, Product, Category, Vendor, ProductStatus, OrderList, OrderItem, ReturnReminderProduct } from '../types';
import { createClient } from '@supabase/supabase-js';

// --- Supabase 設定 ---
const supabaseUrl = 'https://oafduovyizfqlthwacdi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9hZmR1b3Z5aXpmcWx0aHdhY2RpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODg3NzUsImV4cCI6MjA5MjM2NDc3NX0.DB3SCBon_zbgai3eT9OQrYcIDkUVIav1Gm5upnj_FiI';
const supabase = createClient(supabaseUrl, supabaseKey);

interface AppContextType extends AppState {
  addProduct: (product: Omit<Product, 'id'>) => Promise<void>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addCategory: (category: Omit<Category, 'id'>) => Promise<void>;
  updateCategory: (id: string, category: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  addVendor: (vendor: Omit<Vendor, 'id'>) => Promise<void>;
  updateVendor: (id: string, vendor: Partial<Vendor>) => Promise<void>;
  deleteVendor: (id: string) => Promise<void>;
  addStatus: (status: Omit<ProductStatus, 'id'>) => Promise<void>;
  updateStatus: (id: string, status: Partial<ProductStatus>) => Promise<void>;
  deleteStatus: (id: string) => Promise<void>;
  addToOrder: (productId: string, quantity: number) => Promise<void>;
  updateOrderQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeFromOrder: (itemId: string) => Promise<void>;
  saveCurrentOrder: () => Promise<void>;
  clearCurrentOrder: () => Promise<void>;
  deleteOrderHistory: (orderId: string) => Promise<void>;
  updateReturnReminderCheck: (productId: string, checked: boolean) => void;
  importProducts: (products: Product[]) => Promise<void>;
  getProduct: (id: string) => Product | undefined;
  refreshData: () => Promise<void>;
  loading: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const getCurrentDate = () => {
  const now = new Date();
  return now.toISOString().split('T')[0];
};

// 保持你原本的退貨提醒計算邏輯不變
const calculateReturnReminders = (products: Product[], categories: Category[], vendors: Vendor[]): ReturnReminderProduct[] => {
  const reminders: ReturnReminderProduct[] = [];
  const today = new Date();
  const currentTotalMonths = today.getFullYear() * 12 + today.getMonth();

  products.forEach(product => {
    if (!product.expiryDate) return;
    const category = categories.find(c => c.id === product.categoryId);
    const vendor = vendors.find(v => v.id === product.vendorId);
    const returnPeriod = vendor?.returnPeriod ?? category?.returnPeriod;
    const bufferPeriod = category?.bufferPeriod ?? 1;
    if (returnPeriod === undefined || returnPeriod === null) return;
    const expiryDate = new Date(product.expiryDate);
    const latestReturnMonthDate = new Date(expiryDate);
    latestReturnMonthDate.setMonth(latestReturnMonthDate.getMonth() - returnPeriod);
    const returnTotalMonths = latestReturnMonthDate.getFullYear() * 12 + latestReturnMonthDate.getMonth();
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

const initialState: AppState = {
  products: [],
  categories: [],
  vendors: [],
  statuses: [],
  currentOrderList: { id: '', date: getCurrentDate(), items: [], createdAt: new Date().toISOString() },
  orderHistory: [],
  returnReminders: [],
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [loading, setLoading] = useState(true);

  // 從 Supabase 抓取所有資料
  const refreshData = async () => {
    setLoading(true);
    const [p, c, v, s, h] = await Promise.all([
      supabase.from('products').select('*'),
      supabase.from('categories').select('*'),
      supabase.from('vendors').select('*'),
      supabase.from('statuses').select('*'),
      supabase.from('order_history').select('*').order('createdAt', { ascending: false }).limit(3)
    ]);

    setState(prev => {
      const products = p.data || [];
      const categories = c.data || [];
      const vendors = v.data || [];
      return {
        ...prev,
        products,
        categories,
        vendors,
        statuses: s.data || [],
        orderHistory: h.data || [],
        returnReminders: calculateReturnReminders(products, categories, vendors)
      };
    });
    setLoading(false);
  };

  useEffect(() => {
    refreshData();
  }, []);

  // --- 資料庫操作功能 ---

  const addProduct = async (product: Omit<Product, 'id'>) => {
    await supabase.from('products').insert([product]);
    await refreshData();
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    await supabase.from('products').update(updates).eq('id', id);
    await refreshData();
  };

  const deleteProduct = async (id: string) => {
    await supabase.from('products').delete().eq('id', id);
    await refreshData();
  };

  const addCategory = async (category: Omit<Category, 'id'>) => {
    await supabase.from('categories').insert([category]);
    await refreshData();
  };

  const updateCategory = async (id: string, updates: Partial<Category>) => {
    await supabase.from('categories').update(updates).eq('id', id);
    await refreshData();
  };

  const deleteCategory = async (id: string) => {
    await supabase.from('categories').delete().eq('id', id);
    await refreshData();
  };

  const addVendor = async (vendor: Omit<Vendor, 'id'>) => {
    await supabase.from('vendors').insert([vendor]);
    await refreshData();
  };

  const updateVendor = async (id: string, updates: Partial<Vendor>) => {
    await supabase.from('vendors').update(updates).eq('id', id);
    await refreshData();
  };

  const deleteVendor = async (id: string) => {
    await supabase.from('vendors').delete().eq('id', id);
    await refreshData();
  };

  const addStatus = async (status: Omit<ProductStatus, 'id'>) => {
    await supabase.from('statuses').insert([status]);
    await refreshData();
  };

  const updateStatus = async (id: string, updates: Partial<ProductStatus>) => {
    await supabase.from('statuses').update(updates).eq('id', id);
    await refreshData();
  };

  const deleteStatus = async (id: string) => {
    await supabase.from('statuses').delete().eq('id', id);
    await refreshData();
  };

  // 訂單邏輯 (先在本地處理，存檔時才上傳歷史紀錄)
  const addToOrder = async (productId: string, quantity: number) => {
    setState(prev => {
      const items = [...prev.currentOrderList.items];
      const idx = items.findIndex(i => i.productId === productId);
      if (idx > -1) {
        items[idx] = { ...items[idx], quantity: items[idx].quantity + quantity };
      } else {
        items.push({ id: Math.random().toString(36).substring(2), productId, quantity, addedAt: new Date().toISOString() });
      }
      return { ...prev, currentOrderList: { ...prev.currentOrderList, items } };
    });
  };

  const updateOrderQuantity = async (itemId: string, quantity: number) => {
    setState(prev => ({
      ...prev,
      currentOrderList: {
        ...prev.currentOrderList,
        items: prev.currentOrderList.items.map(i => i.id === itemId ? { ...i, quantity } : i)
      }
    }));
  };

  const removeFromOrder = async (itemId: string) => {
    setState(prev => ({
      ...prev,
      currentOrderList: {
        ...prev.currentOrderList,
        items: prev.currentOrderList.items.filter(i => i.id !== itemId)
      }
    }));
  };

  const saveCurrentOrder = async () => {
    const newOrder = { ...state.currentOrderList, createdAt: new Date().toISOString() };
    await supabase.from('order_history').insert([newOrder]);
    await clearCurrentOrder();
    await refreshData();
  };

  const clearCurrentOrder = async () => {
    setState(prev => ({
      ...prev,
      currentOrderList: { id: Math.random().toString(36).substring(2), date: getCurrentDate(), items: [], createdAt: new Date().toISOString() },
    }));
  };

  const deleteOrderHistory = async (orderId: string) => {
    await supabase.from('order_history').delete().eq('id', orderId);
    await refreshData();
  };

  const updateReturnReminderCheck = (productId: string, checked: boolean) => {
    setState(prev => ({
      ...prev,
      returnReminders: prev.returnReminders.map(r => r.productId === productId ? { ...r, isChecked: checked } : r),
    }));
  };

  const importProducts = async (newProducts: Product[]) => {
    await supabase.from('products').insert(newProducts);
    await refreshData();
  };

  const getProduct = (id: string) => state.products.find(p => p.id === id);

  return (
    <AppContext.Provider
      value={{
        ...state,
        loading,
        refreshData,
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