'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { Check, Heart, Menu, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Item, products, sizes } from './catalog';

const panelTitles = ['', 'Colección', 'Nosotros', 'Favoritos', 'Bolsa', 'Elige tu talla', 'Finalizar pedido', 'Pedido confirmado', 'Menú'];

export default function Home() {
  const [index, setIndex] = useState(0);
  const [panel, show] = useState(0);
  const [size, pick] = useState(0);
  const [cart, bag] = useState<Item[]>([]);
  const [likes, like] = useState<number[]>([]);
  const [ready, load] = useState(false);
  const [busy, wait] = useState(false);
  const [error, warn] = useState('');
  const [order, done] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef(0);
  const p = products[index];
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const total = cart.reduce((sum, item) => sum + products[item.model].price * item.qty, 0);
  const match = cart.findIndex((item) => item.model === index && item.size === size);

  function change(next: number) {
    setIndex((next + products.length) % products.length);
    pick(0);
  }
  function scrollTo(id: string) {
    show(0);
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80);
  }
  function toggleFavorite(i: number) {
    like((current) => current.includes(i) ? current.filter((n) => n !== i) : [...current, i]);
  }
  function favoriteButton(i: number) {
    const saved = likes.includes(i);
    return <button className="icon-button" aria-label={saved ? 'Quitar de favoritos' : 'Guardar en favoritos'} onClick={() => toggleFavorite(i)}><Heart fill={saved ? 'currentColor' : 'none'} /></button>;
  }
  function updateQuantity(i: number, quantity: number) {
    bag((current) => current.map((item, at) => at === i ? { ...item, qty: quantity } : item).filter((item) => item.qty > 0));
  }

  useEffect(() => {
    let saved: { cart?: Item[]; likes?: number[] } = {};
    try { saved = JSON.parse(localStorage.strata || '{}'); } catch { /* Ignore unavailable or invalid local storage. */ }
    window.requestAnimationFrame(() => {
      bag(saved.cart || []);
      like(saved.likes || []);
      load(true);
    });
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
      if (!panel && ['ArrowRight', 'ArrowLeft'].includes(event.key)) change(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel, index]);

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
    <button onClick={() => scrollTo('historia')}>Nosotros</button>
  </>;
  const shoe = (i: number, className = 'shoe') => <img className={className} src={products[i].photo} alt={`${products[i].name} de STRATA`} />;

  return <main onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={(event) => {
    const delta = touchStart.current - event.changedTouches[0].clientX;
    if (!panel && Math.abs(delta) > 55) change(index + Math.sign(delta));
  }}>
    <section className="hero" id="inicio" aria-label="Inicio">
      <header className="site-header">
        <button className="wordmark" onClick={() => scrollTo('inicio')} aria-label="STRATA inicio"><span className="mark" />STRATA<sup>®</sup></button>
        <nav className="desktop-nav" aria-label="Principal">{nav}</nav>
        <div className="header-actions">
          <button className="icon-button favorite-nav" aria-label="Favoritos" onClick={() => show(3)}><Heart fill={likes.length ? 'currentColor' : 'none'} /></button>
          <button className="bag-button" onClick={() => show(4)}><ShoppingBag /><span>Bolsa</span><span className="bag-count">{count}</span></button>
          <button className="icon-button mobile-menu" aria-label="Abrir menú" onClick={() => show(8)}><Menu /></button>
        </div>
      </header>

      {products.map((item, i) => <img key={item.name} className={`scene ${index === i ? 'active' : ''}`} src={item.photo} alt={index === i ? `${item.name}, zapatilla de la colección` : ''} />)}
      <div className="hero-title" aria-live="polite"><h1>{p.name}</h1></div>
      <div className="hero-info hero-info-left"><span>{p.type}</span><span>{p.color}</span><span>Unisex</span></div>
      <div className="hero-info hero-info-right"><span>{p.price} €</span><span>STRATA®</span></div>
      <div className="hero-dock">
        <div className="dock-models" aria-label="Seleccionar modelo">{products.map((item, i) => <button className={index === i ? 'dock-model selected' : 'dock-model'} key={item.name} aria-pressed={index === i} onClick={() => change(i)}>{item.name}</button>)}</div>
        <button className="dock-action" onClick={() => show(5)}>Elegir talla</button>
      </div>
      <span className="scroll-note">Desliza para explorar</span>
    </section>

    <section className="intro-section" id="historia">
      <div className="intro-copy"><p className="overline">STRATA® / DISEÑO Y MOVIMIENTO</p><h2>Forma que sigue al movimiento.</h2><p>Diseñamos zapatillas para acompañar el ritmo de la ciudad y el paisaje que empieza más allá. Cada silueta parte de una idea sencilla: que el diseño se sienta tan natural como moverse.</p><button className="plain-link" onClick={() => scrollTo('coleccion')}>Descubrir la colección</button></div>
      <div className="intro-visual"><img src={products[1].photo} alt="Detalle de la zapatilla Basalt" loading="lazy" /></div>
    </section>

    <section className="collection-section" id="coleccion">
      <div className="collection-heading"><div><p className="overline">STRATA® / COLECCIÓN ACTUAL</p><h2>Tres formas de avanzar.</h2></div><p>Explora las siluetas y encuentra la que encaja contigo.</p></div>
      <div className="product-list">{products.map((item, i) => <article className="product-row" key={item.name}>
        <button className="product-image-button" aria-label={`Ver ${item.name}`} onClick={() => { change(i); show(5); }}>{shoe(i, 'product-image')}</button>
        <div className="product-description"><span>{item.type}</span><h3>{item.name}</h3><p className="product-meta">{item.color} / Unisex</p><p className="product-detail">{item.text}</p></div>
        <strong className="product-price">{item.price} €</strong>
        <button className="product-select" onClick={() => { change(i); show(5); }}>Ver modelo</button>
      </article>)}</div>
    </section>

    <section className="image-story-section" aria-label="Galería de campaña">
      <div className="gallery-heading"><div><p className="overline">STRATA® / IMÁGENES DE CAMPAÑA</p><h2>La colección fuera del estudio.</h2></div><p>Imágenes conceptuales para explorar los distintos paisajes de la colección; no son fotografías exactas de los productos.</p></div>
      <div className="gallery-grid">
        <figure><img src="/images/strata-studio-detail.jpg" alt="Imagen conceptual de una zapatilla plateada en estudio" loading="lazy"/><figcaption><strong>En el estudio</strong><span>Plata y blanco</span></figcaption></figure>
        <figure><img src="/images/strata-trail-motion.jpg" alt="Imagen conceptual de una zapatilla de trail sobre roca" loading="lazy"/><figcaption><strong>Sobre el sendero</strong><span>Negro y naranja</span></figcaption></figure>
        <figure><img src="/images/strata-red-motion.jpg" alt="Imagen conceptual de zapatillas rojas en una pista urbana" loading="lazy"/><figcaption><strong>En movimiento</strong><span>Rojo y blanco</span></figcaption></figure>
      </div>
    </section>

    <section className="closing-section">
      <img src="https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=2000&q=90" alt="Una corredora entrenando al aire libre" loading="lazy" />
      <div className="closing-copy"><p className="overline">STRATA® / OBJECTS IN MOTION</p><h2>El siguiente paso es tuyo.</h2><button className="light-link" onClick={() => scrollTo('coleccion')}>Ver la colección</button></div>
    </section>

    <footer className="site-footer"><button className="wordmark" onClick={() => scrollTo('inicio')}><span className="mark" />STRATA<sup>®</sup></button><span>Diseñadas para moverse contigo.</span><button className="footer-top" onClick={() => scrollTo('inicio')}>Volver arriba</button><span className="footer-copy">© STRATA {new Date().getFullYear()}</span></footer>

    <dialog ref={dialog} onCancel={(event) => { event.preventDefault(); if (!busy) show(0); }} onClick={(event) => { if (event.target === event.currentTarget && !busy) show(0); }}>
      <div className="dialog-top">{panel === 6 && <button className="dialog-back" aria-label="Volver a la bolsa" disabled={busy} onClick={() => show(4)}>Volver</button>}<h2>{panelTitles[panel]}</h2><button className="icon-button dialog-close" aria-label="Cerrar" disabled={busy} onClick={() => show(0)}><X /></button></div>
      {panel === 8 && <div className="dialog-links">{nav}</div>}
      {panel === 2 && <><img className="story-image" src={products[2].photo} alt="Modelo Vector de STRATA"/><p>Diseñamos zapatillas unisex para pasar del asfalto al sendero. Nuestra primera colección reúne tres siluetas con distintas formas, texturas y acabados.</p><button className="dialog-primary" onClick={() => show(1)}>Explorar colección</button></>}
      {(panel === 1 || panel === 3) && products.map((item, i) => (panel === 1 || likes.includes(i)) && <div key={item.name} className="dialog-row"><button className="dialog-entry" onClick={() => { change(i); show(5); }}>{shoe(i)}<span>{item.name}<small>{item.type} / {item.price} €</small></span></button>{favoriteButton(i)}</div>)}
      {((panel === 3 && !likes.length) || (panel === 4 && !count)) && <><p>{panel === 3 ? 'Aún no tienes favoritos. Guarda un modelo con el corazón para encontrarlo aquí.' : 'Tu bolsa está vacía.'}</p><button className="dialog-primary" onClick={() => show(1)}>Ver colección</button></>}
      {panel === 5 && <><div className="dialog-preview">{shoe(index)}{favoriteButton(index)}</div><div className="dialog-product-name"><h2>{p.name}</h2><strong>{p.price} €</strong></div><p>{p.type} / {p.color} / Unisex</p><p>{p.text}</p><span className="size-label">Talla EU</span><div className="size-grid">{sizes.map((itemSize) => <button key={itemSize} aria-pressed={size === itemSize} onClick={() => pick(itemSize)}>{itemSize}</button>)}</div><button className="dialog-primary" disabled={!size || cart[match]?.qty === 10} onClick={() => { if (match < 0) bag([...cart, { model: index, size, qty: 1 }]); else updateQuantity(match, cart[match].qty + 1); show(4); }}>{!size ? 'Selecciona tu talla' : cart[match]?.qty === 10 ? 'Máximo 10 pares por talla' : 'Añadir a la bolsa'}</button></>}
      {(panel === 4 || panel === 6) && count > 0 && <>
        {cart.map((item, i) => <div className="dialog-row cart-row" key={`${item.model}-${item.size}`}>{shoe(item.model)}<div className="cart-info">{products[item.model].name}<small>Talla EU {item.size} / {item.qty} unidades</small>{panel === 4 && <div className="quantity-controls"><button aria-label="Restar una unidad" onClick={() => updateQuantity(i, item.qty - 1)}><Minus /></button>{item.qty}<button aria-label="Añadir una unidad" disabled={item.qty === 10} onClick={() => updateQuantity(i, item.qty + 1)}><Plus /></button><button aria-label="Eliminar artículo" onClick={() => updateQuantity(i, 0)}><Trash2 /></button></div>}</div><strong>{item.qty * products[item.model].price} €</strong></div>)}
        <div className="cart-total"><span>Total</span><strong>{total} €</strong></div><p>Envío gratuito / Pago contra entrega</p>
        {panel === 4 ? <><button className="dialog-primary" onClick={() => show(6)}>Finalizar pedido</button><button className="dialog-text-link" onClick={() => show(1)}>Seguir comprando</button></> : <form onSubmit={submitOrder} className="checkout-form"><label>Nombre completo<input name="name" autoComplete="name" required minLength={2} maxLength={120} /></label><label>Correo electrónico<input name="email" type="email" required autoComplete="email" maxLength={200} /></label><label>Dirección de envío<textarea name="address" required minLength={8} maxLength={300} placeholder="Calle, número, ciudad, código postal y país" /></label>{error && <p role="alert">{error}</p>}<button className="dialog-primary" disabled={busy}>{busy ? 'Enviando…' : 'Confirmar pedido'}</button></form>}
      </>}
      {panel === 7 && <><h2>Gracias por tu compra</h2><p>Registramos tu pedido #{order}. Pagarás al recibirlo en la dirección indicada.</p><button className="dialog-primary" onClick={() => show(0)}>Volver al inicio</button></>}
    </dialog>
  </main>;
}
