/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import type { HttpContext } from '@adonisjs/core/http'

const DashboardController = () => import('#controllers/dashboard_controller')
const AppVersionController = () => import('#controllers/app_version_controller')
const PurchasesController = () => import('#controllers/purchases_controller')
const SimplePurchasesController = () => import('#controllers/simple_purchases_controller')
const PurchaseRequestsController = () => import('#controllers/purchase_requests_controller')
const SuppliersApiController = () => import('#controllers/api/suppliers_api_controller')
const ProductApiController = () => import('#controllers/api/product_api_controller')
const UnitApiController = () => import('#controllers/api/unit_api_controller')
const PurchasesInvoiceController = () => import('#controllers/purchases_invoice_controller')
const WarehouseApiController = () => import('#controllers/api/warehouse_api_controller')
const PersonApiController = () => import('#controllers/api/person_api_controller')
const DivisionApiController = () => import('#controllers/api/division_api_controller')
const PurchaseTrackingController = () => import('#controllers/purchase_tracking_controller')
const LocationMasterController = () => import('#controllers/master/location_master_controller')
const LocationApiController = () => import('#controllers/api/location_api_controller')
const ProductMasterController = () => import('#controllers/master/product_master_controller')
const ProductCategoryApiController = () =>
  import('#controllers/api/product_category_api_controller')
const ProductTypeApiController = () => import('#controllers/api/product_type_api_controller')
const ProductCategoryMasterController = () =>
  import('#controllers/master/product_category_master_controller')
const ProductTypeMasterController = () =>
  import('#controllers/master/product_type_master_controller')
const PersonMasterController = () => import('#controllers/master/person_master_controller')
const WarehouseMasterController = () => import('#controllers/master/warehouse_master_controller')
const UnitMasterController = () => import('#controllers/master/unit_master_controller')
const DivisionMasterController = () => import('#controllers/master/division_master_controller')
const SupplierMasterController = () => import('#controllers/master/supplier_master_controller')
const SupplierContactMasterController = () =>
  import('#controllers/master/suspplier_contact_master_controller')
import router from '@adonisjs/core/services/router'
import { join, normalize, resolve, sep } from 'node:path'
import { middleware } from './kernel.js'
import env from './env.js'
import { controllers } from '#generated/controllers'
const ProductStockApiController = () => import('#controllers/api/product_stock_api_controller')
const StockController = () => import('#controllers/stock_controller')
const StockUnitsController = () => import('#controllers/stock_units_controller')
const StockMovementsController = () => import('#controllers/stock_movements_controller')
const StockTransfersController = () => import('#controllers/stock_transfers_controller')
const StorageController = () => import('#controllers/storage_controller')
const InboundController = () => import('#controllers/inbound_controller')
const OutboundController = () => import('#controllers/outbound_controller')
const ImageApiController = () => import('#controllers/api/image_api_controller')
const StockApiController = () => import('#controllers/api/stock_api_controller')
const StockUnitApiController = () => import('#controllers/api/stock_unit_api_controller')
const StockBundleApiController = () => import('#controllers/api/stock_bundle_api_controller')
const StockMovementApiController = () => import('#controllers/api/stock_movement_api_controller')
const StorageSessionApiController = () => import('#controllers/api/storage_session_api_controller')
const InboundApiController = () => import('#controllers/api/inbound_api_controller')
const OutboundApiController = () => import('#controllers/api/outbound_api_controller')
const WarehouseZoneApiController = () => import('#controllers/api/warehouse_zones_api_controller')
const WarehouseLocationApiController = () =>
  import('#controllers/api/warehouse_location_api_controller')
const WarehouseController = () => import('#controllers/warehouse_controller')
const PurchaseApiController = () => import('#controllers/api/purchase_api_controller')
const PurchaseDetailApiController = () => import('#controllers/api/purchase_detail_api_controller')
const PurchaseInvoiceDetailApiController = () =>
  import('#controllers/api/purchase_invoice_detail_api_controller')
const PurchaseInvoiceApiController = () =>
  import('#controllers/api/purchase_invoice_api_controller')
const PurchasePaymentApiController = () =>
  import('#controllers/api/purchase_payment_api_controller')
