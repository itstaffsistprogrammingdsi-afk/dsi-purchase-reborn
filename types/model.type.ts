import { ISODateTime } from './date.type.js'
import {
  CalculationItemOperator,
  CalculationItemType,
  CalculationOperandType,
  CalculationOwner,
  LocationType,
  MovementType,
  PersonCategory,
  PurchaseInvoiceType,
  PurchaseRequestStatus,
  PurchaseType,
  StockTransferStatus,
  StockMovementRefType,
  InboundSourceType,
  OutboundStatus,
  StorageSessionStatus,
  StockUnitStatus,
  StockBundleStatus,
  StorageConditionStatus,
  UserRole,
} from './enum.type.js'

export type UUID = string
export type DecimalString = string

export type PurchaseDetail = {
  id: string // uuid

  purchaseId?: string | null
  supplierPurchaseId?: string | null
  productId: string

  qty: number

  invoiceNumber: string
  paymentNumber: string

  responsiblePersonId?: string | null
  targetWarehouseId?: string | null
  targetDivisionId?: string | null
  purchaseRequestItemId?: string
  fulfilledQty?: number
  supplierId: string
  forwarderId: string

  currency: string // ISO 4217 (e.g. "USD", "IDR")

  pricePerUnit: number
  totalUnitPrice: number

  mouldPrice: number
  mouldQty: number
  totalMouldPrice: number

  discount: number
  shippingCost: number

  totalPrice: number
  code?: string | null
  purchaseDetailNumber: string

  cbmPerUnit?: number
  totalCbm?: number

  createdAt: string // ISO datetime
  updatedAt: string // ISO datetime
  purchaseRequestItem?: PurchaseRequestItem
  warehouse?: Warehouse
  division?: Division
  unit?: Unit
  product?: Product
}

export type Purchase = {
  id: string // uuid

  purchaseNumber: string
  purchaseType: PurchaseType
  country: string
  batchNumber: string
  targetCbm?: number
  grandTotalCbm?: number
  exchangeRate?: number | null
  canonicalSupplierPurchaseId?: string
  inputSource?: 'simple' | 'ai' | 'legacy'
  supplier?: Supplier
  status?: 'draft' | 'finalized' | 'cancelled'
  paymentStatus?: 'unpaid' | 'partial' | 'paid'
  currency?: string
  dueDate?: string | null

  createdAt: string
  updatedAt: string
}

export type PurchaseInvoice = {
  id: string
  purchaseId: string
  type: PurchaseInvoiceType
  invoiceNumber: string
  invoiceDate: ISODateTime
  isActive: boolean
  supplierId: string
  totalAmount?: string
  dueDate?: string
  currency: string
  createdAt: string
}

export type PurchaseInvoiceDetail = {
  id: string
  purchaseInvoiceId: string
  purchaseDetailId?: string
  productId: string
  qty: number
  pricePerUnit: string
  totalUnitPrice: string
  mouldPrice: string
  mouldQty: number
  totalMouldPrice: string
  discount: string
  shippingCost: string
  totalPrice: string
  cbmPerUnit?: number
  totalCbm?: number
  updatedAt: string
  createdAt: string
  unit?: Unit
}

export type Supplier = {
  id: string
  name: string
  code: string
  description: string
  address: string
  city: string
  currency: string
  updatedAt: string
  createdAt: string
}

export type SupplierContact = {
  id: string
  supplierId: string
  name: string
  description: string
  phone: string
  createdAt: string
  updatedAt: string
}

export type Product = {
  id: string
  name: string
  code: string
  tradeName: string
  description: string
  categoryId: string
  typeId: string
  unitId?: string
  allocation: string
  updatedAt: string
  createdAt: string
  lengthCm?: number
  widthCm?: number
  heightCm?: number
  cbmPerUnit: number
  basePrice?: number
  branchPickupPrice?: number
  weightKg?: number
  shape?: string
  color?: string
  unit?: Unit
  category?: ProductCategory
  type?: ProductType
  mainImage?: Image | null
  frontImage?: Image | null
  sideImage?: Image | null
  images?: Image[]
  components?: ProductComponent[]
}

