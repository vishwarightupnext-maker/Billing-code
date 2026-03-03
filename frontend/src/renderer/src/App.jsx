import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './Layout/DashboardLayout'
import AuthForm from './components/AuthForm'
import PrivateRoute from './PrivateRoute'
import PublicRoute from './PublicRoute'
import DashboardStats from './Layout/DashboardStats'
import StockAnalytics from './Layout/StockAnalytics'
import CompanyProfileForm from './components/CompanyProfileForm'
import CategoryManager from './category/CategoryManager'
import ProductManagement from './products/ProductManagement'
import CustomerManagement from './customer/CustomerManagement'
import InventoryManager from './inventory/InventoryManager'
import Settings from './subscription/Settings'
import InvoiceForm from './Invoice/InvoiceForm'
import InvoiceEditForm from './Invoice/InvoiceEditForm'
import InvoiceTable from './Invoice/invoiceTable'
import POSReceipt from './Invoice/POSReceipt'
import InvoicePOSSystem from './Invoice/InvoicePOSSystem'
function App() {
  const InvoiceRoutes = {
    form: <InvoiceForm />,
    edit: <InvoiceEditForm />,
    list: <InvoiceTable />
  }

  return (
    <Routes>
      {/* ✅ Public login route */}
      <Route path="/login" element={<AuthForm />} />

      {/* ✅ Protected routes */}
      <Route
        path="/"
        element={
          <PrivateRoute allowedRoles={['admin', 'super-admin', 'employee']}>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<DashboardStats />} />
        <Route path="stock" element={<StockAnalytics />} />
        <Route path="invoice" element={InvoiceRoutes.form} />
        <Route path="editinvoice/:id" element={InvoiceRoutes.edit} />
        <Route path="invoice-list" element={InvoiceRoutes.list} />
        <Route path="profile" element={<CompanyProfileForm />} />
        <Route path="category" element={<CategoryManager />} />
        <Route path="product" element={<ProductManagement />} />
        <Route path="customers" element={<CustomerManagement />} />
        <Route path="inventory" element={<InventoryManager />} />
        <Route path="subscription" element={<Settings />} />
        <Route path="pos" element={<POSReceipt />} />
        <Route path="pos2" element={<InvoicePOSSystem />} />
      </Route>

      {/* ✅ Fallback for unknown routes */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
