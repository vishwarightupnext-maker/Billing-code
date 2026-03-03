import React, { useEffect, useState } from 'react'
import {
  Modal,
  Button,
  Form,
  Input,
  Select,
  Table,
  DatePicker,
  InputNumber,
  Popconfirm,
  Row,
  Col,
  Image
} from 'antd'
import moment from 'moment'
import { ScanOutlined } from '@ant-design/icons'
import { fetchCategories } from '../store/slice/categorySlice'
import {
  createProduct,
  updateProduct,
  fetchProducts,
  deleteProduct,
  generateBarCode,
  UpdateSelectedBarcode_with_Print
} from '../store/slice/productSlice'
import { useDispatch, useSelector } from 'react-redux'
import Search from 'antd/es/transfer/search'
import { token } from '../auth'
import { fetchInventory } from '../store/slice/inventorySlice'

const defaultUnits = ['piece', 'dozen', 'kg', 'g', 'liter', 'ml', 'quintal', 'tonne']

const ProductManagement = () => {
  const [products, setProducts] = useState([])
  const { list: inventoryData, loading } = useSelector((state) => state.inventory)
  const dispatch = useDispatch()
  const [modalVisible, setModalVisible] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [form] = Form.useForm()
  const categories = useSelector((state) => state.categories.list)
  const productss = useSelector((state) => state.products.list)
  const [searchText, setSearchText] = useState('')
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [barcodeModalVisible, setBarcodeModalVisible] = useState(false)
  const [previewImage, setPreviewImage] = useState(null)
  const [previewVisible, setPreviewVisible] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const user = token.getUser()

  // 🆕 State for barcode print quantities
  const [barcodePrintQuantities, setBarcodePrintQuantities] = useState({})

  // ✅ Always treat inventory as array
  const inventoryList = Array.isArray(inventoryData?.data) ? inventoryData.data : []

  const getBarImage = (barcodePath) => {
    if (!barcodePath) return null
    return `${import.meta.env.VITE_BACKEND_URL}/uploads/barcodes/${barcodePath}`
  }

  const handleSearch = (value) => {
    setSearchText(value.toLowerCase())
  }

  const filteredProducts = productss.filter((product) => {
    const search = searchText.toLowerCase()
    const categoryMatch = selectedCategory === 'all' || product.category_name === selectedCategory

    return (
      categoryMatch &&
      (product.product_name?.toLowerCase().includes(search) ||
        product.item_code?.toLowerCase().includes(search))
    )
  })

  const rowSelection = {
    selectedRowKeys,
    onChange: (selectedKeys) => setSelectedRowKeys(selectedKeys)
  }

  useEffect(() => {
    dispatch(fetchCategories())
    dispatch(fetchProducts())
    dispatch(fetchInventory())
  }, [dispatch])

  const openModal = (product = null) => {
    setEditingProduct(product)
    setModalVisible(true)
    if (product) {
      form.setFieldsValue({
        ...product,
        mfg_date: product.mfg_date ? moment(product.mfg_date) : null,
        exp_date: product.exp_date ? moment(product.exp_date) : null,
        item_id: product.inventory_item_id
      })
    } else {
      form.resetFields()
    }
  }

  const closeModal = () => {
    setModalVisible(false)
    setEditingProduct(null)
  }

  const handleDelete = (id) => {
    dispatch(deleteProduct(id))
  }

  // ✅ FIX: correctly find category & unit from inventoryData.data
  const handleFormSubmit = (values) => {
    const selectedItem = inventoryList.find((inv) => inv.id === values.item_id)
    const newProduct = {
      ...values,
      inventory_item_id: selectedItem ? selectedItem.id : null,
      product_name: selectedItem ? selectedItem.item_name : values.product_name || '',
      id: editingProduct ? editingProduct.id : Date.now().toString(),
      ...(values.mfg_date &&
        moment(values.mfg_date).isValid() && {
          mfg_date: moment(values.mfg_date).format('YYYY-MM-DD')
        }),
      ...(values.exp_date &&
        moment(values.exp_date).isValid() && {
          exp_date: moment(values.exp_date).format('YYYY-MM-DD')
        })
    }

    if (editingProduct) {
      dispatch(updateProduct({ id: editingProduct.id, updatedData: newProduct })).unwrap()
    } else {
      dispatch(createProduct(newProduct)).unwrap()
    }
    setModalVisible(false)
  }
  // ✅ Prepare a filtered inventory list for dropdown
  const availableInventory = inventoryList.filter(
    (inv) => !productss.some((prod) => prod.inventory_item_id === inv.id)
  )

  const handleScanClick = (product) => {
    if (!product.barcode_path) return
    const url = `${import.meta.env.VITE_BACKEND_URL}/uploads/barcodes/${product.barcode_path}`
    setPreviewImage(url)
    setPreviewVisible(true)
  }

  const columns = [
    {
      title: 'Category',
      dataIndex: 'category_id',
      key: 'category_id',
      render: (id) => categories.find((cat) => cat.id === id)?.category_name || '-'
    },
    { title: 'Product Name', dataIndex: 'product_name', key: 'product_name' },
    { title: 'Item Code', dataIndex: 'item_code', key: 'item_code' },
    {
      title: 'Size W x H (Inch)',
      render: (record) => {
        const w = record.width_inches
        const h = record.height_inches
        if (!w && !h) return '-'
        return `${w} x ${h}`
      }
    },
    { title: 'Unit', dataIndex: 'unit', key: 'unit' },
    { title: 'QTY', dataIndex: 'grams', key: 'grams' },
    { title: 'MRP', dataIndex: 'mrp', key: 'mrp' },
    { title: 'Sale MRP', dataIndex: 'saleMrp', key: 'saleMrp' },
    {
      title: 'Actions',
      render: (_, record) => (
        <>
          <ScanOutlined
            onClick={() => handleScanClick(record)}
            style={{
              fontSize: '22px',
              cursor: 'pointer',
              color: 'orange',
              fontWeight: 'bolder',
              marginLeft: '20px'
            }}
          />
          <Button type="link" onClick={() => openModal(record)} style={{ marginLeft: '20px' }}>
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete?"
            onConfirm={() => handleDelete(record.id)}
            style={{ marginLeft: '20px' }}
          >
            <Button type="link" danger>
              Delete
            </Button>
          </Popconfirm>
        </>
      )
    }
  ]

  const handleOpenAndGenerateBarcodes = () => {
    // 🆕 Initialize quantities for selected products
    const initialQuantities = {}
    selectedRowKeys.forEach((id) => {
      initialQuantities[id] = 1 // Default to 1 copy
    })
    setBarcodePrintQuantities(initialQuantities)

    setBarcodeModalVisible(true)
  }

  // 🆕 Update quantity for a specific barcode
  const handleQuantityChange = (id, value) => {
    setBarcodePrintQuantities((prev) => ({
      ...prev,
      [id]: value || 1
    }))
  }

  // 🆕 Generate array of barcodes based on quantities
  const getBarcodeArray = () => {
    const barcodes = []
    selectedRowKeys.forEach((id) => {
      const qty = barcodePrintQuantities[id] || 1
      const product = productss.find((p) => p.id === id)

      for (let i = 0; i < qty; i++) {
        barcodes.push({
          id,
          index: i + 1,
          product
        })
      }
    })
    return barcodes
  }

  const selectedUnit = Form.useWatch('unit', form)

  const renderUnitFields = () => {
    switch (selectedUnit) {
      case 'kg':
      case 'liter':
        return (
          <>
            <Form.Item name="kilo" label={selectedUnit === 'liter' ? 'Liters' : 'Kilo'}>
              <InputNumber min={0} step={0.001} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="grams" label={selectedUnit === 'liter' ? 'Milli Liters' : 'Grams'}>
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
          </>
        )
      case 'g':
      case 'ml':
        return (
          <Form.Item name="grams" label={selectedUnit === 'ml' ? 'Milli Liters' : 'Grams'}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        )
      case 'piece':
      case 'dozen':
        return (
          <Form.Item name="grams" label="Qty" initialValue={1}>
            <InputNumber min={0} style={{ width: '100%' }} readOnly />
          </Form.Item>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-4">
      <Image
        preview={{
          visible: previewVisible,
          src: previewImage,
          onVisibleChange: (visible) => setPreviewVisible(visible)
        }}
        style={{ display: 'none' }}
      />
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }} gutter={16}>
        <Col>
          <Button type="primary" onClick={() => openModal()}>
            Add Product
          </Button>
          {selectedRowKeys.length > 0 && (
            <Button
              type="default"
              onClick={handleOpenAndGenerateBarcodes}
              style={{
                marginLeft: 8,
                backgroundColor: 'green',
                color: '#fff',
                borderColor: 'green'
              }}
            >
              Print Barcodes ({selectedRowKeys.length})
            </Button>
          )}
        </Col>

        <Col>
          <Input
            placeholder="Search by product name, code"
            value={searchText}
            onChange={(e) => handleSearch(e.target.value)}
            style={{ width: 200, marginRight: 8 }}
          />
          <Select
            value={selectedCategory}
            onChange={(value) => setSelectedCategory(value)}
            style={{ width: 200 }}
          >
            <Select.Option value="all">All Categories</Select.Option>
            {categories.map((cat) => (
              <Select.Option key={cat.id} value={cat.category_name}>
                {cat.category_name}
              </Select.Option>
            ))}
          </Select>
        </Col>
      </Row>

      <Table
        dataSource={filteredProducts}
        columns={columns}
        rowKey="id"
        bordered
        rowSelection={rowSelection}
      />

      {/* 🟢 Modal for Add/Edit Product */}
      <Modal
        open={modalVisible}
        title={editingProduct ? 'Edit Product' : 'Add Product'}
        onCancel={closeModal}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleFormSubmit}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="item_id"
                label="Item Name"
                rules={[{ required: true, message: 'Please select item' }]}
              >
                <Select
                  placeholder="Select Item"
                  onChange={(itemId) => {
                    const selectedItem = availableInventory.find((inv) => inv.id === itemId)
                    if (selectedItem) {
                      form.setFieldsValue({
                        product_name: selectedItem.item_name,
                        category_id: selectedItem.category_id,
                        unit: selectedItem.unit
                      })
                    }
                  }}
                  showSearch
                  optionFilterProp="children"
                >
                  {availableInventory.map((item) => (
                    <Select.Option key={item.id} value={item.id}>
                      {item.item_name} ({item.item_code})
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                name="category_id"
                label="Category"
                rules={[{ required: true, message: 'Category is required' }]}
              >
                <Select placeholder="Auto-filled from item" disabled>
                  {categories.map((cat) => (
                    <Select.Option key={cat.id} value={cat.id}>
                      {cat.category_name}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item name="unit" label="Unit" rules={[{ required: true }]} initialValue="piece">
                <Select placeholder="Select unit" disabled>
                  {defaultUnits.map((u) => (
                    <Select.Option key={u} value={u}>
                      {u}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            {/* 🧩 Dynamic unit-based fields */}
            {renderUnitFields()}

            <Col span={12}>
              <Form.Item name="mrp" label="MRP" rules={[{ required: true }]}>
                <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item name="saleMrp" label="Sale MRP" rules={[{ required: true }]}>
                <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item>
                <div className="flex justify-end gap-2">
                  <Button onClick={closeModal}>Cancel</Button>
                  <Button type="primary" htmlType="submit">
                    {editingProduct ? 'Update' : 'Create'}
                  </Button>
                </div>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* 🟣 Barcode Print Modal */}
      <Modal
        open={barcodeModalVisible}
        title="Print Barcodes - Set Quantities"
        onCancel={() => setBarcodeModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setBarcodeModalVisible(false)}>
            Close
          </Button>,
          <Button
            key="print"
            type="primary"
            style={{ backgroundColor: 'green', borderColor: 'green' }}
            onClick={() => window.print()}
          >
            Print All
          </Button>
        ]}
        width={900}
        bodyStyle={{
          maxHeight: '70vh',
          overflowY: 'auto',
          padding: 24,
          backgroundColor: '#fff'
        }}
      >
        {/* 🆕 Quantity Control Section */}
        <div style={{ marginBottom: 24, padding: 16, backgroundColor: '#f5f5f5', borderRadius: 8 }}>
          <h4 style={{ marginBottom: 16 }}>Set Print Quantities:</h4>
          <Row gutter={[16, 16]}>
            {selectedRowKeys.map((id) => {
              const product = productss.find((p) => p.id === id)
              return (
                <Col span={12} key={id}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ flex: 1, fontWeight: 500 }}>
                      {product?.product_name || `Product ${id}`}
                    </span>
                    <InputNumber
                      min={1}
                      max={100}
                      value={barcodePrintQuantities[id] || 1}
                      onChange={(value) => handleQuantityChange(id, value)}
                      style={{ width: 80 }}
                      // addonAfter="copies"
                    />
                  </div>
                </Col>
              )
            })}
          </Row>
        </div>

        {/* 🆕 Barcode Preview Grid */}
        <div className="print-section">
          <Row gutter={[16, 16]}>
            {getBarcodeArray().map((item, idx) => (
              <Col span={8} key={`${item.id}-${idx}`}>
                <div
                  style={{
                    border: '1px solid #d9d9d9',
                    borderRadius: 4,
                    padding: 8,
                    textAlign: 'center'
                  }}
                >
                  <Image
                    src={getBarImage(item.product?.barcode_path)}
                    alt={`Barcode-${item.id}`}
                    style={{ width: '100%', maxWidth: 200 }}
                    preview={false}
                  />
                  <p
                    style={{ margin: '8px 0 4px', fontSize: 12, fontWeight: 500 }}
                    className="hide-on-print"
                  >
                    {item.product?.product_name}
                  </p>
                  <p style={{ margin: 0, fontSize: 11, color: '#666' }} className="hide-on-print">
                    Copy {item.index} of {barcodePrintQuantities[item.id]}
                  </p>
                </div>
              </Col>
            ))}
          </Row>
        </div>

        {/* 🆕 Print Styles */}
        <style jsx>{`
          @media print {
            body * {
              visibility: hidden;
            }
            .hide-on-print {
              display: none !important;
              visibility: hidden !important;
            }
            .print-section,
            .print-section * {
              visibility: visible;
            }
            .print-section {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
            }
          }
        `}</style>
      </Modal>
    </div>
  )
}

export default ProductManagement
