import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { GuestOnly, RequireAuth } from './components/Guards'
import Landing from './pages/Landing'
const Login = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Login })))
const Signup = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Signup })))
const Browse = lazy(() => import('./pages/Browse'))
const ListingDetail = lazy(() => import('./pages/ListingDetail'))
const StorePage = lazy(() => import('./pages/StorePage'))
const MyOrders = lazy(() => import('./pages/MyOrders'))
const OrderDetail = lazy(() => import('./pages/OrderDetail'))
const Favorites = lazy(() => import('./pages/Favorites'))
const Account = lazy(() => import('./pages/Account'))
const NotFound = lazy(() => import('./pages/NotFound'))
const BusinessSetup = lazy(() => import('./pages/business/BusinessSetup'))
const Dashboard = lazy(() => import('./pages/business/Dashboard'))
const Listings = lazy(() => import('./pages/business/Listings'))
const ListingForm = lazy(() => import('./pages/business/ListingForm'))
const BusinessOrders = lazy(() => import('./pages/business/BusinessOrders'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Landing />} />
        <Route path="deals" element={<Browse />} />
        <Route path="deals/:id" element={<ListingDetail />} />
        <Route path="stores/:id" element={<StorePage />} />

        <Route path="login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="signup" element={<GuestOnly><Signup /></GuestOnly>} />

        <Route path="orders" element={<RequireAuth role="customer"><MyOrders /></RequireAuth>} />
        <Route path="orders/:id" element={<RequireAuth role="customer"><OrderDetail /></RequireAuth>} />
        <Route path="favorites" element={<RequireAuth role="customer"><Favorites /></RequireAuth>} />
        <Route path="account" element={<RequireAuth><Account /></RequireAuth>} />

        <Route path="business" element={<RequireAuth role="business"><Dashboard /></RequireAuth>} />
        <Route path="business/setup" element={<RequireAuth role="business" allowNoStore><BusinessSetup /></RequireAuth>} />
        <Route path="business/settings" element={<RequireAuth role="business"><BusinessSetup /></RequireAuth>} />
        <Route path="business/listings" element={<RequireAuth role="business"><Listings /></RequireAuth>} />
        <Route path="business/listings/new" element={<RequireAuth role="business"><ListingForm /></RequireAuth>} />
        <Route path="business/listings/:id/edit" element={<RequireAuth role="business"><ListingForm /></RequireAuth>} />
        <Route path="business/orders" element={<RequireAuth role="business"><BusinessOrders /></RequireAuth>} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
