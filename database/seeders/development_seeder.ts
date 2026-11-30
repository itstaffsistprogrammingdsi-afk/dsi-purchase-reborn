import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import Division from '#models/division'
import Inbound from '#models/inbound'
import InboundItem from '#models/inbound_item'
import Location from '#models/location'
import Outbound from '#models/outbound'
import OutboundItem from '#models/outbound_item'
import OutboundItemUnit from '#models/outbound_item_unit'
import Person from '#models/person'
import Product from '#models/product'
import ProductCategory from '#models/product_category'
import ProductType from '#models/product_type'
import Purchase from '#models/purchase'
import PurchaseDetail from '#models/purchase_detail'
import PurchaseRequest from '#models/purchase_request'
import PurchaseRequestItem from '#models/purchase_request_item'
import StockMovement from '#models/stock_movement'
import StockUnit from '#models/stock_unit'
import StorageSession from '#models/storage_session'
import StorageSessionItem from '#models/storage_session_item'
import Supplier from '#models/supplier'
import Unit from '#models/unit'
import User from '#models/user'
import Warehouse from '#models/warehouse'
import WarehouseLocation from '#models/warehouse_location'
import {
  DivisionFactory,
  ImageFactory,
  LocationFactory,
  PersonFactory,
  ProductFactory,
  ProductCategoryFactory,
  ProductTypeFactory,
  SupplierContactFactory,
  SupplierFactory,
  UnitFactory,
  WarehouseFactory,
  WarehouseLocationFactory,
  WarehouseZoneFactory,
} from '#database/factories/index'
import { StockService } from '#services/stock_service'
import { CountryISO } from '#types/country.enum'
import {
  ImageOwnerType,
  InboundSourceType,
  MovementType,
  OutboundStatus,
  PersonCategory,
  PurchaseRequestStatus,
  PurchaseType,
  StockMovementRefType,
  StockUnitStatus,
  StorageConditionStatus,
  StorageSessionStatus,
  UserRole,
  WarehouseType,
} from '#types/enum.type'

export default class DevelopmentSeeder extends BaseSeeder {
  async run() {
    const users = await this.seedUsers()
    const categories = await this.seedCategories()
    const types = await this.seedTypes()
    const units = await this.seedUnits()
    const divisions = await this.seedDivisions()
    await this.seedLocations()
    const people = await this.seedPeople()
    const suppliers = await this.seedSuppliers()
    const warehouses = await this.seedWarehouses()
    const products = await this.seedProducts({ categories, types, units })

    const purchaseRequests = await this.seedPurchaseRequests({
      users,
      divisions,
      warehouses,
      products,
    })

    await this.seedTransactionFlow({
      users,
      people,
      suppliers,
      warehouses,
      purchaseRequests,
    })
  }

  private async seedUsers() {
    const users = [
      {
        fullName: 'Super Admin',
        username: 'superadmin',
        password: 'password',
        role: UserRole.superadmin,
      },
      { fullName: 'COGS Staff', username: 'cogs', password: 'password', role: UserRole.cogs_staff },
      {
        fullName: 'Main Warehouse Staff',
        username: 'mainstaff',
        password: 'password',
        role: UserRole.main_warehouse_staff,
      },
      {
        fullName: 'Main Warehouse Supervisor',
        username: 'mainspv',
        password: 'password',
        role: UserRole.main_warehouse_supervisor,
      },
      {
        fullName: 'Branch Warehouse Staff',
        username: 'branchstaff',
        password: 'password',
        role: UserRole.branch_warehouse_staff,
      },
      {
        fullName: 'Procurement',
        username: 'procurement',
        password: 'password',
        role: UserRole.procurement,
      },
    ]

    for (const payload of users) {
      const existing = await User.findBy('username', payload.username)
      if (existing) {
        await existing.merge(payload).save()
      } else {
        await User.create(payload)
      }
    }

    return User.all()
  }

  private async seedCategories() {
    if (await ProductCategory.first()) {
      return ProductCategory.all()
    }

    return ProductCategoryFactory.createMany(8)
  }

  private async seedTypes() {
    if (await ProductType.first()) {
      return ProductType.all()
    }

    return ProductTypeFactory.createMany(8)
  }

  private async seedUnits() {
    if (await Unit.first()) {
      return Unit.all()
    }

    return UnitFactory.createMany(6)
  }

  private async seedDivisions() {
    if (await Division.first()) {
      return Division.all()
    }

    return DivisionFactory.createMany(5)
  }

  private async seedLocations() {
    if (await Location.first()) {
      return Location.all()
    }

    return LocationFactory.createMany(6)
  }

  private async seedPeople() {
    if (await Person.first()) {
      return Person.all()
    }

    const people = await PersonFactory.createMany(6)

    await people[0].merge({ category: PersonCategory.forwarder }).save()
    await people[1].merge({ category: PersonCategory.forwarder }).save()
    await people[2].merge({ category: PersonCategory.goods_pic }).save()
    await people[3].merge({ category: PersonCategory.goods_pic }).save()

    return Person.all()
  }

  private async seedSuppliers() {
    if (await Supplier.first()) {
      return Supplier.query().preload('contacts')
    }

    const suppliers = await SupplierFactory.createMany(8)

    for (const supplier of suppliers) {
      const contactCount = this.randomInt(1, 3)

      for (let i = 0; i < contactCount; i++) {
        await SupplierContactFactory.merge({ supplierId: supplier.id }).create()
      }
    }

    return Supplier.query().preload('contacts')
  }

  private async seedWarehouses() {
    if (await Warehouse.first()) {
      return Warehouse.all()
    }

    const warehouses = [
      await WarehouseFactory.merge({
        name: 'Main Warehouse Jakarta',
        code: 'WH-MAIN-JKT',
        type: WarehouseType.main,
        location: 'Jakarta',
      }).create(),
      await WarehouseFactory.merge({
        name: 'Branch Warehouse Surabaya',
        code: 'WH-BR-SBY',
        type: WarehouseType.branch,
        location: 'Surabaya',
      }).create(),
      await WarehouseFactory.merge({
        name: 'Branch Warehouse Bandung',
        code: 'WH-BR-BDG',
        type: WarehouseType.branch,
        location: 'Bandung',
      }).create(),
    ]

    for (const warehouse of warehouses) {
      const zones = [
        await WarehouseZoneFactory.merge({
          warehouseId: warehouse.id,
          type: 'inbound',
          floorNumber: 1,
        }).create(),
        await WarehouseZoneFactory.merge({
          warehouseId: warehouse.id,
          type: 'rack',
          floorNumber: 1,
        }).create(),
        await WarehouseZoneFactory.merge({
          warehouseId: warehouse.id,
          type: 'outbound',
          floorNumber: 1,
        }).create(),
      ]

      for (const zone of zones) {
        const locationCount = zone.type === 'rack' ? 6 : 2

        for (let i = 0; i < locationCount; i++) {
          await WarehouseLocationFactory.merge({ zoneId: zone.id }).create()
        }
      }
    }

    return Warehouse.all()
  }

  private async seedProducts({
    categories,
    types,
    units,
  }: {
    categories: ProductCategory[]
    types: ProductType[]
    units: Unit[]
  }) {
    if (await Product.first()) {
      return Product.query().preload('category').preload('type').preload('unit')
    }

    const products: Product[] = []

    for (let index = 0; index < 30; index++) {
      const product = await ProductFactory.merge({
        categoryId: this.pickRandom(categories).id,
        typeId: this.pickRandom(types).id,
        unitId: this.pickRandom(units).id,
      }).create()

      await ImageFactory.apply('primary')
        .merge({
          ownerId: product.id,
          ownerType: ImageOwnerType.product,
          isPrimary: true,
        })
        .create()

      products.push(product)
    }

    return products
  }

