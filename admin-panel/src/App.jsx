import { Route, Routes } from 'react-router'
import Layout from './components/Layout'
import { Empty, ErrorNote, LinkButton, Sheet } from './components/ui'
import { useAuth } from './lib/auth'
import Account from './pages/Account'
import Crops from './pages/Crops'
import Dashboard from './pages/Dashboard'
import FarmerDetail from './pages/FarmerDetail'
import { EditFarmer, NewFarmer } from './pages/FarmerForm'
import Farmers from './pages/Farmers'
import Feedback from './pages/Feedback'
import ImportFarmers from './pages/ImportFarmers'
import Login from './pages/Login'
import More from './pages/More'
import NextVisits, { PlanVisits } from './pages/NextVisits'
import Payments from './pages/Payments'
import Products from './pages/Products'
import Villages from './pages/Villages'
import { EditVisit, NewVisit } from './pages/VisitForm'
import Visits from './pages/Visits'

function NotFound() {
  return (
    <Sheet>
      <Empty title="This page does not exist">
        <LinkButton to="/">Go to the dashboard</LinkButton>
      </Empty>
    </Sheet>
  )
}

export default function App() {
  const { user, startError, retry } = useAuth()
  if (startError) {
    return (
      <main className="mx-auto max-w-xl p-6">
        <ErrorNote onRetry={retry}>{startError.message}</ErrorNote>
      </main>
    )
  }
  if (user === undefined) return <p className="text-soft p-6">Loading…</p>
  if (user === null) return <Login />
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="next-visits" element={<NextVisits />} />
        <Route path="next-visits/plan" element={<PlanVisits />} />
        <Route path="farmers" element={<Farmers />} />
        <Route path="farmers/new" element={<NewFarmer />} />
        <Route path="farmers/excel" element={<ImportFarmers />} />
        <Route path="farmers/:id" element={<FarmerDetail />} />
        <Route path="farmers/:id/edit" element={<EditFarmer />} />
        <Route path="visits" element={<Visits />} />
        <Route path="visits/new" element={<NewVisit />} />
        <Route path="visits/:id/edit" element={<EditVisit />} />
        <Route path="payments" element={<Payments />} />
        <Route path="feedback" element={<Feedback />} />
        <Route path="villages" element={<Villages />} />
        <Route path="crops" element={<Crops />} />
        <Route path="products" element={<Products />} />
        <Route path="account" element={<Account />} />
        <Route path="more" element={<More />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
