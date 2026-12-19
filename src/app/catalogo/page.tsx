'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDownUp, ArrowLeft, Search, SlidersHorizontal, X } from 'lucide-react';
import { Product, products as fallbackProducts } from '../catalog';

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>(fallbackProducts);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('Todos');
  const [color, setColor] = useState('Todos');
  const [sort, setSort] = useState('popular');
  const [popularOnly, setPopularOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/products').then(async (response) => {
      if (!response.ok) throw new Error('No se pudo conectar con el catálogo');
      return response.json() as Promise<Product[]>;
    }).then((items) => {
      if (cancelled || !items.length) return;
      try {
        const localProducts = JSON.parse(localStorage.getItem('strata-admin-products') || '[]') as Product[];
        const removedProducts = JSON.parse(localStorage.getItem('strata-admin-removed-products') || '[]') as string[];
        setProducts([...items.filter((item) => !removedProducts.includes(item.id) && !localProducts.some((localItem) => localItem.id === item.id)), ...localProducts]);
      } catch {
        setProducts(items);
      }
    }).catch(() => {
      if (!cancelled) setLoadError(true);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const types = useMemo(() => ['Todos', ...new Set(products.map((product) => product.type))], [products]);
  const colors = useMemo(() => ['Todos', ...new Set(products.map((product) => product.color))], [products]);
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('es');
    const matches = products.filter((product) => {
      const haystack = [product.name, product.type, product.color, product.text, ...product.features].join(' ').toLocaleLowerCase('es');
      return (!query || haystack.includes(query)) && (type === 'Todos' || product.type === type) && (color === 'Todos' || product.color === color) && (!popularOnly || product.popular);
    });
    return matches.sort((a, b) => {
      if (sort === 'price-asc') return a.price - b.price;
      if (sort === 'price-desc') return b.price - a.price;
      return Number(b.popular) - Number(a.popular) || a.name.localeCompare(b.name, 'es');
    });
  }, [products, search, type, color, popularOnly, sort]);

  const hasFilters = Boolean(search || type !== 'Todos' || color !== 'Todos' || popularOnly || sort !== 'popular');
  function clearFilters() {
    setSearch('');
    setType('Todos');
    setColor('Todos');
    setPopularOnly(false);
    setSort('popular');
  }

  return <main className="catalog-page">
    <header className="catalog-header">
      <Link className="wordmark" href="/" aria-label="STRATA inicio"><span className="mark" />STRATA<sup>®</sup></Link>
      <nav aria-label="Navegación"><Link href="/">Inicio</Link><Link href="/#historia">Nosotros</Link></nav>
      <Link className="catalog-back" href="/"><ArrowLeft size={15} /> Volver a STRATA</Link>
    </header>

    <section className="catalog-intro">
      <p className="overline">STRATA® / ENCUENTRA TU PAR</p>
      <h1>Catálogo de<br /><span>zapatillas.</span></h1>
      <p>Busca por tipo, color o característica y encuentra el modelo hecho para tu siguiente paso.</p>
    </section>

    <section className="catalog-browser" aria-label="Catálogo de productos">
      <div className="catalog-toolbar">
        <label className="catalog-search"><Search size={17} /><span className="visually-hidden">Buscar zapatillas</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar modelo, uso o característica…" /></label>
        <label className="catalog-sort"><ArrowDownUp size={15} /><span className="visually-hidden">Ordenar productos</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="popular">Relevancia</option><option value="price-asc">Precio: menor a mayor</option><option value="price-desc">Precio: mayor a menor</option></select></label>
      </div>

      <div className="catalog-filters">
        <div className="filter-title"><SlidersHorizontal size={15} /><span>Filtrar por</span></div>
        <label>Tipo<select value={type} onChange={(event) => setType(event.target.value)}>{types.map((entry) => <option key={entry}>{entry}</option>)}</select></label>
        <label>Color<select value={color} onChange={(event) => setColor(event.target.value)}>{colors.map((entry) => <option key={entry}>{entry}</option>)}</select></label>
        <label className="popular-filter"><input type="checkbox" checked={popularOnly} onChange={(event) => setPopularOnly(event.target.checked)} /> Más populares</label>
        {hasFilters && <button className="clear-filters" onClick={clearFilters}><X size={14} /> Limpiar filtros</button>}
      </div>

      <div className="catalog-results"><span>{filtered.length} {filtered.length === 1 ? 'modelo' : 'modelos'}</span>{loading && <span>Cargando…</span>}{loadError && <span>Mostrando catálogo disponible</span>}</div>
      {filtered.length ? <div className="catalog-grid">{filtered.map((product) => <article className="catalog-card" key={product.id}>
        <Link className="catalog-card-image" href={`/?producto=${encodeURIComponent(product.id)}`} aria-label={`Ver ${product.name}`}><img src={product.photo} alt={`${product.name}, zapatilla STRATA`} loading="lazy" />{product.popular && <span className="popular-badge">Más popular</span>}<span className="card-arrow">↗</span></Link>
        <div className="catalog-card-head"><div><span className="catalog-card-type">{product.type}</span><h2>{product.name}</h2></div><strong>{product.price} €</strong></div>
        <p className="catalog-card-color">{product.color} / Unisex</p>
        <p className="catalog-card-description">{product.text}</p>
        <ul className="feature-list">{product.features.slice(0, 4).map((feature) => <li key={feature}>{feature}</li>)}</ul>
        <Link className="catalog-card-link" href={`/?producto=${encodeURIComponent(product.id)}`}>Ver modelo <span>→</span></Link>
      </article>)}</div> : <div className="catalog-empty"><h2>No encontramos ese par.</h2><p>Prueba con otra búsqueda o quita algún filtro.</p><button className="catalog-card-link" onClick={clearFilters}>Ver todos los modelos</button></div>}
    </section>

    <footer className="catalog-footer"><Link className="wordmark" href="/"><span className="mark" />STRATA<sup>®</sup></Link><span>Diseñadas para moverse contigo.</span><span>© STRATA {new Date().getFullYear()}</span></footer>
  </main>;
}
