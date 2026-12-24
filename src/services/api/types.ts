import type {
  AdSlide,
  CancellationReason,
  CategoryModel,
  ClassItemModel,
  ClientModel,
  CoinTransactionModel,
  ItemModel,
  OrderItemEntry,
  OrderModel,
  OrderStatus,
  StoreModel,
  VideoReelModel,
} from '../../types/models';

export interface AuthSession {
  userId: string;
  email: string;
  name: string;
}

export interface AuthRepository {
  getSession(): Promise<AuthSession | null>;
  login(email: string, password: string): Promise<{ session: AuthSession; client: ClientModel }>;
  register(params: {
    email: string;
    password: string;
    name: string;
    phoneNumber: string;
  }): Promise<{ session: AuthSession; client: ClientModel }>;
  logout(): Promise<void>;
}

export interface ClientRepository {
  getClient(userId: string): Promise<ClientModel | null>;
  updateCoins(clientId: string, newBalance: number, tx: Omit<CoinTransactionModel, 'id' | 'createdAt'>): Promise<ClientModel>;
  incrementStats(clientId: string, amount: number): Promise<ClientModel>;
  getTransactions(clientId: string): Promise<CoinTransactionModel[]>;
}

export interface CatalogRepository {
  getAds(): Promise<AdSlide[]>;
  getCategories(): Promise<CategoryModel[]>;
  getAllStores(): Promise<StoreModel[]>;
  getStoresByCategory(categoryId: string): Promise<StoreModel[]>;
  getStore(storeId: string): Promise<StoreModel | null>;
  getClassItemsForStore(storeId: string): Promise<ClassItemModel[]>;
  getItemsForStore(storeId: string): Promise<ItemModel[]>;
  getItemsForClass(storeId: string, classItemId: string): Promise<ItemModel[]>;
}

export interface OrdersRepository {
  getOrders(userId: string): Promise<OrderModel[]>;
  createOrder(order: Omit<OrderModel, 'id' | 'createdAt' | 'updatedAt'>, items: OrderItemEntry[]): Promise<OrderModel>;
  updateStatus(orderId: string, status: OrderStatus, deliveryPersonId?: string): Promise<OrderModel>;
  cancelOrder(orderId: string, reason: CancellationReason, note?: string): Promise<OrderModel>;
  rateDelivery(orderId: string, rating: number, comment?: string): Promise<OrderModel>;
  rateStore(orderId: string, storeId: string, rating: number, comment?: string): Promise<OrderModel>;
  markCoinsEarned(orderId: string): Promise<OrderModel>;
}

export interface ReelsRepository {
  getReels(): Promise<VideoReelModel[]>;
  toggleLike(reelId: string, liked: boolean): Promise<{ likesCount: number }>;
  incrementShare(reelId: string): Promise<{ sharesCount: number }>;
}

export interface AppRepositories {
  auth: AuthRepository;
  client: ClientRepository;
  catalog: CatalogRepository;
  orders: OrdersRepository;
  reels: ReelsRepository;
}
