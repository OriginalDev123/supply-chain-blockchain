import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Login from './components/Login';
import Master from './components/Master';
import Home from './components/Home';
import ProducerDashboard from './components/ProducerDashboard';
import IntermediaryDashboard from './components/IntermediaryDashboard';
import RetailerDashboard from './components/RetailerDashboard';
import ProductList from './components/ProductList';
import PublicTrace from './components/PublicTrace';
import PaymentDashboard from './components/PaymentDashboard';
import AdminDashboard from './components/AdminDashboard';
import AccountProfile from './components/AccountProfile';
import HelpGuide from './components/HelpGuide';
import './App.css';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/master" element={<Master />}>
        <Route path="trang-chu" element={<Home />} />
        <Route path="san-pham" element={<ProductList />} />
        <Route path="nong-dan" element={<ProducerDashboard />} />
        <Route path="van-chuyen" element={<IntermediaryDashboard />} />
        <Route path="ban-le" element={<RetailerDashboard />} />
        <Route path="truy-xuat" element={<PublicTrace />} />
        <Route path="thanh-toan" element={<PaymentDashboard />} />
        <Route path="quan-ly" element={<AdminDashboard />} />
        <Route path="ho-so" element={<AccountProfile />} />
        <Route path="huong-dan" element={<HelpGuide />} />
      </Route>
    </Routes>
  );
}

export default App;
