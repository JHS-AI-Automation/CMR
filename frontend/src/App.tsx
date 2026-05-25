import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import DealList from './pages/DealList';
import DealDetail from './pages/DealDetail';
import Import from './pages/Import';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white border-b border-gray-200 px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center gap-8">
            <h1 className="text-lg font-bold text-gray-900">JHS Acquisitie CRM</h1>
            <div className="flex gap-4">
              <NavLink to="/" end className={({ isActive }) =>
                `px-3 py-1.5 rounded text-sm font-medium ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-900'}`
              }>Dashboard</NavLink>
              <NavLink to="/deals" className={({ isActive }) =>
                `px-3 py-1.5 rounded text-sm font-medium ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-900'}`
              }>Deals</NavLink>
              <NavLink to="/import" className={({ isActive }) =>
                `px-3 py-1.5 rounded text-sm font-medium ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-900'}`
              }>Import</NavLink>
            </div>
          </div>
        </nav>
        <main className="max-w-7xl mx-auto px-6 py-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/deals" element={<DealList />} />
            <Route path="/deals/:id" element={<DealDetail />} />
            <Route path="/import" element={<Import />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