const PurchaseRequestApiController = () =>
  import('#controllers/api/purchase_request_api_controller')
const CalculationInputsApiController = () =>
  import('#controllers/api/calculation_inputs_api_controller')
const CalculationDetailsController = () => import('#controllers/calculation_details_controller')
const CalculationResultsController = () => import('#controllers/master/calculation_results')
const CalculationItemsApiController = () =>
  import('#controllers/api/calculation_items_api_controller')
const CalculationOperandsController = () => import('#controllers/master/calculation_operands')
const CalculationTemplatesApiController = () =>
  import('#controllers/api/calculation_template_api_contnroller')
const CalculationItemsController = () => import('#controllers/master/calculation_items')
const CalculationTemplatesController = () => import('#controllers/master/calculation_templates')
const AuthController = () => import('#controllers/auth_controller')
const MarkingCodesController = () => import('#controllers/marking_codes_controller')
const ReportingController = () => import('#controllers/reporting_controller')
const AiPurchasesController = () => import('#controllers/ai_purchases_controller')
const MeasurementsController = () => import('#controllers/measurements_controller')
const MeasurementReferencesController = () =>
  import('#controllers/measurement_references_controller')
const PurchaseBatchesController = () => import('#controllers/purchase_batches_controller')
const SupplierPaymentsController = () => import('#controllers/supplier_payments_controller')
const ComponentStocksController = () => import('#controllers/component_stocks_controller')
const ComponentStockApiController = () => import('#controllers/api/component_stock_api_controller')

router.get('/api/app-version', [AppVersionController, 'show']).as('app.version')

router.get('/login', [AuthController, 'loginView'])
router.post('/login', [AuthController, 'login'])

