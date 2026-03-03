import React from 'react'
import { QRCode } from 'antd'

const POSReceipt = ({ selectedInvoice, profile }) => {
  if (!selectedInvoice || !profile) {
    return (
      <div style={{ padding: 20, textAlign: 'center' }}>No invoice or profile data available</div>
    )
  }

  const { customer, items, computedtotals, invoice_no, created_at } = selectedInvoice
  const invoiceDate = new Date(created_at)

  // Build UPI string
  const upiString = `upi://pay?pa=${profile.email}&pn=${encodeURIComponent(
    profile.company_name
  )}&am=${computedtotals.netPayable}`

  return (
    <div
      style={{
        width: 320,
        margin: '0 auto',
        background: '#fff',
        padding: 20,
        // fontFamily: 'Courier New, monospace',
        border: '3px solid #000',
        color: '#000'
      }}
    >
      {/* HEADER */}
      <div
        style={{
          textAlign: 'center',
          marginBottom: 15,
          borderBottom: '2px solid #000',
          paddingBottom: 10
        }}
      >
        <div
          style={{
            border: '3px solid #000',
            padding: '8px 15px',
            display: 'inline-block',
            marginBottom: 8,
            background: '#000',
            color: '#fff'
          }}
        >
          <h2 style={{ margin: 0, fontWeight: 'bold', fontSize: 18 }}>{profile.company_name}</h2>
        </div>
        <p style={{ margin: '5px 0', fontSize: 11, fontWeight: 'bold' }}>{profile.slogan}</p>
        <p style={{ margin: '3px 0', fontSize: 10 }}>{profile.address}</p>
        <p style={{ margin: '3px 0', fontSize: 10 }}>
          {profile.state}, {profile.country}
        </p>
        <p style={{ margin: '3px 0', fontSize: 10 }}>Ph: {profile.phone}</p>
        <p style={{ margin: '3px 0', fontSize: 10 }}>GST: {profile.gstNumber}</p>
      </div>

      {/* INVOICE INFO */}
      <div
        style={{
          marginBottom: 10,
          fontSize: 11,
          borderBottom: '2px dashed #000',
          paddingBottom: 8
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 'bold' }}>Invoice: {invoice_no}</span>
          <span>{invoiceDate.toLocaleDateString()}</span>
        </div>
        <div style={{ marginTop: 3 }}>
          <span style={{ fontWeight: 'bold' }}>Time:</span> {invoiceDate.toLocaleTimeString()}
        </div>
        <div style={{ marginTop: 5, fontWeight: 'bold' }}>CUSTOMER:</div>
        <div>{customer?.name || 'N/Ar'}</div>
        <div style={{ fontSize: 10 }}>{customer?.phone || ''}</div>
        {customer?.gst_number && <div style={{ fontSize: 10 }}>GST: {customer.gst_number}</div>}
      </div>

      {/* ITEMS HEADER */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 10,
          fontWeight: 'bold',
          borderBottom: '2px solid #000',
          paddingBottom: 3,
          marginBottom: 5
        }}
      >
        <span style={{ width: '50%' }}>ITEM</span>
        <span style={{ width: '15%', textAlign: 'center' }}>QTY</span>
        <span style={{ width: '20%', textAlign: 'right' }}>RATE</span>
        <span style={{ width: '15%', textAlign: 'right' }}>AMT</span>
      </div>

      {/* ITEMS */}
      {items.map((item, idx) => (
        <div key={idx} style={{ marginBottom: 8 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 10,
              fontWeight: 'bold'
            }}
          >
            <span style={{ width: '50%' }}>{item.description}</span>
            <span style={{ width: '15%', textAlign: 'center' }}>{item.qty}</span>
            <span style={{ width: '20%', textAlign: 'right' }}>₹{item.rate}</span>
            <span style={{ width: '15%', textAlign: 'right' }}>₹{item.amount}</span>
          </div>
          {item.dis > 0 && (
            <div style={{ fontSize: 9, marginLeft: 5, color: '#333' }}>
              Disc: {item.dis}% | GST: {item.gst}%
            </div>
          )}
        </div>
      ))}

      <div style={{ borderTop: '2px solid #000', marginTop: 8, paddingTop: 8 }}>
        {/* SUBTOTAL */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11,
            marginBottom: 3
          }}
        >
          <span>Subtotal:</span>
          <span>₹{computedtotals.subtotal}</span>
        </div>

        {/* DISCOUNT */}
        {computedtotals.discount > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              marginBottom: 3
            }}
          >
            <span>Discount:</span>
            <span>-₹{computedtotals.discount}</span>
          </div>
        )}

        {/* GST */}
        {computedtotals.cgst && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 10,
              marginBottom: 2
            }}
          >
            <span>CGST:</span>
            <span>₹{computedtotals.cgst.split('=')[1]?.trim()}</span>
          </div>
        )}
        {computedtotals.sgst && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 10,
              marginBottom: 3
            }}
          >
            <span>SGST:</span>
            <span>₹{computedtotals.sgst.split('=')[1]?.trim()}</span>
          </div>
        )}

        {/* DELIVERY CHARGE */}
        {parseFloat(computedtotals.totalDeliveryCharge) > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              marginBottom: 3
            }}
          >
            <span>Delivery:</span>
            <span>₹{computedtotals.totalDeliveryCharge}</span>
          </div>
        )}

        {/* TOTAL */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontWeight: 'bold',
            fontSize: 14,
            marginTop: 8,
            padding: '5px 0',
            borderTop: '3px double #000',
            borderBottom: '3px double #000'
          }}
        >
          <span>NET PAYABLE:</span>
          <span>₹{computedtotals.paidAmount?.toFixed(2)}</span>
        </div>

        {/* PAYMENT STATUS */}
        <div
          style={{
            marginTop: 8,
            fontSize: 11,
            textAlign: 'center',
            padding: '5px',
            background: computedtotals.status === 'Paid' ? '#000' : '#fff',
            color: computedtotals.status === 'Paid' ? '#fff' : '#000',
            border: '2px solid #000',
            fontWeight: 'bold'
          }}
        >
          STATUS: {computedtotals.status.toUpperCase()}
        </div>

        {computedtotals.balanceAmount > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              marginTop: 5,
              fontWeight: 'bold'
            }}
          >
            <span>Balance Due:</span>
            <span>₹{computedtotals.balanceAmount.toFixed(2)}</span>
          </div>
        )}
      </div>

      {/* BANK DETAILS */}
      {profile.bank_details && (
        <div
          style={{
            marginTop: 10,
            fontSize: 9,
            borderTop: '2px dashed #000',
            paddingTop: 8
          }}
        >
          <div style={{ fontWeight: 'bold', marginBottom: 3 }}>BANK DETAILS:</div>
          <div>Bank: {profile.bank_details.bankName}</div>
          <div>A/C: {profile.bank_details.accountNumber}</div>
          <div>IFSC: {profile.bank_details.ifscCode}</div>
          <div>Branch: {profile.bank_details.branchName}</div>
        </div>
      )}

      {/* QR CODE */}
      <div
        style={{
          textAlign: 'center',
          marginTop: 15,
          borderTop: '2px solid #000',
          paddingTop: 10
        }}
      >
        <div style={{ margin: '0 auto', width: 100 }}>
          <QRCode
            value={upiString}
            size={100}
            errorLevel="H"
            icon={profile.logo ? `http://localhost:5005/uploads/${profile.logo}` : undefined}
            iconSize={24}
            bordered={false}
            color="#000000"
            bgColor="#FFFFFF"
          />
        </div>
        <p style={{ fontSize: 10, marginTop: 5, fontWeight: 'bold' }}>SCAN TO PAY</p>
      </div>

      {/* FOOTER */}
      <div
        style={{
          textAlign: 'center',
          marginTop: 10,
          fontSize: 9,
          borderTop: '2px dashed #000',
          paddingTop: 8
        }}
      >
        <p style={{ margin: '3px 0', fontWeight: 'bold' }}>THANK YOU FOR YOUR BUSINESS!</p>
        <p style={{ margin: '3px 0' }}>Please visit again</p>
      </div>
    </div>
  )
}

export default POSReceipt