export type ProductComponent = {
  id: UUID
  productId: UUID
  code: string
  name: string
  quantityPerUnit: DecimalString
  createdAt: string
  updatedAt: string
}

export type PurchasePayment = {
  id: string
  paymentNumber: string
  purchaseInvoiceId?: string | null
  supplierPurchaseId?: string | null
  paymentDate: ISODateTime
  method: 'cash' | 'bank_transfer' | 'credit' | 'alipay' | 'other'
  fromAccountId?: string
  toAccountId?: string
  currency: string
  exchangeRate?: number
  amount: string
  baseAmount?: string | null
  notes?: string
  createdAt: string
}

export type ProductCategory = {
  id: string
  name: string
  description: string
  code: string
  updatedAt: string
  createdAt: string
}

export type ProductType = {
  id: string
  name: string
  code: string
  description: string
  updatedAt: string
  createdAt: string
}

export type Warehouse = {
  id: string
  name: string
  description?: string
  code?: string
  type: string
  location?: string
  updatedAt: string
  createdAt: string
}

export type WarehouseFloorPlan = {
  id: string
  warehouseId: string
  floorNumber: number
  imagePath: string
  originalName: string
  xPosition: number
  yPosition: number
  width: number
  height: number
  opacity: number
  createdAt: string
  updatedAt: string
}

export type WarehouseZone = {
  id: string
  warehouseId: string
  type: 'rack' | 'floor' | 'staging' | 'inbound' | 'outbound' | 'aisle' | 'bay' | 'layer' | 'bin'
  name: string
  code?: string
  xPosition: number
  yPosition: number
  width: number
  height: number
  floorNumber: number
  rackImagePath?: string | null
  rackImageOriginalName?: string | null
  rackImageXPosition?: number
  rackImageYPosition?: number
  rackImageWidth?: number
  rackImageHeight?: number
  rackImageOpacity?: number
  createdAt: string
}

export type WarehouseLocation = {
  id: string
  zoneId: string
  code: string
  xPosition: number
  yPosition: number
  width: number
  height: number
  lengthCm?: number | null
  widthCm?: number | null
  heightCm?: number | null
  capacityCbm: number
  usedCbm?: number
  availableCbm?: number
  overCapacityCbm?: number
  utilizationPercentage?: number
  totalQuantity?: number
  totalItem?: number
  unmeasuredQuantity?: number
  maxQuantity?: number
  metadata?: any
  isActive: boolean
  createdAt: string
  zone?: WarehouseZone
}

export type User = {
  id: string
  fullName?: string | null
  username: string
  createdAt: string
  role: UserRole
  updatedAt?: string | null
}

export type Person = {
  id: string
  name: string
  description: string
  category: PersonCategory
  updatedAt: string
  createdAt: string
}

export type Division = {
  id: string
  name: string
  description: string
  code: string
  category: PersonCategory
  updatedAt: string
  createdAt: string
}

export type Location = {
  id: string
  type: LocationType
  name: string
  address: string
  description: string
  category: PersonCategory
  updatedAt: string
  createdAt: string
}

export type PurchaseDetailMovement = {
  id: string
  purchaseDetailId: string
  locationId: string
  date: string
  createdBy: string
  createdAt: string
}

export type CalculationTemplate = {
  id: string
  name: string
  type: string
  version: number
  description: string | null
  isActive: boolean
  createdBy: string
  createdAt: string
}

export type CalculationItem = {
  id: string
  templateId: string
  code: string
  name: string
  orderIndex: number
  calcType: CalculationItemType
  operator: CalculationItemOperator | null
  fixedValue: number | null
  percentageValue: number | null
  description: string | null
  parentId: string | null
  isResult: string | null
  createdAt: string
  updatedAt: string
}

export type CalculationOperand = {
  id: string
  itemId: string
  operandType: CalculationOperandType
  operandRef: string | null
  fixedValue: number | null
  percentageValue: number | null
  position: number
  createdAt: string
  updatedAt: string
}

export type CalculationResult = {
  id: string
  templateId: string
  ownerType: CalculationOwner
  ownerId: string
  value: number
  createdAt: string
  updatedAt: string
}

export type CalculationInput = {
  id: string
  itemId: string
  ownerType: CalculationOwner
  ownerId: string
  value: number
  createdAt: string
  updatedAt: string
}

