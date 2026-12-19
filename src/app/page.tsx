'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Check, Compass, Feather, Heart,
  Menu, Minus, Plus, ShieldCheck, ShoppingBag, Sparkles, Trash2, X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Item, products, sizes } from './catalog';

const panelTitles = ['', 'Colección', 'Nosotros', 'Favoritos', 'Mi bolsa', 'Seleccionar talla', 'Finalizar pedido', 'Pedido confirmado', 'Menú'];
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
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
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
      if (!panel && ['ArrowRight', 'ArrowLeft'].includes(event.key)) {
        change(index + (event.key === 'ArrowLeft' ? -1 : 1));
      }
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
    <button onClick={() => scrollTo('inicio')}>Inicio <ArrowUpRight /></button>
    <button onClick={() => scrollTo('coleccion')}>Colección <ArrowUpRight /></button>
    <button onClick={() => scrollTo('historia')}>Nosotros <ArrowUpRight /></button>
  </>;
  const shoe = (i: number, className = 'shoe') => <img className={className} src={products[i].photo} alt={`${products[i].name} de STRATA`} />;

  return <main onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={(event) => {
    const delta = touchStart.current - event.changedTouches[0].clientX;
    if (!panel && Math.abs(delta) > 55) change(index + Math.sign(delta));
  }}>
    <section className="hero" id="inicio" aria-label="Inicio">
      <div className="hero-glow hero-glow-one" /><div className="hero-glow hero-glow-two" />
      <header className="site-header">
        <button className="wordmark" onClick={() => scrollTo('inicio')} aria-label="STRATA inicio"><span className="mark" />STRATA<sup>®</sup></button>
        <nav className="desktop-nav" aria-label="Principal">{nav}</nav>
        <div className="header-actions">
          <button className="icon-button favorite-nav" aria-label="Favoritos" onClick={() => show(3)}><Heart fill={likes.length ? 'currentColor' : 'none'} /></button>
          <button className="bag-button" onClick={() => show(4)}><ShoppingBag /><span>Bolsa</span><span className="bag-count">{count.toString().padStart(2, '0')}</span><ArrowUpRight /></button>
          <button className="icon-button mobile-menu" aria-label="Abrir menú" onClick={() => show(8)}><Menu /></button>
        </div>
      </header>

      <div className="hero-corner hero-corner-left"><span className="live-dot" /> TIENDA EN LÍNEA <i>·</i> {new Date().getFullYear()}</div>
      <div className="hero-corner hero-corner-right"><span>01 — 03</span><Sparkles /></div>
      {products.map((item, i) => <img key={item.name} className={`scene ${index === i ? 'active' : ''}`} src={item.photo} alt={index === i ? `${item.name}, zapatilla de la colección` : ''} />)}
      <div className="hero-title" aria-live="polite">
        <p className="eyebrow"><Sparkles /> NUEVA COLECCIÓN <span>·</span> {p.type.toUpperCase()}</p>
        <h1>Camina <em>sin esfuerzo.</em></h1>
      </div>
      <div className="hero-product-meta">
        <span className="micro-label">MODELO DESTACADO</span>
        <strong>{p.name}</strong>
        <span className="meta-line">{p.type} <i>·</i> {p.color} <i>·</i> Unisex</span>
      </div>
      <div className="hero-price"><span className="micro-label">PRECIO</span><strong>{p.price} €</strong></div>
      <button className="hero-buy" onClick={() => show(5)}><Sparkles /> Descubrir modelo <ArrowUpRight /></button>
      <div className="hero-glassbar">
        <div className="glassbar-caption"><span className="live-dot" /> COLECCIÓN STRATA <span>·</span> 01 / 03</div>
        <div className="glassbar-thumbs">{products.map((item, i) => <button className={index === i ? 'thumb selected' : 'thumb'} key={item.name} aria-label={`Ver ${item.name}`} aria-pressed={index === i} onClick={() => change(i)}>{shoe(i, 'thumb-image')}<span>{item.name}</span></button>)}</div>
        <div className="glassbar-controls"><button className="icon-button" aria-label="Modelo anterior" onClick={() => change(index - 1)}><ArrowLeft /></button><button className="icon-button" aria-label="Modelo siguiente" onClick={() => change(index + 1)}><ArrowRight /></button></div>
      </div>
      <span className="scroll-note"><span /> DESLIZA PARA EXPLORAR</span>
    </section>

    <section className="intro-section section-wrap" id="historia">
      <div className="section-topline"><span>02 <i>—</i> FILOSOFÍA</span><span><Sparkles /> DISEÑO PARA EL MOVIMIENTO</span></div>
      <div className="intro-layout">
        <div className="intro-heading"><p className="eyebrow"><Sparkles /> UNA NUEVA PERSPECTIVA</p><h2>Menos ruido.<br /><em>Más camino.</em></h2></div>
        <div className="intro-copy"><p>Diseño que <em>transforma</em> lo cotidiano. Siluetas pensadas para moverse contigo, sin esfuerzo y a tu propio ritmo.</p><button className="text-link" onClick={() => scrollTo('coleccion')}>Conoce la colección <ArrowUpRight /></button></div>
      </div>
      <div className="feature-grid">
        {[
          { title: 'Forma consciente', copy: 'Siluetas limpias, líneas precisas y atención al detalle.', Icon: Feather },
          { title: 'Fuera del mapa', copy: 'Modelos para explorar el asfalto y abrir nuevos caminos.', Icon: Compass },
          { title: 'Hechas para durar', copy: 'Una mirada atenta a los materiales y a cada acabado.', Icon: ShieldCheck },
        ].map(({ title, copy, Icon }, i) => <motion.article className="feature-card" key={title} initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .2 }} transition={{ duration: .55, delay: i * .08 }}>
          <div className="feature-icon"><Icon /></div><span className="micro-label">0{i + 1} <i>·</i> PRINCIPIO</span><h3>{title}</h3><p>{copy}</p><span className="feature-accent" />
        </motion.article>)}
      </div>
    </section>

    <section className="collection-section section-wrap" id="coleccion">
      <div className="section-topline"><span>03 <i>—</i> LA COLECCIÓN</span><span>HECHA PARA AVANZAR <Sparkles /></span></div>
      <div className="collection-heading"><div><p className="eyebrow"><Sparkles /> TRES FORMAS DE MOVERTE</p><h2>Encuentra tu <em>ritmo.</em></h2></div><p>Cada silueta tiene su propio carácter.<br />Elige la que te lleva más lejos.</p></div>
      <div className="product-grid">{products.map((item, i) => <motion.article className="product-card" key={item.name} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .16 }} transition={{ duration: .55, delay: i * .09 }}>
        <div className="product-photo"><span className="new-pill"><Sparkles /> NUEVO</span>{shoe(i, 'product-image')}<span className="photo-index">0{i + 1} / 03</span><button className="photo-favorite" aria-label={likes.includes(i) ? 'Quitar de favoritos' : 'Guardar en favoritos'} onClick={() => toggleFavorite(i)}><Heart fill={likes.includes(i) ? 'currentColor' : 'none'} /></button><div className="dot-print" /></div>
        <div className="product-data"><div><span className="micro-label">{item.type.toUpperCase()}</span><h3>{item.name}</h3><p className="meta-line">{item.color} <i>·</i> Unisex</p></div><strong>{item.price} €</strong></div>
        <button className="product-cta" onClick={() => { change(i); show(5); }}>Explorar modelo <ArrowUpRight /></button>
      </motion.article>)}</div>
    </section>

    <section className="manifesto-section">
      <div className="manifesto-image" />
      <div className="manifesto-content"><p className="eyebrow"><Sparkles /> 04 <span>·</span> EN MOVIMIENTO</p><h2>Sal a buscar<br /><em>lo que sigue.</em></h2><p className="manifesto-copy">Un paso abre espacio para el siguiente. El camino es tuyo.</p><button className="light-button" onClick={() => scrollTo('coleccion')}>Ver la colección <ArrowRight /></button></div>
      <span className="manifesto-note">STRATA® <i>·</i> OBJECTS IN MOTION</span>
    </section>

    <footer className="site-footer"><button className="wordmark" onClick={() => scrollTo('inicio')}><span className="mark" />STRATA<sup>®</sup></button><span>Diseñadas para moverse contigo.</span><button className="footer-top" onClick={() => scrollTo('inicio')}>Volver arriba <ArrowUpRight /></button><span className="footer-copy">© STRATA {new Date().getFullYear()}</span></footer>

    <dialog ref={dialog} onCancel={(event) => { event.preventDefault(); if (!busy) show(0); }} onClick={(event) => { if (event.target === event.currentTarget && !busy) show(0); }}>
      <div className="dialog-top">{panel === 6 && <button className="dialog-back" aria-label="Volver a la bolsa" disabled={busy} onClick={() => show(4)}><ArrowLeft /></button>}<h2>{panelTitles[panel]}</h2><button className="icon-button dialog-close" aria-label="Cerrar" disabled={busy} onClick={() => show(0)}><X /></button></div>
      {panel === 8 && <div className="dialog-links">{nav}</div>}
      {panel === 2 && <><img className="story-image" src={products[2].photo} alt="Modelo Vector de STRATA"/><p>Diseñamos zapatillas unisex para pasar del asfalto al sendero. Nuestra primera colección reúne tres siluetas con distintas formas, texturas y acabados.</p><button className="dialog-primary" onClick={() => show(1)}>Explorar colección <ArrowRight /></button></>}
      {(panel === 1 || panel === 3) && products.map((item, i) => (panel === 1 || likes.includes(i)) && <div key={item.name} className="dialog-row"><button className="dialog-entry" onClick={() => { change(i); show(5); }}>{shoe(i)}<span>{item.name}<small>{item.type} <i>·</i> {item.price} €</small></span></button>{favoriteButton(i)}</div>)}
      {((panel === 3 && !likes.length) || (panel === 4 && !count)) && <><p>{panel === 3 ? 'Aún no tienes favoritos. Guarda un modelo con el corazón para encontrarlo aquí.' : 'Tu bolsa está vacía.'}</p><button className="dialog-primary" onClick={() => show(1)}>Ver colección <ArrowRight /></button></>}
      {panel === 5 && <><div className="dialog-preview">{shoe(index)}{favoriteButton(index)}</div><div className="dialog-product-name"><h2>{p.name}</h2><strong>{p.price} €</strong></div><p className="meta-line">{p.color} <i>·</i> Unisex</p><p>{p.text}</p><span className="micro-label size-label">TALLA EU</span><div className="size-grid">{sizes.map((itemSize) => <button key={itemSize} aria-pressed={size === itemSize} onClick={() => pick(itemSize)}>{itemSize}</button>)}</div><button className="dialog-primary" disabled={!size || cart[match]?.qty === 10} onClick={() => { if (match < 0) bag([...cart, { model: index, size, qty: 1 }]); else updateQuantity(match, cart[match].qty + 1); show(4); }}>{!size ? 'Selecciona tu talla' : cart[match]?.qty === 10 ? 'Máximo 10 pares por talla' : 'Añadir a la bolsa'} <ShoppingBag /></button></>}
      {(panel === 4 || panel === 6) && count > 0 && <>
        {cart.map((item, i) => <div className="dialog-row cart-row" key={`${item.model}-${item.size}`}>{shoe(item.model)}<div className="cart-info">{products[item.model].name}<small>EU {item.size} <i>·</i> {item.qty} ud.</small>{panel === 4 && <div className="quantity-controls"><button aria-label="Restar una unidad" onClick={() => updateQuantity(i, item.qty - 1)}><Minus /></button>{item.qty}<button aria-label="Añadir una unidad" disabled={item.qty === 10} onClick={() => updateQuantity(i, item.qty + 1)}><Plus /></button><button aria-label="Eliminar artículo" onClick={() => updateQuantity(i, 0)}><Trash2 /></button></div>}</div><strong>{item.qty * products[item.model].price} €</strong></div>)}
        <div className="cart-total"><span>Total</span><strong>{total} €</strong></div><p>Envío gratuito <i>·</i> Pago contra entrega</p>
        {panel === 4 ? <><button className="dialog-primary" onClick={() => show(6)}>Finalizar pedido <ArrowRight /></button><button className="dialog-text-link" onClick={() => show(1)}>Seguir comprando <ArrowUpRight /></button></> : <form onSubmit={submitOrder} className="checkout-form"><label>Nombre completo<input name="name" autoComplete="name" required minLength={2} maxLength={120} /></label><label>Correo electrónico<input name="email" type="email" required autoComplete="email" maxLength={200} /></label><label>Dirección de envío<textarea name="address" required minLength={8} maxLength={300} placeholder="Calle, número, ciudad, código postal y país" /></label>{error && <p role="alert">{error}</p>}<button className="dialog-primary" disabled={busy}>{busy ? 'Enviando…' : 'Confirmar pedido'} <Check /></button></form>}
      </>}
      {panel === 7 && <><h2>Gracias por tu compra</h2><p>Registramos tu pedido #{order}. Pagarás al recibirlo en la dirección indicada.</p><button className="dialog-primary" onClick={() => show(0)}>Volver al inicio <ArrowRight /></button></>}
    </dialog>
  </main>;
}
