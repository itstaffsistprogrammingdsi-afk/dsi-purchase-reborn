import { Col, Row, Typography } from 'antd'
import { ReactNode } from 'react'

const { Text, Title } = Typography

type Props = {
  title: string
  subtitle?: string
  extra?: ReactNode
}

export function PageTitle({ title, subtitle, extra }: Props) {
  return (
    <>
      <Row
        align="middle"
        justify="space-between"
        gutter={[16, 16]}
        style={{ marginBottom: '1rem' }}
      >
        <Col>
          <Title level={3} style={{ margin: 0 }}>
            {title}
          </Title>
          {subtitle && <Text type="secondary">{subtitle}</Text>}
        </Col>
        <Col>{extra}</Col>
      </Row>
    </>
  )
}
