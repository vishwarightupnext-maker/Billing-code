import React, { useEffect, useState } from 'react'
import {
  Modal,
  Button,
  Form,
  Input,
  Select,
  Table,
  Popconfirm,
  message,
  Spin,
  Space,
  DatePicker,
  Row,
  Col
} from 'antd'
import { useDispatch, useSelector } from 'react-redux'
import {
  fetchInventory,
  createInventory,
  deleteInventory,
  updateInventory
} from '../store/slice/inventorySlice'
import { fetchCategories } from '../store/slice/categorySlice'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import dayjs from 'dayjs'
const { Option } = Select
const { RangePicker } = DatePicker
const allowedUnits = ['piece', 'kg', 'g', 'liter', 'ml', 'quintal', 'tonne', 'milligram', 'dozen']
const InventoryManager = () => {
  const [dateRange, setDateRange] = useState([dayjs().startOf('month'), dayjs().endOf('month')])
  const [modalVisible, setModalVisible] = useState(false)
  const categories = useSelector((state) => state.categories.list)
  const [formMode, setFormMode] = useState('create') // create, add, reduce
  const [editingItem, setEditingItem] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [form] = Form.useForm()
  const dispatch = useDispatch()
  const [searchText, setSearchText] = useState('')
  const { list: inventoryData, loading } = useSelector((state) => state.inventory)
  const filteredData = inventoryData?.data?.filter((item) => {
    const search = searchText.toLowerCase()
    const categoryMatch = selectedCategory === 'all' || item.category_name === selectedCategory

    return (
      categoryMatch &&
      (item.item_name?.toLowerCase().includes(search) ||
        item.item_code?.toLowerCase().includes(search) ||
        item.category_name?.toLowerCase().includes(search))
    )
  })

  useEffect(() => {
    dispatch(fetchCategories())
    handleFetchInventory() // ✅ Load data on first render + on date change
  }, [dispatch, dateRange]) // ✅ Re-run when dateRange changes

  const handleFetchInventory = () => {
    const [start, end] = dateRange
    dispatch(
      fetchInventory({
        start_date: start.format('YYYY-MM-DD'),
        end_date: end.format('YYYY-MM-DD')
      })
    )
  }

  const openModal = (mode, record = null) => {
    setFormMode(mode)
    setEditingItem(record || null)

    const unit = record?.unit || 'piece'
    const sq = record?.stock_quantity?.toString() || ''
    const [kilo = '', grams = ''] = sq.includes('.') ? sq.split('.') : [sq, '0']

    form.setFieldsValue({
      item_name: record?.item_name || '',
      category_id: record?.category_id || '',
      item_code: record?.item_code || '',
      width_inches: record?.width_inches || '',
      height_inches: record?.height_inches || '',
      unit,
      kilo: ['kg', 'liter', 'quintal', 'tonne'].includes(unit)
        ? mode === 'add' || mode === 'reduce'
          ? '0'
          : kilo
        : '',
      grams: ['piece', 'kg', 'g', 'ml', 'liter', 'dozen'].includes(unit)
        ? mode === 'add' || mode === 'reduce'
          ? '0'
          : grams
        : ''
    })

    setModalVisible(true)
  }

  const handleDelete = async (id) => {
    try {
      await dispatch(deleteInventory(id)).unwrap()
      message.success('Item deleted successfully')
    } catch (err) {
      message.error(err?.message || 'Failed to delete item')
    }
  }

  const handleFormSubmit = async () => {
    try {
      const values = await form.validateFields()
      const stock_quantity =
        values.kilo && values.grams
          ? `${values.kilo}.${values.grams}`
          : values.kilo || values.grams || '0'

      const payload = {
        ...values,
        stock_quantity
      }

      if (formMode === 'create') {
        await dispatch(createInventory(payload)).unwrap()
      } else if (formMode === 'add') {
        await dispatch(
          updateInventory({ id: editingItem.id, data: payload, action: 'add' })
        ).unwrap()
      } else if (formMode === 'reduce') {
        await dispatch(
          updateInventory({ id: editingItem.id, data: payload, action: 'reduce' })
        ).unwrap()
      } else if (formMode === 'edit') {
        await dispatch(updateInventory({ id: editingItem.id, data: payload })).unwrap() // no action
      }

      form.resetFields()
      setModalVisible(false)
      setEditingItem(null)
    } catch (error) {
      console.log(error?.message)
      // message.error(error?.message)
    }
  }

  const columns = [
    { title: 'Category', dataIndex: 'category_name', key: 'category_name' },
    { title: 'Product Name', dataIndex: 'item_name', key: 'item_name' },
    { title: 'Item Code', dataIndex: 'item_code', key: 'item_code' },
    { title: 'Unit', dataIndex: 'unit', key: 'unit' },
    {
      title: 'Total Stock',
      key: 'total_stock',
      render: (_, record) => {
        const stock = parseFloat(record.stock_quantity || 0)
        const sold = parseFloat(record.total_sold_qty || 0)

        const total = stock + sold

        return Number.isInteger(total) ? total : total.toFixed(3).replace(/\.?0+$/, '')
      }
    },

    {
      title: 'Available Stock',
      dataIndex: 'stock_quantity',
      key: 'stock_quantity',
      render: (value) => {
        if (!value) return '0'
        // Remove trailing zeros and unnecessary decimal part
        const num = parseFloat(value)
        return Number.isInteger(num) ? num : num.toFixed(3).replace(/\.?0+$/, '')
      }
    },

    {
      title: 'Value',
      dataIndex: 'value',
      key: 'value',
      render: (value) => {
        if (!value) return '₹ 0'
        return `₹ ${Number(value).toLocaleString('en-IN')}`
      }
    },
    { title: 'Total Sold Qty', dataIndex: 'total_sold_qty', key: 'total_sold_qty' },
    {
      title: 'Total Sold Mrp Amount',
      dataIndex: 'total_mrp_amount',
      key: 'total_mrp_amount',
      render: (value) => {
        if (!value) return '₹ 0'
        return `₹ ${Number(value).toLocaleString('en-IN')}`
      }
    },
    {
      title: 'Total Sales Amount',
      dataIndex: 'total_sales_amount',
      key: 'total_sales_amount',
      render: (value) => {
        if (!value) return '₹ 0'
        return `₹ ${Number(value).toLocaleString('en-IN')}`
      }
    },
    {
      title: 'Profit Amount',
      dataIndex: 'profit_amount',
      key: 'profit_amount',
      render: (value) => {
        if (!value) return '₹ 0'
        return `₹ ${Number(value).toLocaleString('en-IN')}`
      }
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'center',
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openModal('reduce', record)}>
            Reduce
          </Button>
          <Button size="small" onClick={() => openModal('add', record)}>
            Add
          </Button>
          <Button size="small" onClick={() => openModal('edit', record)}>
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete?"
            onConfirm={() => handleDelete(record.id)}
            okText="Yes"
            cancelText="No"
          >
            <Button size="small" danger>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]
  const exportToExcel = () => {
    if (!inventoryData?.data || inventoryData.data.length === 0) {
      message.warning('No data available to export')
      return
    }

    const formatNumber = (num) => {
      const n = parseFloat(num || 0)
      return Number.isInteger(n) ? n : n.toFixed(3).replace(/\.?0+$/, '')
    }

    const formatCurrency = (num) => `₹ ${Number(num || 0).toLocaleString('en-IN')}`

    const dataToExport = inventoryData.data.map((item, index) => {
      const stock = parseFloat(item.stock_quantity || 0)
      const sold = parseFloat(item.total_sold_qty || 0)
      const totalStock = stock + sold

      return {
        'S.No': index + 1,
        Category: item.category_name,
        'Item Name': item.item_name,
        'Item Code': item.item_code,
        Unit: item.unit,

        'Width (Inches)': item.width_inches,
        'Height (Inches)': item.height_inches,

        'Total Stock': formatNumber(totalStock),
        'Available Stock': formatNumber(stock),

        Value: formatCurrency(item.value),
        'Total Sold Qty': item.total_sold_qty,

        'Total Sold MRP Amount': formatCurrency(item.total_mrp_amount),
        'Total Sales Amount': formatCurrency(item.total_sales_amount),
        'Profit Amount': formatCurrency(item.profit_amount)

        // 'Created Date': item.created_at,
        // 'Updated Date': item.updated_at
      }
    })

    const worksheet = XLSX.utils.json_to_sheet(dataToExport)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventory')

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
    const dataBlob = new Blob([excelBuffer], {
      type: 'application/octet-stream'
    })

    saveAs(dataBlob, `Inventory_${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  const modalTitleStyle = {
    fontWeight: 'bold',
    fontSize: '18px',
    color: formMode === 'reduce' ? 'red' : formMode === 'add' ? 'green' : '#000'
  }

  return (
    <div className="p-4">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
          flexWrap: 'wrap',
          gap: 8
        }}
      >
        <Button type="primary" onClick={() => openModal('create')}>
          Add Inventory Item
        </Button>

        <Input
          placeholder="Search by item name"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{ width: 300 }}
        />
        <Select
          value={selectedCategory}
          onChange={(value) => setSelectedCategory(value)}
          style={{ width: 300 }}
        >
          <Option value="all">All Categories</Option>
          {categories.map((cat) => (
            <Option key={cat.id} value={cat.category_name}>
              {cat.category_name}
            </Option>
          ))}
        </Select>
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

        <Button onClick={exportToExcel}>Export to Excel</Button>
      </div>

      {loading ? (
        <div className="text-center my-8">
          <Spin size="large" />
        </div>
      ) : (
        <Table
          dataSource={filteredData}
          columns={columns}
          rowKey="id"
          className="mt-4"
          scroll={{ x: 'max-content' }} // horizontal scroll only
          pagination={{
            pageSize: 100, // default rows per page
            pageSizeOptions: [100, 300, 500, 1000], // custom dropdown
            showSizeChanger: true // enables the dropdown
          }}
        />
      )}

      <Modal
        title={
          <span style={modalTitleStyle}>
            {formMode === 'create'
              ? 'Add Inventory'
              : formMode === 'add'
                ? 'Add Stock'
                : formMode === 'reduce'
                  ? 'Reduce Stock'
                  : 'Edit Inventory'}
          </span>
        }
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false)
          setEditingItem(null)
          form.resetFields()
        }}
        onOk={handleFormSubmit}
        okText="Submit"
      >
        <Form layout="vertical" form={form}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Item Name"
                name="item_name"
                rules={[{ required: true, message: 'Item name is required' }]}
              >
                <Input readOnly={formMode === 'add' || formMode === 'reduce'} />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="Item Code"
                name="item_code"
                rules={[{ required: true, message: 'Item code is required' }]}
              >
                <Input readOnly={formMode === 'add' || formMode === 'reduce'} />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item name="category_id" label="Category" rules={[{ required: true }]}>
                <Select placeholder="Select a category">
                  {categories.map((cat) => (
                    <Select.Option key={cat.id} value={cat.id}>
                      {cat.category_name}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="Unit"
                name="unit"
                initialValue="piece"
                rules={[{ required: true, message: 'Unit is required' }]}
              >
                <Select disabled>
                  {allowedUnits.map((unit) => (
                    <Option key={unit} value={unit}>
                      {unit}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="Width Inches"
                name="width_inches"
                rules={[{ required: true, message: 'Width inches is required' }]}
              >
                <Input readOnly={formMode === 'add' || formMode === 'reduce'} />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="Height Inches"
                name="height_inches"
                rules={[{ required: true, message: 'Height inches is required' }]}
              >
                <Input readOnly={formMode === 'add' || formMode === 'reduce'} />
              </Form.Item>
            </Col>

            {/* Dynamic Stock Fields */}
            <Col span={24}>
              <Form.Item noStyle shouldUpdate={(prev, curr) => prev.unit !== curr.unit}>
                {({ getFieldValue }) => {
                  const unit = getFieldValue('unit')
                  const labelText =
                    formMode === 'add'
                      ? 'Add Stock'
                      : formMode === 'reduce'
                        ? 'Reduce Stock'
                        : unit === 'kg' || unit === 'liter'
                          ? 'Kilo / Grams'
                          : 'Stock Quantity'

                  if (unit === 'kg' || unit === 'liter') {
                    return (
                      <Row gutter={16}>
                        <Col span={12}>
                          <Form.Item label="Kilo" name="kilo" initialValue="0">
                            <Input type="number" step="0.001" />
                          </Form.Item>
                        </Col>

                        <Col span={12}>
                          <Form.Item label="Grams" name="grams" initialValue="0">
                            <Input type="number" step="1" />
                          </Form.Item>
                        </Col>
                      </Row>
                    )
                  }

                  if (unit === 'g' || unit === 'ml') {
                    return (
                      <Form.Item label="Grams" name="grams" initialValue="0">
                        <Input type="number" step="1" />
                      </Form.Item>
                    )
                  }

                  if (unit === 'quintal' || unit === 'tonne') {
                    return (
                      <Form.Item label="Kilo" name="kilo" initialValue="0">
                        <Input type="number" step="0.001" />
                      </Form.Item>
                    )
                  }

                  if (unit === 'dozen' || unit === 'piece') {
                    return (
                      <Form.Item label={labelText} name="grams" initialValue="0">
                        <Input type="number" step="1" />
                      </Form.Item>
                    )
                  }

                  return null
                }}
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  )
}

export default InventoryManager
