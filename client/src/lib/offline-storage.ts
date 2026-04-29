const DB_NAME = 'airpipe-offline';
const DB_VERSION = 1;

interface PendingQuote {
  id: string;
  data: any;
  createdAt: Date;
  synced: boolean;
}

interface CachedProduct {
  sku: string;
  data: any;
  cachedAt: Date;
}

interface SizingHistory {
  id?: number;
  input: any;
  result: any;
  createdAt: Date;
}

let db: IDBDatabase | null = null;

export async function initOfflineDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;

      if (!database.objectStoreNames.contains('pendingQuotes')) {
        const quoteStore = database.createObjectStore('pendingQuotes', { keyPath: 'id' });
        quoteStore.createIndex('synced', 'synced', { unique: false });
        quoteStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      if (!database.objectStoreNames.contains('products')) {
        const productStore = database.createObjectStore('products', { keyPath: 'sku' });
        productStore.createIndex('cachedAt', 'cachedAt', { unique: false });
      }

      if (!database.objectStoreNames.contains('sizingHistory')) {
        const sizingStore = database.createObjectStore('sizingHistory', { keyPath: 'id', autoIncrement: true });
        sizingStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
  });
}

export async function savePendingQuote(quoteData: any): Promise<string> {
  const database = db || await initOfflineDB();

  const pendingQuote: PendingQuote = {
    id: `quote-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    data: quoteData,
    createdAt: new Date(),
    synced: false,
  };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['pendingQuotes'], 'readwrite');
    const store = transaction.objectStore('pendingQuotes');
    const request = store.add(pendingQuote);

    request.onsuccess = () => resolve(pendingQuote.id);
    request.onerror = () => reject(request.error);
  });
}

export async function getPendingQuotes(): Promise<PendingQuote[]> {
  const database = db || await initOfflineDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['pendingQuotes'], 'readonly');
    const store = transaction.objectStore('pendingQuotes');
    const index = store.index('synced');
    const request = index.getAll(IDBKeyRange.only(false));

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function markQuoteSynced(id: string): Promise<void> {
  const database = db || await initOfflineDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['pendingQuotes'], 'readwrite');
    const store = transaction.objectStore('pendingQuotes');
    const getRequest = store.get(id);

    getRequest.onsuccess = () => {
      const quote = getRequest.result;
      if (quote) {
        quote.synced = true;
        const updateRequest = store.put(quote);
        updateRequest.onsuccess = () => resolve();
        updateRequest.onerror = () => reject(updateRequest.error);
      } else {
        resolve();
      }
    };
    getRequest.onerror = () => reject(getRequest.error);
  });
}

export async function cacheProducts(products: any[]): Promise<void> {
  const database = db || await initOfflineDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['products'], 'readwrite');
    const store = transaction.objectStore('products');

    products.forEach((product) => {
      store.put({
        sku: product.codigo || product.sku || product.id,
        data: product,
        cachedAt: new Date(),
      });
    });

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function getCachedProducts(): Promise<any[]> {
  const database = db || await initOfflineDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['products'], 'readonly');
    const store = transaction.objectStore('products');
    const request = store.getAll();

    request.onsuccess = () => {
      const products = request.result.map((item: CachedProduct) => item.data);
      resolve(products);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function saveSizingResult(input: any, result: any): Promise<number> {
  const database = db || await initOfflineDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['sizingHistory'], 'readwrite');
    const store = transaction.objectStore('sizingHistory');
    const request = store.add({
      input,
      result,
      createdAt: new Date(),
    });

    request.onsuccess = () => resolve(request.result as number);
    request.onerror = () => reject(request.error);
  });
}

export async function getSizingHistory(limit: number = 10): Promise<SizingHistory[]> {
  const database = db || await initOfflineDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['sizingHistory'], 'readonly');
    const store = transaction.objectStore('sizingHistory');
    const index = store.index('createdAt');
    const request = index.openCursor(null, 'prev');
    const results: SizingHistory[] = [];

    request.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest).result;
      if (cursor && results.length < limit) {
        results.push(cursor.value);
        cursor.continue();
      } else {
        resolve(results);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

export async function clearOldCache(daysOld: number = 7): Promise<void> {
  const database = db || await initOfflineDB();
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['products'], 'readwrite');
    const store = transaction.objectStore('products');
    const index = store.index('cachedAt');
    const range = IDBKeyRange.upperBound(cutoffDate);
    const request = index.openCursor(range);

    request.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest).result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}
