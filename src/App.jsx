import React, { useState, useEffect, useMemo } from 'react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Copy, Trash2, Search, X, RotateCcw, AlertTriangle, CheckSquare, Square, SearchIcon, ArrowDown, Github } from 'lucide-react';

const SortableItem = ({ item, index, isSelectionMode, isSelected, isHighlighted, toggleSelect, onDivorce, onUndoDivorce }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ 
    id: item.name, 
    disabled: isSelectionMode 
  });
  const [showConfirm, setShowConfirm] = useState(false);

  const style = { 
    transform: CSS.Transform.toString(transform), 
    transition: transition || 'transform 200ms cubic-bezier(0.2, 0, 0, 1)', 
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.5 : (item.isDivorced ? 0.4 : 1)
  };

  return (
    <div ref={setNodeRef} id={`char-${item.name}`} style={style} 
         onClick={(e) => isSelectionMode && toggleSelect(item.name, index, e.shiftKey)}
         className={`relative group bg-[#2b2d31] p-4 rounded-xl border-2 transition-all duration-200 flex flex-col justify-center items-center aspect-square text-center
         ${isHighlighted ? 'border-[#5865f2] shadow-[0_0_15px_rgba(88,101,242,0.4)]' : isSelected ? 'border-[#5865f2]' : item.isDivorced ? 'border-red-600/50' : 'border-transparent'} 
         shadow-lg cursor-default select-none`}>
      
      <div className="absolute top-2 left-2 right-2 flex justify-between items-start pointer-events-none">
        {isSelectionMode ? (
          isSelected ? <CheckSquare size={16} className="text-[#5865f2]" /> : <Square size={16} className="text-gray-600" />
        ) : (
          <div className="flex justify-between w-full pointer-events-auto">
            <a href={`https://www.google.com/search?q=${encodeURIComponent(item.name)}`} target="_blank" rel="noreferrer" 
               className="p-1.5 bg-[#1e1f22]/50 opacity-0 group-hover:opacity-100 rounded-lg text-gray-400 hover:text-white transition-all"><Search size={12} /></a>
            {!item.isDivorced ? (
              <button onClick={(e) => { e.stopPropagation(); setShowConfirm(true); }} className="p-1.5 bg-[#1e1f22]/50 opacity-0 group-hover:opacity-100 rounded-lg text-gray-500 hover:text-red-400 transition-all"><X size={12} /></button>
            ) : (
              <button onClick={(e) => { e.stopPropagation(); onUndoDivorce(item.name); }} className="p-1.5 bg-[#1e1f22]/50 rounded-lg text-green-400 hover:bg-green-500/10 transition-all"><RotateCcw size={12} /></button>
            )}
          </div>
        )}
      </div>

      <div {...(!isSelectionMode ? { ...attributes, ...listeners } : {})} 
           className={`w-full flex items-center justify-center h-full px-1 ${!isSelectionMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}>
        <span className="font-bold text-[#f2f3f5] text-sm leading-snug break-words line-clamp-3 pointer-events-none uppercase">
          {item.name}
        </span>
      </div>

      {showConfirm && (
        <div className="absolute inset-0 bg-[#1e1f22]/98 flex flex-col items-center justify-center p-3 rounded-xl z-20">
          <AlertTriangle size={20} className="text-red-500 mb-2" />
          <div className="flex flex-col gap-1.5 w-full">
            <button onClick={() => { onDivorce(item.name); setShowConfirm(false); }} className="bg-red-600 py-1.5 rounded-lg text-[10px] font-black text-white uppercase">Divorce</button>
            <button onClick={() => setShowConfirm(false)} className="bg-[#4e5058] py-1.5 rounded-lg text-[10px] font-black text-white hover:bg-[#6d6f78] uppercase">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  const [rawInput, setRawInput] = useState('');
  const [items, setItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selected, setSelected] = useState([]);
  const [lastIdx, setLastIdx] = useState(null);
  const [bulkConfirm, setBulkConfirm] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  useEffect(() => {
    const parsed = rawInput.split('\n').filter(l => l.trim()).map(line => {
      const name = line.replace(/^\d+\.\s+/, '').split('|')[0].trim();
      return name ? { name } : null;
    }).filter(Boolean);

    setItems(prev => parsed.map(p => {
      const existing = prev.find(i => i.name === p.name);
      return existing ? { ...p, isDivorced: existing.isDivorced } : { ...p, isDivorced: false };
    }));
  }, [rawInput]);

  const handleToggle = (name, index, isShift) => {
    if (isShift && lastIdx !== null) {
      const start = Math.min(lastIdx, index);
      const end = Math.max(lastIdx, index);
      const rangeNames = items.slice(start, end + 1).map(i => i.name);
      setSelected(prev => [...new Set([...prev, ...rangeNames])]);
    } else {
      setSelected(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]);
    }
    setLastIdx(index);
  };

  const generateCommands = (list, prefix) => {
    if (list.length === 0) return [];
    let res = [], cur = prefix + " ";
    list.forEach((item, i) => {
      let seg = (i === 0 ? "" : " $ ") + item.name;
      if ((cur + seg).length > 1900) { res.push(cur); cur = prefix + " " + item.name; } else cur += seg;
    });
    res.push(cur); return res;
  };

  const smCommands = useMemo(() => generateCommands(items.filter(i => !i.isDivorced), "$sm"), [items]);
  const divCommands = useMemo(() => generateCommands(items.filter(i => i.isDivorced), "$divorce"), [items]);

  return (
    <div className="h-screen w-screen bg-[#1e1f22] text-[#dbdee1] flex flex-col overflow-hidden font-sans select-none relative">
      <header className="h-16 bg-[#2b2d31] border-b border-black/20 flex items-center justify-between px-6 shrink-0 shadow-md z-30">
        <div className="flex items-center gap-6">
          <h1 className="text-xl font-black text-white italic tracking-tighter uppercase">MUDAE<span className="text-[#5865f2]">SORTER</span></h1>
          <div className="flex items-center gap-2">
            <div className="relative w-64 group">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-[#5865f2]" size={14} />
              <input type="text" placeholder="Highlight..." className="w-full bg-[#1e1f22] border-none rounded-lg py-1.5 pl-9 pr-4 text-xs focus:ring-2 focus:ring-[#5865f2] outline-none" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            {searchTerm && <button onClick={() => document.getElementById(`char-${items.find(i => i.name.toLowerCase().includes(searchTerm.toLowerCase()))?.name}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })} className="p-2 bg-[#5865f2] text-white rounded-lg hover:bg-[#4752c4]"><ArrowDown size={16} /></button>}
          </div>
        </div>

        <div className="flex gap-3">
          {selectionMode ? (
            <div className="flex gap-2 items-center bg-[#1e1f22] p-1.5 rounded-xl border border-white/5">
              <button onClick={() => setSelected(items.map(i => i.name))} className="px-3 text-[10px] font-black hover:text-white uppercase tracking-wider">All</button>
              <button disabled={selected.length === 0} onClick={() => setBulkConfirm(true)} className="bg-red-600 disabled:opacity-30 px-4 py-1.5 rounded-lg text-[10px] font-black text-white uppercase tracking-widest">Divorce ({selected.length})</button>
              <button disabled={selected.length === 0} onClick={() => { setItems(p => p.map(i => selected.includes(i.name) ? {...i, isDivorced: false} : i)); setSelected([]); setSelectionMode(false); }} className="bg-green-600 disabled:opacity-30 px-4 py-1.5 rounded-lg text-[10px] font-black text-white uppercase tracking-widest">Undo</button>
              <button onClick={() => {setSelectionMode(false); setSelected([]); setLastIdx(null);}} className="px-3 text-[10px] font-black hover:text-white uppercase tracking-wider">Cancel</button>
            </div>
          ) : (
            <button onClick={() => setSelectionMode(true)} className="bg-[#4e5058] hover:bg-[#6d6f78] text-white text-xs font-black px-5 py-2 rounded-lg flex items-center gap-2 uppercase tracking-widest border border-white/5">
              <CheckSquare size={14} /> Bulk Mode
            </button>
          )}
          <button onClick={() => {setRawInput(''); setItems([]);}} className="bg-red-500/10 text-red-400 hover:bg-red-500/20 px-8 py-2 rounded-lg text-xs font-black italic uppercase border border-red-500/20 flex items-center justify-center gap-3 transition-all shrink-0">
            <Trash2 size={14} /> Wipe
          </button>
        </div>
      </header>

      <main className="flex flex-1 min-h-0 bg-[#313338]">
        <aside className="w-80 border-r border-black/20 flex flex-col p-4 gap-4 bg-[#2b2d31]/50 shadow-2xl z-20 shrink-0 overflow-hidden">
          <div className="flex flex-col h-1/3 min-h-0">
            <label className="text-[10px] font-black mb-2 uppercase text-gray-500 tracking-[0.2em] italic px-1">Source</label>
            <textarea className="flex-1 bg-[#1e1f22] p-3 text-xs rounded-xl outline-none resize-none focus:ring-1 focus:ring-[#5865f2]/50 font-mono border border-white/5" placeholder="Paste $mml here..." value={rawInput} onChange={(e) => setRawInput(e.target.value)} />
          </div>
          <div className="flex flex-col flex-1 min-h-0 text-[9px] font-mono">
            <label className="text-[10px] font-black mb-2 uppercase text-[#23a559] tracking-[0.2em] italic px-1">Sorting ($sm)</label>
            <div className="flex-1 bg-[#1e1f22] p-2 rounded-xl overflow-y-auto border border-[#23a559]/10 custom-scroll space-y-1.5 mb-3 text-[8px]">
              {smCommands.map((cmd, i) => (
                <div key={i} className="p-2 bg-[#23a559]/5 rounded-lg relative group border border-[#23a559]/20">
                  <p className="text-[#23a559] break-all leading-tight">{cmd}</p>
                  <button onClick={() => navigator.clipboard.writeText(cmd)} className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-[#313338] p-1 rounded hover:bg-[#4e5058]"><Copy size={12} /></button>
                </div>
              ))}
            </div>
            <label className="text-[10px] font-black mb-2 uppercase text-red-500 tracking-[0.2em] italic px-1">Divorce ($divorce)</label>
            <div className="h-1/4 bg-[#1e1f22] p-2 rounded-xl overflow-y-auto border border-red-500/10 custom-scroll space-y-1.5 text-[8px]">
              {divCommands.map((cmd, i) => (
                <div key={i} className="p-2 bg-red-500/5 rounded-lg relative group border border-red-500/20">
                  <p className="text-red-400 break-all leading-tight">{cmd}</p>
                  <button onClick={() => navigator.clipboard.writeText(cmd)} className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-[#313338] p-1 rounded hover:bg-[#4e5058]"><Copy size={12} /></button>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <section className="flex-1 p-6 overflow-hidden flex flex-col relative">
          {bulkConfirm && (
            <div className="absolute inset-0 bg-[#1e1f22]/90 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
              <div className="bg-[#2b2d31] p-8 rounded-2xl border border-red-500/30 shadow-2xl flex flex-col items-center max-w-xs text-center">
                <AlertTriangle size={40} className="text-red-500 mb-4" />
                <h2 className="text-lg font-black text-white uppercase mb-2 leading-tight">Mass Divorce</h2>
                <p className="text-gray-400 text-[10px] font-bold mb-6 italic uppercase tracking-widest">Process {selected.length} characters?</p>
                <div className="flex gap-2 w-full">
                  <button onClick={() => { setItems(p => p.map(i => selected.includes(i.name) ? {...i, isDivorced: true} : i)); setSelected([]); setSelectionMode(false); setBulkConfirm(false); }} className="flex-1 bg-red-600 py-2.5 rounded-lg font-black text-white uppercase text-[10px] hover:bg-red-700 transition-colors">Confirm</button>
                  <button onClick={() => setBulkConfirm(false)} className="flex-1 bg-[#4e5058] py-2.5 rounded-lg font-black text-white uppercase text-[10px] hover:bg-[#6d6f78] transition-colors">Back</button>
                </div>
              </div>
            </div>
          )}

          <div className="overflow-y-auto flex-1 pr-4 custom-scroll pb-10">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => {
              if (e.over && e.active.id !== e.over.id) {
                setItems(prev => arrayMove(prev, prev.findIndex(i => i.name === e.active.id), prev.findIndex(i => i.name === e.over.id)));
              }
            }}>
              <SortableContext items={items.map(i => i.name)} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
                  {items.map((item, index) => (
                    <SortableItem key={item.name} item={item} index={index} isSelectionMode={selectionMode} isSelected={selected.includes(item.name)} isHighlighted={searchTerm && item.name.toLowerCase().includes(searchTerm.toLowerCase())} toggleSelect={handleToggle} onDivorce={(name) => setItems(prev => prev.map(i => i.name === name ? {...i, isDivorced: true} : i))} onUndoDivorce={(name) => setItems(prev => prev.map(i => i.name === name ? {...i, isDivorced: false} : i))} />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="absolute bottom-4 right-6 flex items-center gap-3 text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] pointer-events-none z-40">
        <span className="opacity-50">2026 Ondřej Wrubel</span>
        <a href="https://github.com/Xander2662" target="_blank" rel="noreferrer" className="pointer-events-auto hover:text-[#5865f2] transition-colors">
          <Github size={16} />
        </a>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scroll::-webkit-scrollbar { width: 4px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background: #1e1f22; border-radius: 20px; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}} />
    </div>
  );
}