router
  .group(() => {
    router.on('/').redirectToPath('/dashboard')

    router.get('/dashboard', [DashboardController, 'index'])

    router.get('/docs', [controllers.Docs, 'index']).as('docs')

    router.post('/logout', [AuthController, 'logout'])

    router
      .group(() => {
        router.resource('locations', LocationMasterController)
        router.resource('products', ProductMasterController)
        router.resource('product-categories', ProductCategoryMasterController)
        router.resource('product-types', ProductTypeMasterController)
        router.resource('persons', PersonMasterController)
        router.resource('warehouses', WarehouseMasterController)
        router.resource('product-units', UnitMasterController)
        router.resource('divisions', DivisionMasterController)
        router.resource('suppliers', SupplierMasterController)
        router.resource('supplier-contacts', SupplierContactMasterController)
        router.resource('calculation-templates', CalculationTemplatesController)
        router.resource('calculation-items', CalculationItemsController)
        router.resource('calculation-operands', CalculationOperandsController)
      })
      .prefix('/master')
      .as('master')

    router.get('/calculation-results/detail/:result_id', [CalculationDetailsController, 'index'])
    router.resource('/calculation-results', CalculationResultsController)

    router
      .group(() => {
        router.get('', [PurchasesController, 'index']).as('purchase.index')
        router.delete('/:id', [PurchasesController, 'destroy'])
        router.get('create', [PurchasesController, 'create'])
        router.post('save', [PurchasesController, 'save'])
        router.get(':purchase_id', [PurchasesController, 'show']).as('purchase.show')
        router.post('detail/save', [PurchasesController, 'detailSave'])
        router.delete('detail/:detail_id', [PurchasesController, 'detailDelete'])
        router.post('/detail/generate-code', [PurchasesController, 'generateDetailCode'])
        router.get('/:id/excel', [PurchasesController, 'getExcel'])
      })
      .prefix('/purchase')

    router
      .group(() => {
        router.get('', [SimplePurchasesController, 'show']).as('purchaseSimple.create')
        router.get(':id', [SimplePurchasesController, 'show']).as('purchaseSimple.show')
        router.post('save', [SimplePurchasesController, 'save']).as('purchaseSimple.save')
      })
      .prefix('/purchase-simple')

    router.get('/measure', [MeasurementsController, 'index']).as('measure.index')
    router
      .get('/measure/references', [MeasurementReferencesController, 'index'])
      .as('measure.references')
    router.get('/measure/:id', [MeasurementsController, 'show']).as('measure.show')
    router.get('/purchase-ai', [AiPurchasesController, 'index']).as('purchaseAi.index')
    router.get('/purchase-ai/list', [AiPurchasesController, 'purchasesIndex']).as('purchaseAi.list')
    router
      .get('/purchase-ai/:id/quick', [AiPurchasesController, 'quickPage'])
      .as('purchaseAi.quick')
    router.get('/purchase-ai/:id', [AiPurchasesController, 'index']).as('purchaseAi.show')
    router.get('/payments', [SupplierPaymentsController, 'index']).as('supplierPayments.index')
    router
      .get('/purchase-batches', [PurchaseBatchesController, 'index'])
      .as('purchaseBatches.index')
    router
      .post('/purchase-batches/save', [PurchaseBatchesController, 'save'])
      .as('purchaseBatches.save')
    router
      .get('/purchases', ({ response }: HttpContext) =>
        response.redirect().toPath('/purchase-ai/list')
      )
      .as('supplierPurchases.index')

    router
      .group(() => {
        router.get('', [PurchaseTrackingController, 'index'])
        router.post('movement', [PurchaseTrackingController, 'createMovement'])
        router.put('movement', [PurchaseTrackingController, 'updateMovement'])
        router.delete('movement/:movementId', [PurchaseTrackingController, 'deleteMovement'])
      })
      .prefix('/purchase-tracking')

    router.get('/purchase-requests', [PurchaseRequestsController, 'index'])
    router.get('/marking-codes', [MarkingCodesController, 'index'])

    router
      .group(() => {
        router.delete('/:invoice_id', [PurchasesInvoiceController, 'destroy'])
        // router.post('save', [PurchasesInvoiceController, 'save']).as('purchase-invoice.save')
        // router.post('detail/save', [PurchasesInvoiceController, 'detailSave'])
        router.post('detail/post/:invoice_detail_id', [PurchasesInvoiceController, 'detailPost'])
        router.delete('detail/:invoice_detail_id', [PurchasesInvoiceController, 'detailDelete'])
      })
      .prefix('/purchase-invoice')
    // router
    //   .group(() => {
    //     // router.post('save', [PurchasesPaymentController, 'save']).as('purchase-payment.save')
    //     router.delete('/:id', [PurchasesPaymentController, 'destroy'])
    //   })
    //   .prefix('/purchase-payment')
    // router
    //   .group(() => {
    //     router.get('/', [ProductCogsController, 'index'])
    //   })
    //   .prefix('/product-cogs')

    router.get('/warehouses', [WarehouseController, 'index'])
    router.get('/warehouses/:id', [WarehouseController, 'show'])
    // router.get('/warehouses/:warehouseId/zones', [WarehouseZonesController, 'index'])
    // router.get('/warehouses/zones/:zoneId', [WarehouseZonesController, 'show'])
    // router.get('/warehouses/zones/:zoneId/locations', [WarehouseLocationsController, 'index'])
    // router.get('/warehouses/locations/:locationId', [WarehouseLocationsController, 'show'])

    router.get('/inbound', [InboundController, 'index'])
    router.get('/inbound/excel', [InboundController, 'getExcel'])
    router.get('/inbound/items/:itemId/stock-units', [InboundController, 'monitorStockUnits'])
    router.get('/outbound', [OutboundController, 'index'])
    router.get('/outbound/excel', [OutboundController, 'getExcel'])
    router.get('/stocks', [StockController, 'index'])
    router.get('/component-stocks', [ComponentStocksController, 'index'])
    router.get('/stock-units', [StockUnitsController, 'index'])
    router.get('/storage', [StorageController, 'index'])
    router.get('/storage/excel', [StorageController, 'getExcel'])
    router.get('/stock-transfers', [StockTransfersController, 'index'])
    router.get('/stock-movements/excel', [StockMovementsController, 'getExcel'])
    router.get('/stock-movements', [StockMovementsController, 'index'])
    router.get('/reporting/warehouse-stock-value', [ReportingController, 'warehouseStockValue'])
    router.get('/reporting/branch-monthly-spending', [ReportingController, 'branchMonthlySpending'])
    router.get('/reporting/expiring-goods', [ReportingController, 'expiringGoods'])

    router
      .group(() => {
        router
          .group(() => {
            router.get('/measure/references', [MeasurementReferencesController, 'list'])
            router.post('/measure/references', [MeasurementReferencesController, 'store'])
            router.put('/measure/references/:id', [MeasurementReferencesController, 'update'])
            router.delete('/measure/references/:id', [MeasurementReferencesController, 'destroy'])
            router.post('/measure/references/:id/favorite', [
              MeasurementReferencesController,
              'toggleFavorite',
            ])
            router.post('/measure/references/:id/use', [MeasurementReferencesController, 'touch'])
            router.get('/measure/sessions', [MeasurementsController, 'list'])
            router.get('/measure/sessions/:id', [MeasurementsController, 'showApi'])
            router.post('/measure/sessions', [MeasurementsController, 'store'])
            router.get('/measure/sessions/:id/export.json', [MeasurementsController, 'exportJson'])
            router.get('/measure/sessions/:id/export.csv', [MeasurementsController, 'exportCsv'])
            router.put('/measure/sessions/:id', [MeasurementsController, 'update'])
            router.delete('/measure/sessions/:id', [MeasurementsController, 'destroy'])
            router.post('/measure/sessions/:id/photos', [MeasurementsController, 'upsertPhoto'])
            router.delete('/measure/sessions/:id/photos/:photoId', [
              MeasurementsController,
              'deletePhoto',
            ])
            router.post('/measure/sessions/:id/ar', [MeasurementsController, 'saveAr'])
            router.delete('/measure/sessions/:id/ar', [MeasurementsController, 'deleteAr'])
            router.post('/measure/sessions/:id/complete', [MeasurementsController, 'complete'])
            router.post('/measure/sessions/:id/reopen', [MeasurementsController, 'reopen'])
          })
          .use(middleware.measureRateLimit())
        router.get('/purchase-ai', [AiPurchasesController, 'list'])
        router.post('/purchase-ai', [AiPurchasesController, 'create'])
        router.get('/purchase-ai/:id', [AiPurchasesController, 'show'])
        router.get('/purchase-ai/:id/excel', [AiPurchasesController, 'exportExcel'])
        router.put('/purchase-ai/:id', [AiPurchasesController, 'update'])
        router.put('/purchase-ai/:id/additional-info', [
          AiPurchasesController,
          'updateAdditionalInfo',
        ])
        router.post('/purchase-ai/:id/attachments', [AiPurchasesController, 'storeAttachment'])
        router.delete('/purchase-ai/:id/attachments/:attachmentId', [
          AiPurchasesController,
          'deleteAttachment',
        ])
        router.post('/purchase-ai/:id/scan-label', [AiPurchasesController, 'scanLabel'])
        router.get('/purchase-ai/:id/items', [AiPurchasesController, 'itemsPage'])
        router.post('/purchase-ai/:id/items/quick', [AiPurchasesController, 'quickStoreItem'])
        router.post('/purchase-ai/:id/items', [AiPurchasesController, 'storeItem'])
        router.put('/purchase-ai/:id/items/:itemId', [AiPurchasesController, 'updateItem'])
        router.put('/purchase-ai/:id/items/:itemId/measurement', [
          AiPurchasesController,
          'saveItemMeasurement',
        ])
        router.delete('/purchase-ai/:id/items/:itemId', [AiPurchasesController, 'deleteItem'])
        router.post('/purchase-ai/:id/items/:itemId/retry', [AiPurchasesController, 'retryItem'])
        router.get('/purchase-ai/:id/items/:itemId/candidates', [
          AiPurchasesController,
          'candidates',
        ])
        router.post('/purchase-ai/:id/payments', [AiPurchasesController, 'addPayment'])
        router.put('/purchase-ai/:id/payments/:paymentId', [AiPurchasesController, 'updatePayment'])
        router.delete('/purchase-ai/:id/payments/:paymentId', [
          AiPurchasesController,
          'deletePayment',
        ])
        router.post('/purchase-ai/:id/finalize', [AiPurchasesController, 'finalize'])
        router.post('/purchase-ai/:id/details/:detailId/destination', [
          AiPurchasesController,
          'configureDetailDestination',
        ])
        router.post('/purchase-simple/:id/details/:detailId/destination', [
          SimplePurchasesController,
          'configureDetailDestination',
        ])
        router.resource('suppliers', SuppliersApiController).apiOnly()
        router
          .get('/products/stocks', [ProductStockApiController, 'index'])
          .as('products.stocks.index')
        router.resource('products', ProductApiController).apiOnly()
        router.resource('product-units', UnitApiController).apiOnly()
        router.resource('warehouses', WarehouseApiController).apiOnly()
        router.resource('persons', PersonApiController).apiOnly()
        router.resource('divisions', DivisionApiController).apiOnly()
        router.resource('locations', LocationApiController).apiOnly()
        router.resource('product-categories', ProductCategoryApiController).apiOnly()
        router.resource('product-types', ProductTypeApiController).apiOnly()
        router.resource('calculation-templates', CalculationTemplatesApiController).apiOnly()
        router.resource('calculation-items', CalculationItemsApiController).apiOnly()
        router.resource('calculation-inputs', CalculationInputsApiController).apiOnly()
        router.resource('/warehouse-zones', WarehouseZoneApiController).apiOnly()
        router.post('/warehouse-zones/:id/rack-photo', [
          WarehouseZoneApiController,
          'uploadRackPhoto',
        ])
        router.put('/warehouse-zones/:id/rack-photo', [
          WarehouseZoneApiController,
          'updateRackPhoto',
        ])
        router.delete('/warehouse-zones/:id/rack-photo', [
          WarehouseZoneApiController,
          'deleteRackPhoto',
        ])
        router
          .get('/warehouse-locations/scan/:value', [WarehouseLocationApiController, 'scan'])
          .as('warehouseLocations.scan')
        router
          .get('/warehouse-locations/:id/qr', [WarehouseLocationApiController, 'downloadQr'])
          .as('warehouseLocations.downloadQr')
        router.resource('/warehouse-locations', WarehouseLocationApiController).apiOnly()
        router.resource('/stock-units', StockUnitApiController).only(['index'])
        router.get('/stock-units/scan', [StockUnitApiController, 'scan']).as('stockUnits.scan')
        router
          .post('/stock-movements/inter-warehouse', [
            StockMovementApiController,
            'interWarehouseTransfer',
          ])
          .as('interWarehouseTransfer')
        router.resource('/stock-movements', StockMovementApiController).apiOnly()
        router.get('/component-stocks', [ComponentStockApiController, 'index'])
        router.get('/component-stock-movements', [ComponentStockApiController, 'movements'])
        router.get('/inbounds/items/:itemId/component-storage-plan', [
          ComponentStockApiController,
          'inboundItemPlan',
        ])
        router.post('/inbounds/items/:itemId/store-components', [
          ComponentStockApiController,
          'storeInboundItem',
        ])
        router.resource('/storage-sessions', StorageSessionApiController).apiOnly()
        router
          .post('/storage-sessions/:id/items', [StorageSessionApiController, 'storeItem'])
          .as('storageSessions.storeItem')
        router
          .delete('/storage-sessions/:id/items/:itemId', [
            StorageSessionApiController,
            'deleteItem',
          ])
          .as('storageSessions.deleteItem')
        router
          .put('/storage-sessions/:id/items/:itemId', [StorageSessionApiController, 'updateItem'])
          .as('storageSessions.updateItem')
        router
          .post('/storage-sessions/:id/submit', [StorageSessionApiController, 'submit'])
          .as('storageSessions.submit')
        router
          .get('/inbounds/items/:id/pieces-qr', [InboundApiController, 'printPiecesQr'])
          .as('printPiecesQr')
        router.get('/inbounds/items/:itemId/bundles', [StockBundleApiController, 'index'])
        router.post('/inbounds/items/:itemId/bundles', [StockBundleApiController, 'store'])
        router.get('/inbounds/items/:itemId/bundles-qr', [
          StockBundleApiController,
          'downloadInboundLabels',
        ])
        router.get('/stock-bundles/scan', [StockBundleApiController, 'scan'])
        router.post('/stock-bundles/:id/split', [StockBundleApiController, 'split'])
        router.get('/stock-bundles/:id/label', [StockBundleApiController, 'downloadLabel'])
        router
          .get('/inbounds/resolve-marking-code', [InboundApiController, 'resolveMarkingCode'])
          .as('resolveMarkingCode')
        router.get('/purchase-details/:purchaseDetailId/inbound-plan', [
          InboundApiController,
          'receiptPlan',
        ])
        router.resource('/inbounds', InboundApiController).apiOnly()
        router.resource('/outbounds', OutboundApiController).apiOnly()
        router
          .get('/outbounds/:id/delivery-order', [OutboundApiController, 'downloadDeliveryOrder'])
          .as('outbounds.downloadDeliveryOrder')
        router
          .post('/outbounds/:id/items', [OutboundApiController, 'storeItem'])
          .as('outbounds.storeItem')
        router
          .put('/outbounds/:id/items/:itemId', [OutboundApiController, 'updateItem'])
          .as('outbounds.updateItem')
        router
          .delete('/outbounds/:id/items/:itemId', [OutboundApiController, 'deleteItem'])
          .as('outbounds.deleteItem')
        router
          .post('/outbounds/:id/items/:itemId/scan', [OutboundApiController, 'scanUnit'])
          .as('outbounds.scanUnit')
        router
          .delete('/outbounds/:id/units/:unitId', [OutboundApiController, 'deleteUnit'])
          .as('outbounds.deleteUnit')
        router
          .post('/outbounds/:id/submit', [OutboundApiController, 'submit'])
          .as('outbounds.submit')
        router
          .post('/outbounds/:id/cancel', [OutboundApiController, 'cancel'])
          .as('outbounds.cancel')
        router.resource('/stocks', StockApiController).apiOnly()
        router.resource('/images', ImageApiController).apiOnly()
        router
          .get('/purchase-details/:id/marking-code', [
            PurchaseDetailApiController,
            'downloadMarkingCode',
          ])
          .as('purchaseDetails.downloadMarkingCode')
        router.resource('/purchase-details', PurchaseDetailApiController).apiOnly()
        router
          .group(() => {
            router.get('/', [MarkingCodesController, 'list']).as('markingCodeList')
            router
              .get('/purchase-options', [MarkingCodesController, 'purchaseOptions'])
              .as('markingCodePurchaseOptions')
            router.post('/', [MarkingCodesController, 'store']).as('markingCodeStore')
            router.delete('/:id', [MarkingCodesController, 'destroy']).as('markingCodeDestroy')
            router
              .get('/:id/download', [MarkingCodesController, 'download'])
              .as('markingCodeDownload')
          })
          .prefix('/marking-codes')
        router.resource('/purchase-requests', PurchaseRequestApiController).apiOnly()
        router
          .group(() => {
            router.post('/save', [PurchaseRequestApiController, 'save']).as('.save')
            router.post('/:id/approve', [PurchaseRequestApiController, 'approve']).as('.approve')
            router
              .get('/items/fulfillable', [PurchaseRequestApiController, 'fulfillableItems'])
              .as('fulfillableItems')
          })
          .prefix('/purchase-requests')
          .as('purchase-requests')

        router
          .get('calculation-inputs/:owner_id/:item_id', [
            CalculationInputsApiController,
            'firstByItemOwner',
          ])
          .as('firstByItemOwner')

        // Purchase Detail
        router
          .group(() => {
            router.post('/save', [PurchaseApiController, 'save']).as('.save')
          })
          .prefix('/purchases')
          .as('purchases')

        // Purchase Detail
        router
          .group(() => {
            router
              .get('/:id/invoice_detail', [PurchaseDetailApiController, 'getPurInvoiceDetail'])
              .as('.getPurInvoiceDetail')
            router
              .post('/:id/invoice', [PurchaseDetailApiController, 'syncPurInvoiceDetail'])
              .as('.syncPurInvoiceDetail')
          })
          .prefix('/purchase-details')

        // Purchase Invoice
        router.resource('/purchase-invoices', PurchaseInvoiceApiController).apiOnly()
        router
          .group(() => {
            router.post('/save', [PurchaseInvoiceApiController, 'save']).as('.save')
          })
          .prefix('/purchase-invoices')

        // Purchase Invoice Detail
        router.resource('/purchase-invoice-details', PurchaseInvoiceDetailApiController).apiOnly()
        router
          .group(() => {
            router.post('/save', [PurchaseInvoiceDetailApiController, 'save']).as('.save')
            router
              .post('/:id/purchase', [PurchaseInvoiceDetailApiController, 'syncPurDetail'])
              .as('.syncPurDetail')
          })
          .prefix('/purchase-invoice-details')
          .as('purchase-invoice-details')

        // Purchase Payment
        router
          .post('purchase-payments/save', [PurchasePaymentApiController, 'save'])
          .as('purchase-payments.save')
        router.resource('purchase-payments', PurchasePaymentApiController).apiOnly()

        // Warehouses
        router
          .group(() => {
            router
              .get('/:id/with-zones', [WarehouseApiController, 'warehouseWithZones'])
              .as('.warehouseWithZones')
            router.post('/:id/zone', [WarehouseApiController, 'createZone']).as('.createZone')
            router
              .put('/:id/zones/layout', [WarehouseApiController, 'saveZoneLayout'])
              .as('.saveZoneLayout')
            router
              .put('/:id/locations/layout', [WarehouseApiController, 'saveLocationLayout'])
              .as('.saveLocationLayout')
            router
              .post('/:id/floor-plans/:floorNumber', [WarehouseApiController, 'uploadFloorPlan'])
              .as('.uploadFloorPlan')
            router
              .put('/:id/floor-plans/:floorNumber', [WarehouseApiController, 'updateFloorPlan'])
              .as('.updateFloorPlan')
            router
              .delete('/:id/floor-plans/:floorNumber', [WarehouseApiController, 'deleteFloorPlan'])
              .as('.deleteFloorPlan')
          })
          .prefix('/warehouses')
          .as('warehouses')

        // Warehouses Location
        // router
        //   .group(() => {
        //     router
        //       .get('/', [WarehouseApiController, 'warehouseWithZones'])
        //   })
        //   .prefix('/warehouse-locations')
        //   .as('warehouse-locations')
      })
      .prefix('/api')
      .as('api')
  })
  .use(middleware.auth())

