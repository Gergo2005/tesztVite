import React, { useState, useEffect } from 'react';

interface Member {
  id: string;
  name: string;
  gender: 'M' | 'F' | null;
  birth_date: string;
  banned: boolean;
  created_at: string | null;
  updated_at: string | null;
}

interface MenuProps {
  onStartGame: (rounds: number, location: string) => void;
}

const Menu: React.FC<MenuProps> = ({ onStartGame }) => {
  const [selectedRounds, setSelectedRounds] = useState<number>(5);
  const [selectedLocation, setSelectedLocation] = useState<string>('magyarország');

  const [members, setMembers] = useState<Member[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [errorMembers, setErrorMembers] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'error'>('checking');

  // 1. Először ellenőrizzük, hogy a backend elérhető-e
  useEffect(() => {
    const checkBackend = async () => {
      try {
        console.log("🔍 Backend kapcsolat ellenőrzése...");
        const response = await fetch('http://localhost:3000/health', {
          method: 'GET',
          mode: 'cors',  // Explicit CORS mode
          headers: {
            'Accept': 'application/json'
          }
        });
        
        if (response.ok) {
          console.log("✅ Backend elérhető");
          setBackendStatus('connected');
          loadMembers(); // Csak ha a backend elérhető
        } else {
          console.log("❌ Backend nem elérhető");
          setBackendStatus('error');
          setErrorMembers(`Backend nem elérhető (${response.status})`);
        }
      } catch (err) {
        console.error("❌ Backend kapcsolódási hiba:", err);
        setBackendStatus('error');
        setErrorMembers("Nem lehet csatlakozni a backendhez. Indítsd el a backend szervert!");
      }
    };

    checkBackend();
  }, []);

  // 2. Tagok betöltése
  const loadMembers = async () => {
    setLoadingMembers(true);
    setErrorMembers(null);
    
    try {
      console.log("📡 Tagok lekérése...");
      const response = await fetch('http://localhost:3000/members', {
        method: 'GET',
        mode: 'cors',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log(`✅ ${data.length} tag betöltve`);
      setMembers(data);
    } catch (err: any) {
      console.error("❌ Tagok betöltési hiba:", err);
      setErrorMembers(err.message || "Nem sikerült betölteni a tagokat");
      
      // Fallback adatok
      setMembers(getFallbackMembers());
    } finally {
      setLoadingMembers(false);
    }
  };

  // Fallback adatok
  const getFallbackMembers = (): Member[] => [
    {
      id: "1",
      name: 'Hajdu Mátyás',
      gender: 'M',
      birth_date: '2007-02-12',
      banned: false,
      created_at: null,
      updated_at: null
    },
    {
      id: "2",
      name: 'Orsós Kornél PhD',
      gender: 'M',
      birth_date: '2006-05-19',
      banned: false,
      created_at: null,
      updated_at: null
    },
    {
      id: "3",
      name: 'id. Novák Szandra PhD',
      gender: 'F',
      birth_date: '1995-10-29',
      banned: false,
      created_at: null,
      updated_at: null
    },
    {
      id: "4",
      name: 'Török Géza PhD',
      gender: 'M',
      birth_date: '1997-04-04',
      banned: false,
      created_at: null,
      updated_at: null
    },
    {
      id: "5",
      name: 'id. Balla Gréta',
      gender: 'F',
      birth_date: '2006-02-18',
      banned: false,
      created_at: null,
      updated_at: null
    }
  ];

  const handleRoundSelect = (rounds: number) => {
    setSelectedRounds(rounds);
  };

  const handleLocationSelect = (location: string) => {
    setSelectedLocation(location);
  };

  const handleStartGame = () => {
    console.log("🎮 Játék indítása");
    onStartGame(selectedRounds, selectedLocation);
  };

  const handleExitGame = () => {
    window.location.reload();
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('hu-HU');
    } catch {
      return dateString;
    }
  };

  const getStatusMessage = () => {
    switch (backendStatus) {
      case 'checking':
        return '🔍 Backend ellenőrzése...';
      case 'connected':
        return `✅ Backend csatlakozva (${members.length} tag)`;
      case 'error':
        return '❌ Backend nem elérhető';
      default:
        return '';
    }
  };

  return (
    <div>
      <h2>Könyvklub tagok</h2>
      
      <div style={{
        padding: '10px',
        margin: '10px 0',
        backgroundColor: backendStatus === 'connected' ? '#e8f5e9' : 
                        backendStatus === 'error' ? '#ffebee' : '#fff3e0',
        borderRadius: '5px',
        fontWeight: 'bold'
      }}>
        {getStatusMessage()}
      </div>
      
      {loadingMembers ? (
        <p>Tagok betöltése...</p>
      ) : errorMembers ? (
        <div>
          <p style={{color:'red'}}>{errorMembers}</p>
          <p style={{fontSize: '14px', color: '#666'}}>
            <strong>Hibaelhárítás:</strong><br/>
            1. Győződj meg, hogy a backend fut: <code>npm run dev</code> a bookclub-backend mappában<br/>
            2. Ellenőrizd: <a href="http://localhost:3000/health" target="_blank">http://localhost:3000/health</a><br/>
            3. Ha nem fut, indítsd el a backend szervert
          </p>
        </div>
      ) : (
        <div style={{
          maxHeight: '250px',
          overflowY: 'auto',
          border: '1px solid #ddd',
          padding: '10px',
          borderRadius: '5px',
          marginBottom: '20px'
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f5f5f5' }}>
                <th style={{ padding: '8px', textAlign: 'left' }}>Név</th>
                <th style={{ padding: '8px', textAlign: 'left' }}>Nem</th>
                <th style={{ padding: '8px', textAlign: 'left' }}>Születés</th>
                <th style={{ padding: '8px', textAlign: 'left' }}>Státusz</th>
              </tr>
            </thead>
            <tbody>
              {members.map(member => (
                <tr key={member.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '8px' }}>{member.name}</td>
                  <td style={{ padding: '8px' }}>{member.gender || '-'}</td>
                  <td style={{ padding: '8px' }}>{formatDate(member.birth_date)}</td>
                  <td style={{ padding: '8px' }}>
                    <span style={{
                      color: member.banned ? '#f44336' : '#4caf50',
                      fontWeight: 'bold'
                    }}>
                      {member.banned ? 'Kitiltva' : 'Aktív'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Válassz körszámot:</h2>
      <div style={{ marginBottom: '20px' }}>
        {[3, 5, 10].map(rounds => (
          <button 
            key={rounds}
            className={`round-choice ${selectedRounds === rounds ? 'selected' : ''}`}
            onClick={() => handleRoundSelect(rounds)}
            style={{
              padding: '10px 20px',
              margin: '5px',
              fontSize: '16px',
              cursor: 'pointer',
              border: 'none',
              borderRadius: '5px',
              backgroundColor: selectedRounds === rounds ? '#4CAF50' : '#e0e0e0',
              color: selectedRounds === rounds ? 'white' : '#333',
              transition: 'all 0.3s'
            }}
          >
            {rounds} Kör
          </button>
        ))}
      </div>

      <h2>Válassz helyszínt:</h2>
      <div style={{ marginBottom: '30px' }}>
        <button 
          className={`location-choice ${selectedLocation === 'budapest' ? 'selected' : ''}`}
          onClick={() => handleLocationSelect('budapest')}
          style={{
            padding: '10px 20px',
            margin: '5px',
            fontSize: '16px',
            cursor: 'pointer',
            border: 'none',
            borderRadius: '5px',
            backgroundColor: selectedLocation === 'budapest' ? '#4CAF50' : '#e0e0e0',
            color: selectedLocation === 'budapest' ? 'white' : '#333',
            transition: 'all 0.3s'
          }}
        >
          Budapestre
        </button>
        <button 
          className={`location-choice ${selectedLocation === 'magyarország' ? 'selected' : ''}`}
          onClick={() => handleLocationSelect('magyarország')}
          style={{
            padding: '10px 20px',
            margin: '5px',
            fontSize: '16px',
            cursor: 'pointer',
            border: 'none',
            borderRadius: '5px',
            backgroundColor: selectedLocation === 'magyarország' ? '#4CAF50' : '#e0e0e0',
            color: selectedLocation === 'magyarország' ? 'white' : '#333',
            transition: 'all 0.3s'
          }}
        >
          Magyarországra
        </button>
      </div>

      <div style={{ marginTop: '30px' }}>
        <button 
          id="start-game" 
          onClick={handleStartGame}
          style={{
            backgroundColor: '#FF5722',
            color: 'white',
            fontWeight: 'bold',
            padding: '15px 30px',
            fontSize: '16px',
            cursor: 'pointer',
            border: 'none',
            borderRadius: '5px',
            transition: 'all 0.3s',
            marginRight: '10px'
          }}
        >
          JÁTÉK INDÍTÁSA
        </button>
        <button 
          id="exit-game" 
          onClick={handleExitGame}
          style={{
            backgroundColor: '#757575',
            color: 'white',
            padding: '15px 30px',
            fontSize: '16px',
            cursor: 'pointer',
            border: 'none',
            borderRadius: '5px',
            transition: 'all 0.3s'
          }}
        >
          KILÉPÉS
        </button>
      </div>
    </div>
  );
};

export default Menu;