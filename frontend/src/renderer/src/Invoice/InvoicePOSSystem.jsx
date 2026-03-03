import React, { useState } from 'react';
import { Card, Button, Table, Select, Input, DatePicker, Row, Col, Typography, Divider, Space, InputNumber, Modal, message, Radio, QRCode } from 'antd';
import { PlusOutlined, PrinterOutlined, DeleteOutlined, EyeOutlined, ShopOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const POSBillManagement = () => {
  const [bills, setBills] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [shopModalVisible, setShopModalVisible] = useState(false);
  const [currentBill, setCurrentBill] = useState(null);
  const [receiptSize, setReceiptSize] = useState('80mm');
  const [template, setTemplate] = useState('classic');
  
  const [shopData, setShopData] = useState({
    name: 'SHOP NAME',
    address1: '13844 MAIN ST',
    address2: 'PORTCITY, CALIFORNIA 12346',
    phone: '+1 234 567 8900',
    footerNote: 'Thank you for your business!',
    upiString: 'upi://pay?pa=shop@upi&pn=SHOPNAME',
    qrIcon: 'https://gw.alipayobjects.com/zos/rmsportal/KDpgvguMpGfqaHPjicRK.svg',
    taxRate: 10,
    currency: '₹'
  });

  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    date: null,
    paymentMethod: 'Cash',
    cardNumber: '',
    invoiceNo: '',
    authCode: ''
  });

  const sizes = {
    '58mm': { width: '58mm', fs: '10px' },
    '80mm': { width: '80mm', fs: '12px' },
    'A4': { width: '210mm', fs: '14px' },
    'A5': { width: '148mm', fs: '12px' },
    'Letter': { width: '8.5in', fs: '14px' }
  };

  const [items, setItems] = useState([{ key: 1, code: '', name: '', quantity: 1, price: 0, total: 0 }]);

  const columns = [
    { title: 'Bill #', dataIndex: 'billNo', key: 'billNo' },
    { title: 'Customer', dataIndex: 'customerName', key: 'customerName' },
    { title: 'Date', dataIndex: 'date', key: 'date' },
    { title: 'Total', dataIndex: 'total', key: 'total', render: (t) => `${shopData.currency}${t.toFixed(2)}` },
    { title: 'Template', dataIndex: 'template', key: 'template' },
    { title: 'Size', dataIndex: 'receiptSize', key: 'receiptSize' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, r) => (
        <Space>
          <Button icon={<EyeOutlined />} onClick={() => handlePreview(r)} size="small">Preview</Button>
          <Button icon={<PrinterOutlined />} onClick={() => handlePrint(r)} size="small" type="primary">Print</Button>
          <Button icon={<DeleteOutlined />} onClick={() => handleDelete(r.key)} size="small" danger>Delete</Button>
        </Space>
      ),
    },
  ];

  const itemColumns = [
    {
      title: 'Code',
      dataIndex: 'code',
      width: 80,
      render: (t, r, i) => <Input value={t} onChange={(e) => handleItemChange(i, 'code', e.target.value)} placeholder="Code" />
    },
    {
      title: 'Item',
      dataIndex: 'name',
      render: (t, r, i) => <Input value={t} onChange={(e) => handleItemChange(i, 'name', e.target.value)} placeholder="Item" />
    },
    {
      title: 'Qty',
      dataIndex: 'quantity',
      width: 70,
      render: (t, r, i) => <InputNumber min={1} value={t} onChange={(v) => handleItemChange(i, 'quantity', v)} />
    },
    {
      title: 'Price',
      dataIndex: 'price',
      width: 90,
      render: (t, r, i) => <InputNumber min={0} step={0.01} value={t} onChange={(v) => handleItemChange(i, 'price', v)} prefix={shopData.currency} />
    },
    { title: 'Total', dataIndex: 'total', width: 90, render: (t) => `${shopData.currency}${t.toFixed(2)}` },
    {
      title: '',
      width: 50,
      render: (_, r, i) => <Button icon={<DeleteOutlined />} onClick={() => handleRemoveItem(i)} size="small" danger />
    },
  ];

  const handleItemChange = (i, f, v) => {
    const n = [...items];
    n[i][f] = v;
    if (f === 'quantity' || f === 'price') n[i].total = n[i].quantity * n[i].price;
    setItems(n);
  };

  const calcSubtotal = () => items.reduce((s, i) => s + i.total, 0);
  const calcTax = (st) => st * (shopData.taxRate / 100);
  const calcTotal = () => { const st = calcSubtotal(); return st + calcTax(st); };

  const handleCreateBill = () => {
    if (!formData.customerName || !formData.date) return message.error('Fill customer & date');
    if (items.some(i => !i.name || i.price === 0)) return message.error('Fill all items');

    const st = calcSubtotal();
    const tx = calcTax(st);
    const tt = st + tx;

    setBills([{
      key: Date.now(),
      billNo: `BILL-${Date.now().toString().slice(-6)}`,
      ...formData,
      date: formData.date.format('YYYY-MM-DD'),
      time: new Date().toLocaleTimeString(),
      items: [...items],
      subtotal: st,
      tax: tx,
      total: tt,
      receiptSize,
      template,
      shopData: {...shopData}
    }, ...bills]);
    message.success('Bill created!');
    handleModalClose();
  };

  const handleModalClose = () => {
    setModalVisible(false);
    setFormData({ customerName: '', customerPhone: '', date: null, paymentMethod: 'Cash', cardNumber: '', invoiceNo: '', authCode: '' });
    setItems([{ key: 1, code: '', name: '', quantity: 1, price: 0, total: 0 }]);
    setReceiptSize('80mm');
    setTemplate('classic');
  };

  const handlePreview = (b) => { setCurrentBill(b); setPreviewVisible(true); };
  const handleDelete = (k) => { setBills(bills.filter(b => b.key !== k)); message.success('Deleted!'); };

  const handlePrint = (b) => {
    setCurrentBill(b);
    setTimeout(() => {
      const w = window.open('', '', 'height=600,width=800');
      w.document.write('<html><head><title>Print</title><style>body{font-family:monospace;margin:0;padding:20px;}@media print{body{margin:0;padding:0;}}</style></head><body>');
      w.document.write(document.getElementById('print-area').innerHTML);
      w.document.write('</body></html>');
      w.document.close();
      w.print();
    }, 100);
  };

  const ClassicTemplate = ({ b }) => {
    if (!b) return null;
    const s = sizes[b.receiptSize];
    return (
      <div style={{width:s.width,margin:'0 auto',background:'#fff',padding:'20px',fontFamily:'monospace',fontSize:s.fs,border:'1px solid #ddd',boxShadow:'0 0 8px rgba(0,0,0,0.2)'}}>
        <div style={{textAlign:'center',marginBottom:'10px'}}>
          <p style={{margin:0}}>{b.shopData.address1}</p>
          <p style={{margin:0}}>{b.shopData.address2}</p>
          <div style={{border:'2px solid black',padding:'5px 10px',display:'inline-block',marginTop:'8px'}}>
            <h2 style={{margin:0}}>{b.shopData.name}</h2>
          </div>
          <p style={{marginTop:'10px'}}>{b.date} — {b.time}</p>
        </div>
        <hr style={{border:'1px dashed #000'}} />
        <div style={{marginBottom:'10px'}}>
          <p style={{margin:'3px 0'}}>Customer: {b.customerName}</p>
          <p style={{margin:'3px 0'}}>Bill #: {b.billNo}</p>
        </div>
        <hr style={{border:'1px dashed #000'}} />
        {b.items.map((it, i) => (
          <div key={i} style={{display:'flex',justifyContent:'space-between',margin:'6px 0'}}>
            <span>{it.code} {it.name} x {it.quantity}</span>
            <span>{b.shopData.currency} {it.total.toFixed(2)}</span>
          </div>
        ))}
        <hr style={{border:'1px dashed #000'}} />
        <div>
          <div style={{display:'flex',justifyContent:'space-between'}}>
            <span>Subtotal:</span><span>{b.shopData.currency} {b.subtotal.toFixed(2)}</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between'}}>
            <span>Tax ({b.shopData.taxRate}%):</span><span>{b.shopData.currency} {b.tax.toFixed(2)}</span>
          </div>
        </div>
        <hr style={{border:'1px solid #000'}} />
        <div style={{display:'flex',justifyContent:'space-between',fontWeight:'bold',fontSize:'16px',marginBottom:'10px'}}>
          <span>TOTAL:</span><span>{b.shopData.currency} {b.total.toFixed(2)}</span>
        </div>
        <hr style={{border:'1px dashed #000'}} />
        <div style={{marginTop:'10px'}}>
          <p style={{margin:'3px 0'}}>Payment: {b.paymentMethod}</p>
          {b.cardNumber && <p style={{margin:'3px 0'}}>Card: {b.cardNumber}</p>}
          {b.invoiceNo && b.authCode && (
            <div style={{display:'flex',justifyContent:'space-between'}}>
              <p style={{margin:'3px 0'}}>INV. {b.invoiceNo}</p>
              <p style={{margin:'3px 0'}}>AUTH. {b.authCode}</p>
            </div>
          )}
        </div>
        <hr style={{border:'1px dashed #000'}} />
        <div style={{textAlign:'center',marginTop:'10px'}}>
          <p style={{fontSize:'11px'}}>{b.shopData.footerNote}</p>
          {b.shopData.upiString && (
            <div style={{marginTop:'10px',display:'flex',justifyContent:'center'}}>
              <QRCode value={b.shopData.upiString} size={b.receiptSize==='58mm'?80:120} errorLevel="H" icon={b.shopData.qrIcon} iconSize={b.receiptSize==='58mm'?24:32} bordered={false} />
            </div>
          )}
          <p style={{fontSize:'11px',marginTop:'5px'}}>Scan & Pay</p>
        </div>
      </div>
    );
  };

  const ModernTemplate = ({ b }) => {
    if (!b) return null;
    const s = sizes[b.receiptSize];
    return (
      <div style={{width:s.width,margin:'0 auto',background:'linear-gradient(to bottom,#f8f9fa 0%,#fff 100%)',padding:'20px',fontFamily:'Arial',fontSize:s.fs,border:'2px solid #2c3e50',borderRadius:'8px'}}>
        <div style={{textAlign:'center',marginBottom:'15px',background:'#2c3e50',color:'white',padding:'15px',borderRadius:'5px'}}>
          <h1 style={{margin:0,fontSize:'24px'}}>{b.shopData.name}</h1>
          <p style={{margin:'5px 0',fontSize:'12px'}}>{b.shopData.address1}</p>
          <p style={{margin:'5px 0',fontSize:'12px'}}>{b.shopData.address2}</p>
        </div>
        <div style={{background:'#ecf0f1',padding:'10px',borderRadius:'5px',marginBottom:'10px'}}>
          <div style={{display:'flex',justifyContent:'space-between',margin:'3px 0'}}>
            <strong>Bill #:</strong><span>{b.billNo}</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',margin:'3px 0'}}>
            <strong>Date:</strong><span>{b.date} {b.time}</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',margin:'3px 0'}}>
            <strong>Customer:</strong><span>{b.customerName}</span>
          </div>
        </div>
        <table style={{width:'100%',borderCollapse:'collapse',marginTop:'10px'}}>
          <thead><tr style={{background:'#34495e',color:'white'}}>
            <th style={{padding:'8px',textAlign:'left'}}>Item</th>
            <th style={{padding:'8px',textAlign:'center'}}>Qty</th>
            <th style={{padding:'8px',textAlign:'right'}}>Price</th>
            <th style={{padding:'8px',textAlign:'right'}}>Total</th>
          </tr></thead>
          <tbody>
            {b.items.map((it, i) => (
              <tr key={i} style={{borderBottom:'1px solid #ddd'}}>
                <td style={{padding:'8px'}}>{it.code} {it.name}</td>
                <td style={{padding:'8px',textAlign:'center'}}>{it.quantity}</td>
                <td style={{padding:'8px',textAlign:'right'}}>{b.shopData.currency}{it.price.toFixed(2)}</td>
                <td style={{padding:'8px',textAlign:'right'}}>{b.shopData.currency}{it.total.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{marginTop:'15px',padding:'10px',background:'#ecf0f1',borderRadius:'5px'}}>
          <div style={{display:'flex',justifyContent:'space-between',margin:'5px 0'}}>
            <span>Subtotal:</span><span>{b.shopData.currency} {b.subtotal.toFixed(2)}</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',margin:'5px 0'}}>
            <span>Tax ({b.shopData.taxRate}%):</span><span>{b.shopData.currency} {b.tax.toFixed(2)}</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',fontWeight:'bold',fontSize:'18px',marginTop:'10px',paddingTop:'10px',borderTop:'2px solid #2c3e50'}}>
            <span>TOTAL:</span><span>{b.shopData.currency} {b.total.toFixed(2)}</span>
          </div>
        </div>
        <div style={{textAlign:'center',marginTop:'15px'}}>
          {b.shopData.upiString && (
            <div style={{marginBottom:'10px'}}>
              <QRCode value={b.shopData.upiString} size={b.receiptSize==='58mm'?80:120} errorLevel="H" icon={b.shopData.qrIcon} iconSize={b.receiptSize==='58mm'?24:32} bordered={false} />
              <p style={{fontSize:'11px',marginTop:'5px'}}>Scan to Pay</p>
            </div>
          )}
          <p style={{fontSize:'11px',color:'#7f8c8d'}}>{b.shopData.footerNote}</p>
        </div>
      </div>
    );
  };

  const MinimalTemplate = ({ b }) => {
    if (!b) return null;
    const s = sizes[b.receiptSize];
    return (
      <div style={{width:s.width,margin:'0 auto',background:'#fff',padding:'20px',fontFamily:'Arial',fontSize:s.fs,border:'1px solid #e0e0e0'}}>
        <div style={{textAlign:'center',marginBottom:'20px'}}>
          <h1 style={{margin:0,fontSize:'28px',fontWeight:'300'}}>{b.shopData.name}</h1>
          <p style={{margin:'5px 0',color:'#666',fontSize:'11px'}}>{b.shopData.address1} • {b.shopData.address2}</p>
        </div>
        <div style={{borderTop:'1px solid #e0e0e0',borderBottom:'1px solid #e0e0e0',padding:'10px 0'}}>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:'11px',color:'#666'}}>
            <span>Bill: {b.billNo}</span><span>{b.date}</span>
          </div>
          <div style={{fontSize:'11px',color:'#666',marginTop:'3px'}}>Customer: {b.customerName}</div>
        </div>
        <div style={{marginTop:'15px'}}>
          {b.items.map((it, i) => (
            <div key={i} style={{display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:i<b.items.length-1?'1px dotted #e0e0e0':'none'}}>
              <div style={{flex:1}}>
                <div style={{fontWeight:'500'}}>{it.name}</div>
                <div style={{fontSize:'11px',color:'#666'}}>{it.code} • {it.quantity} × {b.shopData.currency}{it.price.toFixed(2)}</div>
              </div>
              <div style={{fontWeight:'500'}}>{b.shopData.currency}{it.total.toFixed(2)}</div>
            </div>
          ))}
        </div>
        <div style={{marginTop:'20px',paddingTop:'10px',borderTop:'2px solid #000'}}>
          <div style={{display:'flex',justifyContent:'space-between',margin:'5px 0',fontSize:'12px'}}>
            <span>Subtotal</span><span>{b.shopData.currency}{b.subtotal.toFixed(2)}</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',margin:'5px 0',fontSize:'12px'}}>
            <span>Tax</span><span>{b.shopData.currency}{b.tax.toFixed(2)}</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:'18px',fontWeight:'bold',marginTop:'10px'}}>
            <span>Total</span><span>{b.shopData.currency}{b.total.toFixed(2)}</span>
          </div>
        </div>
        {b.shopData.upiString && (
          <div style={{textAlign:'center',marginTop:'20px',paddingTop:'20px',borderTop:'1px solid #e0e0e0'}}>
            <QRCode value={b.shopData.upiString} size={b.receiptSize==='58mm'?80:100} errorLevel="H" icon={b.shopData.qrIcon} iconSize={b.receiptSize==='58mm'?24:28} bordered={false} />
          </div>
        )}
        <div style={{textAlign:'center',marginTop:'15px',fontSize:'10px',color:'#999'}}>{b.shopData.footerNote}</div>
      </div>
    );
  };

  const renderTemplate = (b) => {
    if (!b) return null;
    switch (b.template) {
      case 'modern': return <ModernTemplate b={b} />;
      case 'minimal': return <MinimalTemplate b={b} />;
      default: return <ClassicTemplate b={b} />;
    }
  };

  return (
    <div style={{padding:'24px',background:'#f0f2f5',minHeight:'100vh'}}>
      <Card>
        <div style={{marginBottom:'24px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <Title level={2}>POS Bill Management</Title>
          <Space>
            <Button icon={<ShopOutlined />} onClick={() => setShopModalVisible(true)} size="large">Shop Settings</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalVisible(true)} size="large">New Bill</Button>
          </Space>
        </div>
        <Table columns={columns} dataSource={bills} pagination={{pageSize:10}} />
      </Card>

      <Modal title="Shop Settings" open={shopModalVisible} onCancel={() => setShopModalVisible(false)} onOk={() => {setShopModalVisible(false);message.success('Saved!');}}>
        <Row gutter={16}>
          <Col span={12}><Text strong>Shop Name</Text><Input value={shopData.name} onChange={(e) => setShopData({...shopData,name:e.target.value})} style={{marginTop:'8px'}} /></Col>
          <Col span={12}><Text strong>Currency</Text><Input value={shopData.currency} onChange={(e) => setShopData({...shopData,currency:e.target.value})} style={{marginTop:'8px'}} /></Col>
        </Row>
        <Row gutter={16} style={{marginTop:'16px'}}>
          <Col span={12}><Text strong>Address 1</Text><Input value={shopData.address1} onChange={(e) => setShopData({...shopData,address1:e.target.value})} style={{marginTop:'8px'}} /></Col>
          <Col span={12}><Text strong>Address 2</Text><Input value={shopData.address2} onChange={(e) => setShopData({...shopData,address2:e.target.value})} style={{marginTop:'8px'}} /></Col>
        </Row>
        <Row gutter={16} style={{marginTop:'16px'}}>
          <Col span={12}><Text strong>Phone</Text><Input value={shopData.phone} onChange={(e) => setShopData({...shopData,phone:e.target.value})} style={{marginTop:'8px'}} /></Col>
          <Col span={12}><Text strong>Tax Rate (%)</Text><InputNumber min={0} max={100} value={shopData.taxRate} onChange={(v) => setShopData({...shopData,taxRate:v})} style={{width:'100%',marginTop:'8px'}} /></Col>
        </Row>
        <div style={{marginTop:'16px'}}><Text strong>UPI String</Text><Input value={shopData.upiString} onChange={(e) => setShopData({...shopData,upiString:e.target.value})} style={{marginTop:'8px'}} placeholder="upi://pay?pa=..." /></div>
        <div style={{marginTop:'16px'}}><Text strong>Footer Note</Text><TextArea rows={2} value={shopData.footerNote} onChange={(e) => setShopData({...shopData,footerNote:e.target.value})} style={{marginTop:'8px'}} /></div>
      </Modal>

      <Modal title="Create New Bill" open={modalVisible} onCancel={handleModalClose} onOk={handleCreateBill} width={900} okText="Create Bill">
        <Row gutter={16}>
          <Col span={12}><Text strong>Customer Name *</Text><Input value={formData.customerName} onChange={(e) => setFormData({...formData,customerName:e.target.value})} style={{marginTop:'8px'}} /></Col>
          <Col span={12}><Text strong>Customer Phone</Text><Input value={formData.customerPhone} onChange={(e) => setFormData({...formData,customerPhone:e.target.value})} style={{marginTop:'8px'}} /></Col>
        </Row>
        <Row gutter={16} style={{marginTop:'16px'}}>
          <Col span={8}><Text strong>Date *</Text><DatePicker style={{width:'100%',marginTop:'8px'}} value={formData.date} onChange={(d) => setFormData({...formData,date:d})} /></Col>
          <Col span={8}><Text strong>Payment Method</Text><Select value={formData.paymentMethod} onChange={(v) => setFormData({...formData,paymentMethod:v})} style={{width:'100%',marginTop:'8px'}}>
            <Option value="Cash">Cash</Option><Option value="Card">Card</Option><Option value="UPI">UPI</Option><Option value="Other">Other</Option>
          </Select></Col>
          <Col span={8}><Text strong>Card Number</Text><Input value={formData.cardNumber} onChange={(e) => setFormData({...formData,cardNumber:e.target.value})} style={{marginTop:'8px'}} placeholder="**** **** **** 1234" /></Col>
        </Row>
        <Row gutter={16} style={{marginTop:'16px'}}>
          <Col span={8}><Text strong>Template</Text><Radio.Group value={template} onChange={(e) => setTemplate(e.target.value)} style={{marginTop:'8px',width:'100%'}}>
            <Radio.Button value="classic">Classic</Radio.Button><Radio.Button value="modern">Modern</Radio.Button><Radio.Button value="minimal">Minimal</Radio.Button>
          </Radio.Group></Col>
          <Col span={8}><Text strong>Receipt Size</Text><Select value={receiptSize} onChange={setReceiptSize} style={{width:'100%',marginTop:'8px'}}>
            <Option value="58mm">58mm</Option><Option value="80mm">80mm</Option><Option value="A4">A4</Option><Option value="A5">A5</Option><Option value="Letter">Letter</Option>
          </Select></Col>
          <Col span={8}><Text strong>Invoice/Auth Code</Text><Space.Compact style={{marginTop:'8px',width:'100%'}}>
            <Input value={formData.invoiceNo} onChange={(e) => setFormData({...formData,invoiceNo:e.target.value})} placeholder="INV" />
            <Input value={formData.authCode} onChange={(e) => setFormData({...formData,authCode:e.target.value})} placeholder="AUTH" />
          </Space.Compact></Col>
        </Row>
        <Divider>Items</Divider>
        <Table columns={itemColumns} dataSource={items} pagination={false} size="small" />
        <Button type="dashed" onClick={() => setItems([...items,{key:items.length+1,code:'',name:'',quantity:1,price:0,total:0}])} icon={<PlusOutlined />} style={{marginTop:'10px',width:'100%'}}>Add Item</Button>
        <div style={{marginTop:'20px',textAlign:'right'}}>
          <Text strong style={{fontSize:'18px'}}>Total: {shopData.currency}{calcTotal().toFixed(2)}</Text>
        </div>
      </Modal>

      <Modal title="Bill Preview" open={previewVisible} onCancel={() => setPreviewVisible(false)} footer={[
        <Button key="close" onClick={() => setPreviewVisible(false)}>Close</Button>,
        <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => handlePrint(currentBill)}>Print</Button>
      ]} width={800}>
        {renderTemplate(currentBill)}
      </Modal>

      <div style={{display:'none'}}><div id="print-area">{renderTemplate(currentBill)}</div></div>
    </div>
  );
};

export default POSBillManagement;