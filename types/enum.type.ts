export enum PurchaseType {
  import = 'import',
  local = 'local',
}

export enum PurchaseInvoiceType {
  proforma_invoice = 'proforma_invoice',
  purchase_invoice = 'purchase_invoice',
  inernal = 'inernal',
}

export enum PersonCategory {
  forwarder = 'forwarder',
  goods_pic = 'goods_pic',
}

export enum LocationType {
  import_movement = 'import_movement',
  local_movement = 'local_movement',
  warehouse = 'warehouse',
}

export enum CalculationItemType {
  fixed_value = 'fixed_value',
  percentage_value = 'percentage_value',
  formula = 'formula',
  calc_result = 'calc_result',
  aggregate = 'aggregate',
  group_display = 'group_display',
  fixed_input = 'fixed_input',
  percentage_input = 'percentage_input',
}

export enum CalculationItemOperator {
  addition = '+',
  subtraction = '-',
  multiplication = '*',
  division = '/',
}

export enum CalculationOperandType {
  item = 'item',
  fixed = 'fixed',
  percentage = 'percentage',
}

export enum CalculationOwner {
  products = 'products',
}

export enum WarehouseType {
  main = 'main',
  branch = 'branch',
}

export enum WarehouseZoneType {
  rack = 'rack',
  floor = 'floor',
  staging = 'staging',
  inbound = 'inbound',
  outbound = 'outbound',
  aisle = 'aisle',
  bay = 'bay',
  layer = 'layer',
  bin = 'bin',
}

export enum StockMovementRefType {
  purchase_detail = 'purchase_detail',
  inbound = 'inbound',
  internal_transfer = 'internal_transfer',
  inter_warehouse_transfer = 'inter_warehouse_transfer',
  storage_session = 'storage_session',
  outbound = 'outbound',
}

export enum InboundSourceType {
  purchase = 'purchase',
  transfer = 'transfer',
  adjustment = 'adjustment',
}

export enum StorageConditionStatus {
  good = 'good',
  bad = 'bad',
}

export enum MovementType {
  purchase_in = 'purchase_in',
  transfer_in = 'transfer_in',
  transfer_out = 'transfer_out',
  adjustment = 'adjustment',
}

export enum StorageSessionStatus {
  draft = 'draft',
  submitted = 'submitted',
  cancelled = 'cancelled',
}

export enum StockUnitStatus {
  issued = 'issued',
  stored = 'stored',
  allocated = 'allocated',
  shipped = 'shipped',
  cancelled = 'cancelled',
}

export enum StockBundleStatus {
  active = 'active',
  split = 'split',
}

export enum OutboundStatus {
  draft = 'draft',
  submitted = 'submitted',
  cancelled = 'cancelled',
}

export enum StockTransferStatus {
  draft = 'draft',
  approved = 'approved',
  in_transit = 'in_transit',
  completed = 'completed',
  cancelled = 'cancelled',
}

export enum PurchaseRequestStatus {
  draft = 'draft',
  submitted = 'submitted',
  approved = 'approved',
  rejected = 'rejected',
  fulfilled = 'fulfilled',
  cancelled = 'cancelled',
}

export enum PaymentMethod {
  cash = 'cash',
  bank_transfer = 'bank_transfer',
  credit = 'credit',
  alipay = 'alipay',
}

export enum ImageOwnerType {
  product = 'product',
  purchase_invoice = 'purchase_invoice',
  purchase_detail_movement = 'purchase_detail_movement',
  ai_purchase_item = 'ai_purchase_item',
}
export enum UserRole {
  superadmin = 'superadmin',
  cogs_staff = 'cogs_staff',
  main_warehouse_staff = 'main_warehouse_staff',
  main_warehouse_supervisor = 'main_warehouse_supervisor',
  branch_warehouse_staff = 'branch_warehouse_staff',
  procurement = 'procurement',
}
