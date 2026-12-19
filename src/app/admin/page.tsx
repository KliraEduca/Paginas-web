'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowDownToLine, ArrowLeft, ArrowRight, BadgeCheck, Boxes, Check, ChevronDown, CircleDollarSign, ClipboardList, Eye, EyeOff, HeartHandshake, LayoutDashboard, LogOut, Package, Plus, Search, Settings2, ShieldCheck, ShoppingBag, SlidersHorizontal, Sparkles, Users, Warehouse } from 'lucide-react';
import { products as defaultProducts, type Product } from '../catalog';

type Role = 'owner' | 'manager' | 'inventory' | 'sales';
type AdminUser = { id: string; username: string; name: string; role: Role };
type Order = { id: number; name: string; email: string; items: { model: string; size: number; qty: number }[]; total: number; status: string; created: string };
type TeamMember = { id: string | number; name: string; username: string; role: Role; active: boolean };
type InventoryItem = { productId: string; product: string; quantity: number };
type AdminData = { demoMode: boolean; demoAccess: boolean; products: Product[]; inventory: InventoryItem[]; orders: Order[]; team: TeamMember[] };
type Section = 'dashboard' | 'products' | 'inventory' | 'orders' | 'team' | 'settings';

const roleLabel: Record<Role, string> = { owner: 'Propietario', manager: 'Encargado', inventory: 'Equipo de stock', sales: 'Ventas' };
const roleDescriptions: Record<Role, string> = {
  owner: 'Acceso completo: catálogo, stock, pedidos, personal y configuración.',
  manager: 'Gestiona catálogo, inventario y pedidos. No administra cuentas ni configuración.',
  inventory: 'Consulta el catálogo y ajusta existencias. Sin acceso a datos de clientes ni personal.',
  sales: 'Consulta catálogo y pedidos, actualiza el estado de venta. Sin cambios de stock ni personal.',
};
const navItems: { id: Section; title: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', title: 'Resumen', icon: LayoutDashboard },
  { id: 'products', title: 'Productos', icon: Package },
  { id: 'inventory', title: 'Stock', icon: Warehouse },
  { id: 'orders', title: 'Pedidos', icon: ClipboardList },
  { id: 'team', title: 'Equipo', icon: Users },
  { id: 'settings', title: 'Ajustes', icon: Settings2 },
];
const demoLogins: { user: string; password: string; role: Role }[] = [
  { user: 'dueno.demo', password: 'StrataOwner26!', role: 'owner' },
  { user: 'gerente.demo', password: 'StrataGerente26!', role: 'manager' },
  { user: 'stock.demo', password: 'StrataStock26!', role: 'inventory' },
  { user: 'ventas.demo', password: 'StrataVentas26!', role: 'sales' },
];
const sectionTitles: Record<Section, string> = { dashboard: 'Resumen', products: 'Productos', inventory: 'Stock', orders: 'Pedidos', team: 'Equipo', settings: 'Ajustes' };
const orderStatusLabel: Record<string, string> = { new: 'Nuevo', processing: 'Preparando', sent: 'Enviado', cancelled: 'Cancelado' };

