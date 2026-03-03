import React, { useEffect, useState } from 'react'
import {
  Card,
  Row,
  Col,
  Table,
  Tag,
  Statistic,
  Select,
  Divider,
  Progress,
  Space,
  Typography,
  Badge,
  DatePicker
} from 'antd'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts'
import dayjs from 'dayjs'
import { useDispatch, useSelector } from 'react-redux'
import { fetchInventory } from '../store/slice/inventorySlice'
import Search from 'antd/es/transfer/search'
const { Title, Text } = Typography
const { Option } = Select
const { RangePicker } = DatePicker
const StockAnalytics = () => {
  const [selectedCategory, setSelectedCategory] = useState('all')
  const dispatch = useDispatch()
  const [dateRange, setDateRange] = useState([dayjs().startOf('month'), dayjs().endOf('month')])
  const { list, loading } = useSelector((state) => state.inventory)
  const [searchText, setSearchText] = useState('')

  const inventoryData = list?.data || []
  const summary = list || {}

  console.log('inventoryData', inventoryData)
  const handleFetchInventory = () => {
    const [start, end] = dateRange
    dispatch(
      fetchInventory({
        start_date: start.format('YYYY-MM-DD'),
        end_date: end.format('YYYY-MM-DD')
      })
    )
  }
  useEffect(() => {
    handleFetchInventory() // ✅ Load data on first render + on date change
  }, [dispatch, dateRange]) // ✅ Re-run when dateRange changes

  const categories = ['all', ...new Set(inventoryData.map((item) => item.category_name))]

  const filteredData = inventoryData.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category_name === selectedCategory
    const matchesSearch = item.item_name.toLowerCase().includes(searchText.toLowerCase())
    return matchesCategory && matchesSearch
  })

  // Calculate totals
  const totalItems = summary.total_items ?? 0
  const totalSold = summary.total_sold_qty ?? 0
  const totalSales = summary.total_sales_amount ?? 0
  const totalMRP = summary.total_mrp_amount ?? 0
  const totalProfit = summary.total_profit_amount ?? 0
  const totalValue = summary.total_value ?? 0
  const deadStock = inventoryData.filter((item) => item.total_sold_qty === 0).length

  // Category-wise summary
  const categorySummary = categories.slice(1).map((cat) => {
    const items = inventoryData.filter((item) => item.category_name === cat)

    return {
      category: cat,
      totalStock: items.reduce((sum, item) => sum + (item.stock_quantity ?? 0), 0),
      totalSold: items.reduce((sum, item) => sum + (item.total_sold_qty ?? 0), 0),
      totalSales: items.reduce((sum, item) => sum + (item.total_sales_amount ?? 0), 0),
      totalValue: items.reduce((sum, item) => sum + (item.value ?? 0), 0)
    }
  })

  // Profit contribution data
  const profitData = inventoryData
    .filter((item) => (item.profit_amount ?? 0) > 0)
    .map((item) => ({
      name: item.item_name, // display item name
      profit: item.profit_amount // use correct field
    }))

  const COLORS = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2']

  // Top selling products
  // Top selling by total sold quantity
  const topSelling = [...inventoryData]
    .sort((a, b) => b.total_sold_qty - a.total_sold_qty)
    .slice(0, 3)

  // Highest profit
  const highestProfit = [...inventoryData].sort((a, b) => b.profit_amount - a.profit_amount)[0]

  // Stock comparison data
  const stockComparisonData = inventoryData.map((item) => ({
    name: item.item_name,
    stock: item.stock_quantity,
    sold: item.total_sold_qty
  }))

  const columns = [
    {
      title: 'Product Name',
      dataIndex: 'item_name',
      key: 'item_name',
      width: 180,
      fixed: 'left',
      render: (text) => <Text strong>{text}</Text>
    },
    {
      title: 'Category',
      dataIndex: 'category_name',
      key: 'category_name',
      width: 130,
      filters: categories.slice(1).map((cat) => ({ text: cat, value: cat })),
      onFilter: (value, record) => record.category === value
    },
    {
      title: 'Stock',
      dataIndex: 'stock_quantity',
      key: 'stock_quantity',
      align: 'right',
      width: 100,
      sorter: (a, b) => a.stock - b.stock,
      render: (value) => <Tag color="blue">{value}</Tag>
    },
    {
      title: 'Sold',
      dataIndex: 'total_sold_qty',
      key: 'total_sold_qty',
      align: 'right',
      width: 100,
      sorter: (a, b) => a.sold - b.sold,
      render: (value) => <Tag color={value > 0 ? 'green' : 'red'}>{value}</Tag>
    },
    {
      title: 'Mrp Amt',
      dataIndex: 'total_mrp_amount',
      key: 'total_mrp_amount',
      align: 'right',
      width: 120,
      sorter: (a, b) => a.sales - b.sales,
      render: (value) => `₹ ${(value ?? 0).toLocaleString()}`
    },
    {
      title: 'Sales Amt',
      dataIndex: 'total_sales_amount',
      key: 'total_sales_amount',
      align: 'right',
      width: 120,
      sorter: (a, b) => a.sales - b.sales,
      render: (value) => `₹ ${(value ?? 0).toLocaleString()}`
    },
    {
      title: 'Profit',
      dataIndex: 'profit_amount',
      key: 'profit_amount',
      align: 'right',
      width: 100,
      sorter: (a, b) => a.profit - b.profit,
      render: (value) => <Text type={value > 0 ? 'success' : 'secondary'}>₹ {value}</Text>
    },
    {
      title: 'Stock Value',
      dataIndex: 'value',
      key: 'value',
      align: 'right',
      width: 130,
      sorter: (a, b) => a.value - b.value,
      render: (value) => <Text strong>₹ {value.toLocaleString()}</Text>
    },
    {
      title: 'Status',
      key: 'status',
      width: 120,
      align: 'center',
      fixed: 'right',
      render: (_, record) => {
        const sold = record?.total_sold_qty ?? 0

        return sold === 0 ? (
          <Tag color="orange">
            <Badge status="warning" text="No Sales" />
          </Tag>
        ) : (
          <Tag color="green">
            <Badge status="success" text="Active" />
          </Tag>
        )
      }
    }
  ]

  return (
    <div style={{ padding: '24px', background: '#f0f2f5', minHeight: '100vh' }}>
      <Title level={2} style={{ marginBottom: 8 }}>
        Stock Report Analytics
      </Title>
      <Text type="secondary" style={{ fontSize: 16 }}>
        December 2025 - Performance Overview
      </Text>
      <RangePicker
        value={dateRange}
        onChange={(dates) => {
          if (dates) {
            setDateRange(dates)
            // ✅ Optional: trigger fetch immediately on date selection
            const [start, end] = dates
            dispatch(
              fetchInventory({
                start_date: start.format('YYYY-MM-DD'),
                end_date: end.format('YYYY-MM-DD')
              })
            )
          }
        }}
        style={{ width: 260 }}
      />
      <Divider />

      {/* Summary Statistics */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={4}>
          <Card>
            <Statistic title="Total Items" value={totalItems} valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={4}>
          <Card>
            <Statistic title="Quantity Sold" value={totalSold} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={4}>
          <Card>
            <Statistic
              title="Sales Amount"
              value={totalSales}
              prefix="₹"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={4}>
          <Card>
            <Statistic
              title="MRP Amount"
              value={totalMRP}
              prefix="₹"
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={4}>
          <Card>
            <Statistic
              title="Total Profit"
              value={totalProfit}
              prefix="₹"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={4}>
          <Card>
            <Statistic
              title="Stock Value"
              value={(totalValue / 1000).toFixed(1)}
              suffix="K"
              prefix="₹"
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card
            title="Category-wise Sales"
            extra={<Tag color="blue">Total: ₹{totalSales.toLocaleString()}</Tag>}
          >
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categorySummary}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="totalSales"
                  nameKey="category"
                  label={({ name, value }) => `${name}: ₹${value.toLocaleString()}`}
                >
                  {categorySummary.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />

                <Tooltip formatter={(value) => `₹${value}`} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Profit Contribution">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={profitData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                <Legend />
                <Bar dataKey="profit" fill="#52c41a" name="Profit" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Stock vs Sales Comparison */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={16}>
          <Card title="Stock vs Sales Comparison">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stockComparisonData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-15} textAnchor="end" height={80} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="stock" fill="#1890ff" name="Stock" />
                <Bar dataKey="sold" fill="#52c41a" name="Sold" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="Key Insights">
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <Text type="success" strong>
                  Top Selling
                </Text>
                <div style={{ marginTop: 8 }}>
                  <Text strong>{topSelling[0]?.item_name ?? 'N/A'}</Text>
                  <br />
                  <Text type="secondary">{topSelling[0]?.total_sold_qty ?? 0} units sold</Text>
                </div>
              </div>

              <div>
                <Text type="success" strong>
                  Highest Profit
                </Text>
                <div style={{ marginTop: 8 }}>
                  <Text strong>{highestProfit?.item_name ?? 'N/A'}</Text>
                  <br />
                  <Text type="secondary">₹{highestProfit?.profit_amount ?? 0} profit</Text>
                </div>
              </div>

              <div>
                <Text type="warning" strong>
                  Action Needed
                </Text>
                <div style={{ marginTop: 8 }}>
                  <Text strong>{deadStock} Dead Items</Text>
                  <br />
                  <Text type="secondary">Zero movement</Text>
                </div>
              </div>

              <div>
                <Text strong>High Value Stock</Text>
                <div style={{ marginTop: 8 }}>
                  <Text strong>Bed Covers</Text>
                  <br />
                  <Text type="secondary">Highest category value</Text>
                </div>
              </div>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Dead Stock Alert */}
      <Card
        title={
          <Space>
            <Badge status="warning" />
            <span>{deadStock} Items - Zero sales in selected period</span>
          </Space>
        }
        style={{ marginBottom: 24, borderLeft: '4px solid #faad14' }}
      >
        <Text type="secondary">
          Consider a discount campaign to clear stock. Items with zero movement affect cash flow.
        </Text>
      </Card>

      {/* Detailed Table */}
      <Card
        title="Detailed Product Analytics"
        extra={
          <>
            <div style={{ display: 'flex', gap: 20 }}>
              <Search
                placeholder="Search by Product name"
                allowClear
                onChange={(e) => setSearchText(e.target.value)}
                style={{ width: 200 }}
              />
              <Select
                value={selectedCategory}
                onChange={setSelectedCategory}
                style={{ width: 450 }}
              >
                {categories.map((cat) => (
                  <Option key={cat} value={cat}>
                    {cat === 'all' ? 'All Categories' : cat}
                  </Option>
                ))}
              </Select>
            </div>
          </>
        }
      >
        <Table
          columns={columns}
          dataSource={filteredData}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} items`
          }}
          scroll={{ x: 1000 }}
          bordered
        />
      </Card>

      {/* Category Summary Cards */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        {categorySummary.map((cat, index) => (
          <Col xs={24} sm={12} lg={6} key={cat.category}>
            <Card
              title={cat.category}
              bordered={false}
              style={{
                borderTop: `4px solid ${COLORS[index % COLORS.length]}`,
                background: '#fafafa'
              }}
            >
              <Space direction="vertical" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Stock:</Text>
                  <Text strong>{cat.totalStock}</Text>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Value:</Text>
                  <Text strong style={{ color: '#1890ff' }}>
                    ₹{cat.totalValue.toLocaleString()}
                  </Text>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Sold:</Text>
                  <Text strong style={{ color: '#52c41a' }}>
                    {cat.totalSold}
                  </Text>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Mrp:</Text>
                  <Text strong>₹{cat.totalSales.toLocaleString()}</Text>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Sales:</Text>
                  <Text strong>₹{cat.totalSales.toLocaleString()}</Text>
                </div>

                <Progress
                  percent={Math.round((cat.totalSold / cat.totalStock) * 100)}
                  size="small"
                  status={cat.totalSold > 0 ? 'active' : 'exception'}
                />
              </Space>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  )
}

export default StockAnalytics
