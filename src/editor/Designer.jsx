import React, { useEffect, useRef, useState, useMemo, useContext } from 'react';
import { fabric } from 'fabric';
import './Designer.css';
import AppContext from '../components/context/appContext';

const COLORS = ['#b89f95', '#ececec', '#2e2c2b', '#a79b91', '#b53a3a', '#20314f', '#bfc5cc'];

const Designer = () => {
  const { stockImages, stockLoading, fetchUnsplashPhotos, stickers, stickersLoading, fetchKlipyStickers, shapes, shapesLoading, fetchIconifyShapes } = useContext(AppContext);
  const canvasRef = useRef(null);
  const fabricRef = useRef(null);
  const printAreaRef = useRef(null);
  const [layers, setLayers] = useState([]);
  const [activeId, setActiveId] = useState(null);
   const [zoom, setZoom] = useState(1);
  const [textBar, setTextBar] = useState({ visible: false, fontFamily: 'Open Sans', fontSize: 28, fill: '#111111', bold: false, italic: false, underline: false, charSpacing: 0 });
  const [leftTab, setLeftTab] = useState('layers');
  const hoodieImageUrl = useMemo(() => 'https://img01.ztat.net/article/spp-media-p1/080740f264504355889e055a98dee847/5fbd3bdc38dc4577bdaaec19909abc65.jpg?imwidth=1800&filter=packshot', []);
  const FONT_FAMILIES = ['Open Sans', 'Roboto', 'Montserrat', 'Lato', 'Inter'];
  const loadedFontsRef = useRef(new Set());
  const ensureFont = async (family) => {
    if (!family) return;
    if (loadedFontsRef.current.has(family)) return;
    try { await document.fonts.load(`16px "${family}"`); loadedFontsRef.current.add(family); } catch {}
  };

  const debounce = (fn, ms) => {
    let timer;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
  };
  const logSnapshot = () => {
    const c = fabricRef.current; if (!c) return;
    const dataUrl = c.toDataURL({ format: 'png' });
    console.log('canvas:dataurl', dataUrl);
  };
  const logSnapshotDebounced = useMemo(() => debounce(logSnapshot, 250), []);

  useEffect(() => { FONT_FAMILIES.forEach(f => { ensureFont(f); }); }, []);
  useEffect(() => { if (leftTab === 'stock' && !stockImages.length) { fetchUnsplashPhotos(); } }, [leftTab, stockImages.length, fetchUnsplashPhotos]);
  useEffect(() => { if (leftTab === 'stickers' && !stickers.length) { fetchKlipyStickers(); } }, [leftTab, stickers.length, fetchKlipyStickers]);
  useEffect(() => { if (leftTab === 'shapes' && !shapes.length) { fetchIconifyShapes(); } }, [leftTab, shapes.length, fetchIconifyShapes]);

  useEffect(() => {
    const canvas = new fabric.Canvas('editor-canvas', { selection: true, preserveObjectStacking: true });
    fabricRef.current = canvas;
    const width = 820; const height = 600;
    canvas.setWidth(width); canvas.setHeight(height);

    fabric.Image.fromURL(hoodieImageUrl, img => {
      img.set({ selectable: false, evented: false, originX: 'center', originY: 'center' });
      img.scaleToWidth(width - 400);
      canvas.add(img); img.center();
      const area = new fabric.Rect({
        width: 260, height: 200, stroke: '#d7d7d7', strokeDashArray: [6, 6], fill: 'rgba(0,0,0,0.02)',
        selectable: false, evented: false, originX: 'center', originY: 'center'
      });
      printAreaRef.current = area; canvas.add(area); area.center();
      canvas.sendToBack(img);
      logSnapshotDebounced();
    }, { crossOrigin: 'anonymous' });

    const sync = () => {
      const objs = canvas.getObjects().filter(o => o.selectable);
      setLayers(objs.map((o, i) => ({ id: o.__uid || i, name: o.type === 'i-text' ? 'Text' : 'Image', ref: o })));
      const active = canvas.getActiveObject();
      setActiveId(active?.__uid || null);
      if (active && active.type === 'i-text') {
        setTextBar({
          visible: true,
          fontFamily: active.fontFamily || 'Open Sans',
          fontSize: Number(active.fontSize || 28),
          fill: typeof active.fill === 'string' ? active.fill : '#111111',
          bold: String(active.fontWeight || '') === 'bold',
          italic: String(active.fontStyle || '') === 'italic',
          underline: !!active.underline,
          charSpacing: Number(active.charSpacing || 0)
        });
      } else {
        setTextBar(t => ({ ...t, visible: false }));
      }
    };
    canvas.on('object:added', sync);
    canvas.on('object:removed', sync);
    canvas.on('selection:created', sync);
    canvas.on('selection:updated', sync);
    canvas.on('selection:cleared', () => setActiveId(null));

    const onChange = () => logSnapshotDebounced();
    canvas.on('object:added', onChange);
    canvas.on('object:modified', onChange);
    canvas.on('object:removed', onChange);
    canvas.on('text:changed', onChange);
    canvas.on('mouse:up', onChange);
    return () => canvas.dispose();
  }, [hoodieImageUrl]);

   const updateZoom = z => {
     const c = fabricRef.current; if (!c) return;
     const p = new fabric.Point(c.getWidth() / 2, c.getHeight() / 2);
     c.zoomToPoint(p, z); setZoom(z);
   };

  // Text toolbar actions
  const withActiveText = async (fn) => {
    const c = fabricRef.current; if (!c) return;
    const a = c.getActiveObject();
    if (a && a.type === 'i-text') { await fn(a, c); }
  };
  const setFontFamily = v => withActiveText(async (a, c) => {
    await ensureFont(v);
    a.set({ fontFamily: v }); a.initDimensions(); c.requestRenderAll();
    setTextBar(t => ({ ...t, fontFamily: v }));
  });
  const setFontSize = v => withActiveText((a, c) => { const n = Number(v) || 12; a.set({ fontSize: n }); c.requestRenderAll(); setTextBar(t => ({ ...t, fontSize: n })); });
  const setFill = v => withActiveText((a, c) => { a.set({ fill: v }); c.requestRenderAll(); setTextBar(t => ({ ...t, fill: v })); });
  const toggleBold = () => withActiveText((a, c) => { const bold = String(a.fontWeight || '') !== 'bold'; a.set({ fontWeight: bold ? 'bold' : 'normal' }); c.requestRenderAll(); setTextBar(t => ({ ...t, bold })); });
  const toggleItalic = () => withActiveText((a, c) => { const italic = String(a.fontStyle || '') !== 'italic'; a.set({ fontStyle: italic ? 'italic' : 'normal' }); c.requestRenderAll(); setTextBar(t => ({ ...t, italic })); });
  const toggleUnderline = () => withActiveText((a, c) => { const underline = !a.underline; a.set({ underline }); c.requestRenderAll(); setTextBar(t => ({ ...t, underline })); });
  const setLetterSpacing = v => withActiveText((a, c) => { const px = Number(v) || 0; const cs = Math.round(px * 1000); a.set({ charSpacing: cs }); c.requestRenderAll(); setTextBar(t => ({ ...t, charSpacing: cs })); });

  const addText = async () => {
    const c = fabricRef.current; if (!c) return;
    await ensureFont('Open Sans');
    const t = new fabric.IText('Text', { fontSize: 28, fill: '#111', fontFamily: 'Open Sans', editingBorderColor: '#6c63ff' });
    t.__uid = crypto.randomUUID(); c.add(t); t.center(); t.initDimensions(); c.setActiveObject(t); c.requestRenderAll();
  };

  const addImage = e => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      fabric.Image.fromURL(reader.result, img => {
        img.__uid = crypto.randomUUID(); img.scaleToWidth(120);
        fabricRef.current.add(img); img.center(); fabricRef.current.setActiveObject(img);
        fabricRef.current.requestRenderAll();
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const removeActive = () => {
    const c = fabricRef.current; const a = c.getActiveObject(); if (!a) return;
    c.remove(a); c.discardActiveObject(); c.requestRenderAll();
  };

  const selectLayer = l => {
    const c = fabricRef.current; c.setActiveObject(l.ref); c.requestRenderAll();
  };

  const setColor = color => {
    const area = printAreaRef.current; if (!area) return;
    area.set({ fill: fabric.util.color(color).setAlpha(0.08).toRgba() });
    fabricRef.current.requestRenderAll();
  };

  return (
    <div className="designer-root">
      <header className="designer-top">
        <div className="brand">Print Designer</div>
        <div className="lang">EN</div>
      </header>
      <div className="designer-main">
        <aside className="left">
          <div className="tabs" role="tablist" aria-label="Designer panels">
            <button className={'tab' + (leftTab === 'layers' ? ' active' : '')} role="tab" aria-selected={leftTab === 'layers'} aria-controls="tab-panel-layers" onClick={() => setLeftTab('layers')}>LAYERS</button>
            <button className={'tab' + (leftTab === 'stock' ? ' active' : '')} role="tab" aria-selected={leftTab === 'stock'} aria-controls="tab-panel-stock" onClick={() => setLeftTab('stock')}>STOCK IMAGES</button>
            <button className={'tab' + (leftTab === 'shapes' ? ' active' : '')} role="tab" aria-selected={leftTab === 'shapes'} aria-controls="tab-panel-shapes" onClick={() => setLeftTab('shapes')}>SHAPES</button>
            <button className={'tab' + (leftTab === 'stickers' ? ' active' : '')} role="tab" aria-selected={leftTab === 'stickers'} aria-controls="tab-panel-stickers" onClick={() => setLeftTab('stickers')}>STICKERS</button>
          </div>
          {leftTab === 'layers' ? (
            <>
              <div className="toolbar" role="toolbar" aria-label="Layer tools" id="tab-panel-layers">
                <button onClick={addText}>Text</button>
                <label className="btn">
                  Image
                  <input type="file" accept="image/*" onChange={addImage} />
                </label>
              </div>
              <div className="layers">
                {layers.map(l => (
                  <div key={l.id} className={'layer' + (activeId === l.id ? ' active' : '')} onClick={() => selectLayer(l)}>
                    <span>{l.name}</span>
                    <button className="remove" onClick={removeActive} title="Delete">🗑</button>
                  </div>
                ))}
              </div>
            </>
          ) : null}
          {leftTab === 'stock' ? (
            <div id="tab-panel-stock" role="tabpanel" aria-labelledby="tab-stock" className="panel" tabIndex={0}>
              {stockLoading ? <div className="p-2 small text-muted">Loading…</div> : (
                <div className="stock-grid">
                  {stockImages.map(img => (
                    <img
                      key={img.id}
                      src={img?.urls?.small || img?.urls?.thumb}
                      alt={img?.alt_description || 'stock'}
                      loading="lazy"
                      onClick={() => {
                        const url = img?.urls?.small || img?.urls?.regular || img?.urls?.thumb;
                        const c = fabricRef.current; if (!c || !url) return;
                        fabric.Image.fromURL(url, added => {
                          added.__uid = crypto.randomUUID();
                          added.scaleToWidth(180);
                          c.add(added); added.center(); c.setActiveObject(added); c.requestRenderAll();
                        }, { crossOrigin: 'anonymous' });
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : null}
          {leftTab === 'shapes' ? (
            <div id="tab-panel-shapes" role="tabpanel" aria-labelledby="tab-shapes" className="panel" tabIndex={0}>
              {shapesLoading ? <div className="p-2 small text-muted">Loading…</div> : (
                <div className="stock-grid">
                  {shapes.map(ic => (
                    <img
                      key={ic.id}
                      src={ic.svg}
                      alt={ic.name}
                      loading="lazy"
                      className='h-100'
                      onClick={() => {
                        const url = ic.svg; const c = fabricRef.current; if (!c || !url) return;
                        fabric.loadSVGFromURL(url, (objects, options) => {
                          const svg = fabric.util.groupSVGElements(objects, options);
                          svg.__uid = crypto.randomUUID();
                          svg.set({ originX: 'center', originY: 'center' });
                          svg.scaleToWidth(140);
                          c.add(svg); svg.center(); c.setActiveObject(svg); c.requestRenderAll();
                        });
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : null}
          {leftTab === 'stickers' ? (
            <div id="tab-panel-stickers" role="tabpanel" aria-labelledby="tab-stickers" className="panel" tabIndex={0}>
              {stickersLoading ? <div className="p-2 small text-muted">Loading…</div> : (
                <div className="stock-grid">
                  {stickers.map(s => {
                    const thumb = s?.file?.sm?.webp?.url || s?.file?.sm?.png?.url || s?.file?.xs?.webp?.url || s?.file?.xs?.png?.url;
                    const full = s?.file?.hd?.png?.url || s?.file?.md?.png?.url || s?.file?.hd?.webp?.url || s?.file?.md?.webp?.url;
                    return (
                      <img
                        key={s.id}
                        src={thumb || full}
                        alt={s?.title || 'sticker'}
                        loading="lazy"
                        onClick={() => {
                          const url = full || thumb; const c = fabricRef.current; if (!c || !url) return;
                          fabric.Image.fromURL(url, added => {
                            added.__uid = crypto.randomUUID();
                            added.scaleToWidth(160);
                            c.add(added); added.center(); c.setActiveObject(added); c.requestRenderAll();
                          }, { crossOrigin: 'anonymous' });
                        }}
                      />
                    )
                  })}
                </div>
              )}
            </div>
          ) : null}
        </aside>
        <section className="center">
          <canvas id="editor-canvas" ref={canvasRef} />
          {textBar.visible ? (
            <div className="textbar">
              <select value={textBar.fontFamily} onChange={e => setFontFamily(e.target.value)}>
                {FONT_FAMILIES.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
              <select value={textBar.fontSize} onChange={e => setFontSize(e.target.value)}>
                {[12,14,16,18,24,32,48,64,72,92,128].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <label className="btn-color" title="Color">
                <span style={{ color: textBar.fill }}>A</span>
                <input type="color" value={textBar.fill} onChange={e => setFill(e.target.value)} />
              </label>
              <button className={'ti' + (textBar.bold ? ' on' : '')} title="Bold" onClick={toggleBold}>B</button>
              <button className={'ti' + (textBar.italic ? ' on' : '')} title="Italic" onClick={toggleItalic}><i>I</i></button>
              <button className={'ti' + (textBar.underline ? ' on' : '')} title="Underline" onClick={toggleUnderline}><u>U</u></button>
              <div className="spacing">
                <span>Aa</span>
                <input type="range" min="-1" max="2" step="0.05" value={(textBar.charSpacing || 0) / 1000} onChange={e => setLetterSpacing(e.target.value)} />
              </div>
            </div>
          ) : null}
           <div className="zoom">
             <button onClick={() => updateZoom(Math.max(0.2, +(zoom - 0.1).toFixed(2)))}>-</button>
             <input type="range" min="0.2" max="3" step="0.05" value={zoom} onChange={e => updateZoom(+e.target.value)} />
             <button onClick={() => updateZoom(Math.min(3, +(zoom + 0.1).toFixed(2)))}>+</button>
             <div className="pct">{Math.round(zoom * 100)}%</div>
           </div>
        </section>
        <aside className="right">
          <div className="right-title">PRODUCT</div>
          <div className="colors">
            <div className="label">Color</div>
            <div className="swatches">
              {COLORS.map(c => (
                <button key={c} className="swatch" style={{ background: c }} onClick={() => setColor(c)} />
              ))}
            </div>
          </div>
          <div className="price">
            <div className="label">Price</div>
            <div>0 ₽</div>
          </div>
          <div className="sizes">
            <div className="row head"><div>Size</div><div>Quantity</div></div>
            {['xs','s','m'].map(s => <div key={s} className="row"><div>{s}</div><div>0</div></div>)}
            <div className="row foot"><div>Total</div><div>0</div></div>
          </div>
          <button className="order">Order</button>
        </aside>
      </div>
    </div>
  );
};

export default Designer;


