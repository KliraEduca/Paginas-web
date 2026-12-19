'use client';

import { FormEvent, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { Heart, Menu, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Item, Product, products, sizes } from './catalog';

const panelTitles = ['', 'Colección', 'Nosotros', 'Favoritos', 'Bolsa', 'Elige tu talla', 'Finalizar pedido', 'Pedido confirmado', 'Menú'];

export default function Home() {
  const [catalog, setCatalog] = useState<Product[]>(products);
  const [index, setIndex] = useState(0);
  const [panel, show] = useState(0);
  const [size, pick] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [cart, bag] = useState<Item[]>([]);
  const [likes, like] = useState<string[]>([]);
  const [ready, load] = useState(false);
  const [busy, wait] = useState(false);
  const [error, warn] = useState('');
  const [order, done] = useState(0);
  const [holdingConfirm, setHoldingConfirm] = useState(false);
  const [menuOrigin, setMenuOrigin] = useState('50% 40%');
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef(0);
  const galleryTouchStart = useRef(0);
  const p = catalog[index] ?? catalog[0];
  const popularProducts = catalog.filter((item) => item.popular);
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const total = cart.reduce((sum, item) => sum + (catalog.find((product) => product.id === item.model)?.price ?? 0) * item.qty, 0);
  const match = cart.findIndex((item) => item.model === p.id && item.size === size);

  function change(next: number) {
    setIndex((next + catalog.length) % catalog.length);
    pick(0);
    setPhotoIndex(0);
  }
  function scrollTo(id: string) {
    show(0);
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80);
  }
  function toggleFavorite(i: number) {
    const id = catalog[i].id;
    like((current) => current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id]);
  }
  function favoriteButton(i: number) {
    const saved = likes.includes(catalog[i].id);
    return <button className={`icon-button favorite-button ${saved ? 'is-favorite' : ''}`} aria-label={saved ? 'Quitar de favoritos' : 'Guardar en favoritos'} aria-pressed={saved} onClick={() => toggleFavorite(i)}><Heart className="liquid-heart" fill={saved ? 'currentColor' : 'none'} /></button>;
  }
  function openMenu(event: ReactMouseEvent<HTMLButtonElement>) {
    const panelLeft = Math.max(0, window.innerWidth - 460);
    setMenuOrigin(`${Math.max(0, event.clientX - panelLeft)}px ${event.clientY}px`);
    show(8);
  }
  function beginHoldConfirm(event: ReactPointerEvent<HTMLButtonElement>) {
    if (busy || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    const form = event.currentTarget.form;
    setHoldingConfirm(true);
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      setHoldingConfirm(false);
      form?.requestSubmit();
    }, 850);
  }
  function cancelHoldConfirm() {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHoldingConfirm(false);
  }
  function updateQuantity(i: number, quantity: number) {
    bag((current) => current.map((item, at) => at === i ? { ...item, qty: quantity } : item).filter((item) => item.qty > 0));
  }

  useEffect(() => {
    let saved: { cart?: { model: string | number; size: number; qty: number }[]; likes?: (string | number)[] } = {};
    try { saved = JSON.parse(localStorage.strata || '{}'); } catch { /* Ignore unavailable or invalid local storage. */ }
    window.requestAnimationFrame(() => {
      const restoredCart = (saved.cart ?? []).flatMap((item) => {
        const model = typeof item.model === 'number' ? products[item.model]?.id : item.model;
        return model && Number.isInteger(item.size) && Number.isInteger(item.qty) ? [{ ...item, model }] : [];
      });
      const restoredLikes = (saved.likes ?? []).map((id) => typeof id === 'number' ? products[id]?.id : id).filter((id): id is string => typeof id === 'string');
      bag(restoredCart);
      like(restoredLikes);
      load(true);
    });
  }, []);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/products').then((response) => response.ok ? response.json() as Promise<Product[]> : null).then((items) => {
      if (!items?.length || cancelled) return;
      let localProducts: Product[] = [];
      let removedProducts: string[] = [];
      try {
        localProducts = JSON.parse(localStorage.getItem('strata-admin-products') || '[]');
        removedProducts = JSON.parse(localStorage.getItem('strata-admin-removed-products') || '[]');
      } catch { /* Conserva el catálogo del servidor ante datos locales inválidos. */ }
      const visibleProducts = [...items.filter((item) => !removedProducts.includes(item.id) && !localProducts.some((localItem) => localItem.id === item.id)), ...localProducts];
      setCatalog(visibleProducts);
      const requestedId = new URLSearchParams(window.location.search).get('producto');
      const requestedIndex = requestedId ? visibleProducts.findIndex((item) => item.id === requestedId) : -1;
      if (requestedIndex >= 0) {
        setIndex(requestedIndex);
        show(5);
        window.history.replaceState({}, '', window.location.pathname);
      }
    }).catch(() => { /* El catálogo local permanece disponible si falla la API. */ });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (ready) localStorage.strata = JSON.stringify({ cart, likes });
  }, [cart, likes, ready]);
  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    if (panel && !modal.open) modal.showModal();
    if (!panel && modal.open) modal.close();
    function onKey(event: KeyboardEvent) {
      if (!panel && ['ArrowRight', 'ArrowLeft'].includes(event.key)) {
        setIndex((current) => (current + (event.key === 'ArrowLeft' ? -1 : 1) + catalog.length) % catalog.length);
        pick(0);
        setPhotoIndex(0);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel, index, catalog.length]);

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    wait(true);
    warn('');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(event.currentTarget)), items: cart }),
      });
      if (!response.ok) throw new Error('Order request failed');
      done((await response.json()).id);
      bag([]);
      show(7);
    } catch {
      warn('No se pudo registrar el pedido. Revisa tus datos e inténtalo de nuevo.');
    } finally {
      wait(false);
    }
  }

  const nav = <>
    <button onClick={() => scrollTo('inicio')}>Inicio</button>
    <button onClick={() => scrollTo('coleccion')}>Colección</button>
    <Link href="/catalogo">Catálogo</Link>
    <button onClick={() => scrollTo('historia')}>Nosotros</button>
  </>;
  const shoe = (i: number, className = 'shoe') => <img className={className} src={catalog[i].photo} alt={`${catalog[i].name} de STRATA`} />;

  return <main onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={(event) => {
    const delta = touchStart.current - event.changedTouches[0].clientX;
    if (!panel && Math.abs(delta) > 55) change(index + Math.sign(delta));
  }}>
    <section className="hero" id="inicio" aria-label="Inicio">
      <header className="site-header">
        <button className="wordmark" onClick={() => scrollTo('inicio')} aria-label="STRATA inicio"><span className="mark" />STRATA<sup>®</sup></button>
        <nav className="desktop-nav" aria-label="Principal">{nav}</nav>
        <div className="header-actions">
          <button className={`icon-button favorite-nav favorite-button ${likes.length ? 'is-favorite' : ''}`} aria-label="Favoritos" aria-pressed={Boolean(likes.length)} onClick={() => show(3)}><Heart className="liquid-heart" fill={likes.length ? 'currentColor' : 'none'} /></button>
          <button className="bag-button" onClick={() => show(4)}><ShoppingBag /><span>Bolsa</span><span className="bag-count">{count}</span></button>
          <button className="icon-button mobile-menu" aria-label="Abrir menú" onClick={openMenu}><Menu /></button>
        </div>
      </header>

      {catalog.map((item, i) => <img key={item.id} className={`scene ${index === i ? 'active' : ''}`} src={item.photo} alt={index === i ? `${item.name}, zapatilla de la colección` : ''} />)}
      <div className="hero-title" aria-live="polite"><h1>{p.name}</h1></div>
      <div className="hero-info hero-info-left"><span>{p.type}</span><span>{p.color}</span><span>Unisex</span></div>
      <div className="hero-info hero-info-right"><span>{p.price} €</span><span>STRATA®</span></div>
      <div className="hero-dock">
        <div className="dock-models" aria-label="Seleccionar modelo">{catalog.map((item, i) => <button className={index === i ? 'dock-model selected' : 'dock-model'} key={item.id} aria-pressed={index === i} onClick={() => change(i)}><span className="dock-model-label">{item.name}</span>{index === i && <motion.span className="dock-model-indicator" layoutId="active-model-pill" transition={{ type: 'spring', stiffness: 460, damping: 34 }} />}</button>)}</div>
        <button className="dock-action magnetic-button" onPointerMove={(event) => { if (event.pointerType === 'touch') return; const bounds = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty('--magnetic-x', `${(event.clientX - bounds.left - bounds.width / 2) * .12}px`); event.currentTarget.style.setProperty('--magnetic-y', `${(event.clientY - bounds.top - bounds.height / 2) * .12}px`); }} onPointerLeave={(event) => { event.currentTarget.style.setProperty('--magnetic-x', '0px'); event.currentTarget.style.setProperty('--magnetic-y', '0px'); }} onClick={() => show(5)}>Elegir talla</button>
      </div>
      <span className="scroll-note">Desliza para explorar</span>
    </section>

    <section className="intro-section" id="historia">
      <div className="intro-copy"><p className="overline">STRATA® / DISEÑO Y MOVIMIENTO</p><h2>Forma que sigue al movimiento.</h2><p>Diseñamos zapatillas para acompañar el ritmo de la ciudad y el paisaje que empieza más allá. Cada silueta parte de una idea sencilla: que el diseño se sienta tan natural como moverse.</p><Link className="plain-link" href="/catalogo">Descubrir el catálogo</Link></div>
      <div className="intro-visual"><img src={(catalog.find((item) => item.id === 'basalt') ?? catalog[0]).photo} alt="Detalle de zapatilla STRATA" loading="lazy" /></div>
    </section>

    <section className="collection-section" id="coleccion">
      <div className="collection-heading"><div><p className="overline">STRATA® / LOS FAVORITOS</p><h2>Las zapas más populares.</h2></div><p>Los modelos que más os gustan, listos para acompañar tu próximo paso.</p></div>
      <div className="product-list">{(popularProducts.length ? popularProducts : catalog).map((item) => { const i = catalog.findIndex((product) => product.id === item.id); return <article className="product-row" key={item.id}>
        <button className="product-image-button" aria-label={`Ver ${item.name}`} onClick={() => { change(i); show(5); }}>{shoe(i, 'product-image')}</button>
        <div className="product-description"><span>{item.type}</span><h3>{item.name}</h3><p className="product-meta">{item.color} / Unisex</p><p className="product-detail">{item.text}</p></div>
        <strong className="product-price">{item.price} €</strong>
        <button className="product-select" onClick={() => { change(i); show(5); }}>Ver modelo</button>
      </article>; })}</div>
      <Link className="catalog-cta" href="/catalogo">Explorar todo el catálogo <span>↗</span></Link>
    </section>

    <section className="closing-section">
      <img src={(catalog.find((item) => item.id === 'basalt') ?? catalog[0]).photos[1] ?? catalog[0].photo} alt="Vista lateral de zapatilla STRATA" loading="lazy" />
      <div className="closing-copy"><p className="overline">STRATA® / OBJECTS IN MOTION</p><h2>El siguiente paso es tuyo.</h2><Link className="light-link" href="/catalogo">Ver todo el catálogo</Link></div>
    </section>

    <footer className="site-footer"><button className="wordmark" onClick={() => scrollTo('inicio')}><span className="mark" />STRATA<sup>®</sup></button><span>Diseñadas para moverse contigo.</span><button className="footer-top" onClick={() => scrollTo('inicio')}>Volver arriba</button><span className="footer-copy">© STRATA {new Date().getFullYear()}</span></footer>

    <dialog ref={dialog} className={panel === 8 ? 'menu-origin' : ''} style={{ '--menu-origin': menuOrigin } as CSSProperties} onCancel={(event) => { event.preventDefault(); if (!busy) show(0); }} onClick={(event) => { if (event.target === event.currentTarget && !busy) show(0); }}>
      <div className="dialog-top">{panel === 6 && <button className="dialog-back" aria-label="Volver a la bolsa" disabled={busy} onClick={() => show(4)}>Volver</button>}<h2>{panelTitles[panel]}</h2><button className="icon-button dialog-close" aria-label="Cerrar" disabled={busy} onClick={() => show(0)}><X /></button></div>
      {panel === 8 && <div className="dialog-links">{nav}</div>}
      {panel === 2 && <><img className="story-image" src={catalog[2]?.photo ?? catalog[0].photo} alt="Modelo STRATA"/><p>Diseñamos zapatillas unisex para pasar del asfalto al sendero, con distintas formas, texturas y acabados.</p><Link className="dialog-primary" href="/catalogo">Explorar catálogo</Link></>}
      {(panel === 1 || panel === 3) && catalog.map((item, i) => (panel === 1 || likes.includes(item.id)) && <div key={item.id} className="dialog-row"><button className="dialog-entry" onClick={() => { change(i); show(5); }}>{shoe(i)}<span>{item.name}<small>{item.type} / {item.price} €</small></span></button>{favoriteButton(i)}</div>)}
      {((panel === 3 && !likes.length) || (panel === 4 && !count)) && <><p>{panel === 3 ? 'Aún no tienes favoritos. Guarda un modelo con el corazón para encontrarlo aquí.' : 'Tu bolsa está vacía.'}</p><button className="dialog-primary" onClick={() => show(1)}>Ver colección</button></>}
      {panel === 5 && <>
        <div className="dialog-preview" onTouchStart={(event) => { galleryTouchStart.current = event.touches[0].clientX; }} onTouchEnd={(event) => { const delta = galleryTouchStart.current - event.changedTouches[0].clientX; if (Math.abs(delta) > 35) setPhotoIndex((current) => (current + (delta > 0 ? 1 : p.photos.length - 1)) % p.photos.length); }}>
          <img className="gallery-main-image" src={p.photos[photoIndex]} alt={`${p.name}, vista ${photoIndex + 1} de ${p.photos.length}`} />
          {favoriteButton(index)}
          <span className="gallery-count" aria-live="polite">Vista {photoIndex + 1} de {p.photos.length}</span>
        </div>
        <div className="gallery-thumbnails" aria-label={`Fotos de ${p.name}`}>{p.photos.map((photo, i) => <button className={photoIndex === i ? 'gallery-thumbnail selected' : 'gallery-thumbnail'} key={photo} aria-label={`Ver foto ${i + 1} de ${p.name}`} aria-pressed={photoIndex === i} onClick={() => setPhotoIndex(i)}><img src={photo} alt="" /></button>)}</div>
        <div className="dialog-product-name"><h2>{p.name}</h2><strong>{p.price} €</strong></div><p>{p.type} / {p.color} / Unisex</p><p>{p.text}</p><span className="size-label">Talla EU</span><div className="size-grid">{sizes.map((itemSize) => <button key={itemSize} aria-pressed={size === itemSize} onClick={() => pick(itemSize)}>{itemSize}</button>)}</div><button className="dialog-primary" disabled={!size || cart[match]?.qty === 10} onClick={() => { if (match < 0) bag([...cart, { model: p.id, size, qty: 1 }]); else updateQuantity(match, cart[match].qty + 1); show(4); }}>{!size ? 'Selecciona tu talla' : cart[match]?.qty === 10 ? 'Máximo 10 pares por talla' : 'Añadir a la bolsa'}</button>
      </>}
      {(panel === 4 || panel === 6) && count > 0 && <>
        {cart.map((item, i) => { const cartProduct = catalog.find((product) => product.id === item.model); if (!cartProduct) return null; const productIndex = catalog.findIndex((product) => product.id === item.model); return <div className="dialog-row cart-row" key={`${item.model}-${item.size}`}>{shoe(productIndex)}<div className="cart-info">{cartProduct.name}<small>Talla EU {item.size} / {item.qty} unidades</small>{panel === 4 && <div className="quantity-controls"><button aria-label="Restar una unidad" onClick={() => updateQuantity(i, item.qty - 1)}><Minus /></button>{item.qty}<button aria-label="Añadir una unidad" disabled={item.qty === 10} onClick={() => updateQuantity(i, item.qty + 1)}><Plus /></button><button aria-label="Eliminar artículo" onClick={() => updateQuantity(i, 0)}><Trash2 /></button></div>}</div><strong>{item.qty * cartProduct.price} €</strong></div>; })}
        <div className="cart-total"><span>Total</span><strong>{total} €</strong></div><p>Envío gratuito / Pago contra entrega</p>
        {panel === 4 ? <><button className="dialog-primary" onClick={() => show(6)}>Finalizar pedido</button><button className="dialog-text-link" onClick={() => show(1)}>Seguir comprando</button></> : <form onSubmit={submitOrder} className="checkout-form"><label>Nombre completo<input name="name" autoComplete="name" required minLength={2} maxLength={120} /></label><label>Correo electrónico<input name="email" type="email" required autoComplete="email" maxLength={200} /></label><label>Dirección de envío<textarea name="address" required minLength={8} maxLength={300} placeholder="Calle, número, ciudad, código postal y país" /></label>{error && <p role="alert">{error}</p>}<button type="button" className={`dialog-primary hold-confirm ${holdingConfirm ? 'is-holding' : ''} ${busy ? 'is-progress' : ''}`} disabled={busy} onPointerDown={beginHoldConfirm} onPointerUp={cancelHoldConfirm} onPointerLeave={cancelHoldConfirm} onPointerCancel={cancelHoldConfirm} onClick={(event) => { if (event.detail === 0 && !busy) event.currentTarget.form?.requestSubmit(); }}><span>{busy ? 'Registrando pedido…' : holdingConfirm ? 'Soltá para cancelar' : 'Mantené pulsado para confirmar'}</span></button></form>}
      </>}
      {panel === 7 && <><h2>Gracias por tu compra</h2><p>Registramos tu pedido #{order}. Pagarás al recibirlo en la dirección indicada.</p><button className="dialog-primary" onClick={() => show(0)}>Volver al inicio</button></>}
    </dialog>
  </main>;
}