function readLocal<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}
function productSlug(value: string) { return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

export default function AdminPage() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [section, setSection] = useState<Section>('dashboard');
  const [data, setData] = useState<AdminData | null>(null);
  const [checking, setChecking] = useState(true);
  const [demoAvailable, setDemoAvailable] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');

  const visibleNav = useMemo(() => navItems.filter((item) => {
    if (item.id === 'team' || item.id === 'settings') return user?.role === 'owner';
    if (item.id === 'inventory') return ['owner', 'manager', 'inventory'].includes(user?.role ?? '');
    if (item.id === 'orders') return ['owner', 'manager', 'sales'].includes(user?.role ?? '');
    return true;
  }), [user]);

  const loadData = useCallback(async () => {
    const response = await fetch('/api/admin/data', { cache: 'no-store' });
    if (!response.ok) throw new Error('No se pudieron cargar los datos del panel.');
    const next = await response.json() as AdminData;
    if (next.demoMode) {
      const localProducts = readLocal<Product[]>('strata-admin-products', []);
      const removedProducts = readLocal<string[]>('strata-admin-removed-products', []);
      const localStock = readLocal<Record<string, number>>('strata-admin-stock', {});
      const localOrders = readLocal<Record<number, string>>('strata-admin-orders', {});
      const localTeam = readLocal<TeamMember[]>('strata-admin-team', []);
      next.products = [...next.products.filter((product) => !localProducts.some((localProduct) => localProduct.id === product.id) && !removedProducts.includes(product.id)), ...localProducts];
      next.inventory = next.products.map((product) => ({ productId: product.id, product: product.name, quantity: localStock[product.id] ?? next.inventory.find((item) => item.productId === product.id)?.quantity ?? 0 }));
      next.orders = next.orders.map((order) => ({ ...order, status: localOrders[order.id] ?? order.status }));
      if (user?.role === 'owner') {
        const localMembers = new Map(localTeam.map((member) => [String(member.id), member]));
        const merged = next.team.map((member) => localMembers.get(String(member.id)) ?? member);
        next.team = [...merged, ...localTeam.filter((member) => !next.team.some((existing) => String(existing.id) === String(member.id)))];
      }
    }
    setData(next);
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/auth', { cache: 'no-store' }).then(async (response) => {
      const result = await response.json() as { user: AdminUser | null; demoMode: boolean };
      if (cancelled) return;
      setDemoAvailable(result.demoMode);
      if (response.ok && result.user) setUser(result.user);
    }).catch(() => { /* La pantalla de acceso se mantiene disponible. */ }).finally(() => {
      if (!cancelled) setChecking(false);
    });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.resolve().then(() => loadData()).catch((reason: Error) => { if (!cancelled) setError(reason.message); });
    return () => { cancelled = true; };
  }, [user, loadData]);

  async function signIn(account?: { user: string; password: string }) {
    setBusy(true);
    setError('');
    const result = account ?? { user: username, password };
    try {
      const response = await fetch('/api/admin/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: result.user, password: result.password }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'No se pudo iniciar sesión.');
      setDemoAvailable(Boolean(body.demoMode));
      setUser(body.user as AdminUser);
      setSection('dashboard');
      setPassword('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo iniciar sesión.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setUser(null);
    setData(null);
    setSection('dashboard');
  }

  async function changeStock(productId: string, quantity: number) {
    if (!data || quantity < 0) return;
    const previous = data.inventory.find((item) => item.productId === productId)?.quantity ?? 0;
    setData({ ...data, inventory: data.inventory.map((item) => item.productId === productId ? { ...item, quantity } : item) });
    try {
      const response = await fetch('/api/admin/data', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'inventory', productId, quantity }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'No se pudo actualizar el stock.');
      if (body.demoMode) localStorage.setItem('strata-admin-stock', JSON.stringify({ ...readLocal<Record<string, number>>('strata-admin-stock', {}), [productId]: quantity }));
      setNotice(`Stock de ${data.inventory.find((item) => item.productId === productId)?.product ?? 'producto'} actualizado.`);
    } catch (reason) {
      setData({ ...data, inventory: data.inventory.map((item) => item.productId === productId ? { ...item, quantity: previous } : item) });
      setError(reason instanceof Error ? reason.message : 'No se pudo actualizar el stock.');
    }
  }

  async function changeOrderStatus(orderId: number, status: string) {
    if (!data) return;
    const previous = data.orders.find((order) => order.id === orderId)?.status;
    setData({ ...data, orders: data.orders.map((order) => order.id === orderId ? { ...order, status } : order) });
    try {
      const response = await fetch('/api/admin/data', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'order-status', orderId, status }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'No se pudo actualizar el pedido.');
      if (body.demoMode) localStorage.setItem('strata-admin-orders', JSON.stringify({ ...readLocal<Record<number, string>>('strata-admin-orders', {}), [orderId]: status }));
      setNotice(`Pedido #${orderId} actualizado.`);
    } catch (reason) {
      if (previous) setData({ ...data, orders: data.orders.map((order) => order.id === orderId ? { ...order, status: previous } : order) });
      setError(reason instanceof Error ? reason.message : 'No se pudo actualizar el pedido.');
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    const formElement = event.currentTarget;
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name')).trim();
    const photo = String(form.get('photo')).trim() || '/images/strata-studio-detail.jpg';
    const payload: Product = {
      id: productSlug(name), name, photo, photos: [photo], price: Number(form.get('price')),
      type: String(form.get('type')).trim(), color: String(form.get('color')).trim(), text: String(form.get('description')).trim(),
      popular: form.get('popular') === 'on', features: String(form.get('features')).split(',').map((feature) => feature.trim()).filter(Boolean),
    };
    try {
      if (data.demoMode) {
        const updated = [...data.products.filter((product) => product.id !== payload.id), payload];
        localStorage.setItem('strata-admin-products', JSON.stringify(updated.filter((product) => { const base = defaultProducts.find((item) => item.id === product.id); return !base || JSON.stringify(base) !== JSON.stringify(product); })));
        localStorage.setItem('strata-admin-removed-products', JSON.stringify(readLocal<string[]>('strata-admin-removed-products', []).filter((id) => id !== payload.id)));
        localStorage.setItem('strata-admin-stock', JSON.stringify({ ...readLocal<Record<string, number>>('strata-admin-stock', {}), [payload.id]: 0 }));
        setData({ ...data, products: updated, inventory: [...data.inventory.filter((item) => item.productId !== payload.id), { productId: payload.id, product: payload.name, quantity: 0 }] });
      } else {
        const response = await fetch('/api/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, description: payload.text }) });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || 'No se pudo crear el producto.');
        await loadData();
      }
      formElement.reset();
      setNotice(`${payload.name} añadido al catálogo.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo guardar el producto.');
    } finally {
      setBusy(false);
    }
  }

  async function updateProduct(event: FormEvent<HTMLFormElement>, original: Product) {
    event.preventDefault();
    if (!data) return;
    const form = new FormData(event.currentTarget);
    const photo = String(form.get('photo')).trim() || original.photo;
    const payload: Product = {
      ...original,
      name: String(form.get('name')).trim(),
      photo,
      photos: [photo],
      price: Number(form.get('price')),
      type: String(form.get('type')).trim(),
      color: String(form.get('color')).trim(),
      text: String(form.get('description')).trim(),
      popular: form.get('popular') === 'on',
      features: String(form.get('features')).split(',').map((feature) => feature.trim()).filter(Boolean),
    };
    setBusy(true);
    setError('');
    try {
      if (data.demoMode) {
        const updated = data.products.map((product) => product.id === original.id ? payload : product);
        localStorage.setItem('strata-admin-products', JSON.stringify(updated.filter((product) => { const base = defaultProducts.find((item) => item.id === product.id); return !base || JSON.stringify(base) !== JSON.stringify(product); })));
        setData({ ...data, products: updated, inventory: data.inventory.map((item) => item.productId === original.id ? { ...item, product: payload.name } : item) });
      } else {
        const response = await fetch(`/api/products/${encodeURIComponent(original.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, description: payload.text }) });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || 'No se pudo editar el modelo.');
        await loadData();
      }
      setNotice(`${payload.name} actualizado.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo editar el modelo.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!data) return;
    if (data.products.length <= 1) { setError('Mantén al menos un modelo en el catálogo.'); return; }
    if (!window.confirm(`¿Retirar ${product.name} del catálogo?`)) return;
    try {
      if (data.demoMode) {
        const updated = data.products.filter((entry) => entry.id !== product.id);
        localStorage.setItem('strata-admin-removed-products', JSON.stringify([...readLocal<string[]>('strata-admin-removed-products', []), product.id]));
        localStorage.setItem('strata-admin-products', JSON.stringify(readLocal<Product[]>('strata-admin-products', []).filter((entry) => entry.id !== product.id)));
        setData({ ...data, products: updated, inventory: data.inventory.filter((item) => item.productId !== product.id) });
      } else {
        const response = await fetch(`/api/products/${encodeURIComponent(product.id)}`, { method: 'DELETE' });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || 'No se pudo retirar el producto.');
        await loadData();
      }
      setNotice(`${product.name} retirado del catálogo.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo retirar el producto.');
    }
  }

  async function saveTeamMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const member: TeamMember = { id: `demo-${Date.now()}`, name: String(form.get('name')).trim(), username: String(form.get('username')).trim(), role: String(form.get('role')) as Role, active: true };
    const passwordValue = String(form.get('password'));
    if (data.demoMode) {
      const updated = [...data.team, member];
      localStorage.setItem('strata-admin-team', JSON.stringify([...readLocal<TeamMember[]>('strata-admin-team', []), member]));
      setData({ ...data, team: updated });
      setNotice('Usuario añadido a la vista de demostración. En modo demo no puede iniciar sesión.');
      formElement.reset();
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/admin/team', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...member, password: passwordValue }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'No se pudo crear la cuenta.');
      await loadData();
      formElement.reset();
      setNotice(`Cuenta de ${member.name} creada con rol ${roleLabel[member.role]}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo crear la cuenta.');
    } finally {
      setBusy(false);
    }
  }

  async function updateTeamRole(member: TeamMember, role: Role, active = member.active) {
    if (!data) return;
    if (data.demoMode) {
      const updated = data.team.map((entry) => entry.id === member.id ? { ...entry, role, active } : entry);
      setData({ ...data, team: updated });
      localStorage.setItem('strata-admin-team', JSON.stringify(updated.filter((entry) => String(entry.id).startsWith('demo-') && entry.id !== 'demo-owner')));
      setNotice('Permisos actualizados en esta demostración.');
      return;
    }
    try {
      const response = await fetch('/api/admin/team', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: member.id, role, active }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'No se pudieron actualizar los permisos.');
      await loadData();
      setNotice('Permisos del equipo actualizados.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudieron actualizar los permisos.');
    }
  }

  const filteredProducts = useMemo(() => (data?.products ?? []).filter((product) => `${product.name} ${product.type} ${product.color} ${product.text} ${product.features.join(' ')}`.toLocaleLowerCase('es').includes(search.toLocaleLowerCase('es'))), [data, search]);

  if (checking) return <main className="admin-loading"><span className="admin-spinner" /><p>Abriendo espacio de trabajo…</p></main>;
  if (!user) return <main className="admin-login-page">
    <div className="admin-login-backdrop" aria-hidden="true"><aside><span className="admin-login-wordmark">STRATA<span>®</span></span><div><p>OPERATIONS / 2026</p><h2>Un espacio claro<br />para cada decisión.</h2></div><div className="ghost-dashboard"><div /><div /><div /><div /></div></aside></div>
    <div className="admin-login-shade"><section className="admin-login-card">
      <Link href="/" className="admin-login-brand"><span className="admin-mark" />STRATA<sup>®</sup><span>STUDIO / ADMIN</span></Link>
      <div className="admin-login-copy"><span className="admin-eyebrow"><ShieldCheck size={14} /> ACCESO DE EQUIPO</span><h1>Bienvenido<br />de nuevo.</h1><p>Inicia sesión con la cuenta asignada por el propietario de la tienda.</p></div>
      <form className="admin-login-form" onSubmit={(event) => { event.preventDefault(); void signIn(); }}>
        <label>Usuario<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="tu.usuario" required /></label>
        <label>Contraseña<span className="admin-password-wrap"><input autoComplete="current-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Tu contraseña" required /><button type="button" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button className="admin-primary" disabled={busy}>{busy ? 'Verificando acceso…' : 'Entrar al panel'}<ArrowRight size={16} /></button>
      </form>
      {demoAvailable ? <div className="demo-access"><div className="demo-access-heading"><span>ACCESOS DIRECTOS DE DEMO</span><span className="demo-temp">TEMPORALES</span></div><p>Elige un rol para explorar la experiencia sin configurar cuentas.</p><div className="demo-role-grid">{demoLogins.map((account) => <button key={account.role} onClick={() => { void signIn({ user: account.user, password: account.password }); }} disabled={busy}><span>{roleLabel[account.role]}</span><ArrowRight size={14} /></button>)}</div></div> : <div className="demo-access"><p>El acceso de demostración está desactivado. Usa las credenciales que te asignó el propietario.</p></div>}
      <Link className="admin-login-back" href="/"><ArrowLeft size={14} /> Volver a la tienda</Link>
    </section></div>
  </main>;

  return <main className="admin-shell">
    <aside className="admin-sidebar">
      <Link href="/" className="admin-side-brand"><span className="admin-mark" />STRATA<sup>®</sup></Link>
      <div className="admin-store-chip"><span className="store-dot" /><span><strong>STRATA Store</strong><small>Panel de administración</small></span><ChevronDown size={14} /></div>
      <p className="admin-nav-label">ESPACIO DE TRABAJO</p>
      <nav className="admin-nav" aria-label="Administración">{visibleNav.map((item) => { const Icon = item.icon; const badge = item.id === 'orders' ? data?.orders.filter((order) => order.status === 'new').length : 0; return <button key={item.id} className={section === item.id ? 'active' : ''} onClick={() => { setSection(item.id); setError(''); setNotice(''); }}><Icon size={17} /><span>{item.title}</span>{Boolean(badge) && <small>{badge}</small>}</button>; })}</nav>
      <div className="admin-sidebar-bottom"><div className="admin-sidebar-help"><Sparkles size={16} /><span><strong>Vista de ejemplo</strong><small>Prueba distintos permisos</small></span></div><Link href="/" className="admin-shop-link"><ArrowLeft size={15} /> Volver a la tienda</Link><div className="admin-identity"><span className="admin-avatar">{user.name.slice(0, 1)}</span><span><strong>{user.name}</strong><small>{roleLabel[user.role]}</small></span><button onClick={() => void signOut()} aria-label="Cerrar sesión"><LogOut size={16} /></button></div></div>
    </aside>

    <section className="admin-workspace">
      <header className="admin-topbar"><div><span className="admin-breadcrumb">STRATA STORE <span>/</span> {sectionTitles[section].toUpperCase()}</span><h1>{sectionTitles[section]}</h1></div><div className="admin-top-actions"><span className="admin-date">{new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' }).format(new Date())}</span><button className="admin-view-store" onClick={() => window.open('/', '_blank', 'noopener,noreferrer')}><Eye size={15} /> Ver tienda</button></div></header>
      {data?.demoAccess && <div className="admin-demo-banner"><Sparkles size={16} /><span><strong>Modo demostración</strong> · {data.demoMode ? 'Los cambios se guardan solo en este navegador.' : 'Este catálogo y sus pedidos pertenecen a una base de ejemplo; no uses datos reales.'}</span><span className="demo-temp">TEMPORAL</span></div>}
      {error && <div className="admin-alert admin-alert-error" role="alert">{error}<button onClick={() => setError('')}>Cerrar</button></div>}
      {notice && <div className="admin-alert admin-alert-success" role="status"><Check size={15} />{notice}<button onClick={() => setNotice('')}>Cerrar</button></div>}
      {!data ? <div className="admin-empty-panel"><Boxes size={30} /><h2>Conecta el espacio de datos</h2><p>La pantalla se abrirá con los datos cuando se haya ejecutado la migración de administración.</p></div> : <>
        {section === 'dashboard' && <Dashboard data={data} role={user.role} onNavigate={setSection} />}
        {section === 'products' && <ProductsPanel products={filteredProducts} search={search} setSearch={setSearch} role={user.role} demoMode={data.demoMode} onSave={saveProduct} onUpdate={updateProduct} onDelete={deleteProduct} busy={busy} />}
        {section === 'inventory' && <InventoryPanel inventory={data.inventory} role={user.role} onChange={changeStock} />}
        {section === 'orders' && <OrdersPanel orders={data.orders} role={user.role} onChange={changeOrderStatus} />}
        {section === 'team' && <TeamPanel team={data.team} demoMode={data.demoMode} onCreate={saveTeamMember} onUpdate={updateTeamRole} busy={busy} />}
        {section === 'settings' && <SettingsPanel demoMode={data.demoMode} />}
      </>}
      <footer className="admin-workspace-footer"><span>STRATA® / OPERATIONS</span><span>Diseñado para que cada equipo vea lo que necesita.</span></footer>
    </section>
  </main>;
}

function Dashboard({ data, role, onNavigate }: { data: AdminData; role: Role; onNavigate: (section: Section) => void }) {
  const lowStock = data.inventory.filter((item) => item.quantity <= 5);
  const revenue = data.orders.filter((order) => order.status !== 'cancelled').reduce((sum, order) => sum + order.total, 0);
  const canSeeOrders = ['owner', 'manager', 'sales'].includes(role);
  return <div className="admin-content">
    <section className="admin-welcome"><div><p className="admin-eyebrow">BUEN DÍA, {roleLabel[role].toUpperCase()}</p><h2>Todo en su lugar.<br /><span>Seguimos avanzando.</span></h2><p>Este es el pulso de la tienda. Accede a lo que necesitas, sin ruido.</p></div><div className="welcome-mark"><Activity size={25} /><span>TIENDA<br />EN LÍNEA</span><strong>●</strong></div></section>
    <div className="admin-stat-grid"><StatCard icon={Package} label="Productos activos" value={String(data.products.length).padStart(2, '0')} foot="En el catálogo" /><StatCard icon={Warehouse} label="Pares en stock" value={String(data.inventory.reduce((sum, item) => sum + item.quantity, 0)).padStart(2, '0')} foot={`${lowStock.length} referencias con stock bajo`} alert={lowStock.length > 0} />{canSeeOrders && <StatCard icon={ShoppingBag} label="Pedidos por preparar" value={String(data.orders.filter((order) => order.status === 'new').length).padStart(2, '0')} foot="Pendientes de revisión" />}{role === 'owner' && <StatCard icon={CircleDollarSign} label="Ventas de ejemplo" value={`${revenue.toLocaleString('es-AR')} €`} foot="Pedidos registrados" />}</div>
    <div className="admin-dashboard-grid"><section className="admin-card dashboard-stock-card"><div className="admin-card-heading"><div><p className="admin-eyebrow">INVENTARIO</p><h3>Stock que atender</h3></div><button className="admin-text-button" onClick={() => onNavigate('inventory')}>Ver stock <ArrowRight size={14} /></button></div>{lowStock.length ? lowStock.map((item) => <div className="low-stock-line" key={item.productId}><span className="stock-indicator" /><span><strong>{item.product}</strong><small>{item.quantity} pares disponibles</small></span><span className="stock-low-label">{item.quantity === 0 ? 'Agotado' : 'Bajo'}</span></div>) : <div className="admin-empty-inline"><BadgeCheck size={19} /> Todo el stock está en niveles saludables.</div>}</section>
      {canSeeOrders && <section className="admin-card dashboard-order-card"><div className="admin-card-heading"><div><p className="admin-eyebrow">ÚLTIMOS MOVIMIENTOS</p><h3>Pedidos recientes</h3></div><button className="admin-text-button" onClick={() => onNavigate('orders')}>Ver todos <ArrowRight size={14} /></button></div>{data.orders.slice(0, 3).map((order) => <div className="recent-order" key={order.id}><span className="order-number">#{order.id}</span><span><strong>{order.name}</strong><small>{order.items.reduce((sum, item) => sum + item.qty, 0)} par(es) · {new Date(order.created).toLocaleDateString('es-AR')}</small></span><span className={`status-pill status-${order.status}`}>{orderStatusLabel[order.status]}</span></div>)}</section>}</div>
    <section className="admin-role-note"><ShieldCheck size={18} /><span><strong>Tu acceso: {roleLabel[role]}.</strong> {roleDescriptions[role]}</span></section>
  </div>;
}

function StatCard({ icon: Icon, label, value, foot, alert = false }: { icon: typeof Package; label: string; value: string; foot: string; alert?: boolean }) {
  return <article className={`admin-stat-card ${alert ? 'has-alert' : ''}`}><div className="stat-top"><span>{label}</span><Icon size={16} /></div><strong className="stat-value">{value}</strong><small>{foot}</small></article>;
}

function ProductsPanel({ products, search, setSearch, role, demoMode, onSave, onUpdate, onDelete, busy }: { products: Product[]; search: string; setSearch: (value: string) => void; role: Role; demoMode: boolean; onSave: (event: FormEvent<HTMLFormElement>) => void; onUpdate: (event: FormEvent<HTMLFormElement>, product: Product) => void; onDelete: (product: Product) => void; busy: boolean }) {
  const canEdit = role === 'owner' || role === 'manager';
  return <div className="admin-content"><div className="admin-section-intro"><div><p className="admin-eyebrow">CATÁLOGO / {products.length} MODELOS</p><h2>Una colección con intención.</h2><p>Consulta características, tipo de uso y referencias disponibles.</p></div><label className="admin-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar producto…" /></label></div>
    {canEdit && <details className="admin-card add-product-card"><summary><span><Plus size={16} /> Añadir un modelo</span><small>{demoMode ? 'Guardado local de demo' : 'Nuevo producto en base de datos'}</small></summary><form className="admin-product-form" onSubmit={onSave}><label>Nombre<input name="name" required minLength={2} placeholder="Nombre del modelo" /></label><label>Precio (€)<input name="price" type="number" min="1" required placeholder="149" /></label><label>Tipo<input name="type" required placeholder="Running, Trail…" /></label><label>Color<input name="color" required placeholder="Negro / Blanco" /></label><label className="wide-field">Imagen principal<input name="photo" placeholder="/images/modelo.jpg" /></label><label className="wide-field">Descripción<input name="description" required minLength={5} placeholder="Materiales, amortiguación y uso recomendado" /></label><label className="wide-field">Características<input name="features" placeholder="Malla ligera, Suela flexible, Uso diario" /></label><label className="admin-check-field"><input name="popular" type="checkbox" /> Marcar como popular</label><button className="admin-button-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar modelo'}<ArrowRight size={15} /></button></form></details>}
    <div className="admin-product-grid">{products.map((product) => <article className="admin-product-card" key={product.id}><div className="admin-product-photo"><img src={product.photo} alt={product.name} />{product.popular && <span>POPULAR</span>}</div><div className="admin-product-info"><div><small>{product.type}</small><h3>{product.name}</h3></div><strong>{product.price} €</strong></div><p>{product.color} · {product.text}</p><div className="admin-feature-row">{product.features.slice(0, 3).map((feature) => <span key={feature}>{feature}</span>)}</div>{canEdit && <details className="admin-product-editor"><summary><SlidersHorizontal size={14} /> Editar detalles</summary><form onSubmit={(event) => onUpdate(event, product)}><label>Nombre<input name="name" defaultValue={product.name} required /></label><div className="admin-form-pair"><label>Precio (€)<input name="price" type="number" min="1" defaultValue={product.price} required /></label><label>Tipo<input name="type" defaultValue={product.type} required /></label></div><label>Color<input name="color" defaultValue={product.color} required /></label><label>Imagen<input name="photo" defaultValue={product.photo} required /></label><label>Descripción<input name="description" defaultValue={product.text} required /></label><label>Características<input name="features" defaultValue={product.features.join(', ')} /></label><label className="admin-check-field"><input type="checkbox" name="popular" defaultChecked={product.popular} /> Modelo popular</label><button className="admin-button-primary" disabled={busy}>Guardar cambios <Check size={14} /></button>{role === 'owner' && <button type="button" className="admin-delete-button" onClick={() => void onDelete(product)}>Retirar producto</button>}</form></details>}</article>)}</div>
    {!products.length && <div className="admin-empty-panel"><Search size={25} /><h2>No hay coincidencias</h2><p>Prueba con otro modelo o característica.</p></div>}
    {!canEdit && <p className="admin-readonly-note"><Eye size={15} /> Vista de solo lectura. Tu rol puede consultar el catálogo, pero no modificarlo.</p>}
  </div>;
}

function InventoryPanel({ inventory, role, onChange }: { inventory: InventoryItem[]; role: Role; onChange: (id: string, quantity: number) => void }) {
  const canEdit = ['owner', 'manager', 'inventory'].includes(role);
  const [query, setQuery] = useState('');
  const rows = inventory.filter((item) => item.product.toLocaleLowerCase('es').includes(query.toLocaleLowerCase('es')));
  return <div className="admin-content"><div className="admin-section-intro"><div><p className="admin-eyebrow">OPERACIONES / INVENTARIO</p><h2>Stock, a primera vista.</h2><p>Unidades disponibles por modelo. {canEdit ? 'Ajusta las existencias al recibir o despachar pares.' : 'Vista de consulta para el equipo de ventas.'}</p></div><label className="admin-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar modelo…" /></label></div>
    <div className="admin-inventory-summary"><span><Boxes size={18} /> {inventory.reduce((sum, item) => sum + item.quantity, 0)} pares en total</span><span>{inventory.filter((item) => item.quantity <= 5).length} con stock bajo</span></div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>MODELO</th><th>ESTADO</th><th>DISPONIBLES</th><th>ACTUALIZAR</th></tr></thead><tbody>{rows.map((item) => <tr key={item.productId}><td><strong>{item.product}</strong><small>SKU / {item.productId.toUpperCase()}</small></td><td><span className={`stock-state ${item.quantity === 0 ? 'empty' : item.quantity <= 5 ? 'low' : 'healthy'}`}><i />{item.quantity === 0 ? 'Agotado' : item.quantity <= 5 ? 'Stock bajo' : 'Disponible'}</span></td><td><strong className="inventory-quantity">{item.quantity}<small> pares</small></strong></td><td>{canEdit ? <div className="stock-stepper"><button onClick={() => onChange(item.productId, Math.max(0, item.quantity - 1))} aria-label={`Quitar un par de ${item.product}`}>−</button><span>{item.quantity}</span><button onClick={() => onChange(item.productId, item.quantity + 1)} aria-label={`Añadir un par de ${item.product}`}>+</button></div> : <span className="admin-read-only">Solo lectura</span>}</td></tr>)}</tbody></table></div>
    <div className="admin-role-note"><ShieldCheck size={18} /><span><strong>Acceso de {roleLabel[role]}.</strong> El equipo de stock puede ajustar unidades, pero no cambia precios, productos, usuarios ni datos de clientes.</span></div>
  </div>;
}

function OrdersPanel({ orders, role, onChange }: { orders: Order[]; role: Role; onChange: (id: number, status: string) => void }) {
  return <div className="admin-content"><div className="admin-section-intro"><div><p className="admin-eyebrow">VENTA / SEGUIMIENTO</p><h2>Pedidos en movimiento.</h2><p>Revisa el estado y acompaña cada compra hasta su entrega.</p></div><div className="admin-orders-count"><strong>{orders.length.toString().padStart(2, '0')}</strong><span>pedidos</span></div></div>
    <div className="admin-order-list">{orders.map((order) => <article className="admin-order-card" key={order.id}><div className="order-main"><span className="order-number">#{order.id}</span><div><h3>{order.name}</h3><p>{order.email}</p></div><span className={`status-pill status-${order.status}`}>{orderStatusLabel[order.status] ?? order.status}</span></div><div className="order-items">{order.items.map((item, index) => <span key={`${item.model}-${index}`}><Package size={14} /> {item.model} <small>· Talla {item.size} · {item.qty} par(es)</small></span>)}</div><div className="order-bottom"><span>{new Date(order.created).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}</span><strong>{order.total} €</strong><label>Estado<select value={order.status} onChange={(event) => onChange(order.id, event.target.value)}><option value="new">Nuevo</option><option value="processing">Preparando</option><option value="sent">Enviado</option><option value="cancelled">Cancelado</option></select></label></div></article>)}</div>
    {!orders.length && <div className="admin-empty-panel"><ShoppingBag size={26} /><h2>Aún no hay pedidos</h2><p>Cuando llegue la primera compra, la verás aquí.</p></div>}
    <p className="admin-readonly-note"><HeartHandshake size={15} /> {role === 'sales' ? 'Ventas puede consultar pedidos y actualizar su estado; la gestión de equipo y stock queda fuera de este acceso.' : 'Los datos de contacto se muestran solo a los roles autorizados para gestionar ventas.'}</p>
  </div>;
}

function TeamPanel({ team, demoMode, onCreate, onUpdate, busy }: { team: TeamMember[]; demoMode: boolean; onCreate: (event: FormEvent<HTMLFormElement>) => void; onUpdate: (member: TeamMember, role: Role, active?: boolean) => void; busy: boolean }) {
  return <div className="admin-content"><div className="admin-section-intro"><div><p className="admin-eyebrow">PERSONAS / PERMISOS</p><h2>El equipo correcto.</h2><p>El propietario asigna un acceso según la tarea. Cada persona ve lo necesario y nada más.</p></div><div className="team-count"><Users size={18} /> {team.length} accesos</div></div>
    <div className="admin-role-cards">{(['manager', 'inventory', 'sales'] as Role[]).map((role) => <article key={role}><span className="role-symbol">{role === 'manager' ? <LayoutDashboard size={16} /> : role === 'inventory' ? <Warehouse size={16} /> : <ShoppingBag size={16} />}</span><h3>{roleLabel[role]}</h3><p>{roleDescriptions[role]}</p></article>)}</div>
    <details className="admin-card add-product-card team-add-card"><summary><span><Plus size={16} /> Invitar a una persona</span><small>{demoMode ? 'Vista de ejemplo' : 'Cuenta protegida en base de datos'}</small></summary><form className="admin-product-form" onSubmit={onCreate}><label>Nombre<input name="name" required minLength={2} placeholder="Nombre y apellido" /></label><label>Usuario<input name="username" required pattern="[a-z0-9._-]{3,60}" placeholder="nombre.apellido" /></label><label>Rol<select name="role" defaultValue="inventory"><option value="manager">Encargado</option><option value="inventory">Equipo de stock</option><option value="sales">Ventas</option><option value="owner">Propietario</option></select></label><label>Contraseña inicial<input name="password" type="password" minLength={10} required placeholder="Mínimo 10 caracteres" /></label><button className="admin-button-primary" disabled={busy}>{busy ? 'Guardando…' : 'Crear acceso'}<ArrowRight size={15} /></button></form></details>
    <div className="admin-team-list"><div className="admin-team-list-head"><span>PERSONA</span><span>PERMISOS</span><span>ESTADO</span></div>{team.map((member) => <article key={member.id} className={member.active ? '' : 'is-inactive'}><div className="team-person"><span className="admin-avatar">{member.name.slice(0, 1)}</span><span><strong>{member.name}</strong><small>@{member.username}</small></span></div><select value={member.role} disabled={member.id === 'demo-owner'} onChange={(event) => onUpdate(member, event.target.value as Role)} aria-label={`Rol de ${member.name}`}>{Object.entries(roleLabel).map(([role, label]) => <option key={role} value={role}>{label}</option>)}</select><button className={`team-status ${member.active ? 'active' : ''}`} onClick={() => member.id !== 'demo-owner' && onUpdate(member, member.role, !member.active)} disabled={member.id === 'demo-owner'}><i />{member.active ? 'Activo' : 'Pausado'}</button></article>)}</div>
    {demoMode && <p className="admin-readonly-note"><Sparkles size={15} /> El equipo se simula en este navegador. Para crear accesos reales, conecta la base de datos; las contraseñas se guardan cifradas con hash.</p>}
  </div>;
}

function SettingsPanel({ demoMode }: { demoMode: boolean }) {
  const [saved, setSaved] = useState(false);
  const [storeName, setStoreName] = useState(() => typeof window === 'undefined' ? 'STRATA Store' : readLocal('strata-admin-store-name', 'STRATA Store'));
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    localStorage.setItem('strata-admin-store-name', storeName);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2800);
  }
  return <div className="admin-content"><div className="admin-section-intro"><div><p className="admin-eyebrow">TIENDA / PREFERENCIAS</p><h2>La última palabra.</h2><p>Ajustes generales para la operación diaria del negocio.</p></div><span className="admin-owner-badge"><ShieldCheck size={15} /> Solo propietario</span></div><form className="admin-card settings-form" onSubmit={save}><div><p className="admin-eyebrow">IDENTIDAD</p><h3>Nombre de la tienda</h3><p>Se usa en el panel y la comunicación interna.</p></div><label>Nombre<input value={storeName} onChange={(event) => setStoreName(event.target.value)} /></label><button className="admin-button-primary">{saved ? <><Check size={15} /> Guardado</> : <>Guardar cambios <ArrowRight size={15} /></>}</button></form><div className="admin-settings-note"><SlidersHorizontal size={17} /><span><strong>{demoMode ? 'Los ajustes son de muestra.' : 'Configuración de administración.'}</strong> Antes de abrir al público, configura los datos reales del negocio y reemplaza el acceso demo.</span></div><div className="admin-settings-row"><span><span className="settings-icon"><ShieldCheck size={17} /></span><span><strong>Sesiones protegidas</strong><small>Cookie segura con vencimiento a las 8 horas.</small></span></span><BadgeCheck size={18} /></div><div className="admin-settings-row"><span><span className="settings-icon"><ArrowDownToLine size={17} /></span><span><strong>Datos de ejemplo</strong><small>Los accesos rápidos son temporales y se pueden desactivar.</small></span></span><span className="demo-temp">DEMO</span></div></div>;
}
