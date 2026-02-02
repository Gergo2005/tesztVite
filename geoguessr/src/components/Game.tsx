import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Utils } from './utils';
import MapComponent from './Map';

interface GameProps {
  onBackToMenu: () => void;
  gameSettings: {
    maxRounds: number;
    locationChoice: string;
  };
}

const Game: React.FC<GameProps> = ({ onBackToMenu, gameSettings }) => {
  const [totalScore, setTotalScore] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  const [targetLocation, setTargetLocation] = useState<{lat: number, lng: number} | null>(null);
  const [playerMarker, setPlayerMarker] = useState<google.maps.Marker | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Készülj fel a játékra...');
  const [showResults, setShowResults] = useState(false);
  const [roundScore, setRoundScore] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showRetryButtons, setShowRetryButtons] = useState(false);
  
  const streetViewRef = useRef<HTMLDivElement>(null);
  const panoramaContainerRef = useRef<HTMLDivElement>(null);
  const currentPanoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const streetViewServiceRef = useRef<google.maps.StreetViewService | null>(null);
  const usedLocationsRef = useRef<Set<string>>(new Set());

  const roundDelay = 1500;

  // StreetViewService inicializálása
  useEffect(() => {
    if (window.google?.maps && !streetViewServiceRef.current) {
      streetViewServiceRef.current = new google.maps.StreetViewService();
    }
    
    // Játék indítása
    initRound();
  }, []);

  // Cleanup csak amikor komponens eltűnik
  useEffect(() => {
    return () => {
      if (currentPanoramaRef.current) {
        try {
          google.maps.event.clearInstanceListeners(currentPanoramaRef.current);
          currentPanoramaRef.current.setVisible(false);
        } catch (e) {
          console.warn("Cleanup error:", e);
        }
      }
    };
  }, []);

  const initRound = useCallback(() => {
    console.log(`🔄 KÖR ${currentRound} KEZDETE`);
    
    if (isLoading) {
      console.log("⚠️ Már töltődik, várakozás...");
      return;
    }
    
    setIsLoading(true);
    setLoadingMessage('Véletlenszerű Street View keresése');
    setErrorMessage(null);
    setShowRetryButtons(false);
    
    // Tisztítás
    if (currentPanoramaRef.current) {
      try {
        google.maps.event.clearInstanceListeners(currentPanoramaRef.current);
        currentPanoramaRef.current.setVisible(false);
        currentPanoramaRef.current = null;
      } catch (e) {
        console.warn("Panorama cleanup:", e);
      }
    }
    
    // Container ürítése REACT módon
    if (panoramaContainerRef.current) {
      panoramaContainerRef.current.innerHTML = '';
    }
    
    setTargetLocation(null);

    setTimeout(() => {
      findStreetViewLocation();
    }, 500);
  }, [currentRound, isLoading]);

  const findStreetViewLocation = useCallback(() => {
    if (!streetViewServiceRef.current) {
      console.error("StreetViewService nincs inicializálva!");
      return;
    }

    let attempts = 0;
    const maxAttempts = 10; // Csökkentve 429 hiba elkerülésére

    const tryRandomLocation = () => {
      attempts++;
      setLoadingMessage(`Street View keresése (${attempts}/${maxAttempts})...`);

      const randomLocation = generateRandomLocation();
      const locationKey = `${randomLocation.lat.toFixed(4)},${randomLocation.lng.toFixed(4)}`;
      
      console.log(`📍 Próbálkozás ${attempts}:`, randomLocation);

      if (usedLocationsRef.current.has(locationKey) && attempts < maxAttempts) {
        setTimeout(tryRandomLocation, 500); // Nagyobb delay
        return;
      }

      streetViewServiceRef.current!.getPanorama({
        location: randomLocation,
        radius: 50000, // Nagyobb radius
        source: google.maps.StreetViewSource.DEFAULT,
        preference: google.maps.StreetViewPreference.NEAREST
      }, (data, status) => {
        if (status === 'OK' && data?.location?.pano) {
          console.log("✅ Street View található!");
          usedLocationsRef.current.add(locationKey);
          
          setTimeout(() => {
            loadStreetView(data);
          }, 500);
        } else {
          console.log(`❌ Nem található Street View (${status})`);
          
          if (attempts < maxAttempts) {
            setTimeout(tryRandomLocation, 800); // Nagyobb delay
          } else {
            loadFallbackLocation();
          }
        }
      });
    };

    tryRandomLocation();
  }, []);

  const generateRandomLocation = useCallback(() => {
    if (gameSettings.locationChoice === 'budapest') {
      return {
        lat: 47.49 + Math.random() * 0.06,
        lng: 19.03 + Math.random() * 0.09
      };
    } else {
      return {
        lat: 46.9 + Math.random() * 1.3,
        lng: 18.4 + Math.random() * 2.6
      };
    }
  }, [gameSettings.locationChoice]);

  const loadFallbackLocation = useCallback(() => {
    if (!streetViewServiceRef.current) return;
    
    const fallbackLocations = [
      { lat: 47.4983, lng: 19.0434 },
      { lat: 47.5008, lng: 19.0465 },
      { lat: 46.2530, lng: 20.1480 },
    ];
    
    const fallback = fallbackLocations[Math.floor(Math.random() * fallbackLocations.length)];
    
    streetViewServiceRef.current.getPanorama({
      location: fallback,
      radius: 5000
    }, (data, status) => {
      if (status === 'OK') {
        console.log("🔄 Fallback Street View betöltése");
        loadStreetView(data);
      } else {
        handleNoStreetViewFound();
      }
    });
  }, []);

  const loadStreetView = useCallback((panoramaData: any) => {
    setLoadingMessage("Street View betöltése...");
    
    if (!panoramaContainerRef.current) return;
    
    try {
      // Container előkészítése
      panoramaContainerRef.current.innerHTML = '';
      
      const targetLocation = {
        lat: panoramaData.location.latLng.lat(),
        lng: panoramaData.location.latLng.lng()
      };

      console.log("🎯 Cél hely:", targetLocation);

      // Kis késleltetés
      setTimeout(() => {
        try {
          const panoramaOptions: google.maps.StreetViewPanoramaOptions = {
            pano: panoramaData.location.pano,
            pov: {
              heading: panoramaData.tiles?.centerHeading || Math.random() * 360,
              pitch: 0
            },
            zoom: 1,
            visible: true,
            addressControl: false,
            fullscreenControl: true,
            motionTrackingControl: false,
            panControl: true,
            zoomControl: true,
            enableCloseButton: false,
            showRoadLabels: true,
            clickToGo: true,
            scrollwheel: true,
            disableDoubleClickZoom: false,
            linksControl: false,
            imageDateControl: false
          };

          const panorama = new google.maps.StreetViewPanorama(
            panoramaContainerRef.current!,
            panoramaOptions
          );

          currentPanoramaRef.current = panorama;
          setTargetLocation(targetLocation);

          setupPanoramaListeners(panorama);

        } catch (error: any) {
          console.error("❌ Panoráma hiba:", error);
          handlePanoramaError(error.message);
        }
      }, 300);
      
    } catch (error: any) {
      console.error("❌ Container hiba:", error);
      handlePanoramaError(error.message);
    }
  }, []);

  const setupPanoramaListeners = useCallback((panorama: google.maps.StreetViewPanorama) => {
    let panoramaLoaded = false;

    const onPanoramaLoaded = () => {
      if (panoramaLoaded) return;
      
      panoramaLoaded = true;
      setIsLoading(false);
      console.log("✅ Street View SIKERESEN betöltve!");
    };

    panorama.addListener('status_changed', () => {
      const status = panorama.getStatus();
      console.log("📊 Street View státusz:", status);
      
      if (status === 'OK') {
        onPanoramaLoaded();
      } else if (status === 'UNKNOWN_ERROR') {
        console.log("⚠️ Street View hiba");
      }
    });

    panorama.addListener('pano_changed', () => {
      if (panorama.getPano() && !panoramaLoaded) {
        onPanoramaLoaded();
      }
    });

    // Timeout-ok
    setTimeout(() => {
      if (!panoramaLoaded && panorama.getPano()) {
        onPanoramaLoaded();
      }
    }, 2000);

    setTimeout(() => {
      if (!panoramaLoaded) {
        console.log("⏰ Timeout");
        handlePanoramaError("Betöltési időtúllépés");
      }
    }, 10000);
  }, []);

  const handleNoStreetViewFound = useCallback(() => {
    setIsLoading(false);
    setErrorMessage("Nem található Street View a kiválasztott területen.");
    setShowRetryButtons(true);
  }, []);

  const handlePanoramaError = useCallback((errorMessage: string) => {
    setIsLoading(false);
    setErrorMessage(`Hiba: ${errorMessage}`);
    setShowRetryButtons(true);
  }, []);

  const retryRound = useCallback(() => {
    console.log("🔄 Újrapróbálkozás");
    setErrorMessage(null);
    setShowRetryButtons(false);
    setTimeout(() => {
      initRound();
    }, 1000);
  }, [initRound]);

  const checkGuess = useCallback(() => {
    if (!playerMarker) {
      alert("Helyezz el egy tippet!");
      return;
    }

    if (!targetLocation) {
      alert("Hiba: nincs célhely!");
      return;
    }

    const markerPosition = playerMarker.getPosition 
      ? playerMarker.getPosition() 
      : (playerMarker as any).position;
    
    const distance = Utils.calculateDistance(
      markerPosition,
      targetLocation
    );

    const score = Math.max(0, Math.round(5000 - distance * 10));
    const newTotalScore = totalScore + score;

    setRoundScore(`Távolság: ${distance.toFixed(2)} km | Pont: ${score}`);
    setShowResults(true);
    setTotalScore(newTotalScore);
  }, [playerMarker, targetLocation, totalScore]);

  const nextRound = useCallback(() => {
    if (currentRound >= gameSettings.maxRounds) {
      alert(`Játék vége! Összpontszám: ${totalScore}`);
      endGame();
      return;
    }

    setCurrentRound(prev => prev + 1);
    setShowResults(false);

    if (playerMarker) {
      playerMarker.setMap(null);
      setPlayerMarker(null);
    }

    setTimeout(() => {
      initRound();
    }, roundDelay);
  }, [currentRound, gameSettings.maxRounds, totalScore, playerMarker, initRound]);

  const endGame = useCallback(() => {
    // Cleanup
    if (currentPanoramaRef.current) {
      try {
        google.maps.event.clearInstanceListeners(currentPanoramaRef.current);
        currentPanoramaRef.current.setVisible(false);
        currentPanoramaRef.current = null;
      } catch (e) {
        console.warn("End game cleanup:", e);
      }
    }
    
    usedLocationsRef.current.clear();
    setTotalScore(0);
    setCurrentRound(1);
    setTargetLocation(null);
    setPlayerMarker(null);
    setIsLoading(false);
    setShowResults(false);
    setErrorMessage(null);
    setShowRetryButtons(false);
    
    onBackToMenu();
  }, [onBackToMenu]);

  const updatePlayerMarker = useCallback((marker: google.maps.Marker) => {
    setPlayerMarker(marker);
  }, []);

  return (
    <div>
      <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '15px', padding: '10px', background: '#f0f0f0', borderRadius: '5px' }}>
        Pontszám: {totalScore} | Kör: {currentRound}/{gameSettings.maxRounds}
      </div>

      {/* Street View Container */}
      <section 
        ref={streetViewRef}
        style={{
          width: '100%',
          height: '400px',
          background: isLoading ? 'linear-gradient(45deg, #1a1a1a, #2d2d2d)' : 'transparent',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '18px',
          position: 'relative' as 'relative',
          overflow: 'hidden',
          borderRadius: '8px',
          marginBottom: '20px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
        }}
        className={isLoading ? 'loading' : ''}
      >
        {/* Panorama Container - NINCS DIRECT MANIPULÁCIÓ */}
        <div 
          ref={panoramaContainerRef}
          style={{
            width: '100%',
            height: '100%',
            position: 'absolute',
            top: 0,
            left: 0
          }}
        />
        
        {/* Loading overlay */}
        {isLoading && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.7)',
            zIndex: 10
          }}>
            <div className="loading-text">
              <div>Kör {currentRound} betöltése...</div>
              <div style={{ fontSize: '14px', marginTop: '10px' }}>{loadingMessage}</div>
            </div>
          </div>
        )}
        
        {/* Error overlay */}
        {errorMessage && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: showRetryButtons ? 'rgba(255,165,0,0.9)' : 'rgba(200,0,0,0.9)',
            zIndex: 10
          }}>
            <div style={{ textAlign: 'center', padding: '20px', color: 'white' }}>
              <div>{errorMessage}</div>
              {showRetryButtons && (
                <div style={{ marginTop: '20px' }}>
                  <button 
                    onClick={retryRound}
                    style={{
                      padding: '10px 20px',
                      background: '#4285f4',
                      color: 'white',
                      border: 'none',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      marginRight: '10px'
                    }}
                  >
                    Újrapróbálkozás
                  </button>
                  <button 
                    onClick={onBackToMenu}
                    style={{
                      padding: '10px 20px',
                      background: '#666',
                      color: 'white',
                      border: 'none',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    Vissza a menühöz
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Map és tipp gomb */}
      <section id="map-container">
        <div id="map" style={{ height: '400px', borderRadius: '8px', marginBottom: '10px' }}></div>
        <button 
          onClick={checkGuess}
          style={{ padding: '12px 24px', fontSize: '16px', cursor: 'pointer', border: 'none', borderRadius: '5px', backgroundColor: '#4CAF50', color: 'white' }}
        >
          Tipp leadása
        </button>
      </section>

      {/* Results */}
      {showResults && (
        <section style={{ display: 'block', marginTop: '20px', padding: '20px', background: '#f9f9f9', borderRadius: '8px', textAlign: 'center' }}>
          <p style={{ fontSize: '18px', fontWeight: 'bold' }}>{roundScore}</p>
          <button 
            onClick={nextRound}
            style={{ padding: '12px 24px', fontSize: '16px', cursor: 'pointer', border: 'none', borderRadius: '5px', backgroundColor: '#2196F3', color: 'white' }}
          >
            {currentRound === gameSettings.maxRounds ? 'Játék vége' : 'Következő kör'}
          </button>
        </section>
      )}

      {/* Map Component - CSAK ha van targetLocation */}
      {targetLocation && (
        <MapComponent 
          onMarkerPlaced={updatePlayerMarker}
          targetLocation={targetLocation}
        />
      )}
    </div>
  );
};

export default Game;