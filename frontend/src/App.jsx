import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireAuth } from './lib/auth';
import { Layout } from './components';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import EventList from './pages/EventList';
import EventDetail from './pages/EventDetail';
import EventForm from './pages/EventForm';
import DishList from './pages/DishList';
import DishForm from './pages/DishForm';
import PeopleList from './pages/PeopleList';
import Account from './pages/Account';
import MenuPage from './pages/MenuPage';
import BookingForm from './pages/BookingForm';
import PrepSheet from './pages/PrepSheet';
import PaymentForm from './pages/PaymentForm';
import PaymentHistory from './pages/PaymentHistory';

const admin = (el) => <RequireAuth roles={['admin']}>{el}</RequireAuth>;
const client = (el) => <RequireAuth roles={['client']}>{el}</RequireAuth>;

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      {/* QR code target: public, no sign-in */}
      <Route path="/menu/:token" element={<MenuPage />} />

      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/events" element={<EventList />} />
        <Route path="/events/new" element={admin(<EventForm />)} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route path="/events/:id/edit" element={admin(<EventForm />)} />
        <Route path="/events/:id/prep" element={<RequireAuth roles={['admin', 'staff']}><PrepSheet /></RequireAuth>} />
        <Route path="/events/:id/pay" element={client(<PaymentForm />)} />
        <Route path="/bookings/new" element={client(<BookingForm />)} />
        <Route path="/payments" element={client(<PaymentHistory />)} />
        <Route path="/dishes" element={admin(<DishList />)} />
        <Route path="/dishes/new" element={admin(<DishForm />)} />
        <Route path="/dishes/:id/edit" element={admin(<DishForm />)} />
        <Route path="/people" element={admin(<PeopleList />)} />
        <Route path="/clients" element={<Navigate to="/people" replace />} />
        <Route path="/account" element={<Account />} />
      </Route>

      <Route path="*" element={<Navigate to="/events" replace />} />
    </Routes>
  );
}
