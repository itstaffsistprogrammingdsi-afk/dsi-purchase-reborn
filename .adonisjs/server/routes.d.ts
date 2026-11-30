import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'app.version': { paramsTuple?: []; params?: {} }
    'auth.login_view': { paramsTuple?: []; params?: {} }
    'auth.login': { paramsTuple?: []; params?: {} }
    'dashboard.index': { paramsTuple?: []; params?: {} }
    'docs': { paramsTuple?: []; params?: {} }
    'auth.logout': { paramsTuple?: []; params?: {} }
    'master.locations.index': { paramsTuple?: []; params?: {} }
    'master.locations.create': { paramsTuple?: []; params?: {} }
    'master.locations.store': { paramsTuple?: []; params?: {} }
    'master.locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.locations.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.locations.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.index': { paramsTuple?: []; params?: {} }
    'master.products.create': { paramsTuple?: []; params?: {} }
    'master.products.store': { paramsTuple?: []; params?: {} }
    'master.products.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.index': { paramsTuple?: []; params?: {} }
    'master.product_categories.create': { paramsTuple?: []; params?: {} }
    'master.product_categories.store': { paramsTuple?: []; params?: {} }
    'master.product_categories.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.index': { paramsTuple?: []; params?: {} }
    'master.product_types.create': { paramsTuple?: []; params?: {} }
    'master.product_types.store': { paramsTuple?: []; params?: {} }
    'master.product_types.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.index': { paramsTuple?: []; params?: {} }
    'master.persons.create': { paramsTuple?: []; params?: {} }
    'master.persons.store': { paramsTuple?: []; params?: {} }
    'master.persons.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.index': { paramsTuple?: []; params?: {} }
    'master.warehouses.create': { paramsTuple?: []; params?: {} }
    'master.warehouses.store': { paramsTuple?: []; params?: {} }
    'master.warehouses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.index': { paramsTuple?: []; params?: {} }
    'master.product_units.create': { paramsTuple?: []; params?: {} }
    'master.product_units.store': { paramsTuple?: []; params?: {} }
    'master.product_units.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.index': { paramsTuple?: []; params?: {} }
    'master.divisions.create': { paramsTuple?: []; params?: {} }
    'master.divisions.store': { paramsTuple?: []; params?: {} }
    'master.divisions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.index': { paramsTuple?: []; params?: {} }
    'master.suppliers.create': { paramsTuple?: []; params?: {} }
    'master.suppliers.store': { paramsTuple?: []; params?: {} }
    'master.suppliers.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.index': { paramsTuple?: []; params?: {} }
    'master.supplier_contacts.create': { paramsTuple?: []; params?: {} }
    'master.supplier_contacts.store': { paramsTuple?: []; params?: {} }
    'master.supplier_contacts.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.index': { paramsTuple?: []; params?: {} }
    'master.calculation_templates.create': { paramsTuple?: []; params?: {} }
    'master.calculation_templates.store': { paramsTuple?: []; params?: {} }
    'master.calculation_templates.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.index': { paramsTuple?: []; params?: {} }
    'master.calculation_items.create': { paramsTuple?: []; params?: {} }
    'master.calculation_items.store': { paramsTuple?: []; params?: {} }
    'master.calculation_items.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.index': { paramsTuple?: []; params?: {} }
    'master.calculation_operands.create': { paramsTuple?: []; params?: {} }
    'master.calculation_operands.store': { paramsTuple?: []; params?: {} }
    'master.calculation_operands.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_details.index': { paramsTuple: [ParamValue]; params: {'result_id': ParamValue} }
    'calculation_results.index': { paramsTuple?: []; params?: {} }
    'calculation_results.create': { paramsTuple?: []; params?: {} }
    'calculation_results.store': { paramsTuple?: []; params?: {} }
    'calculation_results.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_results.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_results.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_results.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchase.index': { paramsTuple?: []; params?: {} }
    'purchases.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchases.create': { paramsTuple?: []; params?: {} }
    'purchases.save': { paramsTuple?: []; params?: {} }
    'purchase.show': { paramsTuple: [ParamValue]; params: {'purchase_id': ParamValue} }
    'purchases.detail_save': { paramsTuple?: []; params?: {} }
    'purchases.detail_delete': { paramsTuple: [ParamValue]; params: {'detail_id': ParamValue} }
    'purchases.generate_detail_code': { paramsTuple?: []; params?: {} }
    'purchases.get_excel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchaseSimple.create': { paramsTuple?: []; params?: {} }
    'purchaseSimple.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchaseSimple.save': { paramsTuple?: []; params?: {} }
    'measure.index': { paramsTuple?: []; params?: {} }
    'measure.references': { paramsTuple?: []; params?: {} }
    'measure.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchaseAi.index': { paramsTuple?: []; params?: {} }
    'purchaseAi.list': { paramsTuple?: []; params?: {} }
    'purchaseAi.quick': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchaseAi.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'supplierPayments.index': { paramsTuple?: []; params?: {} }
    'purchaseBatches.index': { paramsTuple?: []; params?: {} }
    'purchaseBatches.save': { paramsTuple?: []; params?: {} }
    'supplierPurchases.index': { paramsTuple?: []; params?: {} }
    'purchase_tracking.index': { paramsTuple?: []; params?: {} }
    'purchase_tracking.create_movement': { paramsTuple?: []; params?: {} }
    'purchase_tracking.update_movement': { paramsTuple?: []; params?: {} }
    'purchase_tracking.delete_movement': { paramsTuple: [ParamValue]; params: {'movementId': ParamValue} }
    'purchase_requests.index': { paramsTuple?: []; params?: {} }
    'marking_codes.index': { paramsTuple?: []; params?: {} }
    'purchases_invoice.destroy': { paramsTuple: [ParamValue]; params: {'invoice_id': ParamValue} }
    'purchases_invoice.detail_post': { paramsTuple: [ParamValue]; params: {'invoice_detail_id': ParamValue} }
    'purchases_invoice.detail_delete': { paramsTuple: [ParamValue]; params: {'invoice_detail_id': ParamValue} }
    'warehouse.index': { paramsTuple?: []; params?: {} }
    'warehouse.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inbound.index': { paramsTuple?: []; params?: {} }
    'inbound.get_excel': { paramsTuple?: []; params?: {} }
    'inbound.monitor_stock_units': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'outbound.index': { paramsTuple?: []; params?: {} }
    'outbound.get_excel': { paramsTuple?: []; params?: {} }
    'stock.index': { paramsTuple?: []; params?: {} }
    'component_stocks.index': { paramsTuple?: []; params?: {} }
    'stock_units.index': { paramsTuple?: []; params?: {} }
    'storage.index': { paramsTuple?: []; params?: {} }
    'storage.get_excel': { paramsTuple?: []; params?: {} }
    'stock_transfers.index': { paramsTuple?: []; params?: {} }
    'stock_movements.get_excel': { paramsTuple?: []; params?: {} }
    'stock_movements.index': { paramsTuple?: []; params?: {} }
    'reporting.warehouse_stock_value': { paramsTuple?: []; params?: {} }
    'reporting.branch_monthly_spending': { paramsTuple?: []; params?: {} }
    'reporting.expiring_goods': { paramsTuple?: []; params?: {} }
    'api.measurement_references.list': { paramsTuple?: []; params?: {} }
    'api.measurement_references.store': { paramsTuple?: []; params?: {} }
    'api.measurement_references.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurement_references.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurement_references.toggle_favorite': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurement_references.touch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.list': { paramsTuple?: []; params?: {} }
    'api.measurements.show_api': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.store': { paramsTuple?: []; params?: {} }
    'api.measurements.export_json': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.export_csv': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.upsert_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.delete_photo': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'api.measurements.save_ar': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.delete_ar': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.complete': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.reopen': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.list': { paramsTuple?: []; params?: {} }
    'api.ai_purchases.create': { paramsTuple?: []; params?: {} }
    'api.ai_purchases.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.export_excel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.update_additional_info': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.store_attachment': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.delete_attachment': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'attachmentId': ParamValue} }
    'api.ai_purchases.scan_label': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.items_page': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.quick_store_item': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.store_item': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.update_item': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.ai_purchases.save_item_measurement': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.ai_purchases.delete_item': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.ai_purchases.retry_item': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.ai_purchases.candidates': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.ai_purchases.add_payment': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.update_payment': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'paymentId': ParamValue} }
    'api.ai_purchases.delete_payment': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'paymentId': ParamValue} }
    'api.ai_purchases.finalize': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.configure_detail_destination': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'detailId': ParamValue} }
    'api.simple_purchases.configure_detail_destination': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'detailId': ParamValue} }
    'api.suppliers.index': { paramsTuple?: []; params?: {} }
    'api.suppliers.store': { paramsTuple?: []; params?: {} }
    'api.suppliers.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.suppliers.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.suppliers.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.products.stocks.index': { paramsTuple?: []; params?: {} }
    'api.products.index': { paramsTuple?: []; params?: {} }
    'api.products.store': { paramsTuple?: []; params?: {} }
    'api.products.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.products.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.products.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_units.index': { paramsTuple?: []; params?: {} }
    'api.product_units.store': { paramsTuple?: []; params?: {} }
    'api.product_units.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_units.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_units.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses.index': { paramsTuple?: []; params?: {} }
    'api.warehouses.store': { paramsTuple?: []; params?: {} }
    'api.warehouses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.persons.index': { paramsTuple?: []; params?: {} }
    'api.persons.store': { paramsTuple?: []; params?: {} }
    'api.persons.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.persons.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.persons.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.divisions.index': { paramsTuple?: []; params?: {} }
    'api.divisions.store': { paramsTuple?: []; params?: {} }
    'api.divisions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.divisions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.divisions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.locations.index': { paramsTuple?: []; params?: {} }
    'api.locations.store': { paramsTuple?: []; params?: {} }
    'api.locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.locations.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_categories.index': { paramsTuple?: []; params?: {} }
    'api.product_categories.store': { paramsTuple?: []; params?: {} }
    'api.product_categories.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_categories.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_types.index': { paramsTuple?: []; params?: {} }
    'api.product_types.store': { paramsTuple?: []; params?: {} }
    'api.product_types.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_types.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_types.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_templates.index': { paramsTuple?: []; params?: {} }
    'api.calculation_templates.store': { paramsTuple?: []; params?: {} }
    'api.calculation_templates.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_templates.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_templates.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_items.index': { paramsTuple?: []; params?: {} }
    'api.calculation_items.store': { paramsTuple?: []; params?: {} }
    'api.calculation_items.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_items.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_items.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_inputs.index': { paramsTuple?: []; params?: {} }
    'api.calculation_inputs.store': { paramsTuple?: []; params?: {} }
    'api.calculation_inputs.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_inputs.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_inputs.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zones.index': { paramsTuple?: []; params?: {} }
    'api.warehouse_zones.store': { paramsTuple?: []; params?: {} }
    'api.warehouse_zones.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zones.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zones.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zone_api.upload_rack_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zone_api.update_rack_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zone_api.delete_rack_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouseLocations.scan': { paramsTuple: [ParamValue]; params: {'value': ParamValue} }
    'api.warehouseLocations.downloadQr': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_locations.index': { paramsTuple?: []; params?: {} }
    'api.warehouse_locations.store': { paramsTuple?: []; params?: {} }
    'api.warehouse_locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_locations.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_units.index': { paramsTuple?: []; params?: {} }
    'api.stockUnits.scan': { paramsTuple?: []; params?: {} }
    'api.interWarehouseTransfer': { paramsTuple?: []; params?: {} }
    'api.stock_movements.index': { paramsTuple?: []; params?: {} }
    'api.stock_movements.store': { paramsTuple?: []; params?: {} }
    'api.stock_movements.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_movements.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_movements.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.component_stock_api.index': { paramsTuple?: []; params?: {} }
    'api.component_stock_api.movements': { paramsTuple?: []; params?: {} }
    'api.component_stock_api.inbound_item_plan': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.component_stock_api.store_inbound_item': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.storage_sessions.index': { paramsTuple?: []; params?: {} }
    'api.storage_sessions.store': { paramsTuple?: []; params?: {} }
    'api.storage_sessions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.storage_sessions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.storage_sessions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.storageSessions.storeItem': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.storageSessions.deleteItem': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.storageSessions.updateItem': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.storageSessions.submit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.printPiecesQr': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_bundle_api.index': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.stock_bundle_api.store': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.stock_bundle_api.download_inbound_labels': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.stock_bundle_api.scan': { paramsTuple?: []; params?: {} }
    'api.stock_bundle_api.split': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_bundle_api.download_label': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.resolveMarkingCode': { paramsTuple?: []; params?: {} }
    'api.inbound_api.receipt_plan': { paramsTuple: [ParamValue]; params: {'purchaseDetailId': ParamValue} }
    'api.inbounds.index': { paramsTuple?: []; params?: {} }
    'api.inbounds.store': { paramsTuple?: []; params?: {} }
    'api.inbounds.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.inbounds.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.inbounds.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.index': { paramsTuple?: []; params?: {} }
    'api.outbounds.store': { paramsTuple?: []; params?: {} }
    'api.outbounds.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.downloadDeliveryOrder': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.storeItem': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.updateItem': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.outbounds.deleteItem': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.outbounds.scanUnit': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.outbounds.deleteUnit': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'unitId': ParamValue} }
    'api.outbounds.submit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stocks.index': { paramsTuple?: []; params?: {} }
    'api.stocks.store': { paramsTuple?: []; params?: {} }
    'api.stocks.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stocks.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stocks.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.images.index': { paramsTuple?: []; params?: {} }
    'api.images.store': { paramsTuple?: []; params?: {} }
    'api.images.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.images.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.images.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchaseDetails.downloadMarkingCode': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_details.index': { paramsTuple?: []; params?: {} }
    'api.purchase_details.store': { paramsTuple?: []; params?: {} }
    'api.purchase_details.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_details.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_details.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.markingCodeList': { paramsTuple?: []; params?: {} }
    'api.markingCodePurchaseOptions': { paramsTuple?: []; params?: {} }
    'api.markingCodeStore': { paramsTuple?: []; params?: {} }
    'api.markingCodeDestroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.markingCodeDownload': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_requests.index': { paramsTuple?: []; params?: {} }
    'api.purchase_requests.store': { paramsTuple?: []; params?: {} }
    'api.purchase_requests.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_requests.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_requests.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase-requests..save': { paramsTuple?: []; params?: {} }
    'api.purchase-requests..approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase-requests.fulfillableItems': { paramsTuple?: []; params?: {} }
    'api.firstByItemOwner': { paramsTuple: [ParamValue,ParamValue]; params: {'owner_id': ParamValue,'item_id': ParamValue} }
    'api.purchases..save': { paramsTuple?: []; params?: {} }
    'api..getPurInvoiceDetail': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api..syncPurInvoiceDetail': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoices.index': { paramsTuple?: []; params?: {} }
    'api.purchase_invoices.store': { paramsTuple?: []; params?: {} }
    'api.purchase_invoices.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoices.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoices.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api..save': { paramsTuple?: []; params?: {} }
    'api.purchase_invoice_details.index': { paramsTuple?: []; params?: {} }
    'api.purchase_invoice_details.store': { paramsTuple?: []; params?: {} }
    'api.purchase_invoice_details.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoice_details.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoice_details.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase-invoice-details..save': { paramsTuple?: []; params?: {} }
    'api.purchase-invoice-details..syncPurDetail': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase-payments.save': { paramsTuple?: []; params?: {} }
    'api.purchase_payments.index': { paramsTuple?: []; params?: {} }
    'api.purchase_payments.store': { paramsTuple?: []; params?: {} }
    'api.purchase_payments.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_payments.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_payments.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..warehouseWithZones': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..createZone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..saveZoneLayout': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..saveLocationLayout': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..uploadFloorPlan': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'floorNumber': ParamValue} }
    'api.warehouses..updateFloorPlan': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'floorNumber': ParamValue} }
    'api.warehouses..deleteFloorPlan': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'floorNumber': ParamValue} }
    'x-api.outbounds.index': { paramsTuple?: []; params?: {} }
    'x-api.outbounds.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'x-api.outboundItemUnits.index': { paramsTuple?: []; params?: {} }
    'x-api.outbounds.markTaken': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'x-api.products.index': { paramsTuple?: []; params?: {} }
    'x-api.product-units.index': { paramsTuple?: []; params?: {} }
    'x-api.suppliers.index': { paramsTuple?: []; params?: {} }
    'x-api.product-categories.index': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'app.version': { paramsTuple?: []; params?: {} }
    'auth.login_view': { paramsTuple?: []; params?: {} }
    'dashboard.index': { paramsTuple?: []; params?: {} }
    'docs': { paramsTuple?: []; params?: {} }
    'master.locations.index': { paramsTuple?: []; params?: {} }
    'master.locations.create': { paramsTuple?: []; params?: {} }
    'master.locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.locations.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.index': { paramsTuple?: []; params?: {} }
    'master.products.create': { paramsTuple?: []; params?: {} }
    'master.products.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.index': { paramsTuple?: []; params?: {} }
    'master.product_categories.create': { paramsTuple?: []; params?: {} }
    'master.product_categories.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.index': { paramsTuple?: []; params?: {} }
    'master.product_types.create': { paramsTuple?: []; params?: {} }
    'master.product_types.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.index': { paramsTuple?: []; params?: {} }
    'master.persons.create': { paramsTuple?: []; params?: {} }
    'master.persons.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.index': { paramsTuple?: []; params?: {} }
    'master.warehouses.create': { paramsTuple?: []; params?: {} }
    'master.warehouses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.index': { paramsTuple?: []; params?: {} }
    'master.product_units.create': { paramsTuple?: []; params?: {} }
    'master.product_units.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.index': { paramsTuple?: []; params?: {} }
    'master.divisions.create': { paramsTuple?: []; params?: {} }
    'master.divisions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.index': { paramsTuple?: []; params?: {} }
    'master.suppliers.create': { paramsTuple?: []; params?: {} }
    'master.suppliers.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.index': { paramsTuple?: []; params?: {} }
    'master.supplier_contacts.create': { paramsTuple?: []; params?: {} }
    'master.supplier_contacts.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.index': { paramsTuple?: []; params?: {} }
    'master.calculation_templates.create': { paramsTuple?: []; params?: {} }
    'master.calculation_templates.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.index': { paramsTuple?: []; params?: {} }
    'master.calculation_items.create': { paramsTuple?: []; params?: {} }
    'master.calculation_items.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.index': { paramsTuple?: []; params?: {} }
    'master.calculation_operands.create': { paramsTuple?: []; params?: {} }
    'master.calculation_operands.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_details.index': { paramsTuple: [ParamValue]; params: {'result_id': ParamValue} }
    'calculation_results.index': { paramsTuple?: []; params?: {} }
    'calculation_results.create': { paramsTuple?: []; params?: {} }
    'calculation_results.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_results.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchase.index': { paramsTuple?: []; params?: {} }
    'purchases.create': { paramsTuple?: []; params?: {} }
    'purchase.show': { paramsTuple: [ParamValue]; params: {'purchase_id': ParamValue} }
    'purchases.get_excel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchaseSimple.create': { paramsTuple?: []; params?: {} }
    'purchaseSimple.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'measure.index': { paramsTuple?: []; params?: {} }
    'measure.references': { paramsTuple?: []; params?: {} }
    'measure.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchaseAi.index': { paramsTuple?: []; params?: {} }
    'purchaseAi.list': { paramsTuple?: []; params?: {} }
    'purchaseAi.quick': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchaseAi.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'supplierPayments.index': { paramsTuple?: []; params?: {} }
    'purchaseBatches.index': { paramsTuple?: []; params?: {} }
    'supplierPurchases.index': { paramsTuple?: []; params?: {} }
    'purchase_tracking.index': { paramsTuple?: []; params?: {} }
    'purchase_requests.index': { paramsTuple?: []; params?: {} }
    'marking_codes.index': { paramsTuple?: []; params?: {} }
    'warehouse.index': { paramsTuple?: []; params?: {} }
    'warehouse.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inbound.index': { paramsTuple?: []; params?: {} }
    'inbound.get_excel': { paramsTuple?: []; params?: {} }
    'inbound.monitor_stock_units': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'outbound.index': { paramsTuple?: []; params?: {} }
    'outbound.get_excel': { paramsTuple?: []; params?: {} }
    'stock.index': { paramsTuple?: []; params?: {} }
    'component_stocks.index': { paramsTuple?: []; params?: {} }
    'stock_units.index': { paramsTuple?: []; params?: {} }
    'storage.index': { paramsTuple?: []; params?: {} }
    'storage.get_excel': { paramsTuple?: []; params?: {} }
    'stock_transfers.index': { paramsTuple?: []; params?: {} }
    'stock_movements.get_excel': { paramsTuple?: []; params?: {} }
    'stock_movements.index': { paramsTuple?: []; params?: {} }
    'reporting.warehouse_stock_value': { paramsTuple?: []; params?: {} }
    'reporting.branch_monthly_spending': { paramsTuple?: []; params?: {} }
    'reporting.expiring_goods': { paramsTuple?: []; params?: {} }
    'api.measurement_references.list': { paramsTuple?: []; params?: {} }
    'api.measurements.list': { paramsTuple?: []; params?: {} }
    'api.measurements.show_api': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.export_json': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.export_csv': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.list': { paramsTuple?: []; params?: {} }
    'api.ai_purchases.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.export_excel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.items_page': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.candidates': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.suppliers.index': { paramsTuple?: []; params?: {} }
    'api.suppliers.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.products.stocks.index': { paramsTuple?: []; params?: {} }
    'api.products.index': { paramsTuple?: []; params?: {} }
    'api.products.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_units.index': { paramsTuple?: []; params?: {} }
    'api.product_units.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses.index': { paramsTuple?: []; params?: {} }
    'api.warehouses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.persons.index': { paramsTuple?: []; params?: {} }
    'api.persons.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.divisions.index': { paramsTuple?: []; params?: {} }
    'api.divisions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.locations.index': { paramsTuple?: []; params?: {} }
    'api.locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_categories.index': { paramsTuple?: []; params?: {} }
    'api.product_categories.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_types.index': { paramsTuple?: []; params?: {} }
    'api.product_types.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_templates.index': { paramsTuple?: []; params?: {} }
    'api.calculation_templates.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_items.index': { paramsTuple?: []; params?: {} }
    'api.calculation_items.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_inputs.index': { paramsTuple?: []; params?: {} }
    'api.calculation_inputs.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zones.index': { paramsTuple?: []; params?: {} }
    'api.warehouse_zones.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouseLocations.scan': { paramsTuple: [ParamValue]; params: {'value': ParamValue} }
    'api.warehouseLocations.downloadQr': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_locations.index': { paramsTuple?: []; params?: {} }
    'api.warehouse_locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_units.index': { paramsTuple?: []; params?: {} }
    'api.stockUnits.scan': { paramsTuple?: []; params?: {} }
    'api.stock_movements.index': { paramsTuple?: []; params?: {} }
    'api.stock_movements.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.component_stock_api.index': { paramsTuple?: []; params?: {} }
    'api.component_stock_api.movements': { paramsTuple?: []; params?: {} }
    'api.component_stock_api.inbound_item_plan': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.storage_sessions.index': { paramsTuple?: []; params?: {} }
    'api.storage_sessions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.printPiecesQr': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_bundle_api.index': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.stock_bundle_api.download_inbound_labels': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.stock_bundle_api.scan': { paramsTuple?: []; params?: {} }
    'api.stock_bundle_api.download_label': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.resolveMarkingCode': { paramsTuple?: []; params?: {} }
    'api.inbound_api.receipt_plan': { paramsTuple: [ParamValue]; params: {'purchaseDetailId': ParamValue} }
    'api.inbounds.index': { paramsTuple?: []; params?: {} }
    'api.inbounds.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.index': { paramsTuple?: []; params?: {} }
    'api.outbounds.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.downloadDeliveryOrder': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stocks.index': { paramsTuple?: []; params?: {} }
    'api.stocks.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.images.index': { paramsTuple?: []; params?: {} }
    'api.images.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchaseDetails.downloadMarkingCode': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_details.index': { paramsTuple?: []; params?: {} }
    'api.purchase_details.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.markingCodeList': { paramsTuple?: []; params?: {} }
    'api.markingCodePurchaseOptions': { paramsTuple?: []; params?: {} }
    'api.markingCodeDownload': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_requests.index': { paramsTuple?: []; params?: {} }
    'api.purchase_requests.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase-requests.fulfillableItems': { paramsTuple?: []; params?: {} }
    'api.firstByItemOwner': { paramsTuple: [ParamValue,ParamValue]; params: {'owner_id': ParamValue,'item_id': ParamValue} }
    'api..getPurInvoiceDetail': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoices.index': { paramsTuple?: []; params?: {} }
    'api.purchase_invoices.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoice_details.index': { paramsTuple?: []; params?: {} }
    'api.purchase_invoice_details.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_payments.index': { paramsTuple?: []; params?: {} }
    'api.purchase_payments.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..warehouseWithZones': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'x-api.outbounds.index': { paramsTuple?: []; params?: {} }
    'x-api.outbounds.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'x-api.outboundItemUnits.index': { paramsTuple?: []; params?: {} }
    'x-api.products.index': { paramsTuple?: []; params?: {} }
    'x-api.product-units.index': { paramsTuple?: []; params?: {} }
    'x-api.suppliers.index': { paramsTuple?: []; params?: {} }
    'x-api.product-categories.index': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'app.version': { paramsTuple?: []; params?: {} }
    'auth.login_view': { paramsTuple?: []; params?: {} }
    'dashboard.index': { paramsTuple?: []; params?: {} }
    'docs': { paramsTuple?: []; params?: {} }
    'master.locations.index': { paramsTuple?: []; params?: {} }
    'master.locations.create': { paramsTuple?: []; params?: {} }
    'master.locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.locations.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.index': { paramsTuple?: []; params?: {} }
    'master.products.create': { paramsTuple?: []; params?: {} }
    'master.products.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.index': { paramsTuple?: []; params?: {} }
    'master.product_categories.create': { paramsTuple?: []; params?: {} }
    'master.product_categories.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.index': { paramsTuple?: []; params?: {} }
    'master.product_types.create': { paramsTuple?: []; params?: {} }
    'master.product_types.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.index': { paramsTuple?: []; params?: {} }
    'master.persons.create': { paramsTuple?: []; params?: {} }
    'master.persons.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.index': { paramsTuple?: []; params?: {} }
    'master.warehouses.create': { paramsTuple?: []; params?: {} }
    'master.warehouses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.index': { paramsTuple?: []; params?: {} }
    'master.product_units.create': { paramsTuple?: []; params?: {} }
    'master.product_units.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.index': { paramsTuple?: []; params?: {} }
    'master.divisions.create': { paramsTuple?: []; params?: {} }
    'master.divisions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.index': { paramsTuple?: []; params?: {} }
    'master.suppliers.create': { paramsTuple?: []; params?: {} }
    'master.suppliers.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.index': { paramsTuple?: []; params?: {} }
    'master.supplier_contacts.create': { paramsTuple?: []; params?: {} }
    'master.supplier_contacts.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.index': { paramsTuple?: []; params?: {} }
    'master.calculation_templates.create': { paramsTuple?: []; params?: {} }
    'master.calculation_templates.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.index': { paramsTuple?: []; params?: {} }
    'master.calculation_items.create': { paramsTuple?: []; params?: {} }
    'master.calculation_items.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.index': { paramsTuple?: []; params?: {} }
    'master.calculation_operands.create': { paramsTuple?: []; params?: {} }
    'master.calculation_operands.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_details.index': { paramsTuple: [ParamValue]; params: {'result_id': ParamValue} }
    'calculation_results.index': { paramsTuple?: []; params?: {} }
    'calculation_results.create': { paramsTuple?: []; params?: {} }
    'calculation_results.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_results.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchase.index': { paramsTuple?: []; params?: {} }
    'purchases.create': { paramsTuple?: []; params?: {} }
    'purchase.show': { paramsTuple: [ParamValue]; params: {'purchase_id': ParamValue} }
    'purchases.get_excel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchaseSimple.create': { paramsTuple?: []; params?: {} }
    'purchaseSimple.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'measure.index': { paramsTuple?: []; params?: {} }
    'measure.references': { paramsTuple?: []; params?: {} }
    'measure.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchaseAi.index': { paramsTuple?: []; params?: {} }
    'purchaseAi.list': { paramsTuple?: []; params?: {} }
    'purchaseAi.quick': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchaseAi.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'supplierPayments.index': { paramsTuple?: []; params?: {} }
    'purchaseBatches.index': { paramsTuple?: []; params?: {} }
    'supplierPurchases.index': { paramsTuple?: []; params?: {} }
    'purchase_tracking.index': { paramsTuple?: []; params?: {} }
    'purchase_requests.index': { paramsTuple?: []; params?: {} }
    'marking_codes.index': { paramsTuple?: []; params?: {} }
    'warehouse.index': { paramsTuple?: []; params?: {} }
    'warehouse.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inbound.index': { paramsTuple?: []; params?: {} }
    'inbound.get_excel': { paramsTuple?: []; params?: {} }
    'inbound.monitor_stock_units': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'outbound.index': { paramsTuple?: []; params?: {} }
    'outbound.get_excel': { paramsTuple?: []; params?: {} }
    'stock.index': { paramsTuple?: []; params?: {} }
    'component_stocks.index': { paramsTuple?: []; params?: {} }
    'stock_units.index': { paramsTuple?: []; params?: {} }
    'storage.index': { paramsTuple?: []; params?: {} }
    'storage.get_excel': { paramsTuple?: []; params?: {} }
    'stock_transfers.index': { paramsTuple?: []; params?: {} }
    'stock_movements.get_excel': { paramsTuple?: []; params?: {} }
    'stock_movements.index': { paramsTuple?: []; params?: {} }
    'reporting.warehouse_stock_value': { paramsTuple?: []; params?: {} }
    'reporting.branch_monthly_spending': { paramsTuple?: []; params?: {} }
    'reporting.expiring_goods': { paramsTuple?: []; params?: {} }
    'api.measurement_references.list': { paramsTuple?: []; params?: {} }
    'api.measurements.list': { paramsTuple?: []; params?: {} }
    'api.measurements.show_api': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.export_json': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.export_csv': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.list': { paramsTuple?: []; params?: {} }
    'api.ai_purchases.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.export_excel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.items_page': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.candidates': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.suppliers.index': { paramsTuple?: []; params?: {} }
    'api.suppliers.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.products.stocks.index': { paramsTuple?: []; params?: {} }
    'api.products.index': { paramsTuple?: []; params?: {} }
    'api.products.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_units.index': { paramsTuple?: []; params?: {} }
    'api.product_units.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses.index': { paramsTuple?: []; params?: {} }
    'api.warehouses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.persons.index': { paramsTuple?: []; params?: {} }
    'api.persons.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.divisions.index': { paramsTuple?: []; params?: {} }
    'api.divisions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.locations.index': { paramsTuple?: []; params?: {} }
    'api.locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_categories.index': { paramsTuple?: []; params?: {} }
    'api.product_categories.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_types.index': { paramsTuple?: []; params?: {} }
    'api.product_types.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_templates.index': { paramsTuple?: []; params?: {} }
    'api.calculation_templates.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_items.index': { paramsTuple?: []; params?: {} }
    'api.calculation_items.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_inputs.index': { paramsTuple?: []; params?: {} }
    'api.calculation_inputs.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zones.index': { paramsTuple?: []; params?: {} }
    'api.warehouse_zones.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouseLocations.scan': { paramsTuple: [ParamValue]; params: {'value': ParamValue} }
    'api.warehouseLocations.downloadQr': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_locations.index': { paramsTuple?: []; params?: {} }
    'api.warehouse_locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_units.index': { paramsTuple?: []; params?: {} }
    'api.stockUnits.scan': { paramsTuple?: []; params?: {} }
    'api.stock_movements.index': { paramsTuple?: []; params?: {} }
    'api.stock_movements.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.component_stock_api.index': { paramsTuple?: []; params?: {} }
    'api.component_stock_api.movements': { paramsTuple?: []; params?: {} }
    'api.component_stock_api.inbound_item_plan': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.storage_sessions.index': { paramsTuple?: []; params?: {} }
    'api.storage_sessions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.printPiecesQr': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_bundle_api.index': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.stock_bundle_api.download_inbound_labels': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.stock_bundle_api.scan': { paramsTuple?: []; params?: {} }
    'api.stock_bundle_api.download_label': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.resolveMarkingCode': { paramsTuple?: []; params?: {} }
    'api.inbound_api.receipt_plan': { paramsTuple: [ParamValue]; params: {'purchaseDetailId': ParamValue} }
    'api.inbounds.index': { paramsTuple?: []; params?: {} }
    'api.inbounds.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.index': { paramsTuple?: []; params?: {} }
    'api.outbounds.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.downloadDeliveryOrder': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stocks.index': { paramsTuple?: []; params?: {} }
    'api.stocks.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.images.index': { paramsTuple?: []; params?: {} }
    'api.images.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchaseDetails.downloadMarkingCode': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_details.index': { paramsTuple?: []; params?: {} }
    'api.purchase_details.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.markingCodeList': { paramsTuple?: []; params?: {} }
    'api.markingCodePurchaseOptions': { paramsTuple?: []; params?: {} }
    'api.markingCodeDownload': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_requests.index': { paramsTuple?: []; params?: {} }
    'api.purchase_requests.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase-requests.fulfillableItems': { paramsTuple?: []; params?: {} }
    'api.firstByItemOwner': { paramsTuple: [ParamValue,ParamValue]; params: {'owner_id': ParamValue,'item_id': ParamValue} }
    'api..getPurInvoiceDetail': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoices.index': { paramsTuple?: []; params?: {} }
    'api.purchase_invoices.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoice_details.index': { paramsTuple?: []; params?: {} }
    'api.purchase_invoice_details.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_payments.index': { paramsTuple?: []; params?: {} }
    'api.purchase_payments.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..warehouseWithZones': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'x-api.outbounds.index': { paramsTuple?: []; params?: {} }
    'x-api.outbounds.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'x-api.outboundItemUnits.index': { paramsTuple?: []; params?: {} }
    'x-api.products.index': { paramsTuple?: []; params?: {} }
    'x-api.product-units.index': { paramsTuple?: []; params?: {} }
    'x-api.suppliers.index': { paramsTuple?: []; params?: {} }
    'x-api.product-categories.index': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'auth.login': { paramsTuple?: []; params?: {} }
    'auth.logout': { paramsTuple?: []; params?: {} }
    'master.locations.store': { paramsTuple?: []; params?: {} }
    'master.products.store': { paramsTuple?: []; params?: {} }
    'master.product_categories.store': { paramsTuple?: []; params?: {} }
    'master.product_types.store': { paramsTuple?: []; params?: {} }
    'master.persons.store': { paramsTuple?: []; params?: {} }
    'master.warehouses.store': { paramsTuple?: []; params?: {} }
    'master.product_units.store': { paramsTuple?: []; params?: {} }
    'master.divisions.store': { paramsTuple?: []; params?: {} }
    'master.suppliers.store': { paramsTuple?: []; params?: {} }
    'master.supplier_contacts.store': { paramsTuple?: []; params?: {} }
    'master.calculation_templates.store': { paramsTuple?: []; params?: {} }
    'master.calculation_items.store': { paramsTuple?: []; params?: {} }
    'master.calculation_operands.store': { paramsTuple?: []; params?: {} }
    'calculation_results.store': { paramsTuple?: []; params?: {} }
    'purchases.save': { paramsTuple?: []; params?: {} }
    'purchases.detail_save': { paramsTuple?: []; params?: {} }
    'purchases.generate_detail_code': { paramsTuple?: []; params?: {} }
    'purchaseSimple.save': { paramsTuple?: []; params?: {} }
    'purchaseBatches.save': { paramsTuple?: []; params?: {} }
    'purchase_tracking.create_movement': { paramsTuple?: []; params?: {} }
    'purchases_invoice.detail_post': { paramsTuple: [ParamValue]; params: {'invoice_detail_id': ParamValue} }
    'api.measurement_references.store': { paramsTuple?: []; params?: {} }
    'api.measurement_references.toggle_favorite': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurement_references.touch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.store': { paramsTuple?: []; params?: {} }
    'api.measurements.upsert_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.save_ar': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.complete': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.reopen': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.create': { paramsTuple?: []; params?: {} }
    'api.ai_purchases.store_attachment': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.scan_label': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.quick_store_item': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.store_item': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.retry_item': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.ai_purchases.add_payment': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.finalize': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.configure_detail_destination': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'detailId': ParamValue} }
    'api.simple_purchases.configure_detail_destination': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'detailId': ParamValue} }
    'api.suppliers.store': { paramsTuple?: []; params?: {} }
    'api.products.store': { paramsTuple?: []; params?: {} }
    'api.product_units.store': { paramsTuple?: []; params?: {} }
    'api.warehouses.store': { paramsTuple?: []; params?: {} }
    'api.persons.store': { paramsTuple?: []; params?: {} }
    'api.divisions.store': { paramsTuple?: []; params?: {} }
    'api.locations.store': { paramsTuple?: []; params?: {} }
    'api.product_categories.store': { paramsTuple?: []; params?: {} }
    'api.product_types.store': { paramsTuple?: []; params?: {} }
    'api.calculation_templates.store': { paramsTuple?: []; params?: {} }
    'api.calculation_items.store': { paramsTuple?: []; params?: {} }
    'api.calculation_inputs.store': { paramsTuple?: []; params?: {} }
    'api.warehouse_zones.store': { paramsTuple?: []; params?: {} }
    'api.warehouse_zone_api.upload_rack_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_locations.store': { paramsTuple?: []; params?: {} }
    'api.interWarehouseTransfer': { paramsTuple?: []; params?: {} }
    'api.stock_movements.store': { paramsTuple?: []; params?: {} }
    'api.component_stock_api.store_inbound_item': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.storage_sessions.store': { paramsTuple?: []; params?: {} }
    'api.storageSessions.storeItem': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.storageSessions.submit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_bundle_api.store': { paramsTuple: [ParamValue]; params: {'itemId': ParamValue} }
    'api.stock_bundle_api.split': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.inbounds.store': { paramsTuple?: []; params?: {} }
    'api.outbounds.store': { paramsTuple?: []; params?: {} }
    'api.outbounds.storeItem': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.scanUnit': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.outbounds.submit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stocks.store': { paramsTuple?: []; params?: {} }
    'api.images.store': { paramsTuple?: []; params?: {} }
    'api.purchase_details.store': { paramsTuple?: []; params?: {} }
    'api.markingCodeStore': { paramsTuple?: []; params?: {} }
    'api.purchase_requests.store': { paramsTuple?: []; params?: {} }
    'api.purchase-requests..save': { paramsTuple?: []; params?: {} }
    'api.purchase-requests..approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchases..save': { paramsTuple?: []; params?: {} }
    'api..syncPurInvoiceDetail': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoices.store': { paramsTuple?: []; params?: {} }
    'api..save': { paramsTuple?: []; params?: {} }
    'api.purchase_invoice_details.store': { paramsTuple?: []; params?: {} }
    'api.purchase-invoice-details..save': { paramsTuple?: []; params?: {} }
    'api.purchase-invoice-details..syncPurDetail': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase-payments.save': { paramsTuple?: []; params?: {} }
    'api.purchase_payments.store': { paramsTuple?: []; params?: {} }
    'api.warehouses..createZone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..uploadFloorPlan': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'floorNumber': ParamValue} }
  }
  PUT: {
    'master.locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_results.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchase_tracking.update_movement': { paramsTuple?: []; params?: {} }
    'api.measurement_references.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.update_additional_info': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.update_item': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.ai_purchases.save_item_measurement': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.ai_purchases.update_payment': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'paymentId': ParamValue} }
    'api.suppliers.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.products.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_units.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.persons.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.divisions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_types.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_templates.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_items.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_inputs.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zones.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zone_api.update_rack_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_movements.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.storage_sessions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.storageSessions.updateItem': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.inbounds.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.updateItem': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.stocks.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.images.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_details.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_requests.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoices.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoice_details.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_payments.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..saveZoneLayout': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..saveLocationLayout': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..updateFloorPlan': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'floorNumber': ParamValue} }
    'x-api.outbounds.markTaken': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PATCH: {
    'master.locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_results.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.suppliers.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.products.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_units.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.persons.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.divisions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_types.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_templates.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_items.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_inputs.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zones.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_movements.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.storage_sessions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.inbounds.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stocks.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.images.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_details.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_requests.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoices.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoice_details.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_payments.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'master.locations.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.products.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_categories.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_types.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.persons.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.warehouses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.product_units.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.divisions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.suppliers.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.supplier_contacts.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_templates.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_items.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'master.calculation_operands.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calculation_results.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchases.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'purchases.detail_delete': { paramsTuple: [ParamValue]; params: {'detail_id': ParamValue} }
    'purchase_tracking.delete_movement': { paramsTuple: [ParamValue]; params: {'movementId': ParamValue} }
    'purchases_invoice.destroy': { paramsTuple: [ParamValue]; params: {'invoice_id': ParamValue} }
    'purchases_invoice.detail_delete': { paramsTuple: [ParamValue]; params: {'invoice_detail_id': ParamValue} }
    'api.measurement_references.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.measurements.delete_photo': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'api.measurements.delete_ar': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.ai_purchases.delete_attachment': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'attachmentId': ParamValue} }
    'api.ai_purchases.delete_item': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.ai_purchases.delete_payment': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'paymentId': ParamValue} }
    'api.suppliers.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.products.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_units.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.persons.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.divisions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.locations.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_categories.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.product_types.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_templates.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_items.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.calculation_inputs.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zones.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_zone_api.delete_rack_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouse_locations.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.stock_movements.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.storage_sessions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.storageSessions.deleteItem': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.inbounds.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.outbounds.deleteItem': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'itemId': ParamValue} }
    'api.outbounds.deleteUnit': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'unitId': ParamValue} }
    'api.stocks.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.images.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_details.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.markingCodeDestroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_requests.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoices.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_invoice_details.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.purchase_payments.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'api.warehouses..deleteFloorPlan': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'floorNumber': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}