  private async seedPurchaseRequests({
    users,
    divisions,
    warehouses,
    products,
  }: {
    users: User[]
    divisions: Division[]
    warehouses: Warehouse[]
    products: Product[]
  }) {
    if (await PurchaseRequest.first()) {
      return PurchaseRequest.query().preload('items')
    }

    const branchStaff = users.find((user) => user.role === UserRole.branch_warehouse_staff)
    const supervisor = users.find((user) => user.role === UserRole.main_warehouse_supervisor)
    const mainWarehouse = warehouses.find((warehouse) => warehouse.type === WarehouseType.main)
    const branchWarehouses = warehouses.filter(
      (warehouse) => warehouse.type === WarehouseType.branch
    )

    if (!branchStaff || !supervisor || !mainWarehouse || branchWarehouses.length === 0) {
      return []
    }

    const requestStatuses: PurchaseRequestStatus[] = [
      PurchaseRequestStatus.draft,
      PurchaseRequestStatus.submitted,
      PurchaseRequestStatus.approved,
      PurchaseRequestStatus.approved,
    ]

    for (let index = 0; index < 10; index++) {
      const requestedAt = DateTime.now().minus({ days: index + 1 })
      const status = requestStatuses[index % requestStatuses.length]
      const purchaseRequest = await PurchaseRequest.create({
        requestNumber: `PR-${String(index + 1).padStart(4, '0')}`,
        requesterWarehouseId: this.pickRandom(branchWarehouses).id,
        sourceWarehouseId: mainWarehouse.id,
        requesterDivisionId: this.pickRandom(divisions).id,
        status,
        requestedBy: branchStaff.id,
        approvedBy:
          status === PurchaseRequestStatus.draft || status === PurchaseRequestStatus.submitted
            ? null
            : supervisor.id,
        requestedAt,
        approvedAt:
          status === PurchaseRequestStatus.draft || status === PurchaseRequestStatus.submitted
            ? null
            : requestedAt.plus({ hours: 6 }),
        notes: `Development dummy request ${index + 1}`,
      })

      const isApprovedRequest = status === PurchaseRequestStatus.approved
      const itemCount = isApprovedRequest ? this.randomInt(8, 10) : this.randomInt(2, 3)

      for (let itemIndex = 0; itemIndex < itemCount; itemIndex++) {
        const requestedQty = isApprovedRequest ? this.randomInt(20, 30) : this.randomInt(5, 12)
        const approvedQty =
          status === PurchaseRequestStatus.draft || status === PurchaseRequestStatus.submitted
            ? 0
            : requestedQty

        await PurchaseRequestItem.create({
          purchaseRequestId: purchaseRequest.id,
          productId: this.pickRandom(products).id,
          requestedQty,
          approvedQty,
          fulfilledQty: 0,
          notes: `Dummy request item ${itemIndex + 1}`,
        })
      }
    }

    return PurchaseRequest.query().preload('items')
  }