export type CalculationItemResult = {
  id: string
  itemId: string
  ownerType: CalculationOwner
  ownerId: string
  value: number
  createdAt: string
  updatedAt: string
}

export type Image = {
  id: string
  ownerType: string
  ownerId: string
  path: string
  sortOrder: number
  isPrimary: boolean
  role: 'front' | 'side' | 'other'
  photoType?: string | null
  createdAt: string
}

export type PurchaseBatch = {
  id: string
  batchNumber: string
  purchaseType: 'import' | 'local'
  country?: string
  departureDate?: string
  exchangeRate?: number
  targetCbm: number
  grandTotalCbm: number
}

export type AiProductPrediction = {
  name: string
  tradeName?: string | null
  description?: string | null
  lengthCm?: number | null
  widthCm?: number | null
  heightCm?: number | null
  color?: string | null
  shape?: string | null
  categoryId?: string | null
  typeId?: string | null
  unitId?: string | null
  confidence?: Record<string, number>
  uncertaintyNotes?: string[]
  measurementMethod?: 'ai' | 'arcore' | 'manual_photo'
  measurementAccuracyCm?: number
  measuredAt?: string
  measuredBy?: string
  measurementDevice?: string
}

export type AiPurchaseItem = {
  id: string
  supplierPurchaseId: string
  frontImageId?: string
  sideImageId?: string
  backImageId?: string
  leftImageId?: string
  topImageId?: string
  bottomImageId?: string
  measurement?: {
    lengthCm?: number
    widthCm?: number
    heightCm?: number
    accuracyCm?: number
    method?: 'arcore' | 'manual_photo' | 'manual'
    measuredAt?: string
    measuredBy?: string
    device?: string
  } | null
  selectedProductId?: string | null
  qty: number
  pricePerUnit: number
  status: 'pending' | 'processing' | 'succeeded' | 'failed'
  aiResult?: AiProductPrediction | null
  editedResult?: AiProductPrediction | null
  errorMessage?: string | null
  attemptCount: number
  frontImage?: Image
  sideImage?: Image
  backImage?: Image
  leftImage?: Image
  topImage?: Image
  bottomImage?: Image
  photos?: Image[]
  selectedProduct?: Product
}

export type SupplierPurchase = {
  id: string
  internalNumber: string
  purchaseType: 'import' | 'local'
  purchaseBatchId?: string | null
  supplierId: string
  supplierInvoiceNumber?: string | null
  invoiceDate?: string | null
  currency: string
  exchangeRate?: number | null
  dueDate?: string | null
  status: 'draft' | 'finalized' | 'cancelled'
  inputMethod?: 'simple' | 'ai' | 'legacy'
  totalAmount: number
  totalPaid: number
  additionalNote?: string | null
  paymentStatus: 'unpaid' | 'partial' | 'paid'
  createdAt: string
  updatedAt: string
  supplier?: Supplier
  batch?: PurchaseBatch
  payments?: PurchasePayment[]
  aiItems?: AiPurchaseItem[]
  aiItemCount?: number
  aiItemsSucceeded?: number
  aiItemsReady?: boolean
  details?: PurchaseDetail[]
  attachments?: SupplierPurchaseAttachment[]
}

export type SupplierPurchaseAttachment = {
  id: string
  supplierPurchaseId: string
  name: string
  path: string
  mimeType?: string | null
  size: number
  createdAt: string
  updatedAt: string
}
export interface StockMovement {
  id: UUID
  productId: UUID
  warehouseId: UUID
  quantity: DecimalString
  qrValues?: string[]
  movementType: MovementType

  referenceType?: StockMovementRefType | string
  referenceId?: UUID

  fromLocationId?: UUID | null
  toLocationId?: UUID
  /** QR/code used by the API to resolve the destination location. */
  toLocationQr?: string
  createdBy?: UUID | null

  createdAt: string // ISO date
}

export interface StockTransfer {
  id: UUID
  fromWarehouseId: UUID
  status: StockTransferStatus
  createdBy?: UUID
  createdAt: string
}

export interface StockTransferItem {
  id: UUID
  stockTransferId: UUID
  productId: UUID
  quantity: DecimalString
  destinationWarehouseId: UUID
}

