import { Select, SelectProps } from 'antd'

const options: SelectProps['options'] = [
  { label: 'IDR – Rupiah', value: 'IDR' },
  { label: 'CNY – Yuan', value: 'CNY' },
  { label: 'USD – Dolar AS', value: 'USD' },
]

export function CurrencySelect(props: SelectProps) {
  return (
    <Select
      {...props}
      showSearch={{ optionFilterProp: 'label' }}
      style={{ minWidth: '10rem' }}
      options={options}
    />
  )
}