router
  .group(() => {
    router.get('/outbounds', [OutboundApiController, 'index']).as('outbounds.index')
    router.get('/outbounds/:id', [OutboundApiController, 'show']).as('outbounds.show')
    router
      .get('/outbound_item_units', [OutboundApiController, 'listItemUnits'])
      .as('outboundItemUnits.index')
    router
      .put('/outbounds/:id/taken', [OutboundApiController, 'markTaken'])
      .as('outbounds.markTaken')

    router.get('/products', [controllers.api.ProductApi, 'index']).as('products.index')
    router.get('/product-units', [controllers.api.UnitApi, 'index']).as('product-units.index')
    router.get('/suppliers', [controllers.api.SuppliersApi, 'index']).as('suppliers.index')
    router
      .get('/product-categories', [controllers.api.ProductCategoryApi, 'index'])
      .as('product-categories.index')
  })
  .prefix('/x-api')
  .as('x-api')
  .use(middleware.integrationAuth())

const PATH_TRAVERSAL_REGEX = /(?:^|[\\/])\.\.(?:[\\/]|$)/

router.get('/uploads/*', async ({ request, response }) => {
  const filePath = request.param('*').join(sep)
  const normalizedPath = normalize(filePath)

  if (PATH_TRAVERSAL_REGEX.test(normalizedPath)) {
    return response.badRequest('Malformed path')
  }

  const basePath = env.get('UPLOAD_PATH')
  const absolutePath = resolve(join(basePath, normalizedPath))

  // extra safety: prevent escaping base folder
  if (!absolutePath.startsWith(resolve(basePath))) {
    return response.badRequest('Invalid path')
  }

  return response.download(absolutePath)
})
