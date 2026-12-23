import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// No StrictMode: it double-mounts effects in dev, which would create a
// duplicate socket/Phaser game. The app manages its own lifecycles.
createRoot(document.getElementById('root')).render(<App />);
