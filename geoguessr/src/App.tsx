import React, { useState } from 'react';
import Menu from './components/Menu';
import Game from './components/Game';

const App: React.FC = () => {
  const [isInGame, setIsInGame] = useState(false);
  const [gameSettings, setGameSettings] = useState({
    maxRounds: 5,
    locationChoice: 'magyarország'
  });
  // Google Maps betöltés figyelését eltávolítjuk, hogy ne blokkolja az oldalt

  // Google Maps betöltés figyelését eltávolítottuk

  const handleStartGame = (rounds: number, location: string) => {
    setGameSettings({
      maxRounds: rounds,
      locationChoice: location
    });
    setIsInGame(true);
  };

  const handleBackToMenu = () => {
    setIsInGame(false);
  };

  return (
    <div>
      <header style={{
        textAlign: 'center',
        marginBottom: '30px',
        padding: '20px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        borderRadius: '10px'
      }}>
        <h1 style={{ margin: '0', fontSize: '2.5em' }}>Magyar GeoGuessr</h1>
      </header>

      <main style={{
        background: 'white',
        padding: '30px',
        borderRadius: '10px',
        boxShadow: '0 5px 15px rgba(0,0,0,0.1)'
      }}>
        {!isInGame ? (
          <Menu 
            onStartGame={handleStartGame}
          />
        ) : (
          <Game 
            onBackToMenu={handleBackToMenu}
            gameSettings={gameSettings}
          />
        )}
      </main>

      {/* Google Maps overlay eltávolítva */}
    </div>
  );
};

export default App;