import '@adonisjs/inertia/types'

import type React from 'react'
import type { Prettify } from '@adonisjs/core/types/common'

type ExtractProps<T> =
  T extends React.FC<infer Props>
    ? Prettify<Omit<Props, 'children'>>
    : T extends React.Component<infer Props>
      ? Prettify<Omit<Props, 'children'>>
      : never

declare module '@adonisjs/inertia/types' {
  export interface InertiaPages {
    'auth/login': ExtractProps<(typeof import('../../inertia/pages/auth/login.tsx'))['default']>
    'calculation-detail/index': ExtractProps<(typeof import('../../inertia/pages/calculation-detail/index.tsx'))['default']>
    'component-stock/index': ExtractProps<(typeof import('../../inertia/pages/component-stock/index.tsx'))['default']>
    'dashboard/dashboard': ExtractProps<(typeof import('../../inertia/pages/dashboard/dashboard.tsx'))['default']>
    'docs/main_flow.page': ExtractProps<(typeof import('../../inertia/pages/docs/main_flow.page.tsx'))['default']>
    'errors/not_found': ExtractProps<(typeof import('../../inertia/pages/errors/not_found.tsx'))['default']>
    'errors/server_error': ExtractProps<(typeof import('../../inertia/pages/errors/server_error.tsx'))['default']>
    'home': ExtractProps<(typeof import('../../inertia/pages/home.tsx'))['default']>
    'inbound/index': ExtractProps<(typeof import('../../inertia/pages/inbound/index.tsx'))['default']>
    'inbound/stock-units': ExtractProps<(typeof import('../../inertia/pages/inbound/stock-units.tsx'))['default']>
    'layout/app.layout': ExtractProps<(typeof import('../../inertia/pages/layout/app.layout.tsx'))['default']>
    'layout/blank.layout': ExtractProps<(typeof import('../../inertia/pages/layout/blank.layout.tsx'))['default']>
    'layout/purchase.layout': ExtractProps<(typeof import('../../inertia/pages/layout/purchase.layout.tsx'))['default']>
    'marking-code/index': ExtractProps<(typeof import('../../inertia/pages/marking-code/index.tsx'))['default']>
    'master/calculation-items/index': ExtractProps<(typeof import('../../inertia/pages/master/calculation-items/index.tsx'))['default']>
    'master/calculation-operands/index': ExtractProps<(typeof import('../../inertia/pages/master/calculation-operands/index.tsx'))['default']>
    'master/calculation-results/index': ExtractProps<(typeof import('../../inertia/pages/master/calculation-results/index.tsx'))['default']>
    'master/calculation-templates/index': ExtractProps<(typeof import('../../inertia/pages/master/calculation-templates/index.tsx'))['default']>
    'master/division/index': ExtractProps<(typeof import('../../inertia/pages/master/division/index.tsx'))['default']>
    'master/location/index': ExtractProps<(typeof import('../../inertia/pages/master/location/index.tsx'))['default']>
    'master/person/index': ExtractProps<(typeof import('../../inertia/pages/master/person/index.tsx'))['default']>
    'master/product-category/index': ExtractProps<(typeof import('../../inertia/pages/master/product-category/index.tsx'))['default']>
    'master/product-type/index': ExtractProps<(typeof import('../../inertia/pages/master/product-type/index.tsx'))['default']>
    'master/product/index': ExtractProps<(typeof import('../../inertia/pages/master/product/index.tsx'))['default']>
    'master/supplier-contact/index': ExtractProps<(typeof import('../../inertia/pages/master/supplier-contact/index.tsx'))['default']>
    'master/supplier/index': ExtractProps<(typeof import('../../inertia/pages/master/supplier/index.tsx'))['default']>
    'master/unit/index': ExtractProps<(typeof import('../../inertia/pages/master/unit/index.tsx'))['default']>
    'master/warehouse/index': ExtractProps<(typeof import('../../inertia/pages/master/warehouse/index.tsx'))['default']>
    'measure/index': ExtractProps<(typeof import('../../inertia/pages/measure/index.tsx'))['default']>
    'measure/references': ExtractProps<(typeof import('../../inertia/pages/measure/references.tsx'))['default']>
    'measure/show': ExtractProps<(typeof import('../../inertia/pages/measure/show.tsx'))['default']>
    'outbound/index': ExtractProps<(typeof import('../../inertia/pages/outbound/index.tsx'))['default']>
    'payments/index': ExtractProps<(typeof import('../../inertia/pages/payments/index.tsx'))['default']>
    'purchase-ai/index': ExtractProps<(typeof import('../../inertia/pages/purchase-ai/index.tsx'))['default']>
    'purchase-ai/quick': ExtractProps<(typeof import('../../inertia/pages/purchase-ai/quick.tsx'))['default']>
    'purchase-batch/index': ExtractProps<(typeof import('../../inertia/pages/purchase-batch/index.tsx'))['default']>
    'purchase-canonical/index': ExtractProps<(typeof import('../../inertia/pages/purchase-canonical/index.tsx'))['default']>
    'purchase-request/index': ExtractProps<(typeof import('../../inertia/pages/purchase-request/index.tsx'))['default']>
    'purchase-simple/form': ExtractProps<(typeof import('../../inertia/pages/purchase-simple/form.tsx'))['default']>
    'purchase-tracking/purchase-tracking': ExtractProps<(typeof import('../../inertia/pages/purchase-tracking/purchase-tracking.tsx'))['default']>
    'purchase/purchase-form': ExtractProps<(typeof import('../../inertia/pages/purchase/purchase-form.tsx'))['default']>
    'purchase/purchase-list': ExtractProps<(typeof import('../../inertia/pages/purchase/purchase-list.tsx'))['default']>
    'reporting/branch_monthly_spending': ExtractProps<(typeof import('../../inertia/pages/reporting/branch_monthly_spending.tsx'))['default']>
    'reporting/expiring_goods': ExtractProps<(typeof import('../../inertia/pages/reporting/expiring_goods.tsx'))['default']>
    'reporting/warehouse_stock_value': ExtractProps<(typeof import('../../inertia/pages/reporting/warehouse_stock_value.tsx'))['default']>
    'stock-movements/index': ExtractProps<(typeof import('../../inertia/pages/stock-movements/index.tsx'))['default']>
    'stock-storage/index': ExtractProps<(typeof import('../../inertia/pages/stock-storage/index.tsx'))['default']>
    'stock-transfer/index': ExtractProps<(typeof import('../../inertia/pages/stock-transfer/index.tsx'))['default']>
    'stock-unit/index': ExtractProps<(typeof import('../../inertia/pages/stock-unit/index.tsx'))['default']>
    'stock/index': ExtractProps<(typeof import('../../inertia/pages/stock/index.tsx'))['default']>
    'warehouse/location/index': ExtractProps<(typeof import('../../inertia/pages/warehouse/location/index.tsx'))['default']>
    'warehouse/location/show': ExtractProps<(typeof import('../../inertia/pages/warehouse/location/show.tsx'))['default']>
    'warehouse/warehouse/index': ExtractProps<(typeof import('../../inertia/pages/warehouse/warehouse/index.tsx'))['default']>
    'warehouse/warehouse/show': ExtractProps<(typeof import('../../inertia/pages/warehouse/warehouse/show.tsx'))['default']>
    'warehouse/zone/index': ExtractProps<(typeof import('../../inertia/pages/warehouse/zone/index.tsx'))['default']>
    'warehouse/zone/show': ExtractProps<(typeof import('../../inertia/pages/warehouse/zone/show.tsx'))['default']>
  }
}
