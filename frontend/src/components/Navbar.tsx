import React from 'react';

const Navbar: React.FC = () => (
  <nav style={{
    gridColumn: '1 / -1',
    background: '#fff',
    borderBottom: '1px solid #e8e8e4',
    display: 'flex',
    alignItems: 'center',
    padding: '0 16px',
    gap: 12,
    height: 44,
    zIndex: 10,
  }}>
    <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: '-0.3px', whiteSpace: 'nowrap' }}>
      Carta<span style={{ color: '#2d6a4f' }}>Trade</span>
    </div>

    {/* Search */}
    <div style={{ flex: 1, maxWidth: 360, margin: '0 auto', position: 'relative' }}>
      <span style={{
        position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)',
        color: '#a0a09a', fontSize: 14, lineHeight: 1,
      }}>⌕</span>
      <input
        placeholder="Search stocks, ETFs, indices…"
        style={{
          width: '100%', height: 28, border: '1px solid #e2e2de', borderRadius: 6,
          padding: '0 10px 0 30px', fontSize: 12, fontFamily: 'inherit',
          background: '#f9f9f7', color: '#0d0d0d', transition: 'border-color .15s, background .15s',
        }}
        onFocus={e => { e.target.style.borderColor = '#b0b0a8'; e.target.style.background = '#fff'; }}
        onBlur={e => { e.target.style.borderColor = '#e2e2de'; e.target.style.background = '#f9f9f7'; }}
      />
    </div>

    {/* Right controls */}
    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
      {['🔔', '⚙'].map(icon => (
        <button key={icon} style={{
          width: 28, height: 28, border: '1px solid #e2e2de', borderRadius: 6,
          background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#6b6b66', fontSize: 13, transition: 'background .12s',
        }}
          onMouseEnter={e => (e.currentTarget.style.background = '#f5f5f2')}
          onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
        >{icon}</button>
      ))}
      <div style={{
        width: 28, height: 28, borderRadius: '50%', background: '#0d0d0d',
        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 11, fontWeight: 500, cursor: 'pointer', letterSpacing: '0.3px',
      }}>RK</div>
    </div>
  </nav>
);

export default Navbar;
