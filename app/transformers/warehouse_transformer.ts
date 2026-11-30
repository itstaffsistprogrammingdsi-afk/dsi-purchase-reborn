import { BaseTransformer } from '@adonisjs/core/transformers'
import Warehouse from '#models/warehouse'

export default class WarehouseTransformer extends BaseTransformer<Warehouse> {
  toObject() {
    return this.pick(this.resource, [
      'id',
      'name',
      'description',
      'code',
      'type',
      'location',
      'createdAt',
      'updatedAt',
    ])
  }
}
