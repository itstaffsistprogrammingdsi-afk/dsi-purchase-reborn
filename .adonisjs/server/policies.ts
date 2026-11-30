export const policies = {
  CogsPolicy: () => import('#policies/cogs_policy'),
  InboundPolicy: () => import('#policies/inbound_policy'),
  MarkingCodePolicy: () => import('#policies/marking_code_policy'),
  MasterPolicy: () => import('#policies/master_policy'),
  PurchasePolicy: () => import('#policies/purchase_policy'),
  PurchaseRequestPolicy: () => import('#policies/purchase_request_policy'),
  ReportingPolicy: () => import('#policies/reporting_policy'),
  StoragePolicy: () => import('#policies/storage_policy'),
}

