import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, useParams, useLocation, Link } from 'react-router-dom';
import { StudioProvider, Header, Footer, Home, Gallery, ArtworkDetail, Cart } from './components/studio';
import { AuthProvider, LoginPage, RegisterPage, AccountPage } from './components/auth';
import { artworks } from './lib/catalog';
import './app/globals.css';
import { SimulationWorkspace } from './simulation/workspace';

function ArtworkRoute({ customize = false }: { customize?: boolean }) {
  const { slug } = useParams();
  const { search } = useLocation();
  const selected = customize ? (artworks.find(a => a.slug === new URLSearchParams(search).get('art')) ?? artworks[0]) : artworks.find(a => a.slug === slug);
  return selected ? <ArtworkDetail key={selected.id} art={selected} customizing={customize} /> : <NotFound />;
}
function NotFound() { return <div className="empty section shell"><p className="eyebrow">A little detour · 404</p><h1 className="page-heading">This piece isn’t here.</h1><p>Try the gallery for our current illustrative concepts.</p><Link className="button primary" to="/gallery">Back to the gallery ↗</Link></div>; }
function NavigationEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    const art = artworks.find(a => pathname === `/art/${a.slug}`);
    const title = art?.title ?? ({ '/': 'Art with your story', '/gallery': 'The gallery', '/customize': 'Make it personal', '/cart': 'Your demo cart', '/login': 'Sign in', '/register': 'Create account', '/account': 'Your account', '/simulation': 'Local customer/admin simulation' }[pathname] ?? 'Page not found');
    document.title = `${title} · Dr Creative Studio`;
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
function App() { return <BrowserRouter><AuthProvider><StudioProvider><NavigationEffects /><Header /><main id="main" tabIndex={-1}><Routes><Route path="/" element={<Home />} /><Route path="/gallery" element={<Gallery />} /><Route path="/art/:slug" element={<ArtworkRoute />} /><Route path="/customize" element={<ArtworkRoute customize />} /><Route path="/cart" element={<Cart />} /><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} /><Route path="/account" element={<AccountPage />} /><Route path="/simulation" element={<SimulationWorkspace />} /><Route path="*" element={<NotFound />} /></Routes></main><Footer /></StudioProvider></AuthProvider></BrowserRouter>; }
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