export interface Stock {
  productId: UUID
  warehouseId: UUID
  warehouseLocationId: UUID
  quantity: DecimalString
}

export interface StockUnit {
  id: UUID
  inboundItemId: UUID
  purchaseDetailId: UUID
  productId: UUID
  warehouseId: UUID
  warehouseLocationId?: UUID | null
  pieceNo: number
  qrValue: string
  bundleId?: UUID | null
  conditionStatus?: StorageConditionStatus | null
  conditionNotes?: string | null
  expiredDate?: string | null
  status: StockUnitStatus
  storedAt?: string | null
  storedBy?: UUID | null
  createdAt: string
  updatedAt: string
  product?: Product
  warehouse?: Warehouse
  location?: WarehouseLocation
  purchaseDetail?: PurchaseDetail
  storer?: User
  bundle?: StockBundle
  outboundUnit?: OutboundItemUnit
}

export interface StockBundle {
  id: UUID
  qrValue: string
  inboundItemId: UUID
  parentBundleId?: UUID | null
  initialPieceCount: number
  status: StockBundleStatus
  createdBy?: UUID | null
  retiredBy?: UUID | null
  retiredAt?: string | null
  createdAt: string
  updatedAt: string
  units?: StockUnit[]
  inboundItem?: InboundItem
  parent?: StockBundle
  children?: StockBundle[]
}

export interface OutboundItemUnit {
  id: UUID
  outboundItemId: UUID
  stockUnitId: UUID
  warehouseLocationId: UUID
  qrValue: string
  scanGroupId?: UUID | null
  scannedBundleId?: UUID | null
  scannedCode?: string | null
  createdAt: string
  updatedAt: string
  stockUnit?: StockUnit
  location?: WarehouseLocation
  scannedBundle?: StockBundle
  outboundItem?: OutboundItem
}

export interface OutboundItem {
  id: UUID
  outboundId: UUID
  productId: UUID
  purchaseRequestItemId?: UUID | null
  requestedQtySnapshot: DecimalString
  plannedQty: DecimalString
  shippedQty: DecimalString
  varianceReason?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
  product?: Product
  purchaseRequestItem?: PurchaseRequestItem
  units?: OutboundItemUnit[]
  outbound?: Outbound
}

export interface Outbound {
  id: UUID
  outboundNumber: string
  sourceWarehouseId: UUID
  destinationWarehouseId: UUID
  purchaseRequestId?: UUID | null
  status: OutboundStatus
  notes?: string | null
  createdBy?: UUID | null
  shippedBy?: UUID | null
  shippedAt?: string | null
  takenBy?: string | null
  takerApp?: string | null
  takerCode?: string | null
  takenAt?: string | null
  createdAt: string
  updatedAt: string
  sourceWarehouse?: Warehouse
  destinationWarehouse?: Warehouse
  purchaseRequest?: PurchaseRequest
  items?: OutboundItem[]
}

export interface StorageSessionItem {
  id: UUID
  storageSessionId: UUID
  stockUnitId: UUID
  qrValue: string
  scanGroupId?: UUID | null
  scannedBundleId?: UUID | null
  scannedCode?: string | null
  productId: UUID
  purchaseDetailId: UUID
  conditionNotes?: string | null
  createdAt: string
  updatedAt: string
  stockUnit?: StockUnit
  product?: Product
  purchaseDetail?: PurchaseDetail
  scannedBundle?: StockBundle
}

export interface StorageSession {
  id: UUID
  sessionNumber: string
  warehouseId: UUID
  warehouseLocationId: UUID
  conditionStatus: StorageConditionStatus
  expiredDate?: string | null
  status: StorageSessionStatus
  notes?: string | null
  startedBy: UUID
  startedAt: string
  submittedBy?: UUID | null
  submittedAt?: string | null
  createdAt: string
  updatedAt: string
  items_count?: number
  itemsCount?: number
  items?: StorageSessionItem[]
  warehouse?: Warehouse
  location?: WarehouseLocation
}

export interface Inbound {
  id: UUID
  inboundNumber: string
  warehouseId: UUID
  sourceType: InboundSourceType
  sourceId?: UUID | null
  receivedBy: UUID
  receivedAt: string
  notes?: string | null
  createdAt: string
  updatedAt: string
  warehouse?: Warehouse
  receiver?: User
  items?: InboundItem[]
}

export interface InboundItem {
  id: UUID
  inboundId: UUID
  purchaseDetailId: UUID
  expectedQty?: DecimalString | null
  receivedQty: DecimalString
  receiptMode: 'finished' | 'components'
  notes?: string | null
  createdAt: string
  updatedAt: string
  purchaseDetail?: PurchaseDetailWithRelation
  stockBundles?: StockBundle[]
  inbound?: Inbound
  componentReceipts?: InboundComponentReceipt[]
  componentPlan?: InboundReceiptPlan
}

export interface InboundReceiptPlanComponent {
  id: UUID
  componentCode: string
  componentName: string
  quantityPerUnit: number
  expectedQty: number
  receivedQty: number
  goodQty: number
  rejectedQty: number
  availableQty: number
  shortageQty: number
  overageQty: number
}

export interface InboundReceiptPlan {
  purchaseDetailId: UUID
  orderedQty: number
  completedQty: number
  componentCompletedQty: number
  remainingQty: number
  mode: 'finished' | 'components'
  components: InboundReceiptPlanComponent[]
}

export interface PurchaseDetailComponent {
  id: UUID
  purchaseDetailId: UUID
  productComponentId?: UUID | null
  componentCode: string
  componentName: string
  quantityPerUnit: DecimalString
  expectedQty: DecimalString
}

export interface InboundComponentReceipt {
  id: UUID
  inboundItemId: UUID
  purchaseDetailComponentId: UUID
  expectedQty: DecimalString
  receivedQty: DecimalString
  goodQty: DecimalString
  rejectedQty: DecimalString
  notes?: string | null
  purchaseDetailComponent?: PurchaseDetailComponent
}

export interface MarkingCode {
  id: UUID
  code: string
  purchaseId?: UUID | null
  supplierId?: UUID | null
  cityCode?: string | null
  purchaseBatch?: string | null
  purchaseDate?: string | null
  prefix: string
  segment1: string
  segment2?: string | null
  segment3?: string | null
  segment4?: string | null
  shipmentMethod: string
  supplierCode: string
  runningNumber: number
  totalCbm: DecimalString
  cartonQty: number
  downloadCount: number
  lastDownloadedAt?: string | null
  createdBy?: UUID | null
  createdAt: string
  updatedAt: string
  supplier?: Supplier
  details?: MarkingCodeDetail[]
}

export interface MarkingCodeDetail {
  id: UUID
  markingCodeId: UUID
  purchaseDetailId: UUID
  lineNo: number
  qty?: number | null
  totalCbm?: DecimalString | null
  productId?: UUID | null
  supplierId?: UUID | null
  createdAt: string
  updatedAt: string
  purchaseDetail?: PurchaseDetailWithRelation
}

export interface PurchaseRequest {
  id: UUID
  requestNumber: string
  requesterWarehouseId: UUID
  sourceWarehouseId: UUID
  requesterDivisionId: UUID
  status: PurchaseRequestStatus
  requestedBy?: UUID | null
  approvedBy?: UUID | null
  requestedAt?: string
  approvedAt?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
  items?: PurchaseRequestItem[]
  requesterWarehouse?: Warehouse
  sourceWarehouse?: Warehouse
  requesterDivision?: Division
}

export interface PurchaseRequestItem {
  id: UUID
  purchaseRequestId: UUID
  productId: UUID
  requestedQty: DecimalString
  approvedQty: DecimalString
  fulfilledQty: DecimalString
  fullfilledByPurchaseDetailId?: UUID | null
  notes?: string | null
  createdAt: string
  updatedAt: string
  product?: Product
  purchaseRequest?: PurchaseRequest
}

export interface Unit {
  id: string
  name: string
  description?: string
  createdAt: string
  updatedAt: string
}

export type PurchaseDetailWithRelation = PurchaseDetail & {
  purchase: Purchase
  supplierPurchase?: {
    id: string
    internalNumber: string
  }
  product?: Product & { mainImage?: Image }
  unit?: Unit
}
