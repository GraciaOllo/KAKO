import { Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import SellerLayout from "./components/seller/SellerLayout";
import CatalogPage from "./pages/CatalogPage";
import HomePage from "./pages/HomePage";
import ProductDetailPage from "./pages/ProductDetailPage";
import SellerDashboard from "./pages/seller/SellerDashboard";
import SellerProducts from "./pages/seller/SellerProducts";
import AddProduct from "./pages/seller/AddProduct";
import EditProduct from "./pages/seller/EditProduct";

function App() {
  return (
    <Routes>
      {/* Partie publique */}
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="catalogue" element={<CatalogPage />} />
        <Route path="produits/:id" element={<ProductDetailPage />} />
      </Route>

      {/* Espace vendeur */}
      <Route path="/vendeur" element={<SellerLayout />}>
        <Route index element={<SellerDashboard />} />
        <Route path="produits" element={<SellerProducts />} />
        <Route path="produits/nouveau" element={<AddProduct />} />
        <Route path="produits/:id/modifier" element={<EditProduct />} />
      </Route>
    </Routes>
  );
}

export default App;