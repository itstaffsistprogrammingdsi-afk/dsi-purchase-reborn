import { MainList } from './main_list'
import { BranchList } from './branch_list'
import { Space } from 'antd'
import { PageTitle } from '../common/page_title'

export function WarehousePage() {
  return (
    <>
      <PageTitle title="Denah & Lokasi Gudang" subtitle="Monitoring stok gudang per lokasi" />
      <Space style={{ width: '100%' }} vertical size={'large'}>
        <MainList />
        <BranchList />
      </Space>
    </>
  )
}