  private async seedTransactionFlow({
    users,
    people,
    suppliers,
    warehouses,
    purchaseRequests,
  }: {
    users: User[]
    people: Person[]
    suppliers: Supplier[]
    warehouses: Warehouse[]
    purchaseRequests: PurchaseRequest[]
  }) {
    const existingFlow = await Purchase.query().where('batchNumber', 'like', 'DEVFLOW-%').first()
    if (existingFlow) {
      return
    }

    const mainWarehouse = warehouses.find((warehouse) => warehouse.type === WarehouseType.main)
    const warehouseStaff =
      users.find((user) => user.role === UserRole.main_warehouse_staff) ?? users[0] ?? null
    const supervisor =
      users.find((user) => user.role === UserRole.main_warehouse_supervisor) ?? warehouseStaff
    const procurement = users.find((user) => user.role === UserRole.procurement) ?? warehouseStaff
    const forwarder =
      people.find((person) => person.category === PersonCategory.forwarder) ?? people[0] ?? null
    const goodsPic =
      people.find((person) => person.category === PersonCategory.goods_pic) ?? people[0] ?? null
    const supplier = suppliers[0] ?? null

    if (
      !mainWarehouse ||
      !warehouseStaff ||
      !supervisor ||
      !procurement ||
      !forwarder ||
      !goodsPic ||
      !supplier
    ) {
      return
    }

    const rackLocations = await WarehouseLocation.query()
      .whereHas('zone', (zoneQuery) => {
        zoneQuery.where('warehouseId', mainWarehouse.id).where('type', 'rack')
      })
      .orderBy('code', 'asc')

    if (!rackLocations.length) {
      return
    }

    const approvedRequests = purchaseRequests.filter(
      (request) => request.status === PurchaseRequestStatus.approved
    )

    if (!approvedRequests.length) {
      return
    }

    await db.transaction(async (trx) => {
      let purchaseSequence = 1
      let inboundSequence = 1
      let storageSequence = 1
      let outboundSequence = 1

      for (const [requestIndex, seededRequest] of approvedRequests.entries()) {
        const purchaseRequest = await PurchaseRequest.query({ client: trx })
          .where('id', seededRequest.id)
          .firstOrFail()

        const requestItems = await PurchaseRequestItem.query({ client: trx })
          .where('purchaseRequestId', purchaseRequest.id)
          .orderBy('createdAt', 'asc')

        if (!requestItems.length) {
          continue
        }

        const purchaseDate = DateTime.now().minus({ days: 14 - requestIndex })
        const sequenceCode = String(purchaseSequence).padStart(4, '0')

        const purchase = await Purchase.create(
          {
            purchaseNumber: `DEV-PUR-${sequenceCode}`,
            batchNumber: `DEVFLOW-${sequenceCode}`,
            purchaseType: PurchaseType.local,
            country: CountryISO.IDN,
            exchangeRate: 1,
            targetCbm: 0,
            grandTotalCbm: 0,
          },
          { client: trx }
        )
        purchaseSequence++

        const detailUnits = new Map<string, StockUnit[]>()
        let purchaseGrandTotalCbm = 0

        for (const [itemIndex, requestItem] of requestItems.entries()) {
          const qty =
            Number(requestItem.approvedQty) > 0
              ? Number(requestItem.approvedQty)
              : Number(requestItem.requestedQty)
          const unitPrice = this.randomInt(50_000, 200_000)
          const totalUnitPrice = unitPrice * qty
          const totalPrice = totalUnitPrice
          const cbmPerUnit = 0.02 + itemIndex * 0.005
          const totalCbm = Number((cbmPerUnit * qty).toFixed(3))

          const purchaseDetail = await PurchaseDetail.create(
            {
              purchaseId: purchase.id,
              purchaseDetailNumber: itemIndex + 1,
              invoiceNumber: `DEV-INV-${sequenceCode}`,
              paymentNumber: `DEV-PAY-${sequenceCode}`,
              productId: requestItem.productId,
              responsiblePersonId: goodsPic.id,
              targetWarehouseId: purchaseRequest.requesterWarehouseId,
              targetDivisionId: purchaseRequest.requesterDivisionId,
              qty,
              pricePerUnit: unitPrice,
              totalUnitPrice,
              discount: 0,
              shippingCost: 0,
              totalPrice,
              forwarderId: forwarder.id,
              supplierId: supplier.id,
              currency: 'IDR',
              code: `DEV-${purchase.batchNumber}-${String(itemIndex + 1).padStart(2, '0')}`,
              cbmPerUnit,
              totalCbm,
              exchangeRate: 1,
            },
            { client: trx }
          )

          requestItem.useTransaction(trx)
          requestItem.fullfilledByPurchaseDetailId = purchaseDetail.id
          requestItem.fulfilledQty = 0
          await requestItem.save()

          purchaseGrandTotalCbm += totalCbm

          const inbound = await Inbound.create(
            {
              inboundNumber: `DEV-IN-${String(inboundSequence).padStart(4, '0')}`,
              warehouseId: mainWarehouse.id,
              sourceType: InboundSourceType.purchase,
              sourceId: purchase.id,
              receivedBy: warehouseStaff.id,
              receivedAt: purchaseDate.plus({ days: 1, hours: itemIndex + 1 }),
              notes: `Development inbound for ${purchase.batchNumber}`,
            },
            { client: trx }
          )
          inboundSequence++

          const inboundItem = await InboundItem.create(
            {
              inboundId: inbound.id,
              purchaseDetailId: purchaseDetail.id,
              expectedQty: String(qty),
              receivedQty: String(qty),
              notes: `Development inbound item ${itemIndex + 1}`,
            },
            { client: trx }
          )

          const units: StockUnit[] = []

          for (let pieceNo = 1; pieceNo <= qty; pieceNo++) {
            const stockUnit = await StockUnit.create(
              {
                inboundItemId: inboundItem.id,
                purchaseDetailId: purchaseDetail.id,
                productId: requestItem.productId,
                warehouseId: mainWarehouse.id,
                warehouseLocationId: null,
                pieceNo,
                qrValue: `${purchaseDetail.code}-${String(pieceNo).padStart(3, '0')}`,
                conditionStatus: null,
                conditionNotes: null,
                status: StockUnitStatus.issued,
                storedAt: null,
                expiredDate: null,
                storedBy: null,
              },
              { client: trx }
            )

            units.push(stockUnit)
          }

          detailUnits.set(requestItem.id, units)

          const targetLocation = rackLocations[(requestIndex + itemIndex) % rackLocations.length]
          const storageSession = await StorageSession.create(
            {
              sessionNumber: `DEV-STR-${String(storageSequence).padStart(4, '0')}`,
              warehouseId: mainWarehouse.id,
              warehouseLocationId: targetLocation.id,
              conditionStatus: StorageConditionStatus.good,
              status: StorageSessionStatus.submitted,
              notes: `Development storage for ${purchaseDetail.code}`,
              expiredDate: purchaseDate.plus({ months: 18 }),
              startedBy: warehouseStaff.id,
              startedAt: purchaseDate.plus({ days: 2, hours: itemIndex + 1 }),
              submittedBy: warehouseStaff.id,
              submittedAt: purchaseDate.plus({ days: 2, hours: itemIndex + 2 }),
            },
            { client: trx }
          )
          storageSequence++

          for (const stockUnit of units) {
            await StorageSessionItem.create(
              {
                storageSessionId: storageSession.id,
                stockUnitId: stockUnit.id,
                productId: stockUnit.productId,
                purchaseDetailId: stockUnit.purchaseDetailId,
                qrValue: stockUnit.qrValue,
                conditionNotes: null,
              },
              { client: trx }
            )
          }

          await StockMovement.create(
            {
              productId: requestItem.productId,
              warehouseId: mainWarehouse.id,
              quantity: String(units.length),
              movementType: MovementType.purchase_in,
              referenceType: StockMovementRefType.storage_session,
              referenceId: storageSession.id,
              toLocationId: targetLocation.id,
              createdBy: warehouseStaff.id,
            },
            { client: trx }
          )

          for (const stockUnit of units) {
            stockUnit.useTransaction(trx)
            stockUnit.merge({
              warehouseLocationId: targetLocation.id,
              conditionStatus: StorageConditionStatus.good,
              status: StockUnitStatus.stored,
              storedAt: storageSession.submittedAt,
              expiredDate: storageSession.expiredDate,
              storedBy: warehouseStaff.id,
            })
            await stockUnit.save()
          }

          await StockService.syncLocationStock({
            trx,
            locationId: targetLocation.id,
            productId: requestItem.productId,
            warehouseId: mainWarehouse.id,
          })
        }

        purchase.useTransaction(trx)
        purchase.grandTotalCbm = Number(purchaseGrandTotalCbm.toFixed(3))
        await purchase.save()

        const shouldCreateOutbound = requestIndex % 2 === 0

        if (!shouldCreateOutbound) {
          purchaseRequest.useTransaction(trx)
          purchaseRequest.status = PurchaseRequestStatus.approved
          purchaseRequest.approvedBy = purchaseRequest.approvedBy ?? supervisor.id
          purchaseRequest.approvedAt = purchaseRequest.approvedAt ?? purchaseDate
          await purchaseRequest.save()
          continue
        }

        const outbound = await Outbound.create(
          {
            outboundNumber: `DEV-OUT-${String(outboundSequence).padStart(4, '0')}`,
            sourceWarehouseId: mainWarehouse.id,
            destinationWarehouseId: purchaseRequest.requesterWarehouseId,
            purchaseRequestId: purchaseRequest.id,
            status: OutboundStatus.submitted,
            notes: `Development outbound for ${purchaseRequest.requestNumber}`,
            createdBy: procurement.id,
            shippedBy: warehouseStaff.id,
            shippedAt: purchaseDate.plus({ days: 4 }),
          },
          { client: trx }
        )
        outboundSequence++

        const outboundMovementGroups = new Map<
          string,
          { productId: string; locationId: string; quantity: number }
        >()

        for (const requestItem of requestItems) {
          const units = detailUnits.get(requestItem.id) ?? []
          const requestedQty =
            Number(requestItem.approvedQty) > 0
              ? Number(requestItem.approvedQty)
              : Number(requestItem.requestedQty)
          const shippedUnitCount = Math.min(
            units.length,
            Math.max(1, Math.floor(units.length * 0.55))
          )
          const shippedUnits = units.slice(0, shippedUnitCount)

          const outboundItem = await OutboundItem.create(
            {
              outboundId: outbound.id,
              productId: requestItem.productId,
              purchaseRequestItemId: requestItem.id,
              requestedQtySnapshot: String(requestedQty),
              plannedQty: String(requestedQty),
              shippedQty: String(shippedUnits.length),
              varianceReason: `Partial development shipment for ${purchaseRequest.requestNumber}`,
              notes: requestItem.notes,
            },
            { client: trx }
          )

          for (const stockUnit of shippedUnits) {
            if (!stockUnit.warehouseLocationId) {
              continue
            }

            const locationId = stockUnit.warehouseLocationId

            stockUnit.useTransaction(trx)
            stockUnit.status = StockUnitStatus.allocated
            await stockUnit.save()

            await OutboundItemUnit.create(
              {
                outboundItemId: outboundItem.id,
                stockUnitId: stockUnit.id,
                warehouseLocationId: locationId,
                qrValue: stockUnit.qrValue,
              },
              { client: trx }
            )

            const groupKey = `${requestItem.productId}:${locationId}`
            const currentGroup = outboundMovementGroups.get(groupKey)

            if (currentGroup) {
              currentGroup.quantity += 1
            } else {
              outboundMovementGroups.set(groupKey, {
                productId: requestItem.productId,
                locationId,
                quantity: 1,
              })
            }
          }
        }

        for (const requestItem of requestItems) {
          const units = detailUnits.get(requestItem.id) ?? []
          const shippedUnitCount = Math.min(
            units.length,
            Math.max(1, Math.floor(units.length * 0.55))
          )
          const usedLocations = [
            ...new Set(
              units
                .slice(0, shippedUnitCount)
                .map((unit) => unit.warehouseLocationId)
                .filter((locationId): locationId is string => Boolean(locationId))
            ),
          ]

          for (const locationId of usedLocations) {
            await StockService.syncLocationStock({
              trx,
              locationId,
              productId: requestItem.productId,
              warehouseId: mainWarehouse.id,
            })
          }
        }

        for (const requestItem of requestItems) {
          const units = detailUnits.get(requestItem.id) ?? []
          const shippedUnitCount = Math.min(
            units.length,
            Math.max(1, Math.floor(units.length * 0.55))
          )
          const shippedUnits = units.slice(0, shippedUnitCount)

          for (const stockUnit of shippedUnits) {
            stockUnit.useTransaction(trx)
            stockUnit.merge({
              status: StockUnitStatus.shipped,
              warehouseLocationId: null,
            })
            await stockUnit.save()
          }

          requestItem.useTransaction(trx)
          requestItem.fulfilledQty = shippedUnits.length
          await requestItem.save()
        }

        for (const group of outboundMovementGroups.values()) {
          await StockMovement.create(
            {
              productId: group.productId,
              warehouseId: mainWarehouse.id,
              quantity: String(group.quantity),
              movementType: MovementType.transfer_out,
              referenceType: StockMovementRefType.outbound,
              referenceId: outbound.id,
              fromLocationId: group.locationId,
              createdBy: warehouseStaff.id,
            },
            { client: trx }
          )

          await StockService.syncLocationStock({
            trx,
            locationId: group.locationId,
            productId: group.productId,
            warehouseId: mainWarehouse.id,
          })
        }

        purchaseRequest.useTransaction(trx)
        purchaseRequest.status = PurchaseRequestStatus.approved
        purchaseRequest.approvedBy = purchaseRequest.approvedBy ?? supervisor.id
        purchaseRequest.approvedAt = purchaseRequest.approvedAt ?? purchaseDate
        await purchaseRequest.save()
      }
    })
  }

  private pickRandom<T>(items: T[]) {
    return items[Math.floor(Math.random() * items.length)]
  }

  private randomInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min
  }
}
