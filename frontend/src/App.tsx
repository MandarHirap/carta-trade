import React, { useState } from 'react';
import './styles/globals.css';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ChartSection from './components/ChartSection';
import BottomBar from './components/BottomBar';
import RightPanel from './components/RightPanel';

const App: React.FC = () => {
  const [selectedTicker, setSelectedTicker] = useState<string>('RELIANCE');

  return (
    <div style={{
      display: 'grid',
      gridTemplateRows: '44px 1fr',
      gridTemplateColumns: '220px 1fr 220px',
      height: '100vh',
      background: '#f5f5f2',
    }}>
      <Navbar />

      <Sidebar
        selected={selectedTicker}
        onSelect={setSelectedTicker}
      />

      {/* Main content */}
      <main style={{
        display: 'grid',
        gridTemplateRows: '1fr 160px',
        background: '#f5f5f2',
        overflow: 'hidden',
      }}>
        <ChartSection ticker={selectedTicker} />
        <BottomBar ticker={selectedTicker} />
      </main>

      <RightPanel ticker={selectedTicker} />
    </div>
  );
};

export default App;
