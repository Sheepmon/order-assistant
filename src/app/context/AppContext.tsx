import React, { createContext, useContext, useState, ReactNode, useEffect, Dispatch, SetStateAction } from 'react';
import type { AppState, Product, Category, Vendor, ProductStatus, OrderList, OrderItem, ReturnReminderProduct } from '../types';
import { createClient } from '@supabase/supabase-js';

// --- Supabase 設定 ---
const supabaseUrl = 'https://oafduovyizfqlthwacdi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9hZmR1b3Z5aXpmcWx0aHdhY2RpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODg3NzUsImV4cCI6MjA5MjM2NDc3NX0.DB3SCBon_zbgai3eT9OQrYcIDkUVIav1Gm5upnj_FiI';
const supabase = createClient(supabaseUrl, supabaseKey);

// 本地緩存的 Key
const LOCAL_STORAGE_ORDER_KEY = 'pending_order_list';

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
  // 🚀 修正：允許傳入 items 參數確保儲存時不為空
  saveCurrentOrder: (title: string, items?: OrderItem[]) => Promise<void>;
  clearCurrentOrder: () => Promise<void>;
  deleteOrderHistory: (orderId: string) => Promise<void>;
  updateOrderHistory: (orderId: string, items: OrderItem[]) => Promise<void>;
  importOrderToCurrent: (orderItems: OrderItem[], replace: boolean) => void;
  updateReturnReminderCheck: (productId: string, checked: boolean) => void;
  importProducts: (products: Product[]) => Promise<void>;
  getProduct: (id: string) => Product | undefined;
  refreshData: () => Promise<void>;
  loading: boolean;
  
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;
  filterVendor: string;
  setFilterVendor: Dispatch<SetStateAction<string>>;
  filterCategory: string;
  setFilterCategory: Dispatch<SetStateAction<string>>;
  filterStatus: string;
  setFilterStatus: Dispatch<SetStateAction<string>>;
  filterNegative: boolean;
  setFilterNegative: Dispatch<SetStateAction<boolean>>;
  filterReturn: boolean;
  setFilterReturn: Dispatch<SetStateAction<boolean>>;
  filterMismatch: boolean;
  setFilterMismatch: Dispatch<SetStateAction<boolean>>;
  sortType: any;
  setSortType: Dispatch<SetStateAction<any>>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const getCurrentDate = () => {
  const now = new Date();
  return now.toISOString().split('T')[0];
};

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
  const [state, setState] = useState<AppState>(() => {
    if (typeof window !== 'undefined') {
      const savedOrder = localStorage.getItem(LOCAL_STORAGE_ORDER_KEY);
      if (savedOrder) {
        try {
          const parsedOrder = JSON.parse(savedOrder);
          return { ...initialState, currentOrderList: parsedOrder };
        } catch (e) {
          console.error("解析暫存訂單失敗", e);
          return initialState;
        }
      }
    }
    return initialState;
  });

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortType, setSortType] = useState<string>('default');
  const [filterVendor, setFilterVendor] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterNegative, setFilterNegative] = useState(false);
  const [filterReturn, setFilterReturn] = useState(false);
  const [filterMismatch, setFilterMismatch] = useState(false);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_ORDER_KEY, JSON.stringify(state.currentOrderList));
  }, [state.currentOrderList]);

  const refreshData = async () => {
    setLoading(true);
    try {
      const [p, c, v, s, h] = await Promise.all([
        supabase.from('products').select('*'),
        supabase.from('categories').select('*'),
        supabase.from('vendors').select('*'),
        supabase.from('statuses').select('*'),
        supabase.from('order_history').select('*').order('createdAt', { ascending: false })
      ]);

      if (p.error) throw p.error;

      setState(prev => {
        const products = p.data || [];
        const categories = c.data || [];
        const vendors = v.data || [];
        const statuses = s.data || [];
        const orderHistory = h.data || [];

        return {
          ...prev,
          products: [...products],
          categories: [...categories],
          vendors: [...vendors],
          statuses: [...statuses],
          orderHistory: [...orderHistory],
          returnReminders: calculateReturnReminders(products, categories, vendors)
        };
      });
    } catch (err: any) {
      console.error("刷新資料時發生錯誤:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const addProduct = async (product: Omit<Product, 'id'>) => {
    const { error } = await supabase.from('products').insert([{
      barcode: product.barcode,
      internalCode: product.internalCode,
      name: product.name,
      statusId: product.statusId || null,
      vendorId: product.vendorId || null,
      categoryId: product.categoryId || null,
      expiryDate: product.expiryDate,
      systemStock: product.systemStock,
      actualStock: product.actualStock,
      notes: product.notes
    }]);
    if (error) alert("儲存商品失敗：" + error.message);
    else await refreshData();
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    const { error } = await supabase.from('products').update(updates).eq('id', id);
    if (error) alert("更新商品失敗：" + error.message);
    await refreshData();
  };

  const deleteProduct = async (id: string) => {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) alert("刪除商品失敗：" + error.message);
    await refreshData();
  };

  const addCategory = async (category: Omit<Category, 'id'>) => {
    const { error } = await supabase.from('categories').insert([category]);
    if (error) alert("新增分類失敗：" + error.message);
    await refreshData();
  };

  const updateCategory = async (id: string, updates: Partial<Category>) => {
    const { error } = await supabase.from('categories').update(updates).eq('id', id);
    if (error) alert("更新分類失敗：" + error.message);
    await refreshData();
  };

  const deleteCategory = async (id: string) => {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) alert("刪除分類失敗：" + error.message);
    await refreshData();
  };

  const addVendor = async (vendor: Omit<Vendor, 'id'>) => {
    const { error } = await supabase.from('vendors').insert([vendor]);
    if (error) alert("新增廠商失敗：" + error.message);
    await refreshData();
  };

  const updateVendor = async (id: string, updates: Partial<Vendor>) => {
    const { error } = await supabase.from('vendors').update(updates).eq('id', id);
    if (error) alert("更新廠商失敗：" + error.message);
    await refreshData();
  };

  const deleteVendor = async (id: string) => {
    const { error } = await supabase.from('vendors').delete().eq('id', id);
    if (error) alert("刪除廠商失敗：" + error.message);
    await refreshData();
  };

  const addStatus = async (status: Omit<ProductStatus, 'id'>) => {
    const { error } = await supabase.from('statuses').insert([status]);
    if (error) alert("新增狀態失敗：" + error.message);
    await refreshData();
  };

  const updateStatus = async (id: string, updates: Partial<ProductStatus>) => {
    const { error } = await supabase.from('statuses').update(updates).eq('id', id);
    if (error) alert("更新狀態失敗：" + error.message);
    await refreshData();
  };

  const deleteStatus = async (id: string) => {
    const { error } = await supabase.from('statuses').delete().eq('id', id);
    if (error) alert("刪除狀態失敗：" + error.message);
    await refreshData();
  };

  const addToOrder = async (productId: string, quantity: number) => {
    setState(prev => {
      const items = [...prev.currentOrderList.items];
      const idx = items.findIndex(i => i.productId === productId);
      const product = prev.products.find(p => p.id === productId); 
      if (idx > -1) {
        items[idx] = { ...items[idx], quantity: items[idx].quantity + quantity };
      } else {
        items.push({ 
          id: Math.random().toString(36).substring(2), 
          productId, 
          quantity, 
          addedAt: new Date().toISOString(),
          internalCode: product?.internalCode || '', 
          folderId: 'main'
        });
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

  // 🚀 核心修正：讓 saveCurrentOrder 可以直接接受外部 items
  const saveCurrentOrder = async (title: string, explicitItems?: OrderItem[]) => {
    // 優先使用傳入的項目，若無則使用 state 內的項目
    const itemsToSave = explicitItems || state.currentOrderList.items;

    if (itemsToSave.length === 0) {
      console.warn("嘗試儲存空的清單");
    }

    const { error } = await supabase.from('order_history').insert([
      {
        title: title,
        date: getCurrentDate(),
        items: itemsToSave, // 使用明確的項目
        createdAt: new Date().toISOString()
      }
    ]);

    if (error) {
      console.error("存檔失敗原因:", error);
      alert("存檔失敗：" + error.message);
    } else {
      await clearCurrentOrder();
      await refreshData();
    }
  };

  const clearCurrentOrder = async () => {
    setState(prev => ({
      ...prev,
      currentOrderList: { id: '', date: getCurrentDate(), items: [], createdAt: new Date().toISOString() },
    }));
    localStorage.removeItem(LOCAL_STORAGE_ORDER_KEY);
  };

  const deleteOrderHistory = async (orderId: string) => {
    const { error } = await supabase.from('order_history').delete().eq('id', orderId);
    if (error) alert("刪除歷史紀錄失敗：" + error.message);
    await refreshData();
  };

  const updateOrderHistory = async (orderId: string, items: OrderItem[]) => {
    const { error } = await supabase.from('order_history').update({ items }).eq('id', orderId);
    if (error) alert("更新歷史紀錄失敗：" + error.message);
    else await refreshData();
  };

  const importOrderToCurrent = (orderItems: OrderItem[], replace: boolean) => {
    setState(prev => {
      const itemsToImport = orderItems.map(item => ({
        ...item,
        id: Math.random().toString(36).substring(2),
        addedAt: new Date().toISOString()
      }));

      let newItems = replace ? [...itemsToImport] : [...prev.currentOrderList.items];
      
      if (!replace) {
        itemsToImport.forEach(item => {
          const existingIdx = newItems.findIndex(i => i.productId === item.productId);
          if (existingIdx > -1) {
            newItems[existingIdx] = {
              ...newItems[existingIdx],
              quantity: newItems[existingIdx].quantity + item.quantity
            };
          } else {
            newItems.push(item);
          }
        });
      }

      return {
        ...prev,
        currentOrderList: { ...prev.currentOrderList, items: newItems }
      };
    });
  };

  const updateReturnReminderCheck = (productId: string, checked: boolean) => {
    setState(prev => ({
      ...prev,
      returnReminders: prev.returnReminders.map(r => r.productId === productId ? { ...r, isChecked: checked } : r),
    }));
  };

  const importProducts = async (newProducts: Product[]) => {
    const productsToInsert = newProducts.map(({ id, ...rest }) => rest);
    const { error } = await supabase.from('products').insert(productsToInsert);
    if (error) alert("匯入失敗：" + error.message);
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
        updateOrderHistory,
        importOrderToCurrent,
        updateReturnReminderCheck,
        importProducts,
        getProduct,
        searchTerm,
        setSearchTerm,
        filterVendor,
        setFilterVendor,
        filterCategory,
        setFilterCategory,
        filterStatus,
        setFilterStatus,
        filterNegative,
        setFilterNegative,
        filterReturn,
        setFilterReturn,
        filterMismatch,
        setFilterMismatch,
        sortType,
        setSortType